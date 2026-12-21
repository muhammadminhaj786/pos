# Competitor POS research: what to copy, what to avoid

**For:** whoever designs and builds the next screens (order, payment, kitchen).
**Date:** 2026-12-10 · **Screenshots:** 103 images from 13 POS products in [`pos-screens/`](pos-screens/). Each folder's `notes.md` lists the source URL for every image. The images are third-party, kept for private reference only, and not committed (see `.gitignore`).

| Group | Products | Coverage |
|---|---|---|
| Global | Toast, Square, Clover, Lightspeed | Good (Clover weakest; Square has no login, modifier or cash screen) |
| South Asia | Restroworks/Posist, Petpooja (India) · PakBilling, Oscar, CORN POS (Pakistan) | Good, except Petpooja: only 3 real screenshots, the rest are website illustrations |
| Others | Loyverse, Odoo, TouchBistro, SpotOn | **Screenshots only.** The agent stopped at the usage limit before writing notes, so these are not analysed yet |

---

## 1. What real users complain about

| Complaint | Where it shows up | What it means for us |
|---|---|---|
| **A redesign moved things and servers couldn't find checks mid-rush** ("All servers hate this update") | Toast community forum | Muscle memory is everything. Never move a button between versions; keep the main action bottom-right forever. |
| **Too many taps** for common actions, even clock-out | Toast reviews (Capterra) | Any item in 2 taps; one-tap PIN tile login. |
| **Cash management so confusing "we can never get it correct"** | Toast reviews (Capterra) | Cash screen = tap the notes, change shown huge. No typing or mental maths. |
| **Freezes and crashes at peak hours; slow or broken without good internet** | Square reviews | Offline mode is a must for Pakistan (load-shedding, weak Wi-Fi). |
| **Can't handle a full-service restaurant** (tables, courses, complex menus) | Square, Clover, Loyverse (no real table management) | Tables, running bills and kitchen tickets are core features, not add-ons. |
| **Poor support, paid add-ons for basic features** | Square, Clover, TouchBistro, Petpooja reviews | Keep features in one product, switched on in `pos.config.ts`, not sold as separate apps. |
| **Admin only possible on the in-store iPad on the same Wi-Fi** | TouchBistro reviews | Menu and staff edits should work from the owner's phone or browser. |
| **"Nothing is user-friendly… impossible to train staff who aren't computer engineers"** | TouchBistro review | Confirms our audience: design for zero training. |
| **Tax receipts:** FBR fines restaurants for not issuing POS-integrated receipts; FBR invoices sometimes post on wrong dates | FBR press releases, PIDE, Daily Times | FBR/PRA/SRB integration is a must-have in Pakistan, not a bonus. |

## 2. UI problems we saw in the screenshots

1. **Walls of small, text-only English buttons.** This is the most common failure (Toast, Clover, Restroworks with 20+ tiny tiles, Petpooja, Lightspeed). Staff have to *read* to act.
2. **A destructive action looks like a safe one.** In Square, "Void bill" is a grey pill next to "Move". In Toast, Hold / Stay / Send look alike.
3. **Status shown only by similar pastel colours** with a tiny legend (Petpooja's 5 pastels, Restroworks' dark floor plan, CORN tables with no status at all).
4. **Dark themes with thin grey text** (Oscar, Lightspeed, Toast dark mode), which are unreadable in bright shops and on cheap tablets.
5. **White text on food photos** (Square) and white on grey (CORN): poor contrast.
6. **Manager tools shown to everyone** (Toast "All checks" table, Restroworks CRM and offer fields on the cashier screen).
7. **Hard logins:** subdomain + username + password (Restroworks).
8. **Half-done Urdu:** PakBilling translates the text but doesn't mirror the layout; Oscar is Pakistani but has no Urdu.
9. **Cryptic numbers:** "34:34:11" timers (CORN), abbreviations like "Mshrm Bgr" on the kitchen screen (Lightspeed).

## 3. The best ideas (copy these)

