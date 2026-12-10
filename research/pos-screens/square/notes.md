# Square for Restaurants: screen research notes

Square's help-center articles (squareup.com/help) are text-only and have no embedded UI screenshots. The images below come from Square's own restaurant marketing pages (polished but real product UI), the App Store listing, and a third-party hands-on review (mobiletransaction.org) that has real device screenshots. I could **not** find public screenshots of Square's staff passcode screen, its item-modifier screen or its cash tender / change screen.

## Files

| File | Source page | What it shows |
|---|---|---|
| 01-floor-plan.png | https://squareup.com/us/en/point-of-sale/restaurants | iPad floor plan. Dining room / Patio tabs. Tables are **solid colour blocks** with a big bold label ("Table 21") and the elapsed time. Black = open, light grey = free, purple, green "Printed", orange, red = old (1:05). Bar seats are drawn as circles. Bottom nav: Log out, Floor plan, Orders (badge), Transactions, Items, More. |
| 02-order-entry-photo-grid.png | same | Order entry (Lunch). Large **solid colour category tiles** (Salads orange-red, Sandwiches orange, Beer and wine maroon, Beverages blue, Bowls red, Desserts magenta, green Discounts, cream Scan) showing an item count. **Photo item tiles** with the name on the photo. Check on the right, with Check / Actions / Guest tabs and a big blue **Pay** button. |
| 03-order-entry-dark-bar.png | same | The same layout in dark mode for a bar (Bar 9). Drink photo tiles (IPA, Rosé, Martini...). |
| 04-order-entry-burgers.png | same (hero image) | The same light layout with burger photos. The check line shows the modifier "No onion" as grey sub-text. A badge "2" on the Double Bacon tile shows the quantity already on the order. |
| 05-kds-expeditor.png | https://squareup.com/us/en/point-of-sale/restaurants/kitchen-display-system | Square KDS on a wall-mounted display. Dark grid of white tickets with coloured headers (red = late, yellow, blue = pick-up, purple = delivery). Modifiers are in red. An all-day item count sidebar is on the left. |
| 06-kds-ticket-states.png | same | Close-up of KDS tickets. Red header (late, 11:02), orange header (7:38) and grey/white (on time). Large item text with the qty in front. Completed items are greyed out with a tick. "Recall ticket" and "2 more items" links. The special-request note is in italics. |
| 07-kds-in-kitchen-photo.png | https://squareup.com/us/en/point-of-sale/restaurants/features | Context photo: a cook in gloves tapping the KDS. This confirms the touch targets must work with gloves and greasy hands. |
| 08-payment-customer-display-photo.png | https://apps.apple.com/us/app/id335393788?platform=ipad | Customer-facing payment screen on Square Stand: big total $32.85, itemised list, Tap / Insert prompts. |
| 09-handheld-table-order-photo.png | https://squareup.com/us/en/point-of-sale/restaurants/bars | Square Handheld: Table 1 with Menu / Check(2) / Actions / Guest tabs and a blue Send button. Photo grid of drinks. Category chips (Drinks / Starters / Entrées) at the bottom for thumb reach. |
| 10-split-bill.webp | https://mobiletransaction.org/square-for-restaurants-review-uk (2019 screenshot, older UI) | Split bill: two side-by-side cheque columns with radio circles per item (seat labels), Save Bill per column, Save All. |
| 11-sale-screen-ipad.webp | same (2026 hands-on) | Real iPad sale screen (dark). Category tiles (Pastries & Cakes yellow, Hot Drinks brown, Cold Drinks teal), items as dark tiles or photos, shortcut tiles (Add custom amount, Student Discount, Void cheque, Service Charge). The bill shows modifiers ("Large", "Takeaway"). Print / Pay / white **Send** buttons. "Printer issue" warning at the top. |
| 12-check-actions-menu.webp | same | Real device photo of the Actions tab: pill buttons (Clear new items, Move, Void bill in red, Assign, Comp bill, Split bill, Reprint ticket, Scan, Sort basket) and Details (Name & notes, Dining option, Discounts, Customer). |

## Colour palette observed (approximate)

- Light UI: background `#FFFFFF`, panel grey `#F5F5F5`, text `#1A1A1A`, secondary `#6E6E6E`.
- Primary action (Pay / Send / links): Square blue `#006AFF`.
- Category tiles: coral `#F2583E`, orange `#FFA03C`, maroon `#9E0F3B`, sky blue `#2B9AF3`, red `#CC0023`, magenta `#D63BB0`, green `#00B23B`, cream `#FFF1E4`.
- Dark UI: background `#000000` / `#121212`, tiles `#1F1F1F`, item tiles tinted dark brown `#3A2A10` / dark teal `#0E3B33`.
- Floor plan status: open black `#141414`, free `#E8E8E8`, purple `#8A1FE0`, printed green `#00B23B`, warning orange `#FFA03C`, late red `#CC0023`.
- KDS headers: late red `#CC0023`, warning orange `#FFA040`, normal light grey `#F2F2F2`, delivery lavender `#D9C2F0`, pick-up blue `#7CC4F5`. Modifier text red `#D0021B`.

## Layout patterns

- **Menu grid on the left (about 2/3), check on the right (about 1/3), and a bottom tab bar** (Floor plan / Menu / Orders / Transactions / More). This mirrors Toast's layout.
- **Two-level grid on one page:** the top rows are big category tiles (some span 2 columns), and photo item tiles are below. A single scroll, no drill-down.
- The check panel has tabs (Check / Actions / Guest) to hide secondary actions.
- On the floor plan, the whole table is a solid filled block with text inside, and colour shows the timer state.
- The KDS uses a ticket grid. The header colour shows lateness, there is an all-day summary sidebar, and items are struck or greyed when done.
- The handheld puts the category chips at the bottom (thumb zone) and a single Send button at the top right.

## What works for low-literacy, fast-paced staff

- **Food photos on item tiles.** This is the strongest recognition aid for staff who read slowly. They can find "the burger" by the picture.
- **Big saturated colour blocks** for categories and table states. They are easy to tell apart at a glance and stay distinct in light and dark modes.
- Floor plan tables are filled blocks with large bold numbers and timers, so the "which table is waiting longest" question is answered by colour (green, orange, red).
- The quantity badge on an item tile ("2") gives instant feedback that a tap registered.
- One dominant blue Pay button, always in the same place.
- KDS: lateness is shown by header colour (red / orange / white), items are big, done items are greyed out, and the targets suit gloved taps.

## What would NOT work

- **White text over busy food photos** (with only a gradient behind it) has poor contrast, and some labels become unreadable ("Lotus flower salad" over leaves).
- Photo quality depends on the restaurant uploading good photos. Missing photos make the grid inconsistent (some tiles have a photo, some are text-only, as in 11-sale-screen).
- The Actions tab holds a **wall of similar grey pill buttons** with small icons and English labels. "Comp bill", "Void bill", "Clear new items" and "Move" are hard to tell apart, and a destructive action (Void) sits right next to harmless ones.
- The bottom nav and tab labels (Transactions, Actions, Guest) are small, abstract English words.
- The item count text on category tiles ("4 items") is tiny, low-value text.
- The split-bill screen relies on small radio circles and reading the item names.
- Tab-based hiding (Check / Actions / Guest) means staff must remember where functions live.
