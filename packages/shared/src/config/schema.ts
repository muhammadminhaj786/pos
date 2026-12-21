import { z } from 'zod';
import { SUPPORTED_LOCALES } from '../i18n/locales.ts';
import { contrastRatio, darken } from '../utils/color.ts';

const hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Use a 6-digit hex colour like #166534');
const localeEnum = z.enum(SUPPORTED_LOCALES);

/** Name in each language. English is required (used as the fallback). */
const localizedName = z.strictObject({
  en: z.string().min(1),
  ur: z.string().optional(),
  bal: z.string().optional(),
  ps: z.string().optional(),
  pnb: z.string().optional(),
});

/** "Warm Paper" — see design/00-style-guide.png. Every key is optional; missing ones use these. */
const themeSchema = z
  .strictObject({
    background: hex.default('#F4F1EA'), // screen background
    surface: hex.default('#FFFFFF'), // cards, tiles, panels
    text: hex.default('#1C1917'), // main text
    textSoft: hex.default('#57534E'), // second-line text
    border: hex.default('#8A847C'), // button borders
    divider: hex.default('#DDD6C9'), // card edges, separators
    primary: hex.default('#166534'), // the ONE main button per screen (Send / Pay / Finish)
    primaryDark: hex.optional(), // button shadow — auto-derived from `primary` if left out
    successBg: hex.default('#DCFCE7'), // selected / added / change-due background
    ready: hex.default('#2D6A45'), // food is ready (kitchen and table status), always with a word and an icon
    readyBg: hex.default('#E2EEE1'),
    danger: hex.default('#B91C1C'), // Remove / Void ONLY
    dangerBg: hex.default('#FEE2E2'),
    warning: hex.default('#F59E0B'), // busy table, warnings (always with dark text)
    warningBg: hex.default('#FEF3C7'),
    info: hex.default('#1D4ED8'), // table wants bill
    infoBg: hex.default('#DBEAFE'),
    topBar: hex.default('#1C1917'), // header bar
  })
  .transform((t) => ({ ...t, primaryDark: t.primaryDark ?? darken(t.primary, 0.2) }));

const featuresSchema = z.strictObject({
  // Order types
  dineIn: z.boolean().default(true),
  takeaway: z.boolean().default(true),
  delivery: z.boolean().default(true),
  // Payment methods
  cashPayment: z.boolean().default(true),
  cardPayment: z.boolean().default(true),
  bankPayment: z.boolean().default(false), // bank transfer (IBFT / Raast)
  walletPayment: z.boolean().default(true),
  // Rules
  managerPinForVoid: z.boolean().default(true),
  // Planned — screens not built yet. Turning these on does nothing until the feature ships.
  kitchenDisplay: z.boolean().default(false),
  discounts: z.boolean().default(false),
  receiptPrinting: z.boolean().default(false),
  inventory: z.boolean().default(false),
  // From competitor research (research/README.md) — planned:
  creditUdhar: z.boolean().default(false), // "udhar" — pay later, tracked per customer
  deals: z.boolean().default(false), // deal builder (e.g. burger + fries + drink)
  openItem: z.boolean().default(false), // sell an item that is not on the menu (custom name + price)
  taxIntegration: z.boolean().default(false), // send each paid bill to FBR / PRA / SRB (set TAX_* in backend/.env)
  offlineMode: z.boolean().default(false), // retry writes through short drops, cache app + menu (service worker)
});

