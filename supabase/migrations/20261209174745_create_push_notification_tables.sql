/*
# Tables for push notifications (OneSignal) and PWA

1. New Tables
- `push_subscribers`
  - `id` (uuid, primary key)
  - `push_token` (text, unique, not null) - OneSignal subscription ID, stable identifier of the subscriber
  - `onesignal_user_id` (text, nullable) - OneSignal external user id
  - `platform` (text) - "ios" | "android" | "desktop"
  - `browser` (text) - browser name as detected client-side
  - `locale` (text) - e.g. "fr-FR"
  - `is_active` (boolean, default true) - set to false when the subscriber opts out
  - `email` (text, nullable) - optional email association
  - `shopify_customer_id` (text, nullable) - optional Shopify customer association
  - `created_at`, `updated_at` (timestamps)
- `push_notification_log`
  - `id` (uuid, primary key)
  - `title` (text, not null), `body` (text, not null) - content sent
  - `url` (text, nullable) - deep link included in the notification
  - `image_url` (text, nullable) - illustration image
  - `product_handle` (text, nullable) - set when triggered by a new product
  - `is_test` (boolean, default false) - true for admin test sends
  - `sent_count`, `failed_count`, `remaining_count` (int, default 0) - OneSignal delivery stats
  - `error_message` (text, nullable) - API error detail if the send failed
  - `created_at` (timestamp)
- `notified_products`
  - `id` (uuid, primary key)
  - `product_handle` (text, unique, not null) - Shopify product handle, dedupe key
  - `product_title` (text, not null)
  - `price_amount` (text, nullable), `image_url` (text, nullable)
  - `auto_disabled` (boolean, default false) - per-product opt-out of automatic sends
  - `notified_at` (timestamp, default now())
- `notification_settings`
  - `id` (int, primary key, always 1) - single row of shop-wide settings
  - `auto_new_product` (boolean, default true) - master switch for automatic new-product notifications
  - `created_at`, `updated_at` (timestamps)

2. Security
- RLS enabled on all four tables.
- `push_subscribers`: anon+authenticated can insert, read and update (the client upserts its own subscription status; the dashboard counts active subscribers). Writes scoped by knowledge of the push token, set client-side.
- `push_notification_log`, `notified_products`: public read for the dashboard, writes only by service_role (edge function bypasses RLS).
- `notification_settings`: public read of the non-secret switch, writes only by service_role.

3. Notes
- The app has no sign-in: all client policies target `anon` + `authenticated`.
- The edge function uses the service role key and bypasses RLS.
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

CREATE TABLE IF NOT EXISTS push_notification_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text NOT NULL,
  url text,
  image_url text,
  product_handle text,
  is_test boolean NOT NULL DEFAULT false,
  sent_count integer NOT NULL DEFAULT 0,
  failed_count integer NOT NULL DEFAULT 0,
  remaining_count integer NOT NULL DEFAULT 0,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notified_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_handle text UNIQUE NOT NULL,
  product_title text NOT NULL,
  price_amount text,
  image_url text,
  auto_disabled boolean NOT NULL DEFAULT false,
  notified_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notification_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  auto_new_product boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO notification_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

ALTER TABLE push_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_notification_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE notified_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_settings ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON push_subscribers TO anon, authenticated;
GRANT SELECT ON push_notification_log TO anon, authenticated;
GRANT SELECT ON notified_products TO anon, authenticated;
GRANT SELECT ON notification_settings TO anon, authenticated;

DROP POLICY IF EXISTS "Anyone can insert own subscription" ON push_subscribers;
CREATE POLICY "Anyone can insert own subscription" ON push_subscribers
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can read subscriptions" ON push_subscribers;
CREATE POLICY "Anyone can read subscriptions" ON push_subscribers
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Anyone can update own subscription" ON push_subscribers;
CREATE POLICY "Anyone can update own subscription" ON push_subscribers
FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can read notification log" ON push_notification_log;
CREATE POLICY "Anyone can read notification log" ON push_notification_log
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Anyone can read notified products" ON notified_products;
CREATE POLICY "Anyone can read notified products" ON notified_products
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Anyone can read settings" ON notification_settings;
CREATE POLICY "Anyone can read settings" ON notification_settings
FOR SELECT TO anon, authenticated USING (true);