| Idea | Seen in | Our version |
|---|---|---|
| **Tap your name tile to log in** (or QR badge or fingerprint), nothing to type | Lightspeed, CORN | ✅ Already in our login. Add a QR badge later. |
| **Food photos on item tiles**, with a letter avatar when there's no photo | Square, PakBilling, CORN | ✅ In design. Put the name *below* the photo on a solid background, never on top of it. |
| **Cash: exact, round-up and note buttons, change shown huge** | Lightspeed, Toast ($5/$10/$20), Clover, PakBilling | ✅ In design (`05-payment`). Add **"Exact"** and **round-up** buttons. |
| **Cash pre-selected; JazzCash / Easypaisa / udhar as their own big buttons** | PakBilling | Cash default ✅. Wallet ✅ (`walletPayment`). **Udhar** → new switch `creditUdhar`. |
| **Tables show running bill and minutes seated; colour + word + icon for status** | PakBilling, Petpooja, Square, Restroworks | ✅ In our tables screen. |
| **Table action chip** ("Take payment", "Visit table") that says what to do next | Lightspeed | Add to the table tile when status is "wants bill". |
| **Kitchen screen: ticket colour changes with age** (green → amber → red), huge item text, one big "Ready" button | Toast, Square, Lightspeed, Oscar, PakBilling | Build this way (`kitchenDisplay`). Write item names in full, never abbreviated. |
| **Big green + and red − quantity buttons** | Restroworks | ✅ In our order panel. |
| **One big Pay or Send button, the only one in its colour** | Square, Toast, Lightspeed | ✅ Design rule #4/#5. |
| **Deal builder** (pick the deal, then flavour, then drink) | CORN POS | New switch `deals`. Pakistani fast food is deal-driven. |
| **"Open item"** for something not on the menu | Oscar | New switch `openItem`. Common in dhabas. |
| **Separate KOT and bill printing; "cash in drawer" and "udhar due" on the owner's home screen** | Petpooja, PakBilling | `receiptPrinting` + owner dashboard (later). |

## 4. Decisions for our POS

**Keep (already right in our design):** light "Warm Paper" theme, photo tiles, name-tile login, banknote cash pad, colour + icon + word for status, green = go and red = remove only, Urdu/Balochi with **full** right-to-left mirroring.

**Change or add to the designs:**
1. Payment: add **Exact amount** (already there) and a **round-up** button; add **Udhar** as its own button when `creditUdhar` is on.
2. Item tiles: name on a solid strip under the photo, never white text on the photo. If there's no photo, show a coloured letter avatar.
3. Tables: add an action chip ("Take payment") on "wants bill" tables.
4. Kitchen screen (new): age colour on the ticket header, minutes as "12 min" (never hh:mm:ss), full item names, one huge "Ready" button.
5. Manager-only tools (void, discounts, reports) stay behind the manager PIN and off the waiter's screen.

**Never do:** text-only tile walls · destructive buttons styled like safe ones · pastel-only status · dark theme by default · white text on photos · moving buttons between versions · login with a username and password.

**New switches added to `pos.config.ts` (all off until built):** `creditUdhar`, `deals`, `openItem`, `taxIntegration` (FBR/PRA/SRB), `offlineMode`.

**Priority for Pakistan:** 1) offline billing · 2) FBR/PRA tax invoices · 3) udhar · 4) deals. These matter more than anything the global POS products offer.

---

## 5. Menu item card: research and decisions (order screen)

What the card on the order screen does, and why. Code: `frontend/src/features/order/components/item-card.tsx`.

| Decision | Evidence |
|---|---|
| **Simple drawing (emoji) by default; photo optional; coloured first letter if neither.** | Low-literacy users recognise *semi-abstract* drawings better than detailed photos or abstract icons (Medhi et al., Microsoft Research, text-free UI study in Bangalore). 75% preferred icons+images over text alone (Zambia study). |
| **Picture in its own frame; name and price below it on a plain background. Never text on a photo.** | Text over photos fails on light areas even with a dark box (NN/g). Cards should put the image in a frame with text beside or below (Smashing Magazine). Square's white-on-photo tiles were the worst contrast in our screenshots. |
| **Name in the screen language plus a second line in the other script** (English under Urdu, Urdu under English). | Staff who read only one script still find the dish. Design for recognition, not recall (literature review on low-literacy UI). |
| **Category colour stripe on every card, matching the category button.** | Colour grouping helps new staff learn faster (Pineapple POS, LS Retail). |
| **Fixed layout and position: price always bottom-start; sold-out items stay in place, greyed and marked "Finished".** | Toast servers lost orders after an update moved buttons. Muscle memory needs things to stay where they were. |
| **One tap adds one. Items with options show a "Choose" chip; the box opens with the usual choice already picked (Full).** | Frequent items need the fewest taps (Pineapple POS). The common case stays one tap plus "Add". |
| **Count badge and green tint once an item is in the order; the category button shows a count too.** | Immediate proof that the tap worked. No need to look at the bill panel. |
| **Card ≈ 200 × 224 px; nothing on the screen under 48 px.** | Touch targets need at least about 1 cm (Parhi et al. 2006; NN/g). Our cards are many times that. |
| **"−" at quantity 1 asks before removing; removal is a separate red button with a confirmation showing exactly what goes.** | A quick double tap should never delete food. Red is only for removing. |
| **Nastaliq text gets extra line height and side room.** | Found in testing: inside `line-clamp`/`truncate`, the top bar of ک was clipped and "کولڈ" read as "لولڈ". |

