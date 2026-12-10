# Lightspeed Restaurant (K-Series): screen research notes

Lightspeed has the best public screenshot coverage of the four. The K-Series help center (a Zendesk site) embeds full-resolution, unannotated iPad screenshots, and the App Store listing shows the main order screen. Every target screen was found: login, floor plan, order entry, modifiers, payment with change, and KDS.

## Files

| File | Source page | What it shows |
|---|---|---|
| 01-order-entry-table.png | https://apps.apple.com/us/app/id1486190847?platform=ipad | Dark table-service order screen, **3 columns**: (1) the order list (Table 13, Indoor) grouped by Course 1 / Course 2 with seat labels, tax and total, and a **numeric keypad** below with Edit order, blue **Fire course** and **Tables**. (2) A vertical category column of **solid colour blocks** (Drinks and Brunch blue, Salads / Main courses / Menus tan, Sides salmon, Msgs). (3) An item grid of large dark tiles with a **colour underline bar** (Fruit Lemonade, Ginger Ale...). A seat selector (Table / 1 / 2 / +) is above the items. |
| 02-order-edit-mode.png | same | EDIT MODE: the menu is dimmed and the order shows selection circles per item, with Assign to / Transfer / Remove buttons and grouping by seat. |
| 03-floor-plan.png | same | Floor plan (marketing): Indoor / Outdoor tabs, numbered round and rectangular tables with a "guests / seats" count (7/7), green person badges for assigned servers, and dots for tables waiting. |
| 04-floor-plan-live-status.png | https://k-series-support.lightspeedhq.com/hc/en-us/articles/41164806664859 | Real POS floor plan. Free tables are grey with the table number and seat count. Table 9 is **orange** with a timer (0:37) and a "Take payment" chip. Table 11 is **green** (1:21) with a "Visit table" chip. Server initials badges (GJ, FE). Top nav: Log out, Floor plan, Orders, Customers, Receipts, Preferences, + New order. |
| 05-login-clock-in.png | same | Clock-in screen when the sales period is closed: a friendly illustration (food truck), "Sales period is closed", one big electric-blue **Clock in/out** button, and a device info sidebar. |
| 06-login-user-select.png | same | User select screen: "Welcome! Tap an active user..." with **name tiles** (George + MANAGER badge + lock icon), sort toggles, and three huge bottom buttons: Clock in/out, View floor plan, Scan QR code (badge login). |
| 07-order-entry-direct-sale.png | same | Real Direct-sale (quick service) screen: Default tag / Add allergens / Add notes chips, an empty order, a keypad with C (red), Tab name, Tables (blue), **EN Cash** and **Lightspeed Payments** (green) as quick-pay buttons. The category column is bright blue blocks, items are big dark tiles with a blue underline, and "Pay - € 0.00" is at the bottom right. |
| 08-item-modifiers.jpg | https://k-series-support.lightspeedhq.com/hc/en-us/articles/51623634913051 | Modifier screen (light): the item summary card on the left (Chicken Shawarma 12.99, green "Extra sauce" tag, Total 13.99), Duplicate, Add another item, and a big indigo **Add to ticket**. On the right are the modifier group title, the rule text "Select up to 1 items (Optional)" and large option tiles with the price. The **selected tile is filled solid blue**. |
| 09-payment-cash-change.jpg | https://k-series-support.lightspeedhq.com/hc/en-us/articles/360050308894 | Payment screen, 3 columns: Order summary (Items / Covers), Payment methods (Cash: EN Cash selected, GBP; Other: Gift card, Invoice), and amounts: Payment amount, **Received amount with quick-tender grid (Custom, 31.50 exact, 32, 40, 50, 51, 100, 200)**, Add tip, **Change 0.00**, Print receipt toggle, and a big green **Pay - € 31.50**. |
| 10-kds-ticket-mode.png | https://k-series-support.lightspeedhq.com/hc/en-us/articles/4418238868763 | KDS "receipt mode", dark. White ticket cards with a header (guest count, table), large items, modifiers with an arrow (↳ Medium well) and **HOLD** sections greyed out. The **footer bar colour shows the course and elapsed time** (yellow, amber, lime green). Delivery tickets have a blue name bar and a red "DELIVERY ASAP (-10M)" bar. The header shows pending stats (8 pending orders, avg / max pending). |
| 11-kds-production-mode.png | same | KDS "production mode": one card per item (quantity big on top, then the item name centred, bold), with the timer footer colour going from green to lime, yellow, amber and orange as it ages (0 → 42 min). A recently-acknowledged history strip is at the bottom. |

