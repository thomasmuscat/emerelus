// Génère le PDF d'une facture ou d'un avoir à partir du document enregistré
// (table `invoices`). Format A4, polices standard du PDF (accents français pris en charge).
import { PDFDocument, PDFFont, PDFPage, rgb, StandardFonts } from 'npm:pdf-lib@1.17.1';
import type { Customer, DocLine, Payment, Totals } from './invoice-model.ts';

export type Seller = {
  legal_name: string;
  trade_name: string;
  address_line1: string;
  address_line2: string;
  postal_code: string;
  city: string;
  country: string;
  siren: string;
  registration: string;
  email: string;
  phone: string;
  vat_mention: string;
  discount_terms: string;
  late_payment_terms: string;
  operations_nature: string;
  footer_note: string;
};

export type StoredDocument = {
  number: string;
  kind: 'invoice' | 'credit_note';
  issued_at: string;
  sale_date: string | null;
  currency: string;
  shopify_order_name: string | null;
  related_invoice_number?: string | null;
  seller: Seller;
  customer: Customer;
  lines: DocLine[];
  totals: Totals;
  payment: Payment;
};

const INK = rgb(0.12, 0.15, 0.13);
const MUTED = rgb(0.36, 0.4, 0.37);
const GOLD = rgb(0.64, 0.53, 0.31);
const RULE = rgb(0.82, 0.84, 0.8);
const TINT = rgb(0.95, 0.95, 0.92);

// Les polices standard du PDF ne connaissent que le jeu WinAnsi : on remplace les autres caractères.
export function pdfSafe(text: string): string {
  return text
    .normalize('NFC')
    .replace(/[    ]/g, ' ')
    .replace(/[‐-‒−]/g, '-')
    .replace(/[^ -~ -ÿŒœŠšŸŽžƒˆ˜–—‘’‚“”„†‡•…‰‹›€™]/g, '');
}