Sources: [Medhi, Sagar & Toyama: Text-free UI for illiterate users](https://www.microsoft.com/en-us/research/?p=160568) · [Literature review: interface design for low-literacy users (ACM)](https://dl.acm.org/doi/fullHtml/10.1145/3578837.3578842) · [Zambia comparative study](https://zenodo.org/records/18794148) · [NN/g: text over images](https://www.nngroup.com/articles/text-over-images/) · [Smashing Magazine: accessible text over images, part 2](https://smashingmagazine.com/2023/08/designing-accessible-text-over-images-part2) · [NN/g: touch target size](https://www.nngroup.com/articles/touch-target-size/) · [Parhi, Karlson & Bederson 2006](https://dx.doi.org/10.1145/1152215.1152260) · [Pineapple POS: button mapping tips](https://pineapplepos.com/designing-your-pos-layout-for-faster-service/) · [LS Retail: POS design for restaurant chains](https://www.lsretail.com/blog/pos-design-can-increase-productivity-in-chain-of-restaurants) · [Square community: setting up menu tiles](https://community.squareup.com/t5/Food-Beverage/How-do-you-set-up-your-menu-tiles-Graphics-colors-etc/td-p/845565)

---

## Sources

- Toast: [Capterra reviews](https://www.capterra.com/p/136301/Toast-POS/reviews/?page=15) · [Capterra p.3](https://www.capterra.com/p/136301/Toast-POS/reviews/?page=3) · ["All servers hate this update"](https://community.toasttab.com/t5/restaurant-operations/all-servers-hate-this-update/m-p/5716) · [G2](https://www.g2.com/products/toasttab-com/reviews)
- Square: [Capterra](https://www.capterra.com/p/175628/Square-Point-of-Sale/reviews/) · [Software Advice](https://www.softwareadvice.com/food-service-management/square-for-restaurants-profile/) · [NerdWallet](https://www.nerdwallet.com/reviews/small-business/square-for-restaurants)
- Petpooja: [Capterra](https://www.capterra.com/p/172163/Petpooja-Restaurant-Management-Platform/reviews/) · [Trustpilot](https://www.trustpilot.com/review/petpooja.com) · [G2](https://www.g2.com/products/petpooja/reviews)
- Loyverse: [Merchant Maverick](https://www.merchantmaverick.com/reviews/loyverse-review/) · [Capterra](https://www.capterra.com/p/150632/Loyverse-POS/reviews/?page=4)
- TouchBistro: [Capterra p.2](https://www.capterra.com/p/140677/TouchBistro/reviews/?page=2) · [Capterra p.5](https://www.capterra.com/p/140677/TouchBistro/reviews/?page=5)
- Lightspeed: [Capterra](https://www.capterra.com/p/211849/Lightspeed-Resturant/reviews/?page=3)
- Pakistan / FBR: [FBR seals restaurants](https://www.fbr.gov.pk/pr/rto-islamabad-seals-five-restaurants-for-issu/174176) · [PIDE: FBR POS challenges](https://pide.org.pk/research/fbrs-pos-integration-digitalisation-of-business-transactions-and-associated-challenges/) · [Daily Times: FBR system anomalies](https://dailytimes.com.pk/1275959/fbr-system-anomalies-creating-trouble-for-documented-retailers/) · [Punjab billing rules](https://propakistani.pk/2026/08/18/punjab-issues-new-billing-rules-for-restaurants/)
- Screenshot sources: each `pos-screens/<vendor>/notes.md`.

## 6. Menu card v2 and the payment screen (2026-12-21)

Meer found the cards too small and the "Choose" button cut off on wide screens. What changed, and why:

| Decision | Why |
| --- | --- |
| **Columns follow the menu area, not the screen** (container queries): 3 across on a 1280 px tablet, 2 on a phone, up to 5–6 on a big monitor. Cards stay about 200–260 px wide. | Fewer, larger tiles are easier to hit and read; owners found tiny tiles "hard to reach" (Square community). Test text and touch sizes on the real devices (Toast). |
| **Photo edge to edge, 4:3, on every card.** Dishes with no photo get a drawn plate over their food-group colour. | High-quality, appetising photos sell; keep the look consistent across items (Toast, Square community). |
| **Name ~1.3 rem bold, price the biggest number on the card.** | Legible type, strong contrast and a clear hierarchy (Toast, Shopify POS UI). |
| **Full-width action strip at the bottom: + Add / Choose / Finished.** | Add right on the item saves a trip (Toptal); a strip never gets cut off the way the small pill did. |
| **Payment: three big choices (Cash, Bank, Easypaisa), Cash picked first, one Confirm button that repeats the amount.** | Keep checkout simple, "less is more" (Shopify POS UI). No change pad: Meer asked for "select, that's it". |

Sources: [Toast: digital menu](https://pos.toasttab.com/blog/on-the-line/digital-menu) · [Toptal: food app design](https://www.toptal.com/designers/ux/food-app-design) · [Shopify: POS UI](https://www.shopify.com/retail/pos-ui) · [Square community: menu tiles](https://community.squareup.com/t5/Food-Beverage/How-do-you-set-up-your-menu-tiles-Graphics-colors-etc/m-p/846742/highlight/true)