## Colour palette observed (approximate)

- Dark UI base: background `#1C1C1E`, panels `#2C2C2E`, tiles `#3A3A3C`, text `#FFFFFF`, secondary `#8E8E93`.
- Primary / brand: electric indigo `#3A1FFF` (Clock in, Tables, Add to ticket), selected blue `#0A3BDB`, iOS blue links `#4C8DFF`.
- Money / confirm: green `#2E7D32` (Pay, EN Cash, Lightspeed Payments).
- Destructive / clear: red `#E53935` ("C" key, Log out, Cancel).
- Category blocks: blue `#6E9FD4`, tan `#B89573`, salmon `#D9895F`, bright blue `#0038DB`, white `#FFFFFF` (Reservations).
- Item underline bars: orange `#E8A24A`, teal `#3BAE8A`, red `#E5484D`, light blue `#8DB7E8`.
- Light UI (modifiers, payment): background `#F2F2F7`, cards `#FFFFFF`, selected `#3A1FFF` / `#0A3BDB`.
- Floor plan status: busy orange `#8A4E24` with `#F08A24` border, served green `#16692A` with `#2DBE4A` border, free grey `#4A4A4C`.
- KDS timer ramp: green `#7EE787`, lime `#B2FF00`, yellow `#F6EF00`, amber `#F4B400`, orange `#EA6A0C`, red `#E00000` (ASAP late). Name bars blue `#63AEFF`. Greyed hold text `#A0A0A0`.

## Layout patterns

- **Three columns: order + keypad | category blocks | item grid.** The categories are one tall column of fat colour blocks, so there is a single drill level.
- **Numeric keypad always on the order screen.** Type a quantity, then tap an item, or type an amount, then tap a payment type ("Use keypad to apply quantity, table or payment").
- **Quick-pay buttons (Cash, Card) right on the order screen.** The common case of an exact-cash sale takes one tap.
- The modifier screen is a full-screen modal: summary on the left, options on the right, the rule ("select up to 1") stated, and one big confirm button.
- The payment screen reads left to right (what → how → how much / change) with a denomination grid and the **change shown big**.
- The floor plan uses real shapes. Colour shows the service stage, and there is an **action chip on the table itself** ("Take payment", "Visit table").
- The login is a **tap-your-name tile grid** plus a big Clock in button and QR badge login. No typing is needed.
- The KDS footer colour ramps with time, and there are two views (by ticket or by item).

## What works for low-literacy, fast-paced staff

- **Tap your own name tile (or scan a QR badge) to log in.** There is nothing to read or type, and the QR badge suits staff who struggle with PINs.
- Category blocks are big and solid-coloured. The item tiles are large, the text is centred, bold and large (about 18-20 px), and a colour bar links each item to its category.
- **The cash quick-tender grid with an exact amount, round-ups and a large "Change" figure.** This removes mental arithmetic, which is the most error-prone moment for cashiers.
- The modifier screen spells out the rule, the selected option is a solid fill (very obvious), and there is one big "Add to ticket" button.
- **Table action chips ("Take payment", "Visit table")** tell the server what to do next, and the colour reinforces it.
- **KDS heat-map timer footers** (green to orange to red) can be understood without reading. Production mode shows one big item per card.
- The red "C" and the green Pay keep consistent semantic colours across screens.

## What would NOT work

- **Item tiles are text-only** (no photos or icons). Recognition still depends on reading English names.
- The order panel is dense: small chips (Default tag, Add allergens, Add notes, Assign customer) are cut off, and the course / seat / shared labels are small grey text.
- Many abstract English concepts are visible at once: Fire course, Default tag, Covers, Sales period, Condensed view.
- Dark grey tiles on a near-black background have low separation. The selected state of items is not very obvious in dark mode.
- The payment screen has many controls (toggles, a partial-payment edit, tip, print receipt), which is too much for a simple cash sale.
- KDS item names are abbreviated ("Mshrm Bgr"), which is hard for staff with low literacy.
- Mixing light-mode modals (modifiers, payment) with the dark-mode main screen is visually jarring.
