/*
  Alertes « favori » pour les drops

  Une cliente abonnée aux notifications met un bijou en favori alors qu'il n'est pas
  encore achetable : quand il le devient, elle (et seulement elle) reçoit une notification.

  - favorite_alerts : un appareil (identifiant d'abonnement OneSignal, anonyme) × un bijou.
    status :
      new      : vient d'être ajouté, pas encore vérifié
      waiting  : le bijou n'était pas achetable → on attend sa sortie
      skip     : le bijou était déjà achetable au moment du favori → pas d'alerte
      notified : l'alerte a été envoyée
  - Le site ne lit jamais cette table : il envoie seulement la liste de ses favoris
    via sync_favorite_alerts. La vérification et l'envoi sont faits par la fonction
    notify-new-product (clé de service).
*/

CREATE TABLE IF NOT EXISTS favorite_alerts (
  push_token text NOT NULL,
  product_handle text NOT NULL,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'waiting', 'skip', 'notified')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  notified_at timestamptz,
  PRIMARY KEY (push_token, product_handle)
);

CREATE INDEX IF NOT EXISTS favorite_alerts_pending_idx
  ON favorite_alerts (product_handle) WHERE status IN ('new', 'waiting');

ALTER TABLE favorite_alerts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON favorite_alerts FROM anon, authenticated;

-- Remplace la liste des favoris d'un appareil par celle envoyée par le site.
-- Les favoris déjà connus gardent leur état ; les nouveaux partent en « new ».
CREATE OR REPLACE FUNCTION public.sync_favorite_alerts(
  p_push_token text,
  p_handles text[]
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_handles text[];
BEGIN
  IF p_push_token IS NULL OR length(p_push_token) < 8 OR length(p_push_token) > 512 THEN
    RAISE EXCEPTION 'invalid push token';
  END IF;

  SELECT coalesce(array_agg(DISTINCT h), '{}')
    INTO v_handles
    FROM unnest(coalesce(p_handles, '{}')) AS h
   WHERE h ~ '^[a-z0-9][a-z0-9-]{0,199}$';

  IF array_length(v_handles, 1) > 200 THEN
    RAISE EXCEPTION 'too many favorites';
  END IF;

  DELETE FROM favorite_alerts
   WHERE push_token = p_push_token
     AND NOT (product_handle = ANY (v_handles));

  INSERT INTO favorite_alerts (push_token, product_handle)
  SELECT p_push_token, h FROM unnest(v_handles) AS h
  ON CONFLICT (push_token, product_handle) DO NOTHING;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_favorite_alerts(text, text[]) FROM public;
GRANT EXECUTE ON FUNCTION public.sync_favorite_alerts(text, text[]) TO anon, authenticated;

-- ── Vérification automatique toutes les 5 minutes ───────────────────────────
-- Une tâche planifiée appelle la fonction notify-new-product (?action=check-drops)
-- avec un secret tiré au hasard, rangé ici et lisible uniquement côté serveur.
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

CREATE TABLE IF NOT EXISTS drops_cron_config (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  secret text NOT NULL DEFAULT encode(extensions.gen_random_bytes(32), 'hex')
);
INSERT INTO drops_cron_config (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
ALTER TABLE drops_cron_config ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON drops_cron_config FROM anon, authenticated;

SELECT cron.unschedule('emerelys-check-drops')
 WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'emerelys-check-drops');

SELECT cron.schedule(
  'emerelys-check-drops',
  '*/5 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://tahouawiowhzoswwpfwo.supabase.co/functions/v1/notify-new-product?action=check-drops',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (SELECT secret FROM public.drops_cron_config WHERE id = 1)
    ),
    body := '{}'::jsonb
  );
  $$
);
