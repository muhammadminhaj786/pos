# CORN POS (Pakistan, cornpos.com — Arfa Software Technology Park, Lahore) — design notes

An established Pakistani restaurant POS (clients listed on its site include Gloria Jean's, Second Cup, Khan Baba, Cafe Beirut). It advertises FBR / PRA / SRB / KPRA tax integration and offline mode. Real screenshots come from its waiter/tableside app "Corn Pos TableTab" on Google Play. The website mostly has illustrations and small device mockups. Urdu is "available upon request" per the vendor's llms.txt, but no Urdu screenshot was found.

## Files

| File | Source | What it shows |
|---|---|---|
| 01-login-fingerprint.png | Google Play, https://play.google.com/store/apps/details?id=com.corn.cornpos (1/4) | Orange gradient login: username, password, "Continue", and a **fingerprint login button** beside it. |
| 02-pending-orders-kot-dashboard.png | Same (2/4) | Dashboard header with location ("F5 Cafe – DHA IV"), attendee name and role (Cashier), date and time. "Pending Orders: 31". A 2-column grid of order cards, each with an orange header ("Order # 1518 KOT: 8"), type (Take Away / Table # F4) and **elapsed time (34:34:11)**. Bottom tabs: Dashboard / TakeAway / Dine In. |
| 03-table-selection-floors.png | Same (3/4) | "Selection": select customer, **covers stepper (− 1 +)**, floor tabs (All / First Floor / Second Floor / Basement) and plain table code tiles (F1, S1, B2, B1, B3 ... A01). |
| 04-order-entry-deals-photos.png | Same (4/4) | Dine-in order: orange header with "Basment Table: B2, Order # 0, Table Covers: 1, Order Time". Search, category tabs (**Deals**, BBQ, BEEF BURGERS (FP), BEVERAGES). "Walking Customer" and "Item Selected: 0". **Deal sub-tabs (2 Large Pizza Deal / BURGER 2233 / Block Buster)** with choice-group chips (Pizza Flavour / Beverages). A 2-column grid of **photo + name** cards. Bottom nav: Dine In / Selection / Order Detail / Menu. |
| 05-tableside-tablet-order.jpg | https://www.cornpos.com/ (`assets/img/mainsite/table-side-order.jpg`) | Small mockup of the tablet POS (rotated, on a table): dark-red category rail, list of items, "UPSALE ITEM" panel with a food photo. Low resolution. |
| 06-owner-app-insights-collage.jpg | https://www.cornpos.com/ (`assets/img/mainsite/insight.jpg`) | Marketing collage of the owner insights app, login and order screens (small). |

## Palette (approx.)
- Brand burnt orange `#E0592A` (headers, active tab), gradient to `#F08A3C`
- Dark maroon rail (tablet) `#7A1E1E` / red `#C8312F`
- Neutral cards `#F2F4F7`, item card grey `#B0B0B0` with white bold text
- Text near-black `#1A1A1A`, secondary grey `#7C8796`

## Layout patterns
- Mobile waiter app with bottom navigation, following the steps: Dine In, then Selection (table and covers), then Menu, then Order Detail.
- **Deal builder**: pick a deal, then fill choice groups (Pizza Flavour, Beverage) from photo cards. This is the key Pakistani "deal" pattern (2 Large Pizza + drink).
- Context header always shows table, covers, order no. and time.
- Pending orders as cards with a running clock.

## Local-language support
Not visible in any screenshot. The vendor says Urdu is available on request. Note the typo "Basment" (from customer-entered data), which shows that real menus/floors are typed by owners in mixed English.

## Works for low-literacy, cash-heavy staff
- **Deals as a first-class tab and builder.** Pakistani fast-food menus are deal-driven.
- Photo cards for menu items.
- Fingerprint login avoids typing a password (good for shared devices and low literacy).
- Covers stepper with big − / +.
- Persistent header so staff always know which table they are on.

## Does not work
- Grey item cards with white bold text: poor contrast, and the photo is cropped to a third of the card.
- Table tiles are bare codes (F1, S1, B2) with no status colour, amount or time. Staff must remember which is occupied.
- Elapsed time shown as "34:34:11" (hours:min:sec) is noisy and hard to read.
- Category names are ALL CAPS, truncated, and include internal codes ("BEEF BURGERS (FP)", "BURGER 2233").
- Order-type terms like "Walking Customer" / "Take Away" are English-only.
