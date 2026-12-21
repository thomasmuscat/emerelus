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
// Mot de passe secret que Shopify ajoute à l'adresse du webhook (empêche n'importe qui de déclencher la vérification).
const WEBHOOK_SECRET = Deno.env.get("WEBHOOK_SECRET") ?? "";
// Accès public (lecture seule) à la boutique Shopify, pour savoir si un bijou est achetable.
// Ce jeton est public (il figure déjà dans le code du site) : il ne permet que de lire le catalogue.
const SHOPIFY_STOREFRONT_TOKEN = Deno.env.get("SHOPIFY_STOREFRONT_TOKEN") ?? "01f157f4c1d5f6485b3a3ce7881bef26";
const SHOPIFY_DOMAIN = SHOPIFY_STORE_DOMAIN.endsWith(".myshopify.com") ? SHOPIFY_STORE_DOMAIN : "uwe1ae-mx.myshopify.com";
const SHOPIFY_API_VERSION = "2026-10";
// Accès Shopify Admin (application créée dans le Dev Dashboard Shopify) : sert à mettre le
// stock à 1 et à retirer l'étiquette « drop » à la fin du compte à rebours. Facultatif :
// sans lui, le compte à rebours s'affiche et Emy met le stock elle-même.
const SHOPIFY_CLIENT_ID = Deno.env.get("SHOPIFY_CLIENT_ID") ?? "";
const SHOPIFY_CLIENT_SECRET = Deno.env.get("SHOPIFY_CLIENT_SECRET") ?? "";
const DROP_TAG = "drop";
const DROP_STOCK = 1;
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

