# Facturation automatique Emerelys

Chaque commande payée sur Shopify produit une facture PDF conforme, numérotée sans trou,
archivée et envoyée à la cliente. Chaque remboursement produit un avoir lié à la facture
d'origine. Rien n'est émis tant que tes informations d'entreprise ne sont pas renseignées.

## Ce qui est en place

| Élément | Fichier |
| --- | --- |
| Tables, numérotation continue, documents non modifiables, stockage privé | `supabase/migrations/20261216090000_create_invoicing.sql` |
| Lecture des commandes et remboursements Shopify | `supabase/functions/_shared/invoice-model.ts` |
| Mise en page du PDF (A4) | `supabase/functions/_shared/invoice-pdf.ts` |
| Émission, archivage, e-mail | `supabase/functions/shopify-invoices/processor.ts` |
| Fonction serveur (webhooks, téléchargement, export) | `supabase/functions/shopify-invoices/index.ts` |
| Tests avec une commande fictive | `supabase/tests/invoicing_test.ts` |

Numéros : une seule séquence pour factures et avoirs, `F-000001`, `F-000002`, `A-000003`…
Un numéro n'est attribué que si le document est réellement enregistré.

## Mise en service (dans l'ordre)

1. **Appliquer la migration** sur le projet Supabase (`supabase db push`, ou coller le fichier SQL
   dans Supabase > SQL Editor).
2. **Déployer la fonction** `shopify-invoices` (`supabase functions deploy shopify-invoices`).
3. **Définir les secrets** dans Supabase > Edge Functions > Secrets :
   - `SHOPIFY_WEBHOOK_SECRET` : la clé affichée dans Shopify > Paramètres > Notifications > Webhooks ;
   - `INVOICE_ADMIN_KEY` : un mot de passe long (au moins 24 caractères), gardé pour toi ;
   - `RESEND_API_KEY` et `INVOICE_FROM_EMAIL` : seulement quand ton nom de domaine est vérifié chez Resend
     (sans eux, les factures sont produites et archivées, mais pas envoyées par e-mail).
4. **Créer deux webhooks dans Shopify** (Paramètres > Notifications > Webhooks, format JSON) vers
   `https://<projet>.supabase.co/functions/v1/shopify-invoices` :
   - « Paiement de commande » (`orders/paid`) ;
   - « Création de remboursement » (`refunds/create`).
5. **Après l'immatriculation**, remplir la ligne de la table `invoice_settings` (Supabase > Table Editor) :
   `seller_legal_name` (Prénom NOM, la mention EI est ajoutée seule), adresse, `siren` (9 chiffres),
   `registration` (ex. « Immatriculée au RNE »), e-mail, téléphone.
6. **Facturer les commandes en attente** reçues avant l'étape 5 :
   `POST …/shopify-invoices?action=process-pending` avec l'en-tête `x-admin-key: <INVOICE_ADMIN_KEY>`.
7. **Vérifier** : `GET …/shopify-invoices?action=status` (même en-tête) indique les réglages manquants,
   les événements en attente et le nombre de documents émis.

## Au quotidien

- **Remboursement ou annulation d'une commande payée** : rembourse dans Shopify, l'avoir est émis seul.
  Une facture n'est jamais modifiée ni supprimée.
- **Comptabilité** : `GET …/shopify-invoices?action=export&from=2027-01-01&to=2027-01-31` avec l'en-tête
  `x-admin-key` télécharge le journal du mois en CSV. Les PDF sont dans Supabase > Storage > `invoices`.
  Conserve une copie mensuelle hors de Supabase : les factures se gardent 10 ans.
- **Lien cliente** : chaque e-mail contient un lien personnel de téléchargement, valable sans limite de durée.

## Limites connues

- L'espace client est celui de Shopify : la facture n'y apparaît pas, la cliente la retrouve par l'e-mail et son lien.
- Les mentions « Pénalités de retard » et « Escompte » sont des textes par défaut modifiables dans `invoice_settings` ;
  fais-les valider par ton expert-comptable.
- La transmission des données de vente à l'administration (e-reporting, à partir du 1er septembre 2027)
  n'est pas incluse : elle passera par une plateforme agréée.
- Si tu changes de régime de TVA, la mise en page devra afficher le détail de la TVA : à adapter avant.

## Lancer les tests

```sh
DENO_NO_PACKAGE_JSON=1 OUTPUT_DIR=/tmp/factures deno test -A supabase/tests/invoicing_test.ts
```

Les PDF de la commande fictive (`F-000001.pdf`, `A-000002.pdf`) et le journal CSV sont écrits dans `OUTPUT_DIR`.
