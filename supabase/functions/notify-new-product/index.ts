import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const ONESIGNAL_APP_ID = Deno.env.get("ONESIGNAL_APP_ID") ?? "";
const ONESIGNAL_API_KEY = Deno.env.get("ONESIGNAL_REST_API_KEY") ?? "";
const SHOPIFY_STORE_DOMAIN = Deno.env.get("SHOPIFY_STORE_DOMAIN") ?? "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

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
    const isTest = url.searchParams.get("test") === "1";
    const body = await req.json().catch(() => ({}));

    if (isTest) {
      const { title = "Une nouvelle création vient d'arriver ! ✨", text = "Découvrez notre nouveau bijou, disponible dès maintenant sur la boutique." } = body;
      const productUrl = body.url || `https://${SHOPIFY_STORE_DOMAIN}`;
      const result = await sendOneSignal(title, text, productUrl, body.image_url);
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
    const productUrl = body.url || `https://${SHOPIFY_STORE_DOMAIN}/products/${body.product_handle}`;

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
    return json({ error: error instanceof Error ? error.message : String(error) }, 500);
  }
});
