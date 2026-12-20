import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey, X-Admin-Password",
};

const ONESIGNAL_APP_ID = Deno.env.get("ONESIGNAL_APP_ID") ?? "";
const ONESIGNAL_API_KEY = Deno.env.get("ONESIGNAL_REST_API_KEY") ?? "";
const SHOPIFY_STORE_DOMAIN = Deno.env.get("SHOPIFY_STORE_DOMAIN") ?? "";
// Adresse de TON site (ex : https://emerelys.fr). Les notifications ouvriront ton site, pas Shopify.
const SITE_URL = (Deno.env.get("SITE_URL") ?? "").replace(/\/+$/, "");
// Mot de passe secret que Shopify ajoute à l'adresse du webhook (empêche n'importe qui d'envoyer des notifications).
const WEBHOOK_SECRET = Deno.env.get("WEBHOOK_SECRET") ?? "";
// Mot de passe de l'espace /admin/notifications, défini dans les secrets Supabase (jamais dans le code du site).
const ADMIN_PASSWORD = Deno.env.get("ADMIN_PASSWORD") ?? "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function safeEqual(a: string, b: string): boolean {
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  let diff = ea.length ^ eb.length;
  for (let i = 0; i < Math.max(ea.length, eb.length); i++) diff |= (ea[i] ?? 0) ^ (eb[i] ?? 0);
  return diff === 0;
}

function isAdmin(req: Request): boolean {
  const given = req.headers.get("x-admin-password") ?? "";
  return ADMIN_PASSWORD.length >= 8 && given.length > 0 && safeEqual(given, ADMIN_PASSWORD);
}

function buildProductUrl(handle: string) {
  if (SITE_URL) return `${SITE_URL}/produits/${handle}`;
  return `https://${SHOPIFY_STORE_DOMAIN}/products/${handle}`;
}

