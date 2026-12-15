// Fonction serveur de facturation automatique.
//
// Reçoit les webhooks Shopify (signés) :
//   - orders/paid     → émet la facture, archive le PDF, l'envoie par e-mail
//   - refunds/create  → émet l'avoir lié à la facture d'origine
// Et propose :
//   - GET  ?action=download&id=…&token=…        lien personnel de téléchargement (cliente)
//   - GET  ?action=export&from=AAAA-MM-JJ&to=…  journal des factures en CSV (en-tête x-admin-key)
//   - GET  ?action=status                        réglages manquants, événements en attente (x-admin-key)
//   - POST ?action=process-pending               traite les commandes en attente (x-admin-key)
//
// Secrets à définir dans Supabase (Edge Functions > Secrets) :
//   SHOPIFY_WEBHOOK_SECRET  clé de signature affichée dans Shopify > Paramètres > Notifications > Webhooks
//   INVOICE_ADMIN_KEY       mot de passe long et aléatoire pour l'export et le retraitement
//   RESEND_API_KEY          (facultatif) clé du service d'e-mail Resend
//   INVOICE_FROM_EMAIL      (facultatif) expéditeur, ex. « Emerelys <factures@ton-domaine.fr> »
import { createClient } from 'npm:@supabase/supabase-js@2';
import type { DocumentDraft } from '../_shared/invoice-model.ts';
import { buildPdf, Deps, exportCsv, handleOrderPaid, handleRefund, InvoiceMissingError, InvoiceRow, SettingsIncompleteError } from './processor.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const WEBHOOK_SECRET = Deno.env.get('SHOPIFY_WEBHOOK_SECRET') ?? '';
const ADMIN_KEY = Deno.env.get('INVOICE_ADMIN_KEY') ?? '';
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY') ?? '';
const FROM_EMAIL = Deno.env.get('INVOICE_FROM_EMAIL') ?? '';
const BUCKET = 'invoices';
const FUNCTION_URL = `${SUPABASE_URL}/functions/v1/shopify-invoices`;

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function verifyShopifyHmac(rawBody: Uint8Array, header: string | null): Promise<boolean> {
  if (!WEBHOOK_SECRET || !header) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(WEBHOOK_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', key, rawBody as BufferSource));
  const expected = btoa(String.fromCharCode(...signature));
  return safeEqual(expected, header.trim());
}

function isAdmin(req: Request): boolean {
  return ADMIN_KEY.length >= 24 && safeEqual(req.headers.get('x-admin-key') ?? '', ADMIN_KEY);
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

const deps: Deps = {
  async issue(draft: DocumentDraft) {
    const { data, error } = await supabase.rpc('issue_invoice_document', {
      p_kind: draft.kind,
      p_shopify_order_id: draft.shopify_order_id,
      p_shopify_order_name: draft.shopify_order_name,
      p_shopify_refund_id: draft.shopify_refund_id,
      p_sale_date: draft.sale_date,
      p_currency: draft.currency,
      p_customer: draft.customer,
      p_lines: draft.lines,
      p_totals: draft.totals,
      p_payment: draft.payment,
      p_email_to: draft.email_to,
    });
    if (error) throw new Error(error.message);
    return data as InvoiceRow;
  },
  async findInvoiceForOrder(orderId) {
    const { data, error } = await supabase.from('invoices').select('*').eq('kind', 'invoice').eq('shopify_order_id', orderId).maybeSingle();
    if (error) throw new Error(error.message);
    return (data as InvoiceRow) ?? null;
  },
  async findById(id) {
    const { data, error } = await supabase.from('invoices').select('*').eq('id', id).maybeSingle();
    if (error) throw new Error(error.message);
    return (data as InvoiceRow) ?? null;
  },
  async savePdf(path, bytes) {
    const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType: 'application/pdf', upsert: false });
    if (error && !/exists|duplicate/i.test(error.message)) throw new Error(error.message);
  },
  async loadPdf(path) {
    const { data, error } = await supabase.storage.from(BUCKET).download(path);
    if (error || !data) return null;
    return new Uint8Array(await data.arrayBuffer());
  },
  async markPdf(id, path) {
    const { error } = await supabase.from('invoices').update({ pdf_path: path }).eq('id', id);
    if (error) throw new Error(error.message);
  },
  async markEmail(id, status, message) {
    const patch: Record<string, unknown> = { email_status: status, email_error: message ?? null };
    if (status === 'sent') patch.emailed_at = new Date().toISOString();
    const { error } = await supabase.from('invoices').update(patch).eq('id', id);
    if (error) throw new Error(error.message);
  },
  sendEmail: RESEND_API_KEY && FROM_EMAIL
    ? async ({ to, subject, html, filename, pdf }) => {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: FROM_EMAIL, to: [to], subject, html, attachments: [{ filename, content: bytesToBase64(pdf) }] }),
      });
      if (!response.ok) throw new Error(`Envoi refusé (${response.status}) : ${(await response.text()).slice(0, 300)}`);
    }
    : null,
  downloadUrl(row) {
    return `${FUNCTION_URL}?action=download&id=${row.id}&token=${row.access_token}`;
  },
};

type EventRow = { id: string; topic: string; shopify_id: string; payload: unknown; status: string };

