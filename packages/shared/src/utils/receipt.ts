/**
 * Bills and kitchen tickets as plain text and as ESC/POS bytes for thermal printers.
 *
 * Thermal printers print English letters reliably; Urdu needs a printer with an Urdu code page
 * or printing as an image. So printed text uses the English name. The browser print page
 * (frontend /receipt) shows both languages and works with any printer.
 */
import type { LocalizedText } from '../i18n/localized-text.ts';

export type ReceiptLine = {
  name: LocalizedText;
  choices: LocalizedText[];
  /** Dishes inside a deal, per ONE deal. */
  dealItems?: { name: LocalizedText; quantity: number }[];
  quantity: number;
  unitPrice: number;
  note?: string | null;
};

export type Receipt = {
  restaurant: string;
  address?: string;
  phone?: string;
  taxNumber?: string;
  footer: string;
  number: number;
  /** "Table 5", "Takeaway", "Delivery" */
  where: string;
  customer?: { name: string; phone: string; address?: string } | null;
  at: string;
  lines: ReceiptLine[];
  subtotal: number;
  discount: number;
  discountLabel?: string;
  tax: number;
  taxLabel?: string;
  total: number;
  /** null = not paid yet (a bill shown to the table before paying). */
  payment: { method: string; received: number; change: number } | null;
  /** Fiscal invoice number from FBR / PRA / SRB, when sent. */
  fiscalNumber?: string | null;
  /** e.g. "FBR invoice". Defaults to "Invoice". */
  fiscalLabel?: string;
  currency: string;
};

const money = (n: number, currency: string) => `${currency} ${Math.round(n).toLocaleString('en-US')}`;

function cut(text: string, width: number) {
  return text.length > width ? text.slice(0, width) : text;
}
function center(text: string, width: number) {
  const t = cut(text, width);
  return ' '.repeat(Math.floor((width - t.length) / 2)) + t;
}
/** Left text and right text on one line; the left side wraps when too long. */
function leftRight(left: string, right: string, width: number): string[] {
  const room = width - right.length - 1;
  const out: string[] = [];
  let rest = left;
  while (rest.length > room) {
    let at = rest.lastIndexOf(' ', room);
    if (at <= 0) at = room;
    out.push(rest.slice(0, at));
    rest = rest.slice(at).trimStart();
  }
  out.push(rest + ' '.repeat(Math.max(1, width - rest.length - right.length)) + right);
  return out;
}

export function receiptText(r: Receipt, width = 42): string {
  const rule = '-'.repeat(width);
  const out: string[] = [];
  out.push(center(r.restaurant.toUpperCase(), width));
  if (r.address) out.push(center(r.address, width));
  if (r.phone) out.push(center(r.phone, width));
  if (r.taxNumber) out.push(center(`NTN ${r.taxNumber}`, width));
  out.push(rule);
  out.push(...leftRight(`Bill #${String(r.number).padStart(4, '0')}`, r.where, width));
  out.push(r.at);
  if (r.customer) {
    out.push(`${r.customer.name}  ${r.customer.phone}`);
    if (r.customer.address) out.push(...leftRight(r.customer.address, '', width));
  }
  out.push(rule);
  for (const l of r.lines) {
    out.push(...leftRight(`${l.quantity} x ${l.name.en}`, money(l.unitPrice * l.quantity, r.currency), width));
    for (const c of l.choices) out.push(`    + ${c.en}`);
    for (const d of l.dealItems ?? []) out.push(`    - ${d.quantity * l.quantity} x ${d.name.en}`);
  }
  out.push(rule);
  if (r.discount > 0 || r.tax > 0) out.push(...leftRight('Subtotal', money(r.subtotal, r.currency), width));
  if (r.discount > 0) out.push(...leftRight(r.discountLabel ?? 'Discount', `-${money(r.discount, r.currency)}`, width));
  if (r.tax > 0) out.push(...leftRight(r.taxLabel ?? 'Tax', money(r.tax, r.currency), width));
  out.push(...leftRight('TOTAL', money(r.total, r.currency), width));
  if (r.payment) {
    out.push(...leftRight(`Paid (${r.payment.method})`, money(r.payment.received, r.currency), width));
    if (r.payment.change > 0) out.push(...leftRight('Change', money(r.payment.change, r.currency), width));
  } else {
    out.push(center('*** NOT PAID ***', width));
  }
  if (r.fiscalNumber) out.push(...leftRight(r.fiscalLabel ?? 'Invoice', r.fiscalNumber, width));
  out.push(rule);
  out.push(center(r.footer, width));
  return out.join('\n') + '\n';
}

/** Kitchen ticket (KOT): big quantities and names, notes, no prices. */
export function kitchenTicketText(t: { number: number; where: string; at: string; lines: ReceiptLine[] }, width = 42): string {
  const rule = '='.repeat(width);
  const out = [center('KITCHEN', width), ...leftRight(`#${String(t.number).padStart(4, '0')}`, t.where, width), t.at, rule];
  for (const l of t.lines) {
    out.push(`${l.quantity} x ${l.name.en}`);
    for (const c of l.choices) out.push(`    + ${c.en}`);
    for (const d of l.dealItems ?? []) out.push(`    - ${d.quantity * l.quantity} x ${d.name.en}`);
    if (l.note) out.push(`    !! ${l.note}`);
  }
  out.push(rule);
  return out.join('\n') + '\n';
}

const ESC = 0x1b;
const GS = 0x1d;

/**
 * ESC/POS bytes for a thermal printer: reset, the text, feed and cut.
 * Characters outside plain ASCII are replaced with "?" (see the note at the top).
 */
export function escPos(text: string): Uint8Array {
  const body = Array.from(text, (ch) => {
    const code = ch.charCodeAt(0);
    return code === 10 || (code >= 32 && code < 127) ? code : 63;
  });
  return Uint8Array.from([ESC, 0x40, ...body, ESC, 0x64, 4, GS, 0x56, 66, 0]);
}
