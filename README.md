# Restaurant POS

Touchscreen POS for restaurants. It is built for staff with little schooling: big buttons, pictures, colour plus icon plus word on everything, and 3 languages (English, Urdu, Balochi). Pashto and Punjabi are planned.

The designs are in [`design/`](design/). Start with `design/00-style-guide.png`.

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
| `theme` | Every colour. List only the ones you change. A colour that makes text hard to read gives a terminal warning. |
| `features` | On/off switches. **Off = hidden on the tablet and refused by the API.** |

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

## API (v1)

| Method | Path | |
|---|---|---|
| GET | `/health` | Liveness check |
| GET | `/api/v1/menu/categories` | Categories with names in all languages |
| GET | `/api/v1/menu/items?categoryId=` | Menu items |
| POST | `/api/v1/orders` | Create an order (server calculates the total) |
| POST | `/api/v1/orders/:id/pay` | Pay (server calculates change) |
| GET | `/api/v1/staff` | Staff tiles for the login screen |
| POST | `/api/v1/staff/login` | PIN check |

## Next steps

- [ ] Sessions: `@fastify/jwt` or cookie session, and rate-limit PIN attempts
- [x] Order screen: categories, item cards, Half/Full and extras, remove confirmation, send to kitchen (`design/03`, `04`, `07`)
- [ ] Payment screen (`design/05`, `06`; see `features/payment/README.md`). The order screen's Pay button already opens `/payment/<orderId>`.
- [ ] Orders already sent for a table: load them on the order screen; removing a sent item needs the manager PIN (`design/07`)
- [ ] Takeaway / Delivery buttons on the tables screen should open `/order/takeaway` and `/order/delivery` (the order screen already supports both)
- [ ] Tables module in the API (the frontend uses `mockTables` for now)
- [ ] Offline mode (service worker + local queue), since restaurant Wi-Fi drops
- [ ] Receipt printing (ESC/POS)
