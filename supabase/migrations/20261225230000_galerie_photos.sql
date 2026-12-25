/*
  Galerie de photos gérée depuis le site (/admin/galerie)

  - Les visiteurs peuvent seulement lire la liste des photos.
  - Ajout, réglage et suppression passent par la fonction galerie-admin,
    protégée par le secret ADMIN_PASSWORD (clé de service, hors RLS).
*/
CREATE TABLE IF NOT EXISTS public.galerie_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chemin text UNIQUE NOT NULL,
  description text NOT NULL DEFAULT '' CHECK (length(description) <= 200),
  format text NOT NULL DEFAULT 'haute' CHECK (format IN ('haute', 'carre', 'arche', 'coin')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.galerie_photos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.galerie_photos FROM anon, authenticated;
GRANT SELECT ON public.galerie_photos TO anon, authenticated;
GRANT ALL ON public.galerie_photos TO service_role;
DROP POLICY IF EXISTS "Lecture publique de la galerie" ON public.galerie_photos;
CREATE POLICY "Lecture publique de la galerie" ON public.galerie_photos FOR SELECT TO anon, authenticated USING (true);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('galerie', 'galerie', true, 5242880, ARRAY['image/jpeg'])
ON CONFLICT (id) DO NOTHING;
