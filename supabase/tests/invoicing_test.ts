// Test de bout en bout de la facturation, sans réseau :
// - la vraie migration SQL est exécutée dans une base Postgres embarquée (PGlite) ;
// - une commande Shopify fictive et un remboursement passent par la vraie logique (processor.ts) ;
// - les PDF produits sont écrits dans OUTPUT_DIR pour être relus.
//
// Lancement : DENO_NO_PACKAGE_JSON=1 OUTPUT_DIR=/tmp/factures deno test -A supabase/tests/invoicing_test.ts
import { PGlite } from 'npm:@electric-sql/pglite@0.2.17';

// Petites assertions locales (pas de dépendance réseau).
function assert(condition: unknown, message = 'Assertion échouée'): asserts condition {
  if (!condition) throw new Error(message);
}
function assertEquals(actual: unknown, expected: unknown) {
  const a = JSON.stringify(actual), e = JSON.stringify(expected);
  if (a !== e) throw new Error(`Attendu ${e}, obtenu ${a}`);
}
// deno-lint-ignore no-explicit-any
async function assertRejects(fn: () => Promise<unknown>, type?: new (...args: any[]) => Error) {
  try {
    await fn();
  } catch (error) {
    if (type && !(error instanceof type)) throw new Error(`Erreur inattendue : ${error}`);
    return;
  }
  throw new Error('Une erreur était attendue');
}
import { Deps, exportCsv, handleOrderPaid, handleRefund, InvoiceRow, SettingsIncompleteError } from '../functions/shopify-invoices/processor.ts';
import type { DocumentDraft } from '../functions/_shared/invoice-model.ts';

const OUTPUT_DIR = Deno.env.get('OUTPUT_DIR') ?? '/tmp/factures-test';
const MIGRATION = new URL('../migrations/20261216090000_create_invoicing.sql', import.meta.url);

// ---------- données fictives (réalistes, au format des webhooks Shopify) ----------

const ORDER = {
  id: 5823190876301,
  name: '#1004',
  email: 'lea.martin@example.com',
  currency: 'EUR',
  created_at: '2026-12-14T10:12:30+01:00',
  processed_at: '2026-12-14T10:12:30+01:00',
  financial_status: 'paid',
  payment_gateway_names: ['shopify_payments'],
  discount_codes: [{ code: 'BIENVENUE10', amount: '6.80', type: 'percentage' }],
  subtotal_price: '61.20',
  total_price: '66.10',
  customer: { first_name: 'Léa', last_name: 'Martin', email: 'lea.martin@example.com' },
  billing_address: { first_name: 'Léa', last_name: 'Martin', name: 'Léa Martin', address1: '12 rue des Écoles', address2: 'Bâtiment B', zip: '69003', city: 'Lyon', country: 'France' },
  shipping_address: { first_name: 'Élise', last_name: 'Martin', name: 'Élise Martin', address1: '4 chemin du Moulin', zip: '74000', city: 'Annecy', country: 'France' },
  line_items: [
    {
      id: 1, title: 'Créoles nacre & améthyste', variant_title: 'Acier inoxydable doré à l’or fin', sku: 'EM-CR-012', quantity: 1, price: '48.00',
      total_discount: '0.00', discount_allocations: [{ amount: '4.80' }],
    },
    {
      id: 2, title: 'Bague perle d’eau douce (bien d’occasion, très bon état)', variant_title: 'Taille 54', sku: '', quantity: 1, price: '20.00',
      total_discount: '0.00', discount_allocations: [{ amount: '2.00' }],
    },
  ],
  shipping_lines: [{ title: 'Colissimo suivi', price: '4.90', discount_allocations: [] }],
};

const REFUND = {
  id: 9021334,
  order_id: 5823190876301,
  created_at: '2026-12-15T16:40:00+01:00',
  processed_at: '2026-12-15T16:40:00+01:00',
  note: 'Rétractation',
  refund_line_items: [{ line_item_id: 2, quantity: 1, subtotal: '18.00', line_item: { title: 'Bague perle d’eau douce (bien d’occasion, très bon état)', variant_title: 'Taille 54', price: '20.00' } }],
  order_adjustments: [],
  transactions: [{ kind: 'refund', status: 'success', amount: '18.00', gateway: 'shopify_payments' }],
};