export function formatMoney(cents: number, currency = 'EUR'): string {
  const negative = cents < 0;
  const abs = Math.abs(Math.round(cents));
  const units = Math.floor(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const decimals = (abs % 100).toString().padStart(2, '0');
  const symbol = currency === 'EUR' ? '€' : currency;
  return `${negative ? '-' : ''}${units},${decimals} ${symbol}`;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  // Date affichée à l'heure de Paris.
  const parts = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', year: 'numeric' }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('day')}/${get('month')}/${get('year')}`;
}

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = pdfSafe(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      // Mot plus long que la colonne : on le coupe.
      let rest = word;
      while (font.widthOfTextAtSize(rest, size) > maxWidth && rest.length > 1) {
        let cut = rest.length - 1;
        while (cut > 1 && font.widthOfTextAtSize(rest.slice(0, cut), size) > maxWidth) cut--;
        lines.push(rest.slice(0, cut));
        rest = rest.slice(cut);
      }
      current = rest;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

type Ctx = {
  pdf: PDFDocument;
  page: PDFPage;
  regular: PDFFont;
  bold: PDFFont;
  y: number;
  pages: PDFPage[];
};

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 48;
const CONTENT_W = PAGE_W - MARGIN * 2;
const BOTTOM = 110; // place réservée au pied de page

function text(ctx: Ctx, value: string, x: number, y: number, size = 9, font?: PDFFont, color = INK) {
  ctx.page.drawText(pdfSafe(value), { x, y, size, font: font ?? ctx.regular, color });
}

function rightText(ctx: Ctx, value: string, xRight: number, y: number, size = 9, font?: PDFFont, color = INK) {
  const f = font ?? ctx.regular;
  const safe = pdfSafe(value);
  ctx.page.drawText(safe, { x: xRight - f.widthOfTextAtSize(safe, size), y, size, font: f, color });
}

function newPage(ctx: Ctx) {
  ctx.page = ctx.pdf.addPage([PAGE_W, PAGE_H]);
  ctx.pages.push(ctx.page);
  ctx.y = PAGE_H - MARGIN;
}

// Colonnes du tableau des lignes.
const COL = {
  desc: MARGIN + 8,
  descW: 250,
  qty: MARGIN + 330,
  unit: MARGIN + 395,
  discount: MARGIN + 450,
  total: PAGE_W - MARGIN - 8,
};

function tableHeader(ctx: Ctx) {
  ctx.page.drawRectangle({ x: MARGIN, y: ctx.y - 18, width: CONTENT_W, height: 20, color: TINT });
  const y = ctx.y - 12;
  text(ctx, 'Désignation', COL.desc, y, 8, ctx.bold, MUTED);
  rightText(ctx, 'Qté', COL.qty, y, 8, ctx.bold, MUTED);
  rightText(ctx, 'Prix unitaire', COL.unit, y, 8, ctx.bold, MUTED);
  rightText(ctx, 'Remise', COL.discount, y, 8, ctx.bold, MUTED);
  rightText(ctx, 'Total', COL.total, y, 8, ctx.bold, MUTED);
  ctx.y -= 22;
}

export async function renderInvoicePdf(doc: StoredDocument): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const isCredit = doc.kind === 'credit_note';
  const title = isCredit ? 'AVOIR' : 'FACTURE';
  pdf.setTitle(`${title} ${doc.number}`);
  pdf.setAuthor(pdfSafe(`${doc.seller.legal_name} EI`));
  pdf.setCreator('Emerelys');
  pdf.setLanguage('fr-FR');

  const ctx: Ctx = { pdf, page: pdf.addPage([PAGE_W, PAGE_H]), regular, bold, y: PAGE_H - MARGIN, pages: [] };
  ctx.pages.push(ctx.page);
  const cur = doc.currency || 'EUR';
  const s = doc.seller;

  // --- En-tête : vendeur à gauche, titre du document à droite ---
  let y = ctx.y;
  text(ctx, s.trade_name || 'Emerelys', MARGIN, y - 4, 20, bold, GOLD);
  y -= 26;
  const sellerLines = [
    `${s.legal_name} — EI (entrepreneur individuel)`,
    s.address_line1,
    s.address_line2,
    [s.postal_code, s.city].filter(Boolean).join(' '),
    s.country,
    `SIREN ${s.siren.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3')}${s.registration ? ` · ${s.registration}` : ''}`,
    [s.email, s.phone].filter(Boolean).join(' · '),
  ].filter((line) => line && line.trim());
  for (const line of sellerLines) {
    text(ctx, line, MARGIN, y, 8.5, line === sellerLines[0] ? bold : regular, line === sellerLines[0] ? INK : MUTED);
    y -= 11.5;
  }

  let ry = ctx.y;
  rightText(ctx, title, PAGE_W - MARGIN, ry - 4, 20, bold, INK);
  ry -= 26;
  const meta: Array<[string, string]> = [
    [isCredit ? 'N° d’avoir' : 'N° de facture', doc.number],
    ['Date d’émission', formatDate(doc.issued_at)],
    ['Date de la vente', formatDate(doc.sale_date)],
  ];
  if (doc.shopify_order_name) meta.push(['Commande', doc.shopify_order_name]);
  if (isCredit && doc.related_invoice_number) meta.push(['Facture d’origine', doc.related_invoice_number]);
  for (const [label, value] of meta) {
    if (!value) continue;
    rightText(ctx, value, PAGE_W - MARGIN, ry, 9, bold);
    rightText(ctx, `${label} :`, PAGE_W - MARGIN - 96, ry, 8.5, regular, MUTED);
    ry -= 13;
  }

  ctx.y = Math.min(y, ry) - 16;

  // --- Client : facturation et, si différente, livraison ---
  const blockTop = ctx.y;
  const colW = (CONTENT_W - 16) / 2;
  const drawAddressBlock = (label: string, x: number, lines: string[]) => {
    let by = blockTop;
    text(ctx, label, x, by, 8, bold, GOLD);
    by -= 13;
    for (const line of lines) {
      for (const part of wrap(line, regular, 9, colW)) {
        text(ctx, part, x, by, 9, line === lines[0] ? bold : regular);
        by -= 11.5;
      }
    }
    return by;
  };
  const c = doc.customer;
  const billingLines = [c.billing?.name || c.name, c.billing?.company ?? '', ...(c.billing?.lines ?? []), c.email ?? ''].filter(Boolean) as string[];
  let endY = drawAddressBlock(isCredit ? 'CLIENT' : 'FACTURÉ À', MARGIN, billingLines);
  if (c.shipping) {
    const shipLines = [c.shipping.name, c.shipping.company ?? '', ...c.shipping.lines].filter(Boolean) as string[];
    endY = Math.min(endY, drawAddressBlock('ADRESSE DE LIVRAISON', MARGIN + colW + 16, shipLines));
  }
  ctx.y = endY - 14;

  // --- Lignes ---
  tableHeader(ctx);
  const sign = isCredit ? -1 : 1;
  for (const line of doc.lines) {
    const descLines = wrap(line.description, bold, 9, COL.descW);
    const detailLines = line.detail ? wrap(line.detail, regular, 8, COL.descW) : [];
    const rowH = 10 + descLines.length * 11.5 + detailLines.length * 10.5 + 2;
    if (ctx.y - rowH < BOTTOM) {
      newPage(ctx);
      tableHeader(ctx);
    }
    const baseline = ctx.y - 10;
    let ly = baseline;
    for (const part of descLines) {
      text(ctx, part, COL.desc, ly, 9, bold);
      ly -= 11.5;
    }
    for (const part of detailLines) {
      text(ctx, part, COL.desc, ly, 8, regular, MUTED);
      ly -= 10.5;
    }
    rightText(ctx, String(line.quantity), COL.qty, baseline, 9);
    rightText(ctx, line.unit_cents ? formatMoney(line.unit_cents, cur) : '', COL.unit, baseline, 9);
    rightText(ctx, line.discount_cents ? formatMoney(-line.discount_cents, cur) : '', COL.discount, baseline, 9, regular, MUTED);
    rightText(ctx, formatMoney(sign * line.total_cents, cur), COL.total, baseline, 9, bold);
    ctx.y -= rowH;
    ctx.page.drawLine({ start: { x: MARGIN, y: ctx.y }, end: { x: PAGE_W - MARGIN, y: ctx.y }, thickness: 0.5, color: RULE });
    ctx.y -= 6;
  }

  // --- Totaux ---
  const t = doc.totals;
  const totalRows: Array<[string, number, boolean]> = [];
  totalRows.push(['Total articles', sign * (t.items_cents), false]);
  if (t.discount_cents) totalRows.push(['Réductions', -sign * t.discount_cents, false]);
  totalRows.push([isCredit ? 'Livraison remboursée' : 'Frais de livraison', sign * t.shipping_cents, false]);
  if (t.adjustment_cents) totalRows.push(['Ajustement du remboursement', sign * t.adjustment_cents, false]);
  totalRows.push(['Total HT', sign * t.total_cents, false]);
  totalRows.push(['TVA', 0, false]);
  totalRows.push([isCredit ? 'Total de l’avoir TTC' : 'Total TTC', sign * t.total_cents, true]);

  const needed = totalRows.length * 15 + 70;
  if (ctx.y - needed < BOTTOM) newPage(ctx);
  ctx.y -= 8;
  const labelX = PAGE_W - MARGIN - 210;
  for (const [label, amount, strong] of totalRows) {
    if (strong) {
      ctx.page.drawRectangle({ x: labelX - 8, y: ctx.y - 6, width: PAGE_W - MARGIN - labelX + 8, height: 20, color: TINT });
    }
    text(ctx, label, labelX, ctx.y, strong ? 10 : 9, strong ? bold : regular, strong ? INK : MUTED);
    const value = label === 'TVA' ? 'non applicable' : formatMoney(amount, cur);
    rightText(ctx, value, COL.total, ctx.y, strong ? 10.5 : 9, strong ? bold : regular);
    ctx.y -= strong ? 22 : 15;
  }

  // --- Paiement ---
  const methods = doc.payment.methods.filter(Boolean).join(', ');
  const paidLine = isCredit
    ? `Remboursé le ${formatDate(doc.payment.paid_at) || formatDate(doc.issued_at)}${methods ? ` sur ${methods}` : ''} : ${formatMoney(t.paid_cents, cur)}.`
    : `Facture acquittée : payée le ${formatDate(doc.payment.paid_at) || formatDate(doc.sale_date)}${methods ? ` par ${methods}` : ''}. Reste dû : ${formatMoney(t.total_cents - t.paid_cents, cur)}.`;
  ctx.y -= 6;
  for (const part of wrap(paidLine, bold, 9, CONTENT_W)) {
    text(ctx, part, MARGIN, ctx.y, 9, bold);
    ctx.y -= 12;
  }
  if (doc.payment.discount_codes.length) {
    text(ctx, `Code(s) de réduction : ${doc.payment.discount_codes.join(', ')}`, MARGIN, ctx.y, 8.5, regular, MUTED);
    ctx.y -= 12;
  }

  // --- Pied de page (mentions) sur chaque page ---
  const footerLines = [
    s.vat_mention,
    s.operations_nature,
    isCredit ? '' : s.discount_terms,
    isCredit ? '' : s.late_payment_terms,
    s.footer_note,
  ].filter((line) => line && line.trim());
  const total = ctx.pages.length;
  ctx.pages.forEach((page, index) => {
    ctx.page = page;
    const wrapped = footerLines.flatMap((line, i) => wrap(line, i === 0 ? bold : regular, 7.5, CONTENT_W).map((part) => ({ part, strong: i === 0 })));
    let fy = 34 + wrapped.length * 9.5;
    page.drawLine({ start: { x: MARGIN, y: fy + 8 }, end: { x: PAGE_W - MARGIN, y: fy + 8 }, thickness: 0.5, color: RULE });
    for (const { part, strong } of wrapped) {
      text(ctx, part, MARGIN, fy, 7.5, strong ? bold : regular, strong ? INK : MUTED);
      fy -= 9.5;
    }
    rightText(ctx, `${title} ${doc.number} · page ${index + 1}/${total}`, PAGE_W - MARGIN, 22, 7.5, regular, MUTED);
    text(ctx, `${s.legal_name} EI · SIREN ${s.siren.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3')}`, MARGIN, 22, 7.5, regular, MUTED);
  });

  return await pdf.save();
}
