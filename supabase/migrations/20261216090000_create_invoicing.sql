/*
# Facturation automatique (factures et avoirs)

Tables
- `invoice_settings` (une seule ligne, id = 1) : identité du vendeur et mentions
  imprimées sur les factures. À compléter après l'immatriculation, dans
  Supabase > Table Editor > invoice_settings. Tant que les champs obligatoires
  sont vides, aucune facture n'est émise : les commandes payées attendent dans
  `invoice_events` et sont facturées dès que les réglages sont complets.
- `invoice_counter` (une seule ligne) : dernier numéro attribué. Une seule
  séquence pour les factures et les avoirs, sans trou ni doublon.
- `invoices` : chaque facture ou avoir émis, avec une copie figée de toutes les
  données imprimées (vendeur, client, lignes, totaux). Un document émis ne peut
  plus être modifié ni supprimé (déclencheur ci-dessous).
- `invoice_events` : journal des événements reçus de Shopify (commandes payées,
  remboursements), pour retraiter ceux qui n'ont pas pu être facturés.

Numérotation
- `issue_invoice_document()` verrouille le compteur, vérifie que la commande ou
  le remboursement n'a pas déjà son document, incrémente le compteur et insère
  le document dans la même transaction. Si quoi que ce soit échoue, le numéro
  n'est pas consommé : la séquence reste continue.

Sécurité
- RLS activé sans aucune règle : seules les fonctions serveur (clé service_role)
  lisent et écrivent ces tables. Le site public n'y a pas accès.
- Les PDF sont rangés dans un espace de stockage privé `invoices`.
*/

CREATE TABLE IF NOT EXISTS invoice_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  -- Identité légale : « Prénom NOM » ; la mention « EI » est ajoutée automatiquement.
  seller_legal_name text NOT NULL DEFAULT '',
  trade_name text NOT NULL DEFAULT 'Emerelys',
  address_line1 text NOT NULL DEFAULT '',
  address_line2 text NOT NULL DEFAULT '',
  postal_code text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  country text NOT NULL DEFAULT 'France',
  siren text NOT NULL DEFAULT '',
  -- Ex. « Immatriculée au RNE » ou « RCS de Lyon ».
  registration text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  -- Franchise en base : mention en vigueur depuis le 1er septembre 2026.
  -- (L'ancienne mention « TVA non applicable, art. 293 B du CGI » reste tolérée jusqu'au 31/12/2027.)
  vat_mention text NOT NULL DEFAULT 'TVA non applicable, art. L. 223 et s. du code des impositions sur les biens et services (CIBS)',
  discount_terms text NOT NULL DEFAULT 'Escompte pour paiement anticipé : néant.',
  late_payment_terms text NOT NULL DEFAULT 'Pénalités de retard : trois fois le taux d''intérêt légal. Indemnité forfaitaire pour frais de recouvrement : 40 € (clients professionnels uniquement).',
  operations_nature text NOT NULL DEFAULT 'Nature des opérations : livraison de biens.',
  footer_note text NOT NULL DEFAULT 'Garanties légales de conformité et des vices cachés : voir nos conditions générales de vente.',
  invoice_prefix text NOT NULL DEFAULT 'F',
  credit_note_prefix text NOT NULL DEFAULT 'A',
  number_padding integer NOT NULL DEFAULT 6 CHECK (number_padding BETWEEN 4 AND 10),
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO invoice_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS invoice_counter (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  last_value bigint NOT NULL DEFAULT 0
);
INSERT INTO invoice_counter (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seq bigint UNIQUE NOT NULL,
  number text UNIQUE NOT NULL,
  kind text NOT NULL CHECK (kind IN ('invoice', 'credit_note')),
  shopify_order_id text NOT NULL,
  shopify_order_name text,
  shopify_refund_id text,
  related_invoice_id uuid REFERENCES invoices(id),
  issued_at timestamptz NOT NULL DEFAULT now(),
  sale_date timestamptz,
  currency text NOT NULL DEFAULT 'EUR',
  seller jsonb NOT NULL,
  customer jsonb NOT NULL,
  lines jsonb NOT NULL,
  totals jsonb NOT NULL,
  payment jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- Jeton secret du lien de téléchargement envoyé à la cliente.
  access_token text NOT NULL DEFAULT replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  pdf_path text,
  email_to text,
  email_status text NOT NULL DEFAULT 'pending' CHECK (email_status IN ('pending', 'sent', 'skipped', 'error')),
  email_error text,
  emailed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS invoices_one_invoice_per_order ON invoices (shopify_order_id) WHERE kind = 'invoice';
CREATE UNIQUE INDEX IF NOT EXISTS invoices_one_credit_note_per_refund ON invoices (shopify_refund_id) WHERE kind = 'credit_note';
CREATE INDEX IF NOT EXISTS invoices_issued_at ON invoices (issued_at);

CREATE TABLE IF NOT EXISTS invoice_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic text NOT NULL,
  shopify_id text NOT NULL,
  payload jsonb NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'done', 'error', 'ignored')),
  error text,
  invoice_id uuid REFERENCES invoices(id),
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  UNIQUE (topic, shopify_id)
);

