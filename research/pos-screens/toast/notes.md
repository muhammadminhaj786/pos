# Toast POS: screen research notes

All images are real product UI screenshots from Toast's own help content. `support.toasttab.com` blocks automated fetches (Cloudflare 403), so the images were taken from Toast's Intercom mirror (Toast Central) and from Toast's platform docs (doc.toasttab.com). Some help images carry Toast's orange numbered annotation circles, which are not part of the UI.

## Files

| File | Source page | What it shows |
|---|---|---|
| 01-order-entry.png | https://intercom.help/toast-central/en/articles/9300261-manage-orders-with-toast-pos | Light-mode order screen. Check on the left (Ch. #1, Dining, items, Hold / Stay / Send, subtotal, Fast $$, Discount, big navy **Pay $21.40**). On the right are 3 stacked button bands: Menus (FOOD, DRINKS...), Groups (pastel colour tiles) and Items (white tiles). Search bar and "Open Item" at the top. |
| 02-item-modifiers.png | same | Modifier screen for "Al Pastor Taco Plate". Qty stepper (- 1 +), Details / Repeat / Remove, blue Done. Option groups (Side Choice, Dining Option, Course, Split, Special Request) and modifier tiles (Bacon, Side Salad, Mexican Slaw, Elote...). The selected tile has a dark outline only. |
| 03-check-details-dark.png | same | Dark-mode check panel: table A5, 2 guests, server name, Svc charge / Split / Discount chips, red TEST MODE banner, Hold / Stay / Send, Print, Pay $25.50. |
| 04-table-order-dark.png | same | Dark-mode table order (A2, 4 guests) with the overflow menu open (Dine In, Change customer, Schedule, Tax exempt, Void order). Menu tiles in muted colours (deep purple, brown, olive, navy). |
| 05-handheld-order.png | same | Toast Go handheld: the check is on top (green highlighted sent items), the "Add items" sheet slides up from the bottom with coloured group tiles, and Hold / Stay / Send are pinned at the bottom. |
| 06-floor-plan-table-service.png | https://intercom.help/toast-central/en/articles/9308458-manage-tables-with-toast-pos | Dark floor plan. Tabs for Main dining room / Bar / Patio. Tables are drawn as circles and rectangles. Occupied tables are filled green, red or mustard and show guests, time and server. Empty tables are dashed outlines. A "My tables / Other tables" list sits on the left. |
| 07-payment-dark.png | https://intercom.help/toast-central/en/articles/14726250-manage-payments-with-toast-pos | Payment screen: "Balance due $20.00", a large numeric keypad (1-9, C, 0, 00, backspace) plus quick-cash $5 / $10 / $20, and tender buttons (Credit, Cash, Gift card, House account...). Split evenly / Rewards / Service charge are along the bottom. |
| 08-all-checks-list.png | same | "All checks" table: Open / Paid / Closed tabs with counts, colour badges for order type (DLVRY green, T-OUT, CURB purple), and delivery-app logos. |
| 09-kds-screen.png | https://doc.toasttab.com/doc/platformguide/platformKDSOverview.html | Light KDS (Expediter). Ticket cards have a yellow header (guest, check number, elapsed timer, PAID / NOT PAID chip), a red "FIRE 6:06" line, course group bars and large item text. Modifiers are in red, done items get a green tick, and a fulfilled ticket turns green. An all-day count strip (Rice 7.5, Chicken Wings 6) and big round page buttons sit at the bottom. |
| 10-login-pin.png | https://intercom.help/toast-central/en/articles/9308188-clock-in-and-out-for-shifts-and-breaks | Passcode login: "Enter your passcode" with 6 dot indicators, a large 3x4 grey keypad, restaurant logo on the left, a Timeclock button and a blue Go button. |
| 11-kds-dark.png | https://doc.toasttab.com/doc/platformguide/platformKDSOverview.html | Dark KDS (drive-thru). The ticket header colour shows age (brown/olive = older, grey = new). A quantity of 2 is shown in red. Modifiers get green tick dots when done. |

