// Logique de facturation, indépendante de Supabase et de Shopify pour pouvoir être testée.
// index.ts branche ces fonctions sur la base de données, le stockage et l'e-mail réels.
import { creditNoteFromRefund, DocumentDraft, invoiceFromOrder } from '../_shared/invoice-model.ts';
import { formatDate, formatMoney, renderInvoicePdf, StoredDocument } from '../_shared/invoice-pdf.ts';

export type InvoiceRow = StoredDocument & {
  id: string;
  seq: number;
  shopify_order_id: string;
  shopify_refund_id: string | null;
  related_invoice_id: string | null;
  access_token: string;
  pdf_path: string | null;
  email_to: string | null;
  email_status: string;
};

export type Deps = {
  // Appelle la fonction SQL issue_invoice_document (numérotation continue, idempotente).
  issue(draft: DocumentDraft): Promise<InvoiceRow>;
  findInvoiceForOrder(shopifyOrderId: string): Promise<InvoiceRow | null>;
  findById(id: string): Promise<InvoiceRow | null>;
  savePdf(path: string, bytes: Uint8Array): Promise<void>;
  loadPdf(path: string): Promise<Uint8Array | null>;
  markPdf(id: string, path: string): Promise<void>;
  markEmail(id: string, status: 'sent' | 'skipped' | 'error', error?: string): Promise<void>;
  // Envoi d'e-mail facultatif : null si aucun service d'e-mail n'est configuré.
  sendEmail: null | ((message: { to: string; subject: string; html: string; filename: string; pdf: Uint8Array }) => Promise<void>);
  downloadUrl(row: InvoiceRow): string;
};

export class SettingsIncompleteError extends Error {}
export class InvoiceMissingError extends Error {}

function classify(error: unknown): never {
  const message = error instanceof Error ? error.message : String(error);
  if (message.includes('settings_incomplete')) throw new SettingsIncompleteError(message);
  if (message.includes('invoice_missing')) throw new InvoiceMissingError(message);
  throw error instanceof Error ? error : new Error(message);
}

export function pdfPath(row: Pick<InvoiceRow, 'number' | 'issued_at'>): string {
  const year = new Date(row.issued_at).getUTCFullYear();
  return `${year}/${row.number}.pdf`;
}

export async function buildPdf(deps: Deps, row: InvoiceRow): Promise<Uint8Array> {
  let related: string | null = null;
  if (row.related_invoice_id) related = (await deps.findById(row.related_invoice_id))?.number ?? null;
  return renderInvoicePdf({ ...row, related_invoice_number: related });
}

// Crée le PDF, l'archive et l'envoie par e-mail. Sans effet si déjà fait.
export async function finalize(deps: Deps, row: InvoiceRow): Promise<InvoiceRow> {
  let bytes: Uint8Array | null = null;
  if (!row.pdf_path) {
    bytes = await buildPdf(deps, row);
    const path = pdfPath(row);
    await deps.savePdf(path, bytes);
    await deps.markPdf(row.id, path);
    row = { ...row, pdf_path: path };
  }
  if (row.email_status === 'pending') {
    if (!deps.sendEmail || !row.email_to) {
      await deps.markEmail(row.id, 'skipped', !deps.sendEmail ? 'Aucun service d’e-mail configuré' : 'Adresse e-mail inconnue');
      row = { ...row, email_status: 'skipped' };
    } else {
      bytes = bytes ?? (await deps.loadPdf(row.pdf_path!)) ?? (await buildPdf(deps, row));
      try {
        const isCredit = row.kind === 'credit_note';
        const label = isCredit ? 'Votre avoir' : 'Votre facture';
        const amount = formatMoney(row.totals.total_cents, row.currency);
        const url = deps.downloadUrl(row);
        const html = `<p>Bonjour,</p>
<p>${label} <strong>${row.number}</strong>${row.shopify_order_name ? ` pour la commande ${row.shopify_order_name}` : ''}, d’un montant de ${amount}, est jointe à ce message.</p>
<p>Vous pouvez aussi la télécharger à tout moment avec ce lien personnel : <a href="${url}">télécharger ${isCredit ? 'l’avoir' : 'la facture'}</a>.</p>
<p>Merci pour votre confiance,<br>${row.seller.trade_name || 'Emerelys'}</p>`;
        await deps.sendEmail({
          to: row.email_to,
          subject: `${label} ${row.number} — ${row.seller.trade_name || 'Emerelys'}`,
          html,
          filename: `${row.number}.pdf`,
          pdf: bytes,
        });
        await deps.markEmail(row.id, 'sent');
        row = { ...row, email_status: 'sent' };
      } catch (error) {
        await deps.markEmail(row.id, 'error', error instanceof Error ? error.message : String(error));
        row = { ...row, email_status: 'error' };
      }
    }
  }
  return row;
}

// deno-lint-ignore no-explicit-any
export async function handleOrderPaid(deps: Deps, order: any): Promise<InvoiceRow> {
  const draft = invoiceFromOrder(order);
  if (draft.totals.total_cents <= 0 && draft.lines.length === 0) throw new Error('Commande sans article : aucune facture');
  let row: InvoiceRow;
  try {
    row = await deps.issue(draft);
  } catch (error) {
    classify(error);
  }
  return finalize(deps, row!);
}

// deno-lint-ignore no-explicit-any
export async function handleRefund(deps: Deps, refund: any): Promise<InvoiceRow | null> {
  const draft = creditNoteFromRefund(refund);
  if (draft.totals.total_cents <= 0) return null; // remboursement nul (ex. annulation sans paiement) : pas d'avoir
  const original = await deps.findInvoiceForOrder(draft.shopify_order_id);
  if (!original) throw new InvoiceMissingError(`invoice_missing: aucune facture pour la commande ${draft.shopify_order_id}`);
  // Le client et la commande sont repris de la facture d'origine.
  draft.customer = original.customer;
  draft.shopify_order_name = original.shopify_order_name;
  draft.sale_date = original.sale_date;
  draft.email_to = original.email_to;
  let row: InvoiceRow;
  try {
    row = await deps.issue(draft);
  } catch (error) {
    classify(error);
  }
  return finalize(deps, row!);
}

export function exportCsv(rows: InvoiceRow[]): string {
  const header = ['Numéro', 'Type', 'Date d’émission', 'Date de vente', 'Commande', 'Client', 'E-mail', 'Livraison', 'Total TTC', 'Devise', 'Facture d’origine'];
  const escape = (value: string) => (/[";\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);
  const byId = new Map(rows.map((r) => [r.id, r.number]));
  const lines = rows.map((r) => {
    const sign = r.kind === 'credit_note' ? -1 : 1;
    return [
      r.number,
      r.kind === 'credit_note' ? 'Avoir' : 'Facture',
      formatDate(r.issued_at),
      formatDate(r.sale_date),
      r.shopify_order_name ?? r.shopify_order_id,
      r.customer?.name ?? '',
      r.customer?.email ?? '',
      (sign * r.totals.shipping_cents / 100).toFixed(2).replace('.', ','),
      (sign * r.totals.total_cents / 100).toFixed(2).replace('.', ','),
      r.currency,
      r.related_invoice_id ? byId.get(r.related_invoice_id) ?? '' : '',
    ].map((v) => escape(String(v))).join(';');
  });
  return '﻿' + [header.join(';'), ...lines].join('\n') + '\n';
}
