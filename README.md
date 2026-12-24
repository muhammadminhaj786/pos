# Restaurant POS

Touchscreen POS for restaurants. It is built for staff with little schooling: big buttons, pictures, colour plus icon plus word on everything, and 3 languages (English, Urdu, Balochi). Pashto and Punjabi are planned.

The designs are in [`design/`](design/). The current look ("Warm Ledger": colours, type, components and phone layouts) is described in [`design/redesign.md`](design/redesign.md); the PNGs show the first version.

## Stack

| Part | Tech |
|---|---|
| Monorepo | pnpm workspaces + Turborepo |
| Frontend | Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4, shadcn/ui (Radix, RTL), next-intl |
| Backend | Node.js, Fastify 5, Zod (validation through `fastify-type-provider-zod`), Mongoose 9 |
| Database | MongoDB 8. Local, Atlas, or **in-memory for dev** (`USE_MEMORY_DB=true`, no install) |
| Shared | `@pos/shared`: languages, money helpers and Zod schemas used by both apps |

## Folder structure

```
pos/
├── pos.config.ts                 ⭐ Restaurant name, logo, languages, colours, features (the one file to edit)
├── frontend/                     Next.js app
│   ├── messages/                 Translations: en.json (base), ur.json, bal.json
│   └── src/
│       ├── app/[locale]/         Routes only. Pages stay thin and compose features.
│       │   ├── (auth)/login/
│       │   └── (pos)/tables | order/[tableNo] | payment/[orderId]
│       ├── features/             One folder per business feature
│       │   └── auth/
│       │       ├── api/          Calls to the backend
│       │       ├── components/
│       │       ├── types.ts
│       │       └── index.ts      Public API. Import only from here (ESLint enforces this).
│       ├── components/           Shared UI that knows nothing about business logic
│       │   ├── ui/               shadcn/ui components (Button, Dialog, Tabs, …) + Icon
│       │   └── layout/           TopBar, LanguageSwitcher
│       ├── i18n/                 routing, navigation, request config, initLocale()
│       ├── lib/                  api-client, env, theme, utils (cn)
│       ├── types/                Global type declarations (typed translation keys)
│       └── proxy.ts              Adds the language prefix to URLs (Next 16 renamed middleware → proxy)
│
├── backend/                      Fastify API
│   └── src/
│       ├── server.ts             Entry point: listen and graceful shutdown
│       ├── app.ts                buildApp() factory, also used by tests
│       ├── config/env.ts         Validates environment variables at startup
│       ├── plugins/              Cross-cutting: db, security (helmet, cors), error-handler
│       ├── modules/<feature>/    routes → service (rules) → repository (MongoDB queries + mapping to API shape)
│       ├── db/
│       │   ├── models/           Mongoose models: staff, category, menu-item, order (lines + payment embedded), counter
│       │   ├── connection.ts     connect (real or in-memory), toJSON rules
│       │   └── demo-data.ts      demo menu + staff
│       └── lib/errors.ts         AppError → one error response shape
│
├── packages/shared/              Code shared by frontend and backend
└── design/                       PNG designs and their generator
```

### Rules the structure follows

1. **Routes are thin.** `app/` decides which feature to show; `features/` contains the actual behaviour.
2. **Dependencies flow one way:** `app → features → components/lib`. A feature is imported only through its `index.ts`. ESLint blocks deep imports, and blocks `components/` or `lib/` from importing features.
3. **One order = one MongoDB document** (lines and payment embedded), so creating or paying is a single atomic write. Paying uses a conditional update, so two tablets can't pay the same bill twice.
4. **The server owns money.** The tablet sends item ids and quantities only. Prices, totals and change are calculated in `orders.service.ts`.
5. **Money is whole rupees** (integers), shown with Western digits (`Rs 2,450`).
6. **One error shape** from the API: `{ error: { code, message } }`. If MongoDB is down the API returns 503 `DB_UNAVAILABLE`, not a stack trace.

## Set up a restaurant: `pos.config.ts`

