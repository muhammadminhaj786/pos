/**
 * Money is stored as whole units (integer) everywhere — never floats.
 * Formatting and banknotes come from /pos.config.ts → see `formatMoney` in @pos/shared/config.
 */
export type Money = number;
