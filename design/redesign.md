# Redesign: "Warm Ledger" (December 2026)

**For:** anyone changing the look of the POS screens.
**Branch:** `feature/redesign`. Every feature, API call and business rule is unchanged; only the look, layout and a few helpers (Help, menu search, phone layout) are new.

## 1. What we found in the old screens

| Problem | Where | Fix |
|---|---|---|
| No phone layout at all. Fixed widths (400 px order panel, 160 px food rail, 4-column tables, 440 px PIN panel) broke below a tablet. | Order, tables, login, manager menu | Every screen now has a phone, tablet and desktop layout (section 5). |
| The **Help** button in the top bar did nothing. | Every screen | Help opens short numbered steps for the screen you are on (English and Urdu). |
| Top bar crowded: logo, name, title, 3 language pills, staff name, Manage, End shift, Help. | Every screen | Below 1280 px, staff choices and language fold into one round button with a sheet. |
| 2 to 3 px dark borders and hard "pressable" shadows on everything, so nothing stood out. | Cards, buttons, tiles | 1 px warm hairlines and soft warm shadows. Strong outlines only on what is selected. |
| Dish pictures small (76 px) and the card's colour stripe was loud. | Dish cards | 4:3 picture frame tinted with the food group colour. |
| No way to find a dish except by group. | Order screen | Search box that matches every language's name. |
| Status shown by text colour only in some places ("Ready" in green text). | Order panel, takeaway list | One `StatusChip`: icon + word + colour, everywhere. |
| Error messages styled differently on every screen. | Everywhere | One `Notice` component (error, warning, success, info). |

## 2. Research behind the choices

- Our own competitor study (`research/README.md`, Dec 10): never move the main button between versions, no dark mode, icon + word on every button, colour never alone. All kept.
- Limited-literacy design guidance (US Health Literacy Online, CGAP on smartphone money apps for first-time users): short words, one purpose per button, main action obvious, help inside the flow, small chunks, mobile first, show the full total before a step is confirmed.
- Restaurant POS case studies (Swerve server app, Toast forum complaints): fast order entry, tables visible at a glance, two taps to any dish.
- Type: Atkinson Hyperlegible Next, made by the Braille Institute so similar characters (1 l I, 0 O, 8 B) never look alike. That matters for prices and table numbers read at a glance. Urdu and Balochi keep Noto Nastaliq Urdu.
- Visual references: the 8 Dribbble concepts in the project's `pos-ui-research` folder (brown and cream, food pictures on every tile, status pills, floor map). Used for mood only; nothing copied.

## 3. Colour

Raskoh's logo is black, bronze-gold and cream. We kept that and added earthy status colours instead of the usual bright blue, purple or neon. Set in `pos.config.ts → theme`; every pair is checked for contrast.

| Token | Hex | Used for | Contrast |
|---|---|---|---|
| background | `#F5EFE3` | Screen (cream paper) | text 15.1:1 |
| surface | `#FFFCF7` | Cards, panels | textSoft 7.1:1 |
| text | `#1D1A16` | Main text (warm charcoal) | |
| textSoft | `#5F5648` | Second lines | 6.3:1 on background |
| border | `#8F7E5C` | Outlines of boxes you type in | 3.9:1 (UI minimum 3:1) |
| divider | `#E7DDCA` | Card edges, separators | |
| primary | `#7A5214` | The ONE main action (Send, Start shift, All ready) | white text 6.9:1 |
| successBg | `#F4E6C4` | Chosen items and options (light gold) | |
| ready / readyBg | `#2D6A45` / `#E2EEE1` | Food is ready | white text 6.4:1 |
| danger / dangerBg | `#A8371F` / `#F9E3DB` | Remove and cancel only | white text 6.5:1 |
| warning / warningBg | `#D69A2D` / `#FBEED2` | Busy, waiting, few left (dark text) | text 7.0:1 |
| info / infoBg | `#2B5D7A` / `#E0EBF1` | Table wants the bill | white text 7.1:1 |
| topBar | `#000000` | Header (matches the logo) | |

