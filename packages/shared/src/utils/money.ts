/**
 * Money is stored as whole rupees (integer) everywhere — never floats.
 * Western digits are used on purpose: they match printed receipts and banknotes.
 */
export type Rupees = number;

export function formatRs(amount: Rupees): string {
  return `Rs ${Math.round(amount).toLocaleString('en-US')}`;
}

/** Pakistani banknotes shown on the cash pad. */
export const BANKNOTES: readonly Rupees[] = [10, 20, 50, 100, 500, 1000, 5000];