-- Un document émis est figé : seuls l'emplacement du PDF et le suivi de l'e-mail peuvent évoluer.
CREATE OR REPLACE FUNCTION invoices_prevent_changes() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Une facture ou un avoir émis ne peut pas être supprimé (%).', OLD.number;
  END IF;
  IF NEW.seq IS DISTINCT FROM OLD.seq
     OR NEW.number IS DISTINCT FROM OLD.number
     OR NEW.kind IS DISTINCT FROM OLD.kind
     OR NEW.shopify_order_id IS DISTINCT FROM OLD.shopify_order_id
     OR NEW.shopify_refund_id IS DISTINCT FROM OLD.shopify_refund_id
     OR NEW.related_invoice_id IS DISTINCT FROM OLD.related_invoice_id
     OR NEW.issued_at IS DISTINCT FROM OLD.issued_at
     OR NEW.sale_date IS DISTINCT FROM OLD.sale_date
     OR NEW.currency IS DISTINCT FROM OLD.currency
     OR NEW.seller IS DISTINCT FROM OLD.seller
     OR NEW.customer IS DISTINCT FROM OLD.customer
     OR NEW.lines IS DISTINCT FROM OLD.lines
     OR NEW.totals IS DISTINCT FROM OLD.totals
     OR NEW.payment IS DISTINCT FROM OLD.payment
     OR NEW.access_token IS DISTINCT FROM OLD.access_token THEN
    RAISE EXCEPTION 'Une facture ou un avoir émis ne peut pas être modifié (%). Émettez un avoir.', OLD.number;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS invoices_immutable ON invoices;
CREATE TRIGGER invoices_immutable
BEFORE UPDATE OR DELETE ON invoices
FOR EACH ROW EXECUTE FUNCTION invoices_prevent_changes();

-- Vérifie que les mentions obligatoires du vendeur sont renseignées.
CREATE OR REPLACE FUNCTION invoice_settings_missing() RETURNS text[]
LANGUAGE sql STABLE AS $$
  SELECT array_remove(ARRAY[
    CASE WHEN btrim(seller_legal_name) = '' THEN 'seller_legal_name' END,
    CASE WHEN btrim(address_line1) = '' THEN 'address_line1' END,
    CASE WHEN btrim(postal_code) = '' THEN 'postal_code' END,
    CASE WHEN btrim(city) = '' THEN 'city' END,
    CASE WHEN regexp_replace(siren, '\s', '', 'g') !~ '^[0-9]{9}$' THEN 'siren' END,
    CASE WHEN btrim(vat_mention) = '' THEN 'vat_mention' END
  ], NULL)
  FROM invoice_settings WHERE id = 1;
$$;

-- Émet une facture ou un avoir : numéro continu, copie figée du vendeur, idempotent.
CREATE OR REPLACE FUNCTION issue_invoice_document(
  p_kind text,
  p_shopify_order_id text,
  p_shopify_order_name text,
  p_shopify_refund_id text,
  p_sale_date timestamptz,
  p_currency text,
  p_customer jsonb,
  p_lines jsonb,
  p_totals jsonb,
  p_payment jsonb,
  p_email_to text
) RETURNS invoices
LANGUAGE plpgsql AS $$
DECLARE
  v_existing invoices;
  v_settings invoice_settings;
  v_missing text[];
  v_related uuid;
  v_seq bigint;
  v_number text;
  v_row invoices;
