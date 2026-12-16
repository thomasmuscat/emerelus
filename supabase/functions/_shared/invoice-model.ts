// Transforme les données envoyées par Shopify (webhooks « commande payée » et
// « remboursement créé ») en contenu de facture ou d'avoir.
// Tous les montants sont calculés en centimes (entiers) pour éviter les erreurs d'arrondi.

export type Address = {
  name: string;
  company?: string;
  lines: string[]; // rue, complément, code postal + ville, pays
};

export type Customer = {
  name: string;
  email: string | null;
  billing: Address | null;
  shipping: Address | null; // seulement si différente de l'adresse de facturation
};

export type DocLine = {
  description: string;
  detail?: string; // variante, référence…
  quantity: number;
  unit_cents: number; // prix unitaire affiché (TTC = HT en franchise de TVA)
  discount_cents: number; // réduction appliquée à la ligne (positive)
  total_cents: number; // quantité × prix unitaire − réduction
};

export type Totals = {
  items_cents: number; // somme des lignes articles avant réductions
  discount_cents: number; // total des réductions (positif)
  shipping_cents: number; // frais de livraison nets de réduction
  adjustment_cents: number; // ajustement (avoirs uniquement)
  total_cents: number; // montant total TTC (= HT en franchise)
  paid_cents: number; // montant payé (facture) ou remboursé (avoir)
};

export type Payment = {
  paid_at: string | null;
  methods: string[];
  discount_codes: string[];
};

export type DocumentDraft = {
  kind: 'invoice' | 'credit_note';
  shopify_order_id: string;
  shopify_order_name: string | null;
  shopify_refund_id: string | null;
  sale_date: string | null;
  currency: string;
  customer: Customer;
  lines: DocLine[];
  totals: Totals;
  payment: Payment;
  email_to: string | null;
};

// ---------- utilitaires ----------

export function toCents(value: unknown): number {
  if (value === null || value === undefined || value === '') return 0;
  const n = typeof value === 'number' ? value : Number(String(value).replace(',', '.'));
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100);
}

function str(value: unknown): string {
  return typeof value === 'string' ? value.trim() : value === null || value === undefined ? '' : String(value).trim();
}

const GATEWAY_LABELS: Record<string, string> = {
  shopify_payments: 'carte bancaire (Shopify Payments)',
  paypal: 'PayPal',
  manual: 'paiement manuel',
  gift_card: 'carte cadeau',
  'bogus': 'paiement de test',
};

export function gatewayLabel(gateway: string): string {
  const key = gateway.toLowerCase();
  return GATEWAY_LABELS[key] ?? gateway.replace(/_/g, ' ');
}

// deno-lint-ignore no-explicit-any
function toAddress(raw: any): Address | null {
  if (!raw || typeof raw !== 'object') return null;
  const name = str(raw.name) || [str(raw.first_name), str(raw.last_name)].filter(Boolean).join(' ');
  const cityLine = [str(raw.zip), str(raw.city)].filter(Boolean).join(' ');
  const lines = [str(raw.address1), str(raw.address2), cityLine, str(raw.country)].filter(Boolean);
  if (!name && lines.length === 0) return null;
  return { name, company: str(raw.company) || undefined, lines };
}

function sameAddress(a: Address | null, b: Address | null): boolean {
  if (!a || !b) return false;
  return a.name.toLowerCase() === b.name.toLowerCase() && a.lines.join('|').toLowerCase() === b.lines.join('|').toLowerCase();
}

// deno-lint-ignore no-explicit-any
function sumAllocations(allocations: any): number {
  if (!Array.isArray(allocations)) return 0;
  return allocations.reduce((sum, allocation) => sum + toCents(allocation?.amount ?? allocation?.amount_set?.shop_money?.amount), 0);
}

