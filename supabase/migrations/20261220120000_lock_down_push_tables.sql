/*
  Sécurité des notifications

  Avant : n'importe quel visiteur pouvait lire et modifier la liste des abonnés,
  lire l'historique des envois et les réglages.

  Après :
  - Les tables ne sont plus accessibles directement depuis le site (clé publique).
  - Le site enregistre un abonnement uniquement via la fonction
    upsert_push_subscriber, qui ne renvoie rien et ne modifie que la ligne
    correspondant au jeton de l'appareil.
  - L'espace d'administration passe par la fonction serveur notify-new-product,
    protégée par le secret ADMIN_PASSWORD (clé de service, hors RLS).
*/

CREATE TABLE IF NOT EXISTS push_subscribers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  push_token text UNIQUE NOT NULL,
  onesignal_user_id text,
  platform text,
  browser text,
  locale text,
  is_active boolean NOT NULL DEFAULT true,
  email text,
  shopify_customer_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE push_subscribers ENABLE ROW LEVEL SECURITY;
INSERT INTO notification_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Anyone can insert own subscription" ON push_subscribers;
DROP POLICY IF EXISTS "Anyone can read subscriptions" ON push_subscribers;
DROP POLICY IF EXISTS "Anyone can update own subscription" ON push_subscribers;
DROP POLICY IF EXISTS "Anyone can read notification log" ON push_notification_log;
DROP POLICY IF EXISTS "Anyone can read notified products" ON notified_products;
DROP POLICY IF EXISTS "Anyone can read settings" ON notification_settings;

REVOKE ALL ON push_subscribers FROM anon, authenticated;
REVOKE ALL ON push_notification_log FROM anon, authenticated;
REVOKE ALL ON notified_products FROM anon, authenticated;
REVOKE ALL ON notification_settings FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.upsert_push_subscriber(
  p_push_token text,
  p_onesignal_user_id text,
  p_platform text,
  p_browser text,
  p_locale text,
  p_is_active boolean
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_push_token IS NULL OR length(p_push_token) < 8 OR length(p_push_token) > 512 THEN
    RAISE EXCEPTION 'invalid push token';
  END IF;

  INSERT INTO push_subscribers (push_token, onesignal_user_id, platform, browser, locale, is_active)
  VALUES (p_push_token, left(p_onesignal_user_id, 200), left(p_platform, 50), left(p_browser, 50), left(p_locale, 20), coalesce(p_is_active, true))
  ON CONFLICT (push_token) DO UPDATE SET
    onesignal_user_id = EXCLUDED.onesignal_user_id,
    platform = EXCLUDED.platform,
    browser = EXCLUDED.browser,
    locale = EXCLUDED.locale,
    is_active = EXCLUDED.is_active,
    updated_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_push_subscriber(text, text, text, text, text, boolean) FROM public;
GRANT EXECUTE ON FUNCTION public.upsert_push_subscriber(text, text, text, text, text, boolean) TO anon, authenticated;