// Sans « subscriptionIds » : envoi à toutes les abonnées. Avec : uniquement à ces appareils.
async function sendOneSignal(title: string, body: string, url: string, imageUrl?: string | null, subscriptionIds?: string[]) {
  const payload: Record<string, unknown> = {
    app_id: ONESIGNAL_APP_ID,
    ...(subscriptionIds ? { include_subscription_ids: subscriptionIds } : { included_segments: ["Total Users"] }),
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

type ShopifyAvailability = { handle: string; title: string; available: boolean; imageUrl: string | null };

// Demande à Shopify si ces bijoux sont achetables (et leur titre / photo pour la notification).
async function fetchAvailability(handles: string[]): Promise<Map<string, ShopifyAvailability>> {
  const result = new Map<string, ShopifyAvailability>();
  if (!SHOPIFY_STOREFRONT_TOKEN) throw new Error("Accès Shopify non configuré (SHOPIFY_STOREFRONT_TOKEN).");
  for (let i = 0; i < handles.length; i += 50) {
    const chunk = handles.slice(i, i + 50);
    const query = chunk.map((handle) => `handle:${handle}`).join(" OR ");
    const response = await fetch(`https://${SHOPIFY_DOMAIN}/api/${SHOPIFY_API_VERSION}/graphql.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": SHOPIFY_STOREFRONT_TOKEN },
      body: JSON.stringify({
        query: "query($q: String!, $n: Int!) { products(first: $n, query: $q) { nodes { handle title availableForSale featuredImage { url } } } }",
        variables: { q: query, n: chunk.length },
      }),
    });
    const data = await response.json();
    if (!response.ok || data.errors) throw new Error(`Shopify : ${JSON.stringify(data.errors ?? response.status)}`);
    for (const node of data.data?.products?.nodes ?? []) {
      result.set(node.handle, {
        handle: node.handle,
        title: node.title,
        available: Boolean(node.availableForSale),
        imageUrl: node.featuredImage?.url ?? null,
      });
    }
  }
  return result;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = any;

// Jeton Shopify Admin (valable 24 h) : obtenu avec l'identifiant et le secret de l'application,
// gardé en base pour ne pas en redemander un à chaque minute.
async function getAdminToken(supabase: Db): Promise<string | null> {
  if (!SHOPIFY_CLIENT_ID || !SHOPIFY_CLIENT_SECRET) return null;
  const { data: cache } = await supabase.from("shopify_admin_cache").select("access_token, expires_at").eq("id", 1).maybeSingle();
  if (cache?.access_token && cache?.expires_at && new Date(cache.expires_at).getTime() - Date.now() > 5 * 60 * 1000) {
    return cache.access_token;
  }
  const response = await fetch(`https://${SHOPIFY_DOMAIN}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: SHOPIFY_CLIENT_ID, client_secret: SHOPIFY_CLIENT_SECRET }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.access_token) {
    throw new Error(`Accès Shopify Admin refusé (${response.status}) : ${JSON.stringify(data).slice(0, 200)}`);
  }
  const expiresAt = new Date(Date.now() + (Number(data.expires_in) || 86399) * 1000).toISOString();
  await supabase.from("shopify_admin_cache").update({ access_token: data.access_token, expires_at: expiresAt }).eq("id", 1);
  return data.access_token;
}

// deno-lint-ignore no-explicit-any
async function adminGraphql(token: string, query: string, variables: Record<string, unknown>): Promise<any> {
  const response = await fetch(`https://${SHOPIFY_DOMAIN}/admin/api/${SHOPIFY_API_VERSION}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": token },
    body: JSON.stringify({ query, variables }),
  });
  const data = await response.json();
  if (!response.ok || data.errors) throw new Error(`Shopify Admin : ${JSON.stringify(data.errors ?? response.status).slice(0, 300)}`);
  return data.data;
}

// Met le bijou en vente : stock à DROP_STOCK pour chaque variante, puis retrait de l'étiquette « drop ».
async function releaseProduct(token: string, handle: string): Promise<void> {
  const found = await adminGraphql(token, `query($q: String!) {
    products(first: 1, query: $q) { nodes { id handle tags variants(first: 50) { nodes {
      inventoryItem { id tracked inventoryLevels(first: 1) { nodes { location { id } quantities(names: ["available"]) { quantity } } } }
    } } } }
  }`, { q: `handle:${handle}` });
  const product = found?.products?.nodes?.[0];
  if (!product || product.handle !== handle) throw new Error("Bijou introuvable dans Shopify.");

  const quantities: { inventoryItemId: string; locationId: string; quantity: number; changeFromQuantity: number }[] = [];
  for (const variant of product.variants?.nodes ?? []) {
    const item = variant.inventoryItem;
    const level = item?.inventoryLevels?.nodes?.[0];
    if (!item || !level) continue;
    if (!item.tracked) {
      await adminGraphql(token, `mutation($id: ID!) { inventoryItemUpdate(id: $id, input: { tracked: true }) { userErrors { message } } }`, { id: item.id });
    }
    const current = Number(level.quantities?.[0]?.quantity ?? 0);
    if (current < DROP_STOCK) {
      quantities.push({ inventoryItemId: item.id, locationId: level.location.id, quantity: DROP_STOCK, changeFromQuantity: current });
    }
  }
  if (quantities.length > 0) {
    const result = await adminGraphql(token, `mutation($input: InventorySetQuantitiesInput!, $key: String!) {
      inventorySetQuantities(input: $input) @idempotent(key: $key) { userErrors { code field message } }
    }`, {
      input: { name: "available", reason: "correction", referenceDocumentUri: `emerelys://drop/${handle}`, quantities },
      key: crypto.randomUUID(),
    });
    const errors = result?.inventorySetQuantities?.userErrors ?? [];
    if (errors.length) throw new Error(`Stock non modifié : ${errors.map((e: { message: string }) => e.message).join(", ")}`);
  }
  if ((product.tags ?? []).some((tag: string) => tag.toLowerCase() === DROP_TAG)) {
    const result = await adminGraphql(token, `mutation($id: ID!, $tags: [String!]!) { tagsRemove(id: $id, tags: $tags) { userErrors { message } } }`,
      { id: product.id, tags: (product.tags as string[]).filter((tag) => tag.toLowerCase() === DROP_TAG) });
    const errors = result?.tagsRemove?.userErrors ?? [];
    if (errors.length) throw new Error(`Étiquette non retirée : ${errors.map((e: { message: string }) => e.message).join(", ")}`);
  }
}

// 1) Repère les bijoux « drop » devenus visibles et lance leur compte à rebours.
// 2) À l'heure de sortie, les met en vente (si l'accès Admin est configuré).
// Repère les bijoux « drop » visibles et non achetables qui n'ont pas encore de compte à rebours.
async function detectDrops(supabase: Db): Promise<string[]> {
  const response = await fetch(`https://${SHOPIFY_DOMAIN}/api/${SHOPIFY_API_VERSION}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": SHOPIFY_STOREFRONT_TOKEN },
    body: JSON.stringify({ query: `{ products(first: 100, query: "tag:${DROP_TAG}") { nodes { handle availableForSale tags } } }` }),
  });
  const data = await response.json();
  if (!response.ok || data.errors) throw new Error(`Shopify : ${JSON.stringify(data.errors ?? response.status)}`);
  const visible = (data.data?.products?.nodes ?? []).filter((node: { tags: string[] }) =>
    node.tags.some((tag) => tag.toLowerCase() === DROP_TAG)) as { handle: string; availableForSale: boolean }[];

  const { data: known } = await supabase.from("drop_schedule").select("product_handle, release_at, released_at");
  const knownMap = new Map((known ?? []).map((row: { product_handle: string }) => [row.product_handle, row]));
  const now = new Date();
  const started: string[] = [];

  for (const product of visible) {
    // deno-lint-ignore no-explicit-any
    const row: any = knownMap.get(product.handle);
    if (!row && !product.availableForSale) {
      await supabase.from("drop_schedule").insert({ product_handle: product.handle });
      started.push(product.handle);
    } else if (row && !row.released_at && product.availableForSale) {
      // Déjà en vente (stock mis à la main, par exemple) : le drop est terminé.
      await supabase.from("drop_schedule").update({ released_at: now.toISOString(), updated_at: now.toISOString() }).eq("product_handle", product.handle);
    }
  }

  return started;
}

// allowWait : la tâche planifiée peut patienter jusqu'à l'heure exacte ; le webhook Shopify non.
async function runDropSchedule(supabase: Db, allowWait = true) {
  const started = await detectDrops(supabase);
  const now = new Date();
  // Sorties déjà passées ou qui tombent dans la minute : on attend l'heure exacte
  // pour mettre en vente à la seconde près (la tâche ne tourne qu'une fois par minute).
  const horizon = new Date(now.getTime() + (allowWait ? 65 * 1000 : 0));
  const { data: dueRows } = await supabase.from("drop_schedule").select("product_handle, release_at")
    .is("released_at", null).lte("release_at", horizon.toISOString()).order("release_at");
  const releasedNow: string[] = [];
  const due: { product_handle: string; release_at: string }[] = dueRows ?? [];
  if (due.length > 0) {
    let token: string | null = null;
    try {
      token = await getAdminToken(supabase);
    } catch (tokenError) {
      const message = tokenError instanceof Error ? tokenError.message : String(tokenError);
      for (const row of due) await supabase.from("drop_schedule").update({ release_error: message, updated_at: now.toISOString() }).eq("product_handle", row.product_handle);
    }
    if (token) {
      for (const row of due) {
        const wait = new Date(row.release_at).getTime() - Date.now();
        if (wait > 0) await new Promise((resolve) => setTimeout(resolve, Math.min(wait, 65 * 1000)));
        try {
          await releaseProduct(token, row.product_handle);
          await supabase.from("drop_schedule").update({ released_at: new Date().toISOString(), release_error: null, updated_at: new Date().toISOString() }).eq("product_handle", row.product_handle);
          releasedNow.push(row.product_handle);
        } catch (releaseError) {
          await supabase.from("drop_schedule").update({
            release_error: releaseError instanceof Error ? releaseError.message : String(releaseError), updated_at: new Date().toISOString(),
          }).eq("product_handle", row.product_handle);
        }
      }
    }
  }
  return { started, releasedNow };
}

// Vérifie les bijoux mis en favori et prévient les clientes de ceux qui viennent de sortir.
// « justReleased » : bijoux que l'on vient de mettre en vente nous-mêmes. Shopify met quelques
// secondes à les afficher comme disponibles : on n'attend pas pour prévenir les clientes.
async function checkDrops(supabase: Db, justReleased: string[] = []) {
  const { data: pendingRows, error } = await supabase
    .from("favorite_alerts")
    .select("product_handle")
    .in("status", ["new", "waiting"])
    .limit(10000);
  if (error) throw error;
  const handles = [...new Set((pendingRows ?? []).map((row: { product_handle: string }) => row.product_handle))] as string[];
  if (handles.length === 0) return { checked: 0, released: [] };

  const availability = await fetchAvailability(handles);
  const released: { handle: string; recipients: number }[] = [];
  const now = new Date().toISOString();

  for (const handle of handles) {
    const found = availability.get(handle);
    const product = found && justReleased.includes(handle) ? { ...found, available: true } : found;
    if (!product?.available) {
      // Pas encore achetable (ou pas encore publié) : on attend.
      await supabase.from("favorite_alerts").update({ status: "waiting", updated_at: now })
        .eq("product_handle", handle).eq("status", "new");
      continue;
    }

    // Achetable : on prévient celles qui attendaient…
    const { data: waiting, error: waitingError } = await supabase
      .from("favorite_alerts")
      .update({ status: "notified", notified_at: now, updated_at: now })
      .eq("product_handle", handle).eq("status", "waiting")
      .select("push_token");
    if (waitingError) throw waitingError;
    // … et celles qui l'ont mis en favori alors qu'il était déjà disponible ne reçoivent rien.
    await supabase.from("favorite_alerts").update({ status: "skip", updated_at: now })
      .eq("product_handle", handle).eq("status", "new");

    const tokens = (waiting ?? []).map((row: { push_token: string }) => row.push_token);
    if (tokens.length === 0) continue;

    const title = "Il est enfin là ✨";
    const text = `« ${product.title} », que vous aviez mis en favori, est disponible. Les pièces sont limitées !`;
    const productUrl = buildProductUrl(handle);
    let sent = 0;
    try {
      for (let i = 0; i < tokens.length; i += 2000) {
        const result = await sendOneSignal(title, text, productUrl, product.imageUrl, tokens.slice(i, i + 2000));
        sent += result?.recipients ?? 0;
      }
      await supabase.from("push_notification_log").insert({
        title, body: text, url: productUrl, image_url: product.imageUrl, product_handle: handle,
        is_test: false, sent_count: sent || tokens.length, failed_count: 0, remaining_count: 0,
      });
      released.push({ handle, recipients: tokens.length });
    } catch (sendError) {
      // Échec : on remet en attente pour réessayer au prochain passage.
      await supabase.from("favorite_alerts").update({ status: "waiting", notified_at: null, updated_at: now })
        .eq("product_handle", handle).in("push_token", tokens);
      await supabase.from("push_notification_log").insert({
        title, body: text, url: productUrl, image_url: product.imageUrl, product_handle: handle,
        is_test: false, sent_count: 0, failed_count: tokens.length, remaining_count: 0,
        error_message: sendError instanceof Error ? sendError.message : String(sendError),
      });
    }
  }
  return { checked: handles.length, released };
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

    // ---------- Tâche planifiée : vérifier la sortie des bijoux en favori ----------
    if (action === "check-drops") {
      // La tâche planifiée envoie un secret tiré au hasard et rangé dans la base (table drops_cron_config).
      const given = req.headers.get("x-cron-secret") ?? "";
      const { data: cron } = await supabase.from("drops_cron_config").select("secret").eq("id", 1).maybeSingle();
      const cronSecret: string = cron?.secret ?? "";
      if (!(cronSecret.length >= 16 && given && safeEqual(given, cronSecret)) && !isAdmin(req)) {
        return json({ error: "unauthorized" }, 401);
      }
      const schedule = await runDropSchedule(supabase).catch((e) => ({ error: e instanceof Error ? e.message : String(e), releasedNow: [] as string[] }));
      return json({ ok: true, schedule, ...(await checkDrops(supabase, schedule.releasedNow ?? [])) });
    }

    // ---------- Le site a vu un bijou « drop » sans compte à rebours : on le lance tout de suite ----------
    // (sans attendre la vérification de la minute suivante). Sans mot de passe : ne fait que
    // relire Shopify et démarrer les comptes à rebours des bijoux réellement étiquetés « drop ».
    if (action === "drop-seen") {
      const started = await detectDrops(supabase);
      return json({ ok: true, started });
    }

    // ---------- Espace d'administration du site (protégé par ADMIN_PASSWORD) ----------
    if (action) {
      if (!ADMIN_PASSWORD) return json({ error: "Le mot de passe d'administration n'est pas encore configuré." }, 503);
      if (!isAdmin(req)) return json({ error: "Mot de passe incorrect." }, 401);

      if (action === "stats") {
        const [subs, logs, alerts] = await Promise.all([
          supabase.from("push_subscribers").select("id", { count: "exact", head: true }).eq("is_active", true),
          supabase.from("push_notification_log").select("id,title,body,product_handle,is_test,sent_count,error_message,created_at").order("created_at", { ascending: false }).limit(20),
          supabase.from("favorite_alerts").select("product_handle").in("status", ["new", "waiting"]).limit(10000),
        ]);
        const { data: drops } = await supabase.from("drop_schedule").select("product_handle, release_at, released_at, release_error")
          .order("release_at", { ascending: false }).limit(50);
        if (subs.error) throw subs.error;
        if (logs.error) throw logs.error;
        const waiting: Record<string, number> = {};
        for (const row of alerts.data ?? []) waiting[row.product_handle] = (waiting[row.product_handle] ?? 0) + 1;
        return json({
          subscriberCount: subs.count ?? 0,
          logs: logs.data ?? [],
          waitingAlerts: Object.entries(waiting).map(([handle, count]) => ({ handle, count })).sort((a, b) => b.count - a.count),
          drops: drops ?? [],
          autoRelease: Boolean(SHOPIFY_CLIENT_ID && SHOPIFY_CLIENT_SECRET),
        });
      }

      // Envoi manuel à toutes les abonnées (annonce d'un drop, par exemple).
      if (action === "test" || action === "broadcast") {
        const title = String(body.title || "Une nouvelle création vient d'arriver ! ✨").slice(0, 120);
        const text = String(body.text || "Découvrez notre nouveau bijou, disponible dès maintenant sur la boutique.").slice(0, 300);
        const base = SITE_URL || "https://emerelys.fr";
        const path = typeof body.path === "string" && /^\/[A-Za-z0-9\-_/?=&#.%]*$/.test(body.path) ? body.path : "";
        const productUrl = `${base}${path}`;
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

    // ---------- Appel automatique par Shopify (webhook « produit modifié ») ----------
    // Plus aucune notification générale à chaque nouveau produit : le webhook sert
    // seulement à vérifier tout de suite si un bijou en favori vient de sortir.
    const token = url.searchParams.get("token") ?? "";
    if (!WEBHOOK_SECRET || !safeEqual(token, WEBHOOK_SECRET)) {
      return json({ error: "unauthorized" }, 401);
    }
    const schedule = await runDropSchedule(supabase, false).catch((e) => ({ error: e instanceof Error ? e.message : String(e), releasedNow: [] as string[] }));
    return json({ ok: true, schedule, ...(await checkDrops(supabase, schedule.releasedNow ?? [])) });
  } catch (error) {
    const message = error instanceof Error ? error.message : (error as { message?: string })?.message ?? String(error);
    return json({ error: message }, 500);
  }
});