// ---------- base de test ----------

async function freshDb(): Promise<PGlite> {
  const db = new PGlite();
  // Éléments fournis par Supabase en production.
  await db.exec(`
    CREATE ROLE service_role;
    CREATE SCHEMA storage;
    CREATE TABLE storage.buckets (id text PRIMARY KEY, name text, public boolean);
  `);
  await db.exec(await Deno.readTextFile(MIGRATION));
  return db;
}

async function fillSettings(db: PGlite) {
  // Identité FICTIVE, uniquement pour le test.
  await db.query(`UPDATE invoice_settings SET
    seller_legal_name = 'Camille EXEMPLE', address_line1 = '1 place Fictive', postal_code = '75001', city = 'Paris',
    siren = '000 000 000', registration = 'Immatriculée au RNE (exemple)', email = 'contact@exemple.fr', phone = '01 23 45 67 89'
    WHERE id = 1`);
}

function normalize(row: Record<string, unknown>): InvoiceRow {
  const out: Record<string, unknown> = { ...row };
  for (const key of ['issued_at', 'sale_date', 'created_at', 'emailed_at']) {
    if (out[key] instanceof Date) out[key] = (out[key] as Date).toISOString();
  }
  out.seq = Number(out.seq);
  return out as unknown as InvoiceRow;
}

type Sent = { to: string; subject: string; filename: string; size: number };

function makeDeps(db: PGlite, files: Map<string, Uint8Array>, sent: Sent[]): Deps {
  return {
    async issue(d: DocumentDraft) {
      const res = await db.query(
        `SELECT * FROM issue_invoice_document($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9::jsonb,$10::jsonb,$11)`,
        [d.kind, d.shopify_order_id, d.shopify_order_name, d.shopify_refund_id, d.sale_date, d.currency,
          JSON.stringify(d.customer), JSON.stringify(d.lines), JSON.stringify(d.totals), JSON.stringify(d.payment), d.email_to],
      );
      return normalize(res.rows[0] as Record<string, unknown>);
    },
    async findInvoiceForOrder(orderId) {
      const res = await db.query(`SELECT * FROM invoices WHERE kind = 'invoice' AND shopify_order_id = $1`, [orderId]);
      return res.rows[0] ? normalize(res.rows[0] as Record<string, unknown>) : null;
    },
    async findById(id) {
      const res = await db.query(`SELECT * FROM invoices WHERE id = $1`, [id]);
      return res.rows[0] ? normalize(res.rows[0] as Record<string, unknown>) : null;
    },
    async savePdf(path, bytes) {
      files.set(path, bytes);
    },
    async loadPdf(path) {
      return files.get(path) ?? null;
    },
    async markPdf(id, path) {
      await db.query(`UPDATE invoices SET pdf_path = $2 WHERE id = $1`, [id, path]);
    },
    async markEmail(id, status, error) {
      await db.query(`UPDATE invoices SET email_status = $2, email_error = $3, emailed_at = CASE WHEN $2 = 'sent' THEN now() END WHERE id = $1`, [id, status, error ?? null]);
    },
    sendEmail: async (m) => {
      sent.push({ to: m.to, subject: m.subject, filename: m.filename, size: m.pdf.length });
    },
    downloadUrl: (row) => `https://exemple.supabase.co/functions/v1/shopify-invoices?action=download&id=${row.id}&token=${row.access_token}`,
  };
}

// ---------- tests ----------

Deno.test('aucune facture tant que les réglages du vendeur sont incomplets, et aucun numéro consommé', async () => {
  const db = await freshDb();
  const deps = makeDeps(db, new Map(), []);
  await assertRejects(() => handleOrderPaid(deps, ORDER), SettingsIncompleteError);
  const counter = await db.query<{ last_value: number }>(`SELECT last_value FROM invoice_counter`);
  assertEquals(Number(counter.rows[0].last_value), 0);
});

