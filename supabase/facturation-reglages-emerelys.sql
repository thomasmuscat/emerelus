-- Réglages de facturation d'Emerelys, prêts à appliquer.
-- NE PAS EXÉCUTER avant la mise en service de la facturation (voir docs/FACTURATION.md).
-- À lancer une seule fois, après la migration 20261216090000_create_invoicing.sql.
-- Il ne restera qu'à compléter le téléphone (phone) si tu veux qu'il figure sur les factures.

UPDATE invoice_settings SET
  seller_legal_name = 'Emy BAUDRAN',
  trade_name        = 'Emerelys',
  address_line1     = '15 rue Jean Giono',
  address_line2     = '',
  postal_code       = '13430',
  city              = 'Eyguières',
  country           = 'France',
  siren             = '943297689',
  registration      = 'Immatriculée au Registre national des entreprises (RNE)',
  email             = 'contact@emerelys.fr',
  updated_at        = now()
WHERE id = 1;
