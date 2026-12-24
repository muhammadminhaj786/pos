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
    // "Warm Ledger" (design/redesign.md): Raskoh's black, bronze and cream from the logo,
    // with earthy status colours. Every pair is checked for contrast (WCAG AA or better).
    background: '#F5EFE3', // cream paper
    surface: '#FFFCF7', // cards and panels
    text: '#1D1A16', // warm charcoal (15:1 on the background)
    textSoft: '#5F5648', // second lines (7:1 on cards)
    border: '#8F7E5C', // outlines of buttons and boxes you type in
    divider: '#E7DDCA', // card edges and separators
    primary: '#7A5214', // deep bronze from the logo: the one main button (white text 6.9:1)
    successBg: '#F4E6C4', // light gold: chosen items and options
    ready: '#2D6A45', // pine green: food is ready
    readyBg: '#E2EEE1',
    danger: '#A8371F', // brick red: remove and cancel only
    dangerBg: '#F9E3DB',
    warning: '#D69A2D', // turmeric: busy, waiting, few left (always with dark text)
    warningBg: '#FBEED2',
    info: '#2B5D7A', // deep teal: the table asked for the bill
    infoBg: '#E0EBF1',
    topBar: '#000000', // same black as the logo, so the logo sits on the bar seamlessly
  },

  // ── Features (true = on, false = off) ─────────────────────
  // Turning a feature off hides it on the tablet AND blocks it in the backend.
  features: {
    dineIn: true,
    takeaway: true,
    delivery: true,

    cashPayment: true,
    cardPayment: false, // card machine (off: Raskoh takes Cash, Bank and Easypaisa)
    bankPayment: true, // bank transfer (IBFT / Raast)
    walletPayment: true, // Easypaisa / JazzCash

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
    offlineMode: true, // take orders with no internet: saved on the tablet, Pre Bill slip printed, sent when back online (needs https; see README)
  },
});
