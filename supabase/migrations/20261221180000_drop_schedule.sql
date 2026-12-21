/*
  Compte à rebours des drops

  1. Emy prépare ses bijoux dans Shopify : étiquette « drop », stock 0, statut brouillon.
  2. Elle les passe en « Actif » : ils apparaissent sur le site, non achetables.
  3. La première fois que le serveur voit un bijou « drop » visible et non achetable,
     il note l'heure (first_seen_at) et fixe la sortie 24 heures plus tard (release_at).
  4. À release_at, le serveur met le stock à 1 et retire l'étiquette « drop »
     (si l'accès Shopify Admin est configuré), puis les alertes favoris partent.

  - drop_schedule : lisible par le site (aucune donnée personnelle), modifiable
    seulement par le serveur.
  - shopify_admin_cache : jeton d'accès Shopify Admin (valable 24 h), serveur uniquement.
*/

CREATE TABLE IF NOT EXISTS drop_schedule (
  product_handle text PRIMARY KEY,
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  release_at timestamptz NOT NULL DEFAULT now() + interval '24 hours',
  released_at timestamptz,
  release_error text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE drop_schedule ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON drop_schedule FROM anon, authenticated;
GRANT SELECT (product_handle, release_at, released_at) ON drop_schedule TO anon, authenticated;
DROP POLICY IF EXISTS "Le site lit le calendrier des drops" ON drop_schedule;
CREATE POLICY "Le site lit le calendrier des drops" ON drop_schedule FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS shopify_admin_cache (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  access_token text,
  expires_at timestamptz
);
INSERT INTO shopify_admin_cache (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
ALTER TABLE shopify_admin_cache ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON shopify_admin_cache FROM anon, authenticated;

-- Vérification chaque minute (au lieu de 5) pour que la sortie tombe à l'heure.
SELECT cron.unschedule('emerelys-check-drops')
 WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'emerelys-check-drops');

SELECT cron.schedule(
  'emerelys-check-drops',
  '* * * * *',
  $cron$
  SELECT net.http_post(
    url := 'https://tahouawiowhzoswwpfwo.supabase.co/functions/v1/notify-new-product?action=check-drops',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (SELECT secret FROM public.drops_cron_config WHERE id = 1)
    ),
    body := '{}'::jsonb
  );
  $cron$
);