async function sendOneSignal(title: string, body: string, url: string, imageUrl?: string | null) {
  const payload: Record<string, unknown> = {
    app_id: ONESIGNAL_APP_ID,
    included_segments: ["Total Users"],
    headings: { en: title, fr: title },
    contents: { en: body, fr: body },
    url,
  };
  if (imageUrl) {
    payload.big_picture = imageUrl;
    payload.ios_attachments = { image: imageUrl };
  }
  // Les nouvelles clés OneSignal (os_v2_...) utilisent "Key", les anciennes "Basic".
  const authScheme = ONESIGNAL_API_KEY.startsWith("os_v2") ? "Key" : "Basic";
  const response = await fetch("https://api.onesignal.com/notifications?c=push", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `${authScheme} ${ONESIGNAL_API_KEY}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) {
    const detail = Array.isArray(data?.errors) ? data.errors.join(", ") : JSON.stringify(data?.errors ?? data);
    throw new Error(detail || `OneSignal error ${response.status}`);
  }
  // OneSignal peut répondre "OK" sans rien envoyer (id vide) : on le traite comme une erreur visible.
  if (!data?.id) {
    throw new Error(`OneSignal n'a rien envoyé : ${JSON.stringify(data)}`);
  }
  return data;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  // Renvoie l'identifiant public de l'application OneSignal au site.
  if (req.method === "GET") {
    if (!ONESIGNAL_APP_ID) {
      return json({ error: "OneSignal n'est pas encore configuré." }, 503);
    }
    return json({ appId: ONESIGNAL_APP_ID });
  }

  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const url = new URL(req.url);
    const action = url.searchParams.get("action") ?? (url.searchParams.get("test") === "1" ? "test" : null);
    const body = await req.json().catch(() => ({}));

    // ---------- Espace d'administration du site (protégé par ADMIN_PASSWORD) ----------
    if (action) {
      if (!ADMIN_PASSWORD) return json({ error: "Le mot de passe d'administration n'est pas encore configuré." }, 503);
      if (!isAdmin(req)) return json({ error: "Mot de passe incorrect." }, 401);

      if (action === "stats") {
        const [subs, logs, settings] = await Promise.all([
          supabase.from("push_subscribers").select("id", { count: "exact", head: true }).eq("is_active", true),
          supabase.from("push_notification_log").select("id,title,body,product_handle,is_test,sent_count,error_message,created_at").order("created_at", { ascending: false }).limit(20),
          supabase.from("notification_settings").select("auto_new_product").eq("id", 1).maybeSingle(),
        ]);
        if (subs.error) throw subs.error;
        if (logs.error) throw logs.error;
        return json({
          subscriberCount: subs.count ?? 0,
          logs: logs.data ?? [],
          autoNewProduct: settings.data?.auto_new_product ?? true,
        });
      }

      if (action === "toggle") {
        const enabled = Boolean(body.enabled);
        const { error } = await supabase
          .from("notification_settings")
          .upsert({ id: 1, auto_new_product: enabled, updated_at: new Date().toISOString() });
        if (error) throw error;
        return json({ ok: true, autoNewProduct: enabled });
      }

      if (action === "test") {
        const title = String(body.title || "Une nouvelle création vient d'arriver ! ✨").slice(0, 120);
        const text = String(body.text || "Découvrez notre nouveau bijou, disponible dès maintenant sur la boutique.").slice(0, 300);
        const productUrl = SITE_URL || "https://emerelys.fr";
        const result = await sendOneSignal(title, text, productUrl, null);
        const { error: logError } = await supabase.from("push_notification_log").insert({
          title,
          body: text,
          url: productUrl,
          image_url: null,
          is_test: true,
          sent_count: result?.recipients ?? 0,
          failed_count: 0,
          remaining_count: 0,
        });
        if (logError) throw logError;
        return json({ ok: true, test: true, recipients: result?.recipients ?? 0 });
      }

      return json({ error: "Action inconnue." }, 400);
    }

    // ---------- Appel automatique par Shopify (webhook) ----------
    // Le jeton est obligatoire : sans WEBHOOK_SECRET configuré, aucun envoi automatique n'est accepté.
    const token = url.searchParams.get("token") ?? "";
    if (!WEBHOOK_SECRET || !safeEqual(token, WEBHOOK_SECRET)) {
      return json({ error: "unauthorized" }, 401);
    }

    // On accepte le format Shopify (handle, title, image.src, status...) ou le format manuel.
    const handle: string | undefined = body.handle ?? body.product_handle;
    const productTitle: string | undefined = body.title ?? body.product_title;
    const imageUrl: string | null = body.image?.src ?? body.images?.[0]?.src ?? body.image_url ?? null;
    const price: string | null = body.variants?.[0]?.price ?? body.price_amount ?? null;

    if (!handle || !productTitle) {
      return json({ ok: true, skipped: "no product data" });
    }

    // On ne notifie que les produits réellement publiés (pas les brouillons / archivés).
    if (body.status && body.status !== "active") {
      return json({ ok: true, skipped: `status is ${body.status}` });
    }

    const { data: settings } = await supabase
      .from("notification_settings")
      .select("auto_new_product")
      .eq("id", 1)
      .maybeSingle();

    if (!settings?.auto_new_product) {
      return json({ ok: true, skipped: "auto send disabled" });
    }

    // Anti-doublon : on "réserve" le produit AVANT d'envoyer (create + update arrivent souvent en même temps).
    const { error: reserveError } = await supabase.from("notified_products").insert({
      product_handle: handle,
      product_title: productTitle,
      price_amount: price,
      image_url: imageUrl,
    });
    if (reserveError) {
      if ((reserveError as { code?: string }).code === "23505") {
        return json({ ok: true, skipped: "already notified" });
      }
      throw reserveError;
    }

    const title = "Une nouvelle création vient d'arriver ! ✨";
    const text = `Découvrez « ${productTitle} », disponible dès maintenant sur la boutique.`;
    const productUrl = buildProductUrl(handle);

    let result;
    try {
      result = await sendOneSignal(title, text, productUrl, imageUrl);
    } catch (sendError) {
      // L'envoi a échoué : on libère le produit pour pouvoir réessayer plus tard.
      await supabase.from("notified_products").delete().eq("product_handle", handle);
      await supabase.from("push_notification_log").insert({
        title,
        body: text,
        url: productUrl,
        image_url: imageUrl,
        product_handle: handle,
        is_test: false,
        sent_count: 0,
        failed_count: 1,
        remaining_count: 0,
        error_message: sendError instanceof Error ? sendError.message : String(sendError),
      });
      throw sendError;
    }

    const { error: logError } = await supabase.from("push_notification_log").insert({
      title,
      body: text,
      url: productUrl,
      image_url: imageUrl,
      product_handle: handle,
      is_test: false,
      sent_count: result?.recipients ?? 0,
      failed_count: 0,
      remaining_count: 0,
    });
    if (logError) throw logError;

    return json({ ok: true, recipients: result?.recipients ?? 0 });
  } catch (error) {
    const message = error instanceof Error ? error.message : (error as { message?: string })?.message ?? String(error);
    return json({ error: message }, 500);
  }
});