`ready` and `readyBg` are new optional keys in the config schema (defaults shown); a white-label restaurant that leaves them out gets the same green.

## 4. Components

- **Button** (`components/ui/button.tsx`): 56 px default, 48 small, 40 only for small extra actions. `go` = main action, `outline` = calm default, `quiet` = small extra actions, `dangerOutline` = remove. Press feedback is a small scale, not a jump.
- **StatusChip**: pill with icon + word. Tones: neutral, ready, busy, bill, danger, brand, dark.
- **Notice**: one look for every message, with an icon. Errors are read out by screen readers.
- **EmptyState**: picture, one line on what is missing, one line on what to do.
- **Dialogs**: centred on tablets, a bottom sheet on phones (easier to reach with a thumb).
- **Dish card**: 4:3 picture frame tinted by food group, name, other language or deal contents, price bottom-start, and a bottom-end sign of what a tap does: a round + (adds one) or "Choose" (asks first). In the order: bronze ring, gold tint and a count bubble. Sold out stays in place, grey, "Finished". "Deal" and "3 left" tags in the frame corner.
- **Help**: numbered steps per screen in `messages → help`. Steps are numbered keys, so a missing translation falls back one step at a time.

## 5. Layout per screen size

| Screen | Phone (< 640) | Tablet (640 to 1023) | Large (1024+) |
|---|---|---|---|
| Top bar | Logo, title, globe, staff button, ? | + language name | + restaurant name, language pills; staff name and buttons from 1280 |
| Login | Names in 2 columns, PIN pad below (scrolls into view after you pick a name) | 3 columns | Names and PIN pad side by side |
| Tables | Segmented Dine-in / Takeaway / Delivery bar, legend with counts, 2-column table cards | More columns | Tabs down the side |
| Order | Food group chips (swipe), search, 2-column dishes, bottom bar "View order · count · total" opens the order full screen | Same, more columns | Group rail, dishes, order panel side by side |
| Kitchen | 1 column | 2 columns | 3 to 4 columns |
| Manager | Tabs scroll sideways, category list becomes chips | | Category list down the side |

## 6. Not done yet

- The screens were checked in a headless browser at tablet and phone sizes. A check on a real tablet and phone is still worth doing.
- Help steps and new labels are in English and Urdu. Balochi falls back to English for them.
- The payment screen is still the "coming next" placeholder.

## Menu photos

The demo menu now shows real food photos (`frontend/public/menu/*.jpg`, 800×600). They come from Pexels and are used under the [Pexels license](https://www.pexels.com/license/): free for commercial use, no attribution needed. Swap them for the restaurant's own photos before going live. Pexels photo ids:

| File | Pexels id | File | Pexels id |
| --- | --- | --- | --- |
| chicken-karahi | 36202022 | chicken-handi | 34159113 |
| mutton-dum-pukht | 28674566 | chicken-biryani | 18601877 |
| beef-biryani | 4224314 | mutton-pulao | 37309267 |
| chicken-tikka | 41087881 | seekh-kabab | 37080242 |
| chicken-boti | 7474082 | malai-boti | 9609850 |
| reshmi-kabab | 29173089 | fried-fish | 16931505 |
| fish-tikka | 2580464 | bbq-platter | 33617969 |
| shawarma | 5779413 | chicken-roll | 8018079 |
| chicken-pizza | 842519 | sandwich | 29177424 |
| club-sandwich | 29346178 | pasta | 7837671 |
| soft-drink | 8879617 | lassi | 6808666 |
| chai | 11413997 | naan | 30666774 |
| gulab-jamun | 15014919 | | |

Dishes without a fitting photo keep their emoji picture. Photos only load for a fresh demo database (the seed runs when no staff exist).
