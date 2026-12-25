// Gestion de la galerie depuis /admin/galerie. Mot de passe vérifié ici, jamais dans le site.
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey, X-Admin-Password",
};
const ADMIN_PASSWORD = Deno.env.get("ADMIN_PASSWORD") ?? "";
const TAILLE_MAX = 5 * 1024 * 1024;
const FORMATS = ["haute", "carre", "arche", "coin"];
const COLONNES = "id, chemin, description, format, created_at";

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

/** Comparaison à durée constante. */
async function autorise(req: Request): Promise<boolean> {
  const donne = req.headers.get("x-admin-password") ?? "";
  if (ADMIN_PASSWORD.length < 8 || !donne) return false;
  const empreinte = async (texte: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texte)));
  const [a, b] = await Promise.all([empreinte(donne), empreinte(ADMIN_PASSWORD)]);
  let ecart = 0;
  for (let i = 0; i < a.length; i++) ecart |= a[i] ^ b[i];
  return ecart === 0;
}

const lireFormat = (valeur: unknown): string => FORMATS.includes(String(valeur)) ? String(valeur) : "haute";
const lireDescription = (valeur: unknown): string => String(valeur ?? "").trim().slice(0, 200);

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Méthode non autorisée." }, 405);
  if (!ADMIN_PASSWORD) return json({ error: "Le mot de passe d'administration n'est pas encore configuré." }, 503);
  if (!(await autorise(req))) return json({ error: "Mot de passe incorrect." }, 401);

  try {
    const action = new URL(req.url).searchParams.get("action");

    if (action === "liste") {
      const { data, error } = await supabase.from("galerie_photos").select(COLONNES).order("created_at", { ascending: false });
      if (error) throw error;
      return json({ photos: data });
    }

    if (action === "ajouter") {
      const formulaire = await req.formData();
      const photo = formulaire.get("photo");
      if (!(photo instanceof File)) return json({ error: "Aucune photo reçue." }, 400);
      if (photo.size > TAILLE_MAX) return json({ error: "Cette photo est trop lourde." }, 413);
      const octets = new Uint8Array(await photo.arrayBuffer());
      if (octets[0] !== 0xff || octets[1] !== 0xd8 || octets[2] !== 0xff) return json({ error: "Ce fichier n'est pas une photo JPEG." }, 415);

      const chemin = `${crypto.randomUUID()}.jpg`;
      const envoi = await supabase.storage.from("galerie").upload(chemin, octets, { contentType: "image/jpeg", cacheControl: "31536000" });
      if (envoi.error) throw envoi.error;
      const { data, error } = await supabase.from("galerie_photos")
        .insert({ chemin, description: lireDescription(formulaire.get("description")), format: lireFormat(formulaire.get("format")) })
        .select(COLONNES).single();
      if (error) {
        await supabase.storage.from("galerie").remove([chemin]);
        throw error;
      }
      return json({ photo: data });
    }

    const corps = await req.json().catch(() => ({}));
    const id = String(corps.id ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "Photo introuvable." }, 400);

    if (action === "modifier") {
      const { data, error } = await supabase.from("galerie_photos")
        .update({ description: lireDescription(corps.description), format: lireFormat(corps.format) })
        .eq("id", id).select(COLONNES).maybeSingle();
      if (error) throw error;
      return data ? json({ photo: data }) : json({ error: "Photo introuvable." }, 404);
    }

    if (action === "supprimer") {
      const { data, error } = await supabase.from("galerie_photos").delete().eq("id", id).select("chemin").maybeSingle();
      if (error) throw error;
      if (data) await supabase.storage.from("galerie").remove([data.chemin]);
      return json({ ok: true });
    }

    return json({ error: "Action inconnue." }, 400);
  } catch (cause) {
    console.error("galerie-admin", cause);
    return json({ error: "Le serveur n'a pas pu terminer. Réessayez dans un instant." }, 500);
  }
});
