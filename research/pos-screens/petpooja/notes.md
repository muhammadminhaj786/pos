# Petpooja (India) — design notes

Market leader for Indian restaurants (Windows/Android billing POS, "POSS"). The core POS billing app is **not** on Google Play (it is installed from Petpooja directly), and there is no public help-centre with screenshots. Real screenshots were found only for the table view and the owner (Merchant) app. Petpooja's own website uses **stylised illustrations** of the billing, KOT and captain screens. They show the intended layout, but they are not pixel-true.

## Files

| File | Real or illustration | Source | What it shows |
|---|---|---|---|
| 01-table-view-floor.jpg | **Real UI** (in laptop mockup) | SoftwareSuggest listing, https://www.softwaresuggest.com/petpooja (image `latest_screenshots/petpooja-20250821124900.jpg`) | POS "Table View": table grid grouped by area (A/C, Non A/C, Bar). Tables are colour coded: grey = blank, blue = running, green = printed, beige = paid, yellow = running KOT. Each tile has small print/eye icons. Red "New Order", "Delivery" and "Take Away" buttons, a "Table Reservation" button, and support phone number in the header. |
| 02-running-tables-cards.jpg | **Real UI** | Google Play, Petpooja Merchant App, https://play.google.com/store/apps/details?id=com.petpooja.billing (screenshot 12/12) | Owner web view "Running Tables". Each card shows the invoice no., amount, a big table number in a circle, waiter name, KOT count and duration in minutes. Inactive tables are greyed out. |
| 03-owner-dashboard-payment-modes.jpg | **Real UI** | Same Play listing (screenshot 7/12) | Owner dashboard: total sales, dine-in/pick-up/delivery rings, and a **payment-mode bar list (Cash / Card / Wallet / Credit / Other / Online)**. |
| 04-billing-order-entry-illustration.webp | Illustration | https://www.petpooja.com/poss (`images/billing-software_lg.webp`) | Order-entry concept: search box, item tiles with a red left accent bar, and a bill panel with Dine-in/Delivery/Take away tabs, ± qty steppers, "Total Payable", Cash/Card/Other radio buttons, and two CTAs: **"Save & print"** (dark) and **"KOT & print"** (red). |
| 05-captain-app-illustration.png | Illustration | https://www.petpooja.com/fine-dine-restaurant-software | Captain (waiter) app: tables grouped by area (Garden, Bamboo Room) as big number tiles, a bill with steppers, "Confirm Order", and payment chips (UPI, Cash, GPay, Card). |
| 06-kot-management-illustration.png | Illustration | https://www.petpooja.com/billing | KOT cards: a **table number badge** (AC 7, G 4), order type, biller, **elapsed-time timer**, and item/qty. Status values: "Ready for pickup" / "Food is ready". |
| 07-item-variations-illustration.png | Illustration | https://www.petpooja.com/quick-service-restaurant-software | Variants as price-labelled chips (Small ₹110 / Medium ₹150 / Large ₹220). Add-ons as chips (Peri-Peri ₹89, Regular, Cheesy Fries). The selected chip is solid green. |
| 08-kds-illustration.png | Illustration | https://www.petpooja.com/quick-service-restaurant-software | KDS: order tiles coloured by state (Preparing = yellow, Delivered = green, Ready = blue), with aggregator logos and OTPs. |
| 09-multi-terminal-kot-illustration.jpg | Illustration | SoftwareSuggest (`petpooja-20250821124851.jpg`) | Multi-terminal billing: two counters send KOTs to a master POS. Category list on the left, with "Print bill" / "Print KOT" actions. |

## Palette (approx.)
- Brand red `#E8394A` / deep red CTA `#C8202F`
- Dark navy secondary CTA `#1F2A37`; owner sidebar `#2E3440`
- Table states: running blue `#A9DDF5`, printed green `#B8F0B0`, running-KOT yellow `#FFF59A`, blank grey `#EFEFEF`
- Background white / light grey `#F5F5F5`

## Layout patterns
- Bill on the right, menu tiles on the left, order type as tabs at the top of the bill.
- **Two primary CTAs side by side: "Save & print" vs "KOT & print"**. The kitchen and billing paths are explicit buttons.
- Table view sectioned by floor/area, with a colour legend across the top.
- Running-table cards show amount, table no., waiter, KOT count and **minutes seated**.
- Item tiles are **text-only** (no photos), with a coloured left edge for category.

## Local-language support
None visible. The UI is English only, with ₹ and Indian number grouping (1,20,000). Nothing is shown in Hindi or other Indic scripts.

## Works for low-literacy, cash-heavy staff
- Colour-coded table states, plus a big table number in a circle.
- Cash is the first/default payment option, and the owner sees cash vs card vs wallet split.
- Large separate KOT and Print buttons; a "3-click" flow (order, KOT, bill).
- Minute timers on tables and KOTs, so staff can spot "who has waited too long" without reading.

## Does not work
- Text-only item tiles (no photos or icons), so staff must read English dish names.
- Five similar pastel table colours (blue/green/beige/yellow/grey) with a tiny text legend. Hard to learn and not colour-blind safe.
- Very dense header with many small icon+label tools (Menu on/off, Store status, Live view, Online orders, Hold orders...).
- Small fonts in the real Table View (table labels around 10 px at laptop scale).
