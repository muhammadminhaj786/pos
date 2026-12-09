# payment feature

Next to build (see `design/05-payment.png`, `06-done.png`):

- `components/cash-notes.tsx` (uses `BANKNOTES` from `@pos/shared`), `change-due.tsx`
- `api/` — `POST /orders/:id/pay` (change is computed on the server)
- `index.ts` — public exports only