// deno-lint-ignore no-explicit-any
export function customerFromOrder(order: any): Customer {
  const billing = toAddress(order.billing_address);
  const shippingRaw = toAddress(order.shipping_address);
  const fallbackName = [str(order.customer?.first_name), str(order.customer?.last_name)].filter(Boolean).join(' ');
  const name = billing?.name || shippingRaw?.name || fallbackName || 'Client';
  const email = str(order.email) || str(order.contact_email) || str(order.customer?.email) || null;
  return {
    name,
    email,
    billing: billing ?? shippingRaw,
    shipping: billing && shippingRaw && !sameAddress(billing, shippingRaw) ? shippingRaw : null,
  };
}

// ---------- facture (webhook orders/paid) ----------

// deno-lint-ignore no-explicit-any
export function invoiceFromOrder(order: any): DocumentDraft {
  if (!order || order.id === undefined) throw new Error('Commande Shopify invalide : identifiant manquant');

  // deno-lint-ignore no-explicit-any
  const lines: DocLine[] = (Array.isArray(order.line_items) ? order.line_items : []).map((item: any) => {
    const quantity = Number(item.quantity) || 0;
    const unit = toCents(item.price);
    // Réductions attribuées à la ligne (codes promo, remises automatiques).
    const allocated = sumAllocations(item.discount_allocations);
    const discount = allocated > 0 ? allocated : toCents(item.total_discount);
    const detail = [str(item.variant_title) && str(item.variant_title) !== 'Default Title' ? str(item.variant_title) : '', str(item.sku) ? `Réf. ${str(item.sku)}` : '']
      .filter(Boolean)
      .join(' · ');
    return {
      description: str(item.title) || str(item.name) || 'Article',
      detail: detail || undefined,
      quantity,
      unit_cents: unit,
      discount_cents: discount,
      total_cents: quantity * unit - discount,
    };
  }).filter((line: DocLine) => line.quantity > 0);

  // deno-lint-ignore no-explicit-any
  const shippingLines: any[] = Array.isArray(order.shipping_lines) ? order.shipping_lines : [];
  const shippingGross = shippingLines.reduce((sum, s) => sum + toCents(s.price), 0);
  const shippingDiscount = shippingLines.reduce((sum, s) => sum + sumAllocations(s.discount_allocations), 0);
  const shipping = shippingGross - shippingDiscount;

  const items = lines.reduce((sum, l) => sum + l.quantity * l.unit_cents, 0);
  const lineDiscounts = lines.reduce((sum, l) => sum + l.discount_cents, 0);
  const computedTotal = items - lineDiscounts + shipping;
  const shopifyTotal = toCents(order.current_total_price ?? order.total_price);
  // Shopify fait foi : en cas d'écart (arrondi, remise non répartie), on le montre comme une réduction.
  const gap = computedTotal - shopifyTotal;
  const extraDiscount = shopifyTotal > 0 && gap > 0 ? gap : 0;
  if (extraDiscount > 0) {
    lines.push({
      description: 'Remise sur la commande',
      quantity: 1,
      unit_cents: 0,
      discount_cents: extraDiscount,
      total_cents: -extraDiscount,
    });
  }
  const total = computedTotal - extraDiscount;

  const customer = customerFromOrder(order);
  // deno-lint-ignore no-explicit-any
  const discountCodes = (Array.isArray(order.discount_codes) ? order.discount_codes : []).map((d: any) => str(d.code)).filter(Boolean);
  const methods = (Array.isArray(order.payment_gateway_names) ? order.payment_gateway_names : []).map((g: string) => gatewayLabel(String(g)));

  return {
    kind: 'invoice',
    shopify_order_id: String(order.id),
    shopify_order_name: str(order.name) || null,
    shopify_refund_id: null,
    sale_date: str(order.processed_at) || str(order.created_at) || null,
    currency: str(order.currency) || 'EUR',
    customer,
    lines,
    totals: {
      items_cents: items,
      discount_cents: lineDiscounts + extraDiscount,
      shipping_cents: shipping,
      adjustment_cents: 0,
      total_cents: total,
      paid_cents: total,
    },
    payment: {
      paid_at: str(order.processed_at) || str(order.updated_at) || null,
      methods,
      discount_codes: discountCodes,
    },
    email_to: customer.email,
  };
}

// ---------- avoir (webhook refunds/create) ----------

