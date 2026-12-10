# Restroworks (formerly Posist) (India) — design notes

Enterprise cloud POS. The images are real UI shown inside hardware mockups (from review sites). There are also older real screenshots from Posist's own Play Store apps (Posist-Lite tablet and the "mini POS" phone app).

## Files

| File | Source | What it shows |
|---|---|---|
| 01-order-entry-billing.jpg | SoftwareSuggest, https://www.softwaresuggest.com/restroworks (`restroworks-20260406003507.jpeg.jpg`) | Main billing screen on a 15" terminal. Tabs: Table / Take Out / Delivery. Text-only item grid (white), category rows (blue), super-category row (dark slate). Order lines with **green + / red −** buttons, @rate, amount and a green chat icon for a KOT note. A "Bill Detail" box (Subtotal, Discounts, Tax, **Total ₹4662**), Waiter dropdown, offer code, CRM search. Big green **"Billing"** button with a ₹-bag icon. |
| 02-floor-plan.png | GetApp, https://www.getapp.com/retail-consumer-services-software/a/restroworks-1/ (`ProductScreenshot/fbb66dd8...png`) | Graphical floor plan on a dark background: real table shapes (round, square, sofas, booths) with plants and doors. Tables coloured by status (white, pink, yellow, lavender, teal). Area tabs: Take Away / Delivery / In-House / Terrace. |
| 03-kds-kitchen-display.png | GetApp (`ProductScreenshot/68202023...png`) | KDS: grid of tickets with a coloured header per channel (green dine-in, purple takeaway, orange delivery, pink). Each header carries table, bill and KOT no., and a **BUMP** button. |
| 04-kds-browser.webp | https://www.restroworks.com/kitchen-display-system/ (`KDS%20Dashboard-1.webp`) | Newer KDS: order columns with Bump / Print / Bump & Print, per-item checkboxes, pastel tint by age/status, timers. |
| 05-multi-device-order-entry.png | SoftwareSuggest (`restroworks-20240401095304.png`) | Same billing UI on desktop, laptop, tablet and phone (responsive). |
| 06-kiosk-menu-photos.png | GetApp (`ProductScreenshot/3f834692...png`) | Self-order kiosk: left category rail with photos, large food-photo grid (tacos, burritos). Contrast with the text-only staff POS. |
| 07-posist-lite-tables.png | Google Play, Posist-Lite, https://play.google.com/store/apps/details?id=com.ionicframework.posistlite (1/3) | Tablet table picker: plain numbered tiles 1–24, with tabs Table / Delivery / Takeaway. |
| 08-posist-lite-order-entry.png | Same (2/3) | Tablet order entry: text item grid (grey), category grid (blue/teal), KOT list with red delete, ± qty, total and tax, and a green **PrintBill** button with a money-bag icon. |
| 09-minipos-tables-phone.png | Google Play, Posist mini POS, https://play.google.com/store/apps/details?id=com.ionicframework.minipos899849 (2/3) | Phone table view with vertical floor tabs (Table First Floor / Lounge / Terrace). Busy tables are tinted (lavender or green) and show **elapsed time, ₹ amount and waiter name** (1:56, ₹1011/-, SURESH). |
| 10-minipos-order-kot.png | Same (3/3) | Phone order entry: blue category chips, grey item buttons, a qty table with green +/red −, a KOT Comment field, a customer mobile search, and a bottom bar "Net Amt: 5 No. ₹542" plus a teal **PrintKot** button. |
| 11-minipos-login.png | Same (1/3) | Login: subdomain / username / password, "Login & Rock!" button. Typed credentials, no PIN pad. |

## Palette (approx.)
- Primary blue `#1E88E5`, dark slate `#37474F`, teal header `#26A69A`
- Action green `#2DBE60` (Billing / + / PrintBill), destructive red `#E53935` (− / delete)
- Floor plan: near-black canvas `#1B1B1B`, table pastels pink `#F8C9B5`, yellow `#FFF3A8`, lavender `#B9A9F0`
- KDS channel headers: green `#4CAF50`, purple `#7E3FF2`, orange `#F57C00`, magenta `#E91E63`

## Layout patterns
- Three-tier menu: super-category row, then category row, then item grid. Each tier has its own colour band.
- Order list on the right, with every line having + / − buttons and a note icon.
- Floor plan is a literal map of the room. Kitchen tickets are coloured by order channel.
- One huge green "Billing"/"PrintBill" button anchored bottom right.

## Local-language support
None seen. English only; ₹ symbol. Enterprise focus (global chains: Nando's, Taco Bell etc.).

## Works for low-literacy, cash-heavy staff
- Colour-coded + (green) and − (red) qty buttons are understood without reading.
- The graphical floor plan matches the real room, so staff can find "the table by the plant" spatially.
- Busy-table tiles show time, amount and waiter, which supports glanceable status.
- The money-bag icon on the bill button links the action to cash.
- KDS colour by channel (dine-in, takeaway, delivery) is readable from across a kitchen.

## Does not work
- Dense, small, text-only item buttons (more than 20 per screen, around 9 pt text). Very hard for low-literacy staff.
- Three stacked colour bands of categories are confusing; the hierarchy is not obvious.
- Login needs a "subdomain" plus username and password. Unsuitable for shared counter staff (needs a PIN or photo login).
- Notification popovers and CRM/offer-code fields crowd the cashier's main screen.
- The dark floor plan with many pastel colours has no visible legend.