BEGIN
  IF p_kind NOT IN ('invoice', 'credit_note') THEN
    RAISE EXCEPTION 'Type de document inconnu : %', p_kind;
  END IF;

  -- Verrou unique : les émissions passent une par une, dans l'ordre.
  PERFORM 1 FROM invoice_counter WHERE id = 1 FOR UPDATE;

  IF p_kind = 'invoice' THEN
    SELECT * INTO v_existing FROM invoices WHERE kind = 'invoice' AND shopify_order_id = p_shopify_order_id;
  ELSE
    SELECT * INTO v_existing FROM invoices WHERE kind = 'credit_note' AND shopify_refund_id = p_shopify_refund_id;
  END IF;
  IF FOUND THEN
    RETURN v_existing;
  END IF;

  v_missing := invoice_settings_missing();
  IF array_length(v_missing, 1) > 0 THEN
    RAISE EXCEPTION 'settings_incomplete: %', array_to_string(v_missing, ', ') USING ERRCODE = 'P0001';
  END IF;

  IF p_kind = 'credit_note' THEN
    SELECT id INTO v_related FROM invoices WHERE kind = 'invoice' AND shopify_order_id = p_shopify_order_id;
    IF v_related IS NULL THEN
      RAISE EXCEPTION 'invoice_missing: aucune facture pour la commande %', p_shopify_order_id USING ERRCODE = 'P0001';
    END IF;
  END IF;

  SELECT * INTO v_settings FROM invoice_settings WHERE id = 1;
  UPDATE invoice_counter SET last_value = last_value + 1 WHERE id = 1 RETURNING last_value INTO v_seq;
  v_number := (CASE WHEN p_kind = 'invoice' THEN v_settings.invoice_prefix ELSE v_settings.credit_note_prefix END)
              || '-' || lpad(v_seq::text, v_settings.number_padding, '0');

  INSERT INTO invoices (
    seq, number, kind, shopify_order_id, shopify_order_name, shopify_refund_id, related_invoice_id,
    sale_date, currency, seller, customer, lines, totals, payment, email_to
  ) VALUES (
    v_seq, v_number, p_kind, p_shopify_order_id, p_shopify_order_name, p_shopify_refund_id, v_related,
    p_sale_date, coalesce(p_currency, 'EUR'),
    jsonb_build_object(
      'legal_name', v_settings.seller_legal_name,
      'trade_name', v_settings.trade_name,
      'address_line1', v_settings.address_line1,
      'address_line2', v_settings.address_line2,
      'postal_code', v_settings.postal_code,
      'city', v_settings.city,
      'country', v_settings.country,
      'siren', regexp_replace(v_settings.siren, '\s', '', 'g'),
      'registration', v_settings.registration,
      'email', v_settings.email,
      'phone', v_settings.phone,
      'vat_mention', v_settings.vat_mention,
      'discount_terms', v_settings.discount_terms,
      'late_payment_terms', v_settings.late_payment_terms,
      'operations_nature', v_settings.operations_nature,
      'footer_note', v_settings.footer_note
    ),
    p_customer, p_lines, p_totals, coalesce(p_payment, '{}'::jsonb), p_email_to
  ) RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

ALTER TABLE invoice_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_counter ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON FUNCTION issue_invoice_document(text, text, text, text, timestamptz, text, jsonb, jsonb, jsonb, jsonb, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION invoice_settings_missing() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION issue_invoice_document(text, text, text, text, timestamptz, text, jsonb, jsonb, jsonb, jsonb, text) TO service_role;
GRANT EXECUTE ON FUNCTION invoice_settings_missing() TO service_role;

-- Espace de stockage privé pour les PDF (archivage).
INSERT INTO storage.buckets (id, name, public)
VALUES ('invoices', 'invoices', false)
ON CONFLICT (id) DO NOTHING;