// `order` est facultatif : il sert seulement à retrouver le client et le numéro de commande.
// deno-lint-ignore no-explicit-any
export function creditNoteFromRefund(refund: any, order?: any): DocumentDraft {
  if (!refund || refund.id === undefined || refund.order_id === undefined) {
    throw new Error('Remboursement Shopify invalide : identifiant manquant');
  }

  // deno-lint-ignore no-explicit-any
  const lines: DocLine[] = (Array.isArray(refund.refund_line_items) ? refund.refund_line_items : []).map((r: any) => {
    const quantity = Number(r.quantity) || 0;
    const item = r.line_item ?? {};
    const unit = toCents(item.price);
    const subtotal = toCents(r.subtotal ?? r.subtotal_set?.shop_money?.amount);
    const gross = quantity * unit;
    const discount = subtotal > 0 && gross > subtotal ? gross - subtotal : 0;
    return {
      description: str(item.title) || str(item.name) || 'Article remboursé',
      detail: str(item.variant_title) && str(item.variant_title) !== 'Default Title' ? str(item.variant_title) : undefined,
      quantity,
      unit_cents: unit,
      discount_cents: discount,
      total_cents: subtotal > 0 ? subtotal : gross,
    };
  }).filter((line: DocLine) => line.quantity > 0);

  // Livraison remboursée : nouveau format (refund_shipping_lines) ou ancien (order_adjustments).
  // deno-lint-ignore no-explicit-any
  const shippingFromLines = (Array.isArray(refund.refund_shipping_lines) ? refund.refund_shipping_lines : []).reduce((sum: number, s: any) =>
    sum + toCents(s.subtotal_amount_set?.shop_money?.amount ?? s.amount ?? s.shipping_line?.price), 0);
  // deno-lint-ignore no-explicit-any
  const adjustments: any[] = Array.isArray(refund.order_adjustments) ? refund.order_adjustments : [];
  const shippingFromAdjustments = adjustments
    .filter((a) => str(a.kind) === 'shipping_refund')
    .reduce((sum, a) => sum + Math.abs(toCents(a.amount)), 0);
  const shipping = shippingFromLines > 0 ? shippingFromLines : shippingFromAdjustments;

  // Montant réellement remboursé : somme des transactions de remboursement réussies.
  // deno-lint-ignore no-explicit-any
  const refundTransactions = (Array.isArray(refund.transactions) ? refund.transactions : []).filter((t: any) =>
    str(t.kind) === 'refund' && (str(t.status) === 'success' || str(t.status) === ''));
  const refunded = refundTransactions.reduce((sum: number, t: { amount?: unknown }) => sum + toCents(t.amount), 0);

  const items = lines.reduce((sum, l) => sum + l.total_cents, 0);
  const computed = items + shipping;
  const total = refunded > 0 ? refunded : computed;
  const adjustment = total - computed; // geste commercial ou écart de remboursement

  const discount = lines.reduce((sum, l) => sum + l.discount_cents, 0);
  const methods = refundTransactions.map((t: { gateway?: string }) => gatewayLabel(str(t.gateway))).filter(Boolean);

  return {
    kind: 'credit_note',
    shopify_order_id: String(refund.order_id),
    shopify_order_name: order ? str(order.name) || null : null,
    shopify_refund_id: String(refund.id),
    sale_date: order ? str(order.processed_at) || str(order.created_at) || null : null,
    currency: str(refund.currency) || str(order?.currency) || 'EUR',
    customer: order ? customerFromOrder(order) : { name: 'Client', email: null, billing: null, shipping: null },
    lines,
    totals: {
      items_cents: lines.reduce((sum, l) => sum + l.quantity * l.unit_cents, 0),
      discount_cents: discount,
      shipping_cents: shipping,
      adjustment_cents: adjustment,
      total_cents: total,
      paid_cents: total,
    },
    payment: {
      paid_at: str(refund.processed_at) || str(refund.created_at) || null,
      methods,
      discount_codes: [],
    },
    email_to: order ? customerFromOrder(order).email : null,
  };
}
