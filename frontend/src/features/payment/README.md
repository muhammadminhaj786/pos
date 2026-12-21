# payment feature

`/payment/[orderId]`: the cashier picks how the customer paid and confirms. That closes the bill.

- Methods come from `pos.config.ts` → `features.cashPayment / bankPayment / walletPayment / cardPayment`.
  Raskoh: Cash, Bank (transfer) and Easypaisa. Cash is picked first, so the usual case is one tap.
- `POST /orders/:id/pay` with `received = total` (no change to work out). The server re-checks the total:
  if food was added on another tablet it answers `ORDER_CHANGED`, and the screen reloads the bill.
- After paying: Print bill (when `receiptPrinting` is on) or Next order.
- No card processing and no payment gateway: this only records how the money came in.
