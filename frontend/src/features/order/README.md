# order feature

Next to build (see `design/03-order.png`, `04-item-options.png`, `07-remove-confirm.png`):

- `components/category-rail.tsx`, `item-grid.tsx`, `order-panel.tsx`, `item-options-dialog.tsx`
- `hooks/use-order.ts` — cart state (client)
- `api/` — `GET /menu/categories`, `GET /menu/items`, `POST /orders`
- `index.ts` — public exports only
