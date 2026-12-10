# Clover (restaurant): screen research notes

Clover's help center (clover.com/en-US/help) renders as **text only**. Rendering it with headless Chrome confirmed the articles (for example "Move orders between tables") contain no UI screenshots, and clover.com blocks plain curl. The images below come from Clover's marketing pages (rendered with headless Chrome) and from Clover's partner site (partners.clover.com). They are real product UI shown on device renders or in photos. **Gaps:** no clear screenshot of the employee passcode screen, the item-modifier screen or a full Clover Dining floor plan (only a small photo, file 04).

## Files

| File | Source page | What it shows |
|---|---|---|
| 01-kds-expo.png | https://partners.clover.com/restaurant-depot/business-types/table-service-restaurants/ | Clover KDS "EXPO - Active tickets" on two display sizes. The ticket header colour shows order type: Delivery green, Pickup red, Curbside yellow, Delivery yellow, Table 7 grey. Items are numbered, modifiers are in blue/grey, and done items have green ticks. Header: "11 Tickets", "Show Completed". |
| 02-payment-flex-customer.png | same | Clover Flex (handheld) customer payment screen: "Sale total $45.66" in big bold type, a contactless icon, wallet and card logos, a "More options" button and the surcharge note. |
| 03-payment-mini-customer.png | same | Clover Mini customer-facing payment screen: Total $45.66 on the left, tap prompt and card logos on the right, "More options". |
| 04-tables-station-photo.jpg | same | Photo of Clover Station Solo running the dining/Tables screen: a dark background with **green square table tiles** (L1, L2, L4...) and grey free tables, with area tabs on top. Low resolution, but it shows the tile-grid style of floor plan. |
| 05-handheld-register-photo.png | https://www.clover.com/pos-solutions/full-service-restaurant | Server holding a Clover Flex with the Register app: a **text-list category menu** with thin colour stripes (Burgers & Sandwiches, Draft Beer...), fast-cash chips ($12.10, $13.00, $15.00, Custom) and a green "Review Order" button. |
| 06-register-order-entry.webp | https://www.clover.com/pos-hardware/station-duo | Clover Station Duo running the **Register** app (Dine In Order). Order list on the left with Subtotal / Tax / Total, **"Fast Pay With Cash" $5 / $10 / $20 / Custom**, Save and green **Pay**. Category column (Ramen, Soups & Salads...) with blue stripe tabs. A **QTY row 1-10 + CUSTOM** above the item grid. Item tiles are white cards with a **coloured corner triangle** plus name and price. The logged-in employee "KEJUN" is shown with a lock icon at the bottom right. |
| 07-home-app-launcher.webp | https://www.clover.com/pos-solutions/quick-service-restaurant | Clover Mini home screen: large illustrated app icons (Register, Orders, Clover Dining) and smaller ones (Refund, Transactions, Cash Log, Closeout, Employees, Customers, Inventory, Reporting). A device total sales panel with a green **CLOSEOUT** button. Employee name with a lock at the bottom right. |

## Colour palette observed (approximate)

- Brand green: dark `#004400` (logo), action green `#5CC56E` / `#6BCB7D` (Pay, Review Order, Closeout).
- Register UI: background `#F2F2F2`, cards `#FFFFFF`, text `#333333`, price grey `#8A8A8A`, selected category / qty blue `#3D8FD6`.
- Item corner-triangle accents: orange `#F39C3D`, pink `#E26BA0`, teal `#3FB8A6`, red `#E5483D`, yellow `#F2C230`, purple `#8B7FD6`.
- Home screen: slate `#28363C` with multicolour flat icons.
- KDS headers: delivery green `#55B848`, pickup red `#E8575A`, curbside / delivery yellow `#F5D23C`, table grey `#D4D4D4`. Header bar `#3B4246`. Done tick green `#2E9E48`.
- Dining tables (photo): dark `#1F2A2E` background, occupied green `#2E8B57`, free grey `#4A5257`.
- Customer payment screens: white `#FFFFFF`, black type, very large total.

## Layout patterns

- Three columns in the Register: **order (left) | categories (vertical list) | items (grid)**. The money actions sit under the order column.
- **QTY strip (1-10) above the items.** Pick a quantity first, then tap the item. This avoids repeated tapping.
- Fast-pay-with-cash denomination buttons sit right on the order screen, so there is no separate tender step for exact or round cash.
- An app-launcher home screen (Android tablet style) separates Register, Orders and Dining as different "apps".
- The KDS has a ticket grid with header colour by **order type** (not by time).
- The customer-facing screen shows only the total, the tap icon and one "More options" button.

## What works for low-literacy, fast-paced staff

- **Quantity row 1-10 as big numbers.** Numbers are universal, even for staff who cannot read English item names.
- **Fast cash buttons ($5 / $10 / $20) on the main order screen.** This could become PKR 500 / 1000 / 5000 note buttons, ideally drawn to look like the notes.
- The home screen uses big pictorial icons (cutlery for Dining, a clipboard for Orders). Iconography can carry the meaning.
- KDS colour by order type (delivery, pickup, dine-in) is a simple mental mapping. The done ticks are clear.
- The customer payment screen is very minimal with a huge total, so there is nothing to misread.
- The logged-in user name and lock icon are always visible, which makes the "who is using this till" question obvious.

## What would NOT work

- **Dense, small, all-text item tiles.** Names are about 12-13 px, the prices are light grey, and the only colour is a tiny corner triangle. It is very hard to scan quickly.
- The category list is a narrow column of text rows with thin stripes, which is reading-dependent.
- Overall the look is dated, low-contrast and Android-generic (light grey on white). There is little visual hierarchy between Save and Pay, apart from the colour.
- The handheld Register shows a long, tightly packed text list of categories, which is too small for fast use.
- The KDS ticket text is small relative to the screen, and the blue/grey modifier text has weak contrast.
- Functions are split across separate "apps" (Register vs Dining vs Orders), so staff must know which app to open. That adds cognitive load.