## Colour palette observed (approximate)

- Light theme: canvas `#E3E3E3`, panels and tiles `#FFFFFF`, text `#212121`, secondary text `#6B6B6B`.
- Primary action (Pay): navy/royal blue `#2F44A6`. In dark mode it is light periwinkle `#8FA8F0`.
- Brand accent: Toast orange `#FF4F00` (Send / Stay icons, annotations).
- Menu-level tiles: FOOD salmon `#E07B6E`, DRINKS blue `#7FA6E0`.
- Group tiles (pastels): pink `#F9E3E3`, mint `#E0F4D6`, butter `#FFF6B5`, lavender `#E9E1F8`, peach `#F6DCC0`, sky `#E3EEF8`, grey `#D6D6D6`.
- Dark theme: background `#000000`, panels `#1F2126`, tiles `#33363C`, muted category colours (plum `#4B2F6B`, brick `#6B2E22`, olive `#3D5A23`, navy `#2C3E66`).
- Table status: green `#2E6B2E`, red `#8C2A2A`, mustard `#7A6420`.
- KDS: header yellow `#FFD54F`, done-green fill `#D6EDCB`, FIRE text red `#B00020`, NOT PAID chip pink `#FDE2E4`, item highlight green `#6DB51E` and amber `#E6A817`.
- Test mode banner red `#A23B3B`. Hold icon red `#E53935`.

## Layout patterns

- **Split screen: check on the left (about 1/3 of the width), menu on the right (about 2/3).** The money actions (Pay, Send) are always at the bottom of the check column.
- **Three-tier menu drill-down on one screen** (Menu > Group > Item), shown as three stacked bands, so staff never leave the screen.
- Item modifiers replace the menu area (the check stays visible), with group tabs on top and option tiles below.
- Hold / Stay / Send are a fixed trio, each with a small coloured icon.
- Payment uses a **big calculator keypad and quick-cash denominations**, with a large "Balance due" headline.
- Floor plan uses real table shapes. Colour fill = has a check. Dashed outline = free. Server initials and elapsed time are shown on each table.
- KDS uses a card grid, oldest ticket first, with the age shown in the header colour and big readable item text, plus page buttons.
- Light and dark modes are both supported.

## What works for low-literacy, fast-paced staff

- Colour-coded group tiles: staff can learn "pink = starters, mint = salads" without reading.
- The menu tiers are visible all at once (no hidden navigation), so there is no "where am I?" moment.
- The numeric keypad PIN login is large, has visible dot progress and needs no typing of names.
- The payment keypad with quick-cash buttons ($5 / $10 / $20) means one tap for common notes. This maps well to PKR notes (500 / 1000 / 5000).
- On the KDS, the ticket header colour changes with age, the item text is very large, and done items get ticks. Cooks can read it from a distance.
- Pay is always one big, high-contrast button with the amount printed on it.
- Floor plan tables show status by colour and are big targets.

## What would NOT work

- **Text-only tiles almost everywhere.** Menu, group and item tiles have no icons or photos, and the labels are small (about 13-14 px), left-aligned, in mixed case. Low-literacy staff must read.
- **Too many secondary actions.** Overflow menus, chips (Svc charge, Split, Discount, Tab name, Schedule order), and three similar-looking buttons (Hold / Stay / Send) whose meaning is subtle and depends on English words.
- Pastel group tiles have low contrast against the white item tiles. The selected state is just a thin dark outline and is easy to miss.
- The dark mode uses muted, similar-looking category colours, so the colour-coding advantage is lost.
- Long modifier names are truncated with "..." in the tiles.
- The "All checks" list is a dense data table with small type and delivery-app logos, which is a manager tool shown to everyone.
- Icon glyphs are tiny line icons that carry little meaning without the text next to them.