Deno.test('commande payée → facture F-000001 avec PDF, e-mail et montants exacts ; remboursement → avoir A-000002', async () => {
  const db = await freshDb();
  await fillSettings(db);
  const files = new Map<string, Uint8Array>();
  const sent: Sent[] = [];
  const deps = makeDeps(db, files, sent);

  const invoice = await handleOrderPaid(deps, ORDER);
  assertEquals(invoice.number, 'F-000001');
  assertEquals(invoice.totals.items_cents, 6800);
  assertEquals(invoice.totals.discount_cents, 680);
  assertEquals(invoice.totals.shipping_cents, 490);
  assertEquals(invoice.totals.total_cents, 6610); // = total_price Shopify
  assertEquals(invoice.customer.shipping?.name, 'Élise Martin'); // adresse de livraison différente affichée
  assert(invoice.pdf_path && files.has(invoice.pdf_path));
  assertEquals(sent.length, 1);
  assertEquals(sent[0].to, 'lea.martin@example.com');

  // Le même webhook reçu une deuxième fois ne crée pas de nouvelle facture.
  const again = await handleOrderPaid(deps, ORDER);
  assertEquals(again.number, 'F-000001');
  assertEquals(sent.length, 1);

  const credit = await handleRefund(deps, REFUND);
  assert(credit);
  assertEquals(credit.number, 'A-000002');
  assertEquals(credit.kind, 'credit_note');
  assertEquals(credit.totals.total_cents, 1800);
  assertEquals(credit.related_invoice_id, invoice.id);
  assertEquals(sent.length, 2);

  await Deno.mkdir(OUTPUT_DIR, { recursive: true });
  await Deno.writeFile(`${OUTPUT_DIR}/${invoice.number}.pdf`, files.get(invoice.pdf_path!)!);
  await Deno.writeFile(`${OUTPUT_DIR}/${credit.number}.pdf`, files.get(credit.pdf_path!)!);
  const all = await db.query(`SELECT * FROM invoices ORDER BY seq`);
  await Deno.writeTextFile(`${OUTPUT_DIR}/journal.csv`, exportCsv(all.rows.map((r) => normalize(r as Record<string, unknown>))));
});

Deno.test('une facture émise ne peut être ni modifiée ni supprimée', async () => {
  const db = await freshDb();
  await fillSettings(db);
  const deps = makeDeps(db, new Map(), []);
  const invoice = await handleOrderPaid(deps, ORDER);
  await assertRejects(() => db.query(`UPDATE invoices SET totals = '{}'::jsonb WHERE id = $1`, [invoice.id]));
  await assertRejects(() => db.query(`DELETE FROM invoices WHERE id = $1`, [invoice.id]));
  // Le suivi de l'e-mail reste modifiable.
  await db.query(`UPDATE invoices SET email_status = 'sent' WHERE id = $1`, [invoice.id]);
});

Deno.test('numérotation continue sur 40 commandes, même reçues en rafale', async () => {
  const db = await freshDb();
  await fillSettings(db);
  const deps = makeDeps(db, new Map(), []);
  deps.sendEmail = null;
  const orders = Array.from({ length: 40 }, (_, i) => ({ ...ORDER, id: 7000000 + i, name: `#${2000 + i}` }));
  await Promise.all(orders.map((o) => handleOrderPaid(deps, o)));
  // Un doublon au milieu ne doit pas créer de trou.
  await handleOrderPaid(deps, orders[10]);
  const res = await db.query<{ seq: number }>(`SELECT seq FROM invoices ORDER BY seq`);
  const seqs = res.rows.map((r) => Number(r.seq));
  assertEquals(seqs, Array.from({ length: 40 }, (_, i) => i + 1));
});

Deno.test('remboursement sans facture d’origine : refusé, rien n’est émis', async () => {
  const db = await freshDb();
  await fillSettings(db);
  const deps = makeDeps(db, new Map(), []);
  await assertRejects(() => handleRefund(deps, REFUND));
  const count = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM invoices`);
  assertEquals(count.rows[0].n, 0);
});
