/**
 * Bill maths for a whole order, shared by the tablet (to show it) and the server (to charge it).
 * Whole rupees only: discount and tax are rounded to the nearest rupee.
 *
 *   subtotal  = every line that is not removed (void)
 *   discount  = percent of subtotal, or a fixed amount (never more than the subtotal)
 *   tax       = taxPercent of (subtotal − discount)
 *   total     = subtotal − discount + tax
 */
export type TotalsLine = { unitPrice: number; quantity: number; status?: string };
export type DiscountInput = { kind: 'percent' | 'amount'; value: number };

export type OrderTotals = { subtotal: number; discount: number; tax: number; total: number };

export function orderTotals(lines: readonly TotalsLine[], discount?: DiscountInput | null, taxPercent = 0): OrderTotals {
  const subtotal = lines.filter((l) => l.status !== 'void').reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);

  let off = 0;
  if (discount && discount.value > 0) {
    off = discount.kind === 'percent' ? Math.round((subtotal * Math.min(discount.value, 100)) / 100) : discount.value;
    off = Math.min(off, subtotal);
  }

  const taxable = subtotal - off;
  const tax = taxPercent > 0 ? Math.round((taxable * taxPercent) / 100) : 0;
  return { subtotal, discount: off, tax, total: taxable + tax };
}