export const posConfigSchema = z
  .strictObject({
    restaurant: z.strictObject({
      name: localizedName,
      /** Path inside frontend/public, e.g. "/brand/logo.svg". Leave out to show the first letter of the name. */
      logo: z.string().startsWith('/').optional(),
      /** Number of dine-in tables shown on the tables screen. */
      tableCount: z.number().int().min(1).max(200).default(12),
    }),
    languages: z.strictObject({
      /** Languages shown in the switcher, in this order. */
      enabled: z.array(localeEnum).min(1),
      /** Language a new tablet starts in. Must be in `enabled`. */
      default: localeEnum,
    }),
    currency: z
      .strictObject({
        symbol: z.string().min(1).default('Rs'),
        /** Banknotes on the cash pad, smallest first. */
        banknotes: z.array(z.number().int().positive()).min(1).default([10, 20, 50, 100, 500, 1000, 5000]),
      })
      .prefault({}),
    /** When a business day starts and ends, for reports and closing the day. */
    business: z
      .strictObject({
        /** IANA time zone of the restaurant, e.g. Asia/Karachi. */
        timeZone: z.string().default('Asia/Karachi'),
        /** Hour (0–23) when a new business day starts. 6 = sales at 1 AM count to the night before. */
        dayStartsAtHour: z.number().int().min(0).max(23).default(6),
      })
      .prefault({}),
    /** What is printed on the bill. */
    receipt: z
      .strictObject({
        address: z.string().optional(),
        phone: z.string().optional(),
        /** Tax number printed under the name (NTN / STRN), if the restaurant has one. */
        taxNumber: z.string().optional(),
        /** Last line of the bill, e.g. "Thank you! Come again". */
        footer: z.string().default('Thank you! Please come again.'),
        /** Characters per line: 32 for 58 mm paper, 42 or 48 for 80 mm paper. */
        width: z.number().int().min(24).max(64).default(42),
      })
      .prefault({}),
    /** Sales tax added to every bill (after any discount). 0 = no tax line. */
    tax: z
      .strictObject({
        /** Percent of the bill after discount, e.g. 16. Ask your accountant which rate applies to you. */
        percent: z.number().min(0).max(50).default(0),
        /** Name printed on the bill, e.g. "GST 16%" or "PST". */
        label: z.string().min(1).default('Sales tax'),
      })
      .prefault({}),
    theme: themeSchema.prefault({}),
    features: featuresSchema.prefault({}),
  })
  .superRefine((c, ctx) => {
    if (!c.languages.enabled.includes(c.languages.default)) {
      ctx.addIssue({ code: 'custom', path: ['languages', 'default'], message: `"${c.languages.default}" must also be in languages.enabled` });
    }
    if (new Set(c.languages.enabled).size !== c.languages.enabled.length) {
      ctx.addIssue({ code: 'custom', path: ['languages', 'enabled'], message: 'A language is listed twice' });
    }
    const f = c.features;
    if (!f.dineIn && !f.takeaway && !f.delivery) {
      ctx.addIssue({ code: 'custom', path: ['features'], message: 'Turn on at least one of dineIn / takeaway / delivery' });
    }
    if (!f.cashPayment && !f.cardPayment && !f.bankPayment && !f.walletPayment) {
      ctx.addIssue({ code: 'custom', path: ['features'], message: 'Turn on at least one payment method' });
    }
  });

/** What you write in pos.config.ts (everything with a default is optional). */
export type PosConfigInput = z.input<typeof posConfigSchema>;
/** The validated config with all defaults filled in. */
export type PosConfig = z.output<typeof posConfigSchema>;
export type FeatureKey = keyof PosConfig['features'];
export type ThemeColors = PosConfig['theme'];

/** Gives autocomplete + type checking in pos.config.ts. */
export const defineConfig = (config: PosConfigInput) => config;

/** Readability checks for staff working in bright rooms (WCAG). Warnings only — never blocks. */
export function themeWarnings(t: ThemeColors): string[] {
  const checks: [string, string, string, number][] = [
    ['text on background', t.text, t.background, 7],
    ['textSoft on surface', t.textSoft, t.surface, 4.5],
    ['white text on primary', '#FFFFFF', t.primary, 4.5],
    ['white text on danger', '#FFFFFF', t.danger, 4.5],
    ['white text on ready', '#FFFFFF', t.ready, 4.5],
    ['text on warning', t.text, t.warning, 4.5],
    ['white text on topBar', '#FFFFFF', t.topBar, 4.5],
  ];
  return checks
    .map(([label, fg, bg, min]) => [label, contrastRatio(fg, bg), min] as const)
    .filter(([, ratio, min]) => ratio < min)
    .map(([label, ratio, min]) => `theme: ${label} is hard to read (contrast ${ratio.toFixed(1)}:1, needs ${min}:1)`);
}

export function parseConfig(input: unknown): PosConfig {
  const result = posConfigSchema.safeParse(input);
  if (!result.success) {
    throw new Error(`\n\n❌ pos.config.ts has a problem:\n${z.prettifyError(result.error)}\n`);
  }
  return result.data;
}
