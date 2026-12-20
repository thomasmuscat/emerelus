import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey, X-Admin-Password, X-Notify-Secret",
};

const ONESIGNAL_APP_ID = Deno.env.get("ONESIGNAL_APP_ID") ?? "";
const ONESIGNAL_API_KEY = Deno.env.get("ONESIGNAL_REST_API_KEY") ?? "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
// Mot de passe de l'espace /admin/notifications, défini dans les secrets Supabase (jamais dans le code du site).
const ADMIN_PASSWORD = Deno.env.get("ADMIN_PASSWORD") ?? "";
// Secret facultatif pour un envoi automatique déclenché par un service externe (webhook).
const NOTIFY_SECRET = Deno.env.get("NOTIFY_SECRET") ?? "";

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

function isTrustedSender(req: Request): boolean {
  if (isAdmin(req)) return true;
  const given = req.headers.get("x-notify-secret") ?? "";
  return NOTIFY_SECRET.length >= 16 && given.length > 0 && safeEqual(given, NOTIFY_SECRET);
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function sendOneSignal(title: string, body: string, url: string, imageUrl?: string | null) {
  const payload: Record<string, unknown> = {
    app_id: ONESIGNAL_APP_ID,
    included_segments: ["Subscribed Users"],
    headings: { en: title, fr: title },
    contents: { en: body, fr: body },
    url,
  };
  if (imageUrl) {
    payload.big_picture = imageUrl;
    payload.ios_attachments = { image: imageUrl };
  }
  const response = await fetch("https://onesignal.com/api/v1/notifications", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Basic ${ONESIGNAL_API_KEY}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.errors?.join(", ") || `OneSignal error ${response.status}`);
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
    const action = url.searchParams.get("action");
    const isTest = url.searchParams.get("test") === "1" || action === "test";

    // Tout ce qui suit est réservé à l'atelier.
    if (!isTrustedSender(req) || (action && !isAdmin(req)) || (isTest && !isAdmin(req))) {
      if (!ADMIN_PASSWORD) return json({ error: "Le mot de passe d'administration n'est pas encore configuré." }, 503);
      return json({ error: "Mot de passe incorrect." }, 401);
    }

    const body = await req.json().catch(() => ({}));

    // Espace d'administration : chiffres, historique et réglage de l'envoi automatique.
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
        .update({ auto_new_product: enabled, updated_at: new Date().toISOString() })
        .eq("id", 1);
      if (error) throw error;
      return json({ ok: true, autoNewProduct: enabled });
    }

    if (action && action !== "test") {
      return json({ error: "Action inconnue." }, 400);
    }

    if (isTest) {
      const { title = "Une nouvelle création vient d'arriver ! ✨", text = "Découvrez notre nouveau bijou, disponible dès maintenant sur la boutique." } = body;
      const productUrl = body.url || "https://emerelys.fr";
      const result = await sendOneSignal(String(title).slice(0, 120), String(text).slice(0, 300), productUrl, body.image_url);
      const { error: logError } = await supabase.from("push_notification_log").insert({
        title,
        body: text,
        url: productUrl,
        image_url: body.image_url ?? null,
        is_test: true,
        sent_count: result?.recipients ?? 0,
        failed_count: 0,
        remaining_count: 0,
      });
      if (logError) throw logError;
      return json({ ok: true, test: true, recipients: result?.recipients ?? 0 });
    }

    const { data: settings } = await supabase
      .from("notification_settings")
      .select("auto_new_product")
      .eq("id", 1)
      .maybeSingle();

    if (!settings?.auto_new_product) {
      return json({ ok: true, skipped: "auto send disabled" });
    }

    const { data: alreadyNotified, error: fetchError } = await supabase
      .from("notified_products")
      .select("product_handle")
      .eq("product_handle", body.product_handle)
      .maybeSingle();
    if (fetchError) throw fetchError;
    if (alreadyNotified) {
      return json({ ok: true, skipped: "already notified" });
    }

    const title = "Une nouvelle création vient d'arriver ! ✨";
    const text = `Découvrez « ${body.product_title} », disponible dès maintenant sur la boutique.`;
    if (!body.product_handle || !body.product_title) {
      return json({ error: "product_handle et product_title sont requis." }, 400);
    }
    const productUrl = body.url || `https://emerelys.fr/produits/${encodeURIComponent(body.product_handle)}`;

    const result = await sendOneSignal(title, text, productUrl, body.image_url);
    const { error: insertError } = await supabase.from("notified_products").insert({
      product_handle: body.product_handle,
      product_title: body.product_title,
      price_amount: body.price_amount ?? null,
      image_url: body.image_url ?? null,
    });
    if (insertError) throw insertError;

    const { error: logError } = await supabase.from("push_notification_log").insert({
      title,
      body: text,
      url: productUrl,
      image_url: body.image_url ?? null,
      product_handle: body.product_handle,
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
