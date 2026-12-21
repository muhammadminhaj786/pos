import type { Env } from '../../config/env.ts';

/** What the POS knows about a paid bill, in whole rupees. Each authority adapter maps this to its own format. */
export type FiscalInvoice = {
  /** Our own unique number for this bill (the authority's USIN). */
  usin: string;
  paidAt: Date;
  method: 'cash' | 'card' | 'bank' | 'wallet' | 'credit';
  buyer?: { name?: string; phone?: string };
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  taxPercent: number;
  lines: { code: string; name: string; quantity: number; amount: number }[];
};

export type FiscalResult = { invoiceNumber: string };

export interface FiscalAdapter {
  readonly authority: string;
  submit(invoice: FiscalInvoice): Promise<FiscalResult>;
}

/** A refusal or failure from the authority. The bill stays paid; the invoice is retried later. */
export class FiscalError extends Error {}

/** PaymentMode codes in the FBR POS format: 1 cash, 2 card, 3 gift voucher, 4 loyalty card, 5 mixed, 6 cheque. */
const PAYMENT_MODE: Record<FiscalInvoice['method'], number> = { cash: 1, card: 2, bank: 2, wallet: 2, credit: 1 };

/** Spreads an order-level amount (discount or tax) over the lines so the line figures add up to it exactly. */
function spread(total: number, weights: number[]) {
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const parts = weights.map((w) => Math.floor((total * w) / sum));
  let left = total - parts.reduce((a, b) => a + b, 0);
  for (let i = 0; left > 0; i = (i + 1) % parts.length, left--) parts[i]! += 1;
  return parts;
}

const pad = (n: number) => String(n).padStart(2, '0');
/** "yyyy-MM-dd HH:mm:ss" in Pakistan time, which is what the FBR format shows. */
function pkTime(d: Date) {
  const t = new Date(d.getTime() + 5 * 3600_000);
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())} ${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}:${pad(t.getUTCSeconds())}`;
}

/**
 * Invoice body in the FBR POS integration format (POSID, USIN, Items[] …).
 *
 * IMPORTANT: written from FBR's publicly described POS format and NOT checked against the
 * current official spec. PRA and SRB run their own systems; their field names may differ.
 * Before going live, compare this with the document your authority gives you and test on
 * their sandbox. Change only this function: everything else stays the same.
 */
export function fbrStyleBody(inv: FiscalInvoice, posId: string, pctCode = '') {
  const amounts = inv.lines.map((l) => l.amount);
  const discounts = spread(inv.discount, amounts);
  const taxes = spread(inv.tax, amounts.map((a, i) => a - discounts[i]!));
  return {
    InvoiceNumber: '',
    POSID: Number(posId) || posId,
    USIN: inv.usin,
    DateTime: pkTime(inv.paidAt),
    BuyerName: inv.buyer?.name ?? '',
    BuyerPhoneNumber: inv.buyer?.phone ?? '',
    BuyerNTN: '',
    BuyerCNIC: '',
    TotalBillAmount: inv.total,
    TotalQuantity: inv.lines.reduce((a, l) => a + l.quantity, 0),
    TotalSaleValue: inv.subtotal - inv.discount,
    TotalTaxCharged: inv.tax,
    Discount: inv.discount,
    FurtherTax: 0,
    PaymentMode: PAYMENT_MODE[inv.method],
    RefUSIN: null,
    InvoiceType: 1,
    Items: inv.lines.map((l, i) => ({
      ItemCode: l.code,
      ItemName: l.name,
      Quantity: l.quantity,
      PCTCode: pctCode,
      TaxRate: inv.taxPercent,
      SaleValue: l.amount - discounts[i]!,
      TotalAmount: l.amount - discounts[i]! + taxes[i]!,
      TaxCharged: taxes[i]!,
      Discount: discounts[i]!,
      FurtherTax: 0,
      InvoiceType: 1,
      RefUSIN: null,
    })),
  };
}

/** Posts the invoice as JSON with a Bearer token. A 2xx answer with an invoice number counts as sent. */
function httpAdapter(authority: string, url: string, token: string, posId: string, pctCode?: string): FiscalAdapter {
  return {
    authority,
    async submit(inv) {
      let res: Response;
      try {
        res = await fetch(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
          body: JSON.stringify(fbrStyleBody(inv, posId, pctCode)),
          signal: AbortSignal.timeout(10_000),
        });
      } catch (e) {
        throw new FiscalError(`Could not reach ${authority.toUpperCase()}: ${(e as Error).message}`);
      }
      const text = await res.text();
      let body: Record<string, unknown> = {};
      try {
        body = JSON.parse(text) as Record<string, unknown>;
      } catch {
        /* not JSON: reported below */
      }
      const number = typeof body.InvoiceNumber === 'string' ? body.InvoiceNumber : '';
      // FBR answers Code "100" for success; other codes carry the reason in Response / Errors.
      const codeOk = body.Code === undefined || String(body.Code) === '100';
      if (!res.ok || !number || !codeOk) {
        const why = [body.Response, body.Errors, res.ok ? '' : `HTTP ${res.status}`].filter(Boolean).join(' · ') || text.slice(0, 200);
        throw new FiscalError(`${authority.toUpperCase()} refused the invoice: ${why}`);
      }
      return { invoiceNumber: number };
    },
  };
}

/** Made-up numbers, for trying the feature without an account. Never use in a real shop. */
const fakeAdapter: FiscalAdapter = {
  authority: 'fake',
  async submit(inv) {
    return { invoiceNumber: `TEST-${inv.usin}` };
  },
};

/** The adapter for the env settings, or an explanation of what is missing. */
export function createAdapter(env: Pick<Env, 'TAX_AUTHORITY' | 'TAX_API_URL' | 'TAX_API_TOKEN' | 'TAX_POS_ID' | 'TAX_PCT_CODE' | 'NODE_ENV'>):
  | { adapter: FiscalAdapter }
  | { missing: string } {
  if (!env.TAX_AUTHORITY) return { missing: 'TAX_AUTHORITY (fbr, pra or srb)' };
  if (env.TAX_AUTHORITY === 'fake') {
    return env.NODE_ENV === 'production' ? { missing: 'a real TAX_AUTHORITY (fake is not allowed in production)' } : { adapter: fakeAdapter };
  }
  const missing = (['TAX_API_URL', 'TAX_API_TOKEN', 'TAX_POS_ID'] as const).filter((k) => !env[k]);
  if (missing.length) return { missing: missing.join(', ') };
  return { adapter: httpAdapter(env.TAX_AUTHORITY, env.TAX_API_URL!, env.TAX_API_TOKEN!, env.TAX_POS_ID!, env.TAX_PCT_CODE) };
}