async function processEvent(event: EventRow): Promise<{ status: string; detail?: string; number?: string }> {
  try {
    const row = event.topic === 'orders/paid'
      ? await handleOrderPaid(deps, event.payload)
      : await handleRefund(deps, event.payload);
    if (!row) {
      await supabase.from('invoice_events').update({ status: 'ignored', processed_at: new Date().toISOString(), error: 'Montant nul' }).eq('id', event.id);
      return { status: 'ignored' };
    }
    await supabase.from('invoice_events').update({ status: 'done', invoice_id: row.id, error: null, processed_at: new Date().toISOString() }).eq('id', event.id);
    return { status: 'done', number: row.number };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    // Réglages incomplets : on garde la commande en attente, elle sera facturée plus tard.
    const status = error instanceof SettingsIncompleteError ? 'pending' : 'error';
    await supabase.from('invoice_events').update({ status, error: detail }).eq('id', event.id);
    if (!(error instanceof SettingsIncompleteError) && !(error instanceof InvoiceMissingError)) console.error(detail);
    return { status, detail };
  }
}

async function handleWebhook(req: Request): Promise<Response> {
  const raw = new Uint8Array(await req.arrayBuffer());
  if (!(await verifyShopifyHmac(raw, req.headers.get('x-shopify-hmac-sha256')))) {
    return json({ error: 'Signature Shopify invalide' }, 401);
  }
  const topic = req.headers.get('x-shopify-topic') ?? '';
  if (topic !== 'orders/paid' && topic !== 'refunds/create') return json({ ok: true, ignored: topic });
  // deno-lint-ignore no-explicit-any
  const payload: any = JSON.parse(new TextDecoder().decode(raw));
  const shopifyId = String(payload?.id ?? '');
  if (!shopifyId) return json({ error: 'Identifiant manquant' }, 400);

  // Journalise l'événement (Shopify peut renvoyer le même webhook plusieurs fois).
  const { data: inserted, error } = await supabase
    .from('invoice_events')
    .upsert({ topic, shopify_id: shopifyId, payload }, { onConflict: 'topic,shopify_id', ignoreDuplicates: true })
    .select('*');
  if (error) return json({ error: error.message }, 500);
  let event = (inserted as EventRow[] | null)?.[0];
  if (!event) {
    const { data } = await supabase.from('invoice_events').select('*').eq('topic', topic).eq('shopify_id', shopifyId).single();
    event = data as EventRow;
    if (event.status === 'done' || event.status === 'ignored') return json({ ok: true, duplicate: true });
  }
  const result = await processEvent(event);
  // Toujours 200 pour une commande en attente ou en erreur métier : l'événement est conservé
  // et sera retraité via ?action=process-pending. Shopify n'a pas besoin de renvoyer le webhook.
  return json({ ok: true, ...result });
}

async function handleDownload(url: URL): Promise<Response> {
  const id = url.searchParams.get('id') ?? '';
  const token = url.searchParams.get('token') ?? '';
  if (!/^[0-9a-f-]{36}$/i.test(id) || token.length < 32) return new Response('Lien invalide', { status: 404 });
  const row = await deps.findById(id);
  if (!row || !safeEqual(row.access_token, token)) return new Response('Lien invalide', { status: 404 });
  const bytes = (row.pdf_path ? await deps.loadPdf(row.pdf_path) : null) ?? (await buildPdf(deps, row));
  return new Response(bytes as unknown as BodyInit, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${row.number}.pdf"`,
      'Cache-Control': 'private, no-store',
    },
  });
}

async function handleExport(url: URL): Promise<Response> {
  const from = url.searchParams.get('from') ?? '1970-01-01';
  const to = url.searchParams.get('to') ?? '2999-12-31';
  const { data, error } = await supabase
    .from('invoices')
    .select('*')
    .gte('issued_at', `${from}T00:00:00Z`)
    .lte('issued_at', `${to}T23:59:59Z`)
    .order('seq', { ascending: true });
  if (error) return json({ error: error.message }, 500);
  return new Response(exportCsv(data as InvoiceRow[]), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="journal-factures-${from}-${to}.csv"` },
  });
}

async function handleProcessPending(): Promise<Response> {
  const { data, error } = await supabase.from('invoice_events').select('*').in('status', ['pending', 'error']).order('received_at', { ascending: true }).limit(100);
  if (error) return json({ error: error.message }, 500);
  const results = [];
  // Les commandes payées passent avant les remboursements, dans l'ordre de réception.
  const events = (data as EventRow[]).sort((a, b) => (a.topic === b.topic ? 0 : a.topic === 'orders/paid' ? -1 : 1));
  for (const event of events) results.push({ topic: event.topic, shopify_id: event.shopify_id, ...(await processEvent(event)) });
  return json({ processed: results.length, results });
}

async function handleStatus(): Promise<Response> {
  const { data: missing } = await supabase.rpc('invoice_settings_missing');
  const { count: pending } = await supabase.from('invoice_events').select('id', { count: 'exact', head: true }).in('status', ['pending', 'error']);
  const { count: issued } = await supabase.from('invoices').select('id', { count: 'exact', head: true });
  return json({ settings_missing: missing ?? [], events_waiting: pending ?? 0, documents_issued: issued ?? 0, email_configured: Boolean(deps.sendEmail) });
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const action = url.searchParams.get('action');
  try {
    if (req.method === 'GET' && action === 'download') return await handleDownload(url);
    if (action === 'export' || action === 'process-pending' || action === 'status') {
      if (!isAdmin(req)) return json({ error: 'Accès refusé' }, 401);
      if (req.method === 'GET' && action === 'export') return await handleExport(url);
      if (req.method === 'GET' && action === 'status') return await handleStatus();
      if (req.method === 'POST' && action === 'process-pending') return await handleProcessPending();
    }
    if (req.method === 'POST' && req.headers.has('x-shopify-topic')) return await handleWebhook(req);
    return json({ error: 'Requête non prise en charge' }, 404);
  } catch (error) {
    console.error(error);
    return json({ error: 'Erreur interne' }, 500);
  }
});