This codebase is a **white-label wrapper**. One file at the repo root, [`pos.config.ts`](pos.config.ts), controls each restaurant:

| Section | What it changes |
|---|---|
| `restaurant.name` | Name in the top bar and browser tab, per language |
| `restaurant.logo` | Logo file in `frontend/public/brand/` (leave it out to show the first letter of the name) |
| `restaurant.tableCount` | Tables on the tables screen |
| `languages.enabled` / `default` | Language switcher and starting language. Enabling a language with no `frontend/messages/<code>.json` shows English. |
| `currency` | Money symbol and cash-pad banknotes |
| `business` | Time zone, and the hour a business day starts (6 = sales after midnight count to the night before) |
| `receipt` | Address, phone, NTN/STRN, footer and paper width (32 characters for 58 mm, 42 or 48 for 80 mm) |
| `tax` | Sales tax percent added after any discount (0 = none) and the name printed on the bill |
| `theme` | Every colour. List only the ones you change. A colour that makes text hard to read gives a terminal warning. |
| `features` | On/off switches. **Off = hidden on the tablet and refused by the API.** |

### Features

| Switch | What it does | Default in this repo |
|---|---|---|
| `dineIn` / `takeaway` / `delivery` | Order types. Delivery saves the customer (phone, address) for next time. | on |
| `cashPayment` / `cardPayment` / `bankPayment` / `walletPayment` | Payment methods the API accepts | on |
| `managerPinForVoid` | Removing food already sent to the kitchen needs a manager PIN | on |
| `kitchenDisplay` | Kitchen screen at `/kitchen` (log in as a kitchen staff member) | on |
| `discounts` | Money off a bill (percent or amount), always approved by a manager | on |
| `receiptPrinting` | Bill print page (`/receipt/<orderId>`), plus text and ESC/POS output from the API for thermal printers | on |
| `inventory` | Stock counts per item. Sold out at 0; a "few left" badge at 5 or less. Items without a count are unlimited. | on |
| `deals` | Deals made of other menu items (e.g. 2 biryani + 2 drinks). Stock and kitchen tickets use the items inside. | on |
| `openItem` | Sell something not on the menu (typed name and price), approved by a manager | on |
| `creditUdhar` | Udhar: put a bill on a customer's account, take payments back, credit limits, ledger (Admin → Udhar) | **off** |
| `taxIntegration` | Send each paid bill to FBR / PRA / SRB. See [Tax authority invoices](#tax-authority-invoices). | **off** |
| `offlineMode` | Take orders with no internet: saved on the tablet, a Pre Bill slip is printed, and the orders are sent when the connection is back. See [Offline mode](#offline-mode). | **on** (Raskoh) |

The file is validated at startup (`packages/shared/src/config/schema.ts`). A typo such as `delivry: false`, or a default language that isn't enabled, stops the app with a message saying what to fix. Restart `pnpm dev` after changing it.

**Adding a new feature later:**
1. Add a switch to `featuresSchema` in `packages/shared/src/config/schema.ts` (default `false`).
2. Add it to `pos.config.ts`.
3. Frontend: wrap the UI in `<FeatureGate feature="myFeature">…</FeatureGate>`, or for a whole page use `if (!isFeatureEnabled('myFeature')) notFound();`.
4. Backend: call `requireFeature('myFeature')` in the service (see `orders.service.ts`).

## UI components: shadcn/ui

Components live in `frontend/src/components/ui/` and are our own code (shadcn copies them in; it is not a library you update).

```bash
cd frontend
pnpm dlx shadcn@latest add select     # add a component (see ui.shadcn.com/docs/components)
```

- **Colours:** shadcn's tokens (`primary`, `destructive`, `muted`, `border`, …) are mapped to the `pos.config.ts` theme in `src/app/globals.css`, so a new component picks up the restaurant's colours automatically. Never paste shadcn's grey `oklch` values back in.
- **No dark mode.** `dark:` classes only apply under a `.dark` parent, which we never set.
- **Right-to-left:** `components.json` has `"rtl": true`, so the CLI writes logical classes (`ms-`, `start-`), and `<DirectionProvider>` in the layout tells dialogs, tabs and menus the direction.
- **Button is adapted for touch:** default height 64px, default look `outline`. Use `variant="go"` for the one main action on a screen, and `danger` / `dangerOutline` only to remove or cancel. Extra props: `icon` (our icon set) and `hint` (second line of text). shadcn's own names (`default`, `destructive`, `ghost`, …) still work.
- `cn()` comes from shadcn's [`cn`](https://github.com/shadcn-ui/cn) package (a drop-in for clsx + tailwind-merge). New components import it from `"cn"`; our code imports from `@/lib/utils`. Both are the same function.
- If `shadcn add button` asks to overwrite `button.tsx`, say **no**. It would remove the POS sizes and variants.

## Languages

- Which languages are on, and the default, is set in `pos.config.ts`. Language names and text direction live in `packages/shared/src/i18n/locales.ts`.
- URLs are `/ur/...`, `/bal/...`, `/en/...`. The chosen language is remembered per device in a cookie.
- Right-to-left layout is automatic: `<html dir="rtl">` for Urdu and Balochi, and the Noto Nastaliq Urdu font is loaded for Arabic script. Use **logical** Tailwind classes (`ms-`, `me-`, `ps-`, `start-`, `end-`, `border-s`) and never `left` or `right`.
- A key missing from `ur.json` or `bal.json` falls back to English instead of breaking the screen.
- Menu item names are stored as `{ en, ur, bal, ps?, pnb? }` in the database, so adding a language needs no migration.

**To turn on Pashto or Punjabi:** add `'ps'` or `'pnb'` to `languages.enabled` in `pos.config.ts`, then add `frontend/messages/ps.json` or `pnb.json`. Until that file exists, the screens show English.

> ⚠️ **The Balochi (`bal.json`) and Urdu translations are first drafts.** Have a native speaker review them before release. Balochi in particular varies by region.

## Getting started

```bash
pnpm install
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local

pnpm dev          # frontend http://localhost:3000  ·  API http://localhost:4000
```

By default `backend/.env` has `USE_MEMORY_DB=true`: MongoDB runs **in memory** and fills itself with demo data, so you don't need to install anything. Demo logins: Ali PIN 1234, Sara PIN 2222, Usman PIN 9999. Data is lost when the backend restarts. The first start downloads MongoDB (about 80 MB) once.

**For real data:**

```bash
# Local MongoDB (or `pnpm db:up` with Docker), or a MongoDB Atlas connection string
# backend/.env:
#   USE_MEMORY_DB=false
#   MONGODB_URI=mongodb://127.0.0.1:27017/pos
pnpm db:seed      # optional demo data
```

The backend refuses to start with `USE_MEMORY_DB=true` when `NODE_ENV=production`.

Other commands: `pnpm build`, `pnpm lint`, `pnpm typecheck`, `pnpm test`.

## Going live

Set these in `backend/.env` on the server. Never commit real values.

| Variable | |
|---|---|
| `NODE_ENV=production` | Turns on the production checks below |
| `SESSION_SECRET` | Required. At least 32 random characters, e.g. `openssl rand -hex 32`. Changing it logs every tablet out. |
| `MONGODB_URI` with `USE_MEMORY_DB=false` | Your real database. In-memory is refused in production. |
| `CORS_ORIGINS` | The address the tablets open, e.g. `http://192.168.1.10:3000` |
| `TAX_*` | Only with `taxIntegration` (below) |

And in `frontend/.env.local`: `NEXT_PUBLIC_API_URL`, the address of the API as the tablets see it.

Before the first real day: set real staff and PINs (Admin → Staff) and delete the demo ones, enter the real menu and prices (Admin → Menu), and fill in `receipt` and `tax` in `pos.config.ts`.

## Tax authority invoices

With `features.taxIntegration` on, each paid bill is sent to the tax authority and its invoice number is printed on the bill.

1. Register the POS with your authority (FBR for federal, PRA in Punjab, SRB in Sindh) and get their sandbox address, an access token and a POS ID.
2. In `backend/.env`: `TAX_AUTHORITY=fbr` (or `pra`, `srb`), `TAX_API_URL`, `TAX_API_TOKEN`, `TAX_POS_ID`, and `TAX_PCT_CODE` if they ask for one. To try it with made-up numbers first: `TAX_AUTHORITY=fake` (refused in production).
3. Set `tax.percent` and `tax.label` in `pos.config.ts`, then turn on `taxIntegration`. The backend refuses to start if a `TAX_*` value is missing.

If the authority is down, the bill is still paid. The invoice is marked failed and sent again every 5 minutes (up to 10 tries); managers see unsent bills at the top of Admin → Reports and can press "Send again".

> ⚠️ **Check the request format before going live.** `fbrStyleBody` in `backend/src/modules/fiscal/fiscal.adapter.ts` follows FBR's publicly described POS format (POSID, USIN, Items…) and has **not** been checked against the current official spec. PRA and SRB run their own systems and may use different fields. Compare it with the document your authority gives you and test on their sandbox. Only that one function should need changing. The QR code some authorities require on the bill is not printed yet.

Different tax rates for card and cash payments are not supported yet: one `tax.percent` applies to every bill.

## Offline mode

**The best protection against internet drops is running the server inside the restaurant.** Put the backend, the frontend and MongoDB on one PC on the restaurant's network and point the tablets at it (`NEXT_PUBLIC_API_URL=http://<pc-address>:4000`). Then billing does not need the internet at all; only tax invoices do, and those retry by themselves.

What is built for drops between the tablet and the server:

- **Every write carries an `Idempotency-Key`** (always on). If the answer is lost and the tablet sends again, the server returns the first answer: no second order, no second payment. Answers are kept 24 hours.
- **`features.offlineMode`:**
  - A write that cannot reach the server keeps trying for up to 30 seconds with the same key, while an amber bar asks staff not to press again.
  - If it still fails, the order screen saves the food on the tablet (`lib/offline/outbox.ts`, in `localStorage`) and shows the **Pre Bill** slip (80 mm, printed through the browser's print dialog, so any printer works). The slip carries an offline number such as `OFF-0007`.
  - **Offline orders screen** (`/<lang>/offline`): pick a table, takeaway or delivery, tap dishes from the menu saved on the tablet, then *Save and print slip*. The service worker (`frontend/public/sw.js`) keeps this screen on the tablet, and sends the tablet here whenever another screen can't load for lack of internet (`?from=` keeps the table).
  - **Sync** (`lib/offline/sync.ts`): when the server answers again, saved orders are sent oldest first. Each one carries an `offlineRef`; the server keeps it on the order (`offlineRefs`, unique), so a resend never makes a double order. The order keeps the time it was really taken. If another tablet opened the same table meanwhile, the food is added to that order; if the open order was paid or cancelled, the food becomes a new order. Anything else the server refuses (e.g. a dish taken off the menu) is marked *Refused* with the reason.
  - The **Online / Offline** button in the top bar shows how many saved orders are waiting, and lets staff send them now, reprint a slip, or open the offline screen.
  - Payments are not taken offline: an order saved offline is paid after it reached the server.
  - Service workers only run on `https://` or `localhost` and in a production build. A tablet must have opened the app once while online (that stores the offline screen and the menu).

## Menu photo import

Manage → Menu → **Upload menu photo**. The manager takes or picks a photo of a printed menu; the dish names and prices are read and shown on a review screen, where each row can be fixed, put in a group, or skipped. Nothing is saved until **Save**, which sends one `POST /api/v1/menu/import`.

- **Free, on the tablet:** text is read in the browser with [tesseract.js](https://github.com/naptha/tesseract.js) (Apache-2.0). The photo is not uploaded anywhere and no API key is needed. `frontend/scripts/copy-ocr-assets.mjs` copies the reader and its English and Urdu data into `frontend/public/ocr` before `dev` and `build` (not committed).
- **What reads well:** printed English names and prices, and Urdu in Naskh letters. Nastaliq (calligraphy) Urdu is usually not read; unsure Urdu is left empty for the manager to type rather than filled with a wrong name.
- **Matching:** a row whose name is almost the same as a dish on the menu (one misread letter) updates that dish's price only. Anything else is a new dish. Menu headings become the suggested group; a heading that is not a group yet becomes a new group if a dish goes in it.
- Parsing and matching live in `packages/shared/src/utils/menu-import.ts` (tests use real reader output in `fixtures/`).

## API (v1)

All `/api/v1` routes except the menu, the staff list and login need `Authorization: Bearer <token>` from login. Writes may send an `Idempotency-Key` header.

| Method | Path | Who | |
|---|---|---|---|
| GET | `/health` | anyone | Liveness check |
| GET | `/api/v1/menu/categories`, `/menu/items` | anyone | Menu |
| POST/PATCH/DELETE | `/api/v1/menu/categories…`, `/menu/items…` | manager | Edit the menu |
| POST | `/api/v1/menu/items/:id/availability` | manager, cashier, kitchen | Mark sold out / back |
| POST | `/api/v1/menu/items/:id/stock` | manager, kitchen | Set or add stock (`inventory`) |
| GET, POST | `/api/v1/staff`, `/staff/login`, `/staff/me` | | Login tiles, PIN login, who am I |
| GET, POST, PATCH | `/api/v1/staff/all`, `/staff`, `/staff/:id` | manager | Staff admin |
| GET | `/api/v1/tables` | staff | Tables with their open orders |
| GET, POST | `/api/v1/orders`, `/orders/:id` | staff | List, read, create (server prices everything) |
| POST | `/api/v1/orders/:id/lines`, `/send`, `/lines/:lineId/remove`, `/void` | staff | Add food, send to kitchen, remove a line, cancel the order |
| POST | `/api/v1/orders/:id/customer`, `/request-bill`, `/picked-up` | staff | Delivery customer, ask for bill, takeaway collected |
| POST | `/api/v1/orders/:id/discount`, `/discount/remove`, `/open-item` | staff + manager PIN | `discounts`, `openItem` |
| POST | `/api/v1/orders/:id/lines/:lineId/ready`, `/ready` | kitchen, manager | Mark dishes ready |
| POST | `/api/v1/orders/:id/pay` | staff | Pay (server calculates change; sends the tax invoice when on) |
| GET | `/api/v1/orders/:id/receipt?format=json\|text\|escpos`, `/kitchen-ticket` | staff | `receiptPrinting` |
| GET | `/api/v1/kitchen/tickets` | kitchen, manager, cashier | Kitchen screen |
| GET, POST | `/api/v1/customers`, `/customers/:id` | staff | Delivery customers by phone |
| GET, POST | `/api/v1/reports/summary`, `/reports/day-close`, `/reports/day-closes` | manager (reading: cashier too) | Day report and closing the day |
| GET, POST | `/api/v1/credit/customers…` | manager, cashier | Udhar accounts (`creditUdhar`) |
| GET, POST | `/api/v1/fiscal/unsent`, `/fiscal/orders/:id/retry` | manager | Tax invoices (`taxIntegration`) |

## Next steps

- [x] Staff sessions with signed tokens and PIN lockout; roles (waiter, cashier, manager, kitchen)
- [x] Order screen, saved orders per table, removing sent food with a manager PIN
- [x] Tables, takeaway and delivery from the API
- [x] Menu, staff, reports and closing the day for managers
- [x] Kitchen screen, discounts, receipt and kitchen ticket printing, stock, deals, open items, udhar
- [x] Sales tax on the bill and tax authority invoices (format to be checked, see above)
- [x] Safe resends and an offline app shell
- [ ] Payment screen (`design/05`, `06`; see `features/payment/README.md`). The order screen's Pay button already opens `/payment/<orderId>`, and `POST /orders/:id/pay` is ready.
- [ ] Tax QR code on the bill; separate card and cash tax rates
- [x] Offline ordering: orders saved on the tablet with a Pre Bill slip, synced later
- [ ] Native-speaker review of the Urdu and Balochi text
