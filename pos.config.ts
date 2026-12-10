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
      en: 'Karachi Darbar',
      ur: 'کراچی دربار',
      bal: 'کراچی دربار',
    },
    /** Put the file in frontend/public/brand/. Square, at least 128×128. Remove this line to show the first letter of the name instead. */
    logo: '/brand/logo.svg',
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

  // ── Colours ───────────────────────────────────────────────
  // Only list the colours you want to change. Defaults = "Warm Paper" (design/00-style-guide.png).
  // Keep the rules: primary = the one main button, danger = remove only.
  // You'll get a warning in the terminal if a colour makes text hard to read.
  theme: {
    // background: '#F4F1EA',
    // surface:    '#FFFFFF',
    // text:       '#1C1917',
    // textSoft:   '#57534E',
    // border:     '#8A847C',
    // divider:    '#DDD6C9',
    // primary:    '#166534',   // primaryDark is worked out automatically
    // successBg:  '#DCFCE7',
    // danger:     '#B91C1C',
    // dangerBg:   '#FEE2E2',
    // warning:    '#F59E0B',
    // warningBg:  '#FEF3C7',
    // info:       '#1D4ED8',
    // infoBg:     '#DBEAFE',
    // topBar:     '#1C1917',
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
    kitchenDisplay: false,
    discounts: false,
    receiptPrinting: false,
    inventory: false,
    creditUdhar: false, // udhar: pay later, tracked per customer
    deals: false, // deal builder (burger + fries + drink)
    openItem: false, // sell something not on the menu
    taxIntegration: false, // FBR / PRA / SRB invoices
    offlineMode: false, // keep billing when the internet drops
  },
});
