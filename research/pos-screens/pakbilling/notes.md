# PakBilling: Restaurant POS (Pakistan) — design notes

An Android phone/tablet restaurant POS from a Pakistan-based developer, found on Google Play. It is the most localised product in this set: **Urdu UI, PKR, JazzCash/Easypaisa, udhar (credit), cash-in-drawer, FBR reports**. Note: these are Play Store marketing frames (screen plus headline), but the screens inside are real app UI. It appears to be a small or newer vendor; adoption is unknown.

Source for all files: https://play.google.com/store/apps/details?id=com.pakbilling.restaurantpos (screenshot index in brackets).

## Files

| File | What it shows |
|---|---|
| 01-order-entry-photo-grid-phone.png [1] | POS on a phone. Order-type tabs **Dine-in (4) / Takeaway (3) / Delivery** with live counts. Search with a barcode icon, a "Held 3" chip, "+ Quick item" (open item), and category chips (All, ★ Deals, Starters, Mains, Drinks). **3-column food-photo grid with name and Rs price**. Items with no photo show a big initial letter ("C" Cola, "M" Mango Lassi). |
| 02-order-entry-photo-grid-tablet.png [14] | Same screen on a tablet: a 6-column photo grid, plus a full-width orange bottom bar "4 items · **Rs 993** · Review ^" and a dark **Hold** button. The bill is a pull-up sheet, not a permanent side panel. |
| 03-floor-plan-running-bill.png [3] | Dine-in floor plan by area (Ground Floor "2 free · 4 busy", Rooftop). Tables are drawn as **illustrated wooden tables with chairs**. Busy tables have a green ring, an orange **running-bill pill ("Rs 1,374")** and a **minutes-seated** label (18m, 47m). There is a QR badge on QR-ordered tables, and free tables say "4 seats · free". |
| 04-payment-cash-change-jazzcash.png [5] | Charge sheet "Charge Rs 2,633". Payment chips: **Cash** (default, highlighted) / Card / **JazzCash / Easypaisa** / Bank transfer / Credit / Complimentary. Fields: Amount, optional Payer name, and a **"Cash given" field (highlighted) with a live "Change: Rs 0"** line. Order-source chips: Counter / Phone / WhatsApp / Foodpanda. |
| 05-urdu-home-dashboard.png [7] | **Full Urdu UI** (Nastaliq-style font): today's summary (آج کی سیل sales, دراز میں کیش cash in drawer, کھلی ٹیبلز open tables, ادھار باقی udhar due). Quick-action tiles with icon and Urdu label: نیا آرڈر new order, KOT, سیلز, ڈیلیوریز, پارٹیاں, اخراجات, مینو, رپورٹس, مزید. Listing claims English, Urdu, **Roman Urdu, Pashto, Sindhi** and more. |
| 06-kitchen-kot-screen.png [4] | Kitchen screen: 2-column KOT cards (#7 Takeaway, T4 Dine-in, #14 Delivery) with an item list and one big orange **"✓ Complete"** button per card. |
| 07-home-dashboard-english.png [2] | The same home screen in English: Sales today Rs 15,004 (green), Cash in drawer Rs 15,534, Open tables 4, Udhar due Rs 0, and a 3×3 quick-action icon grid. |
| 08-delivery-riders-cod.png [6] | Deliveries: customer name with a **Pakistani mobile number and address (Johar Town, Lahore)**, "COD pending", rider assignment, and Send / Delivered buttons. |

## Palette (approx.)
- Primary orange `#F07C12` (tabs, CTA bar, prices), deeper orange `#D9630A`
- Money green `#16A34A` (sales today), dark ink `#111827`, hold button `#1F2937`
- Busy-table ring teal-green `#34C38F`, background `#F7F8FA`, cards white with `#E5E7EB` borders
- Pastel icon chips: orange `#FFF1E6`, red `#FDECEC`, blue `#E8F0FE`, green `#E7F8EF`, purple `#F1EAFE`

## Layout patterns
- Order-type segmented tabs with live badge counts at the top of the POS.
- Photo-first menu grid; the bill is a collapsible bottom bar ("n items · Rs total · Review").
- Payment as a bottom sheet with chips, then cash given, then auto change.
- Floor plan as illustrated tables grouped by area, with a free/busy count per area.
- Home is a "today at a glance" card with a 3×3 icon tile grid.

## Local-language support
**Yes, the strongest seen.** There is a full Urdu translation including numbers' labels; amounts stay in Latin digits "Rs 17,637", which is the correct choice for Pakistan. Roman Urdu, Pashto and Sindhi are also listed. Caveat: in the Urdu screenshot the tile grid order is *not* mirrored (نیا آرڈر stays top-left) and the summary card is only partly RTL. Mirroring is incomplete.

## Works for low-literacy, cash-heavy staff
- Food photos on every item; a letter avatar when no photo exists.
- **Cash is the default payment, with "Cash given" and auto "Change"**, matching how a Pakistani counter works.
- JazzCash / Easypaisa / udhar / complimentary are first-class chips, not hidden in "Other".
- Running bill and minutes-seated directly on each table.
- One big "✓ Complete" per kitchen ticket.
- "Cash in drawer" and "Udhar due" are front-and-centre for the owner.

## Does not work
- Many small chips and pill badges (header icons "0 / 0 / 2 / End") are cryptic without labels.
- Light-grey secondary text (free tables, sub-labels) has low contrast on white.
- The bill is hidden in a bottom sheet, so the cashier cannot see order lines while adding items (an extra tap to verify).
- Illustrated wood tables are pretty but take a lot of space (only 6 tables per phone screen).
- Incomplete RTL mirroring in Urdu mode.
