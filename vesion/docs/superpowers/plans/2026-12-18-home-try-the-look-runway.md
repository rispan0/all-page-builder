# Try the Look. Runway: plan

**Goal:** Recreate your "Try the Look." runway on the Home page exactly as your brief describes it.

**Spec:** your brief in the chat. All names, prices, links, sizes, colours, timings and copy are used as written.

## What you will get
- **Header:** 88px, Nike swoosh, links Home / Nike Orbit / Hand Rail Pro / Runway, and the bag button with a counter. On phones it is 68px with only Home and Runway.
- **Runway:** six models on a turning 3D ring (desktop) or a diagonal walking line (phone), 5 second autoplay with 01–06 progress bar, arrows, pause, drag, swipe, keyboard, and the "Drag / View" cursor.
- **View look popup:** the model grows into place, with three numbered pins and tooltips.
- **In this look panel:** product rows, size pickers (bottom sheet on phones), "Add full look to bag" with $547.00 → $492.30.
- **Styling bag:** kept in the visitor's browser, with a toast message and a downloadable shortlist. No payment is taken.

## Differences from the brief (the page builder requires them)
- [ ] The page is one native section plus the site header, not a standalone HTML file.
- [ ] The current placeholder footer (Indonesian sample text) is emptied, because your page has no footer.
- [ ] The browser tab title, meta description, theme colour and image preload are set by the app, so they are not changed.
- [ ] The service worker is left out, as your brief suggests.
- [ ] Inside the editor only, the runway height is capped so it cannot keep growing. The live page follows your rule.

## Tasks
- [ ] **1. Header and footer:** header markup, menu links, theme toggle off, empty footer.
- [ ] **2. Section markup:** add section `runway`; generate the six heroes, bodies, panels, 18 product rows and pickers, popup, bag dialog and toast from one data table (brief §1–6, §10–11).
- [ ] **3. Styles:** tokens, layout, states, animations, phone and tablet breakpoints, reduced motion, Inter font (brief §3–5, §12–13).
- [ ] **4. Behaviour:** ring and line maths, springs, autoplay, drag, wheel, keys, cursor, pins, popup, pickers, sheet, bag, cleanup (brief §7–11, §14).
- [ ] **5. Check:** desktop and phone screenshots, no console errors or failed images, interactions tested in a real browser, then an item by item audit against the brief.

## Checks that matter most
- Prices and bundle: every look totals $547.00, shows $492.30, and the bag sums full prices.
- "Add full look" never guesses a size.
- Autoplay stops for good once the shopper works with products.
- Nothing breaks when browser storage is blocked.
- Reduced motion: no autoplay and no springs.
