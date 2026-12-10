# Oscar POS (Pakistan, oscar.pk / Oscar Hub) — design notes

A well-funded Pakistani POS for restaurants and retail (Rs pricing, GST 18%, FBR). It sells Android handheld payment terminals plus tablet POS. Screens come from the Play Store listing, where they are shown in heavily styled marketing frames (some blurred or photographed on devices). The oscar.pk website itself has mostly lifestyle/testimonial photos and no clear UI.

Source for all files: https://play.google.com/store/apps/details?id=com.oscarposapp (screenshot index in brackets).

## Files

| File | What it shows |
|---|---|
| 01-menu-category-tiles-phone.jpg [2] | Phone order screen: segmented **Menu / Open item** toggle. Category tabs: Categories / All Items / Deals. **Big solid-colour category tiles** (Appetizers teal, BBQ purple, Chinese yellow, Breakfast teal, Desserts orange-red, Fast food blue). The waiter name ("Abbas") and guest count (5) are in the header. |
| 02-orders-list-status.jpg [4] | Orders list with status labels **Preparing (orange) / Ready (yellow) / Served (green)**. Shows Dine-in, floor and table ("Ground floor, Table 05"), waiter, item count and Rs total. Big green "CREATE NEW ORDER" button. |
| 03-order-detail-paid-by-cash-change.jpg [14] | Dark tablet "Order history" detail: items with **product photos** (Slice juice, Pakola, Pepsi) plus qty, amount and Paid status. Summary: Sub total, Tax (GST 18%), Discount, Bill amount, **Paid by cash, Change**. Refund / Exchange / Print receipt actions. |
| 04-kds-orders-mark-ready.jpg [18] | Dark KDS grid. Each ticket shows customer name, time, a **red/orange/green elapsed timer chip**, a type icon (Dine in / Take away / Delivery), items with modifiers ("2 Cheese slice"), a red allergy/note row ("Don't add cheese in the pizza") and a full-width green **"Mark all as ready"** button. |
| 05-handheld-card-payment.jpg [1] | Android handheld card terminal running the Oscar app: "Sale" screen, card tap, **Rs. 500**, and a big green confirm button. |
| 06-order-history-tablet-dark.jpg [15] | Same order-detail screen on a counter tablet stand. |
| 07-owner-dashboard-sales.jpg [5] | Owner phone dashboard: Gross sales Rs 143,000,000 in a green card, net sales, discounts, returns, tax, and average net sale. |

## Palette (approx.)
- Brand deep plum `#3B0F35` (active segment), lavender backgrounds `#EADCF5`
- Action green `#3CC51F` / `#4CC417` (Create order, Mark ready, Pay)
- Category tile set: teal `#00B8A9`, purple `#7E4FD6`, amber `#FFB300`, orange-red `#F4511E`, blue `#1A5BB5`
- Dark mode POS/KDS: `#121821` background, `#1C2430` cards, white text
- Status: preparing orange `#FF8A3D`, ready yellow `#F5C518`, served green `#3CC51F`, late red `#E53935`

## Layout patterns
- Category first: large colour tiles, then items (two-step navigation on phone).
- Dark theme for the counter tablet and KDS; light theme for phone.
- Order list as cards with a coloured status label, plus a single fixed bottom CTA.
- KDS ticket = header with timer, item list, red note row, big green done button.

## Local-language support
None visible. The UI is English only, with Rs and Pakistani names (Abbas, Zubair, Mubashir, Yasir Ahmed). Local *content*, not local *language*.

## Works for low-literacy, cash-heavy staff
- Big, flat, saturated category tiles that can be recognised by colour once learned.
- Product photos/thumbnails in the order detail.
- "Paid by cash / Change" shown on the receipt summary.
- KDS timer chips change colour with age; "Mark all as ready" is one huge button.
- An "Open item" toggle for custom/unlisted items, which is common in dhabas.

## Does not work
- Dark tablet theme with thin, small grey text (Order 0001 detail) is hard to read in bright shops and on cheap screens.
- Category colours repeat (teal is used twice), which defeats colour memory.
- Text-only category tiles (no icons or photos) still need reading.
- Heavy lavender/plum branding gives low contrast in places; marketing-polish over legibility.
- No Urdu despite being a Pakistani product.
