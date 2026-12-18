/**
 * ─────────────────────────────────────────────────────────────
 *  POS CONFIG — the ONE file to set up a restaurant.
 * ─────────────────────────────────────────────────────────────
 *  Change the values below and restart `pnpm dev` (or rebuild).
 *  Anything you leave out uses the default shown in the comment.
 *  A mistake here stops the app with a message telling you what to fix.
 */
import { defineConfig } from '@pos/shared/config/schema';

export default defineConfig({
  // ── Restaurant ────────────────────────────────────────────
  restaurant: {
    /** Name in each language. `en` is required; others fall back to the default language, then English. */
    name: {
      en: 'Raskoh',
      ur: 'راسکوہ',
      bal: 'راسکوہ',
    },
    /** Put the file in frontend/public/brand/. Square, at least 128×128. Remove this line to show the first letter of the name instead. */
    logo: '/brand/raskoh-logo.jpg',
    /** Dine-in tables shown on the tables screen. Default 12. */
    tableCount: 12,
  },

  // ── Languages ─────────────────────────────────────────────
  // Available: 'en' English · 'ur' Urdu · 'bal' Balochi · 'ps' Pashto · 'pnb' Punjabi
  // A language without a translation file (frontend/messages/<code>.json) shows English text.
  languages: {
    enabled: ['ur', 'en', 'bal'], // order in the language switcher
    default: 'ur', // language a new tablet starts in
  },

  // ── Money ─────────────────────────────────────────────────
  currency: {
    symbol: 'Rs',
    banknotes: [10, 20, 50, 100, 500, 1000, 5000], // buttons on the cash screen
  },

  // ── Business day ──────────────────────────────────────────
  // Reports and "close the day" use this. 6 = sales after midnight count to the night before.
  business: {
    timeZone: 'Asia/Karachi',
    dayStartsAtHour: 6,
  },

  // ── Printed bill ──────────────────────────────────────────
  receipt: {
    // address: 'Shop 1, Main Road, Karachi',
    // phone: '021-1234567',
    // taxNumber: '1234567-8', // NTN / STRN, printed under the name
    footer: 'Thank you! Please come again.',
    width: 42, // characters per line: 32 for 58 mm paper, 42 or 48 for 80 mm
  },

  // ── Sales tax ─────────────────────────────────────────────
  // Added to every bill after any discount. Leave percent at 0 if you don't charge tax.
  tax: {
    percent: 0, // e.g. 16
    label: 'Sales tax', // printed on the bill, e.g. 'GST 16%'
  },

  // ── Colours ───────────────────────────────────────────────
  // Only list the colours you want to change. Defaults = "Warm Paper" (design/00-style-guide.png).
  // Keep the rules: primary = the one main button, danger = remove only.
  // You'll get a warning in the terminal if a colour makes text hard to read.
  theme: {
    // Raskoh brand: black, gold and cream, taken from the logo (frontend/public/brand/raskoh-logo.jpg).
    background: '#F6F1E6', // cream paper
    surface: '#FFFDF8',
    text: '#1A1611',
    textSoft: '#5C5242',
    border: '#8C7B58', // gold-grey button outlines
    divider: '#E4D9C0',
    primary: '#86631F', // deep logo gold: white text on it stays readable (5.5:1)
    successBg: '#F5E9C9', // light gold: chosen items and options
    topBar: '#000000', // same black as the logo, so the logo sits on the bar seamlessly
    // danger, warning and info keep their defaults: red = remove, amber = busy, blue = needs bill.
  },

  // ── Features (true = on, false = off) ─────────────────────
  // Turning a feature off hides it on the tablet AND blocks it in the backend.
  features: {
    dineIn: true,
    takeaway: true,
    delivery: true,

    cashPayment: true,
    cardPayment: true,
    walletPayment: true, // JazzCash / Easypaisa

    managerPinForVoid: true, // removing food already sent to kitchen needs a manager

    // Coming later — switch on when the feature is released:
    kitchenDisplay: true, // kitchen screen at /kitchen (log in as a kitchen staff member)
    discounts: true, // money off a bill, always approved by a manager
    receiptPrinting: true, // print the bill (browser print page, or text / ESC-POS from the API)
    inventory: true,
    creditUdhar: false, // udhar: pay later, tracked per customer
    deals: true, // deal builder (burger + fries + drink)
    openItem: true, // sell something not on the menu
    taxIntegration: false, // send each paid bill to FBR / PRA / SRB: needs TAX_* in backend/.env (see README)
    offlineMode: false, // retry orders/payments through short drops, reopen app + menu offline (needs https; see README)
  },
});
