<!-- cuanbro:managed-file v=28 | Managed by CuanBro: edits here are replaced when CuanBro updates its rules. Put your own rules in AGENTS.md, outside the managed block. -->
# CuanBro Page Builder: layout blueprints

Read this before you offer layout directions (interview round 6) and before you plan or build a new page or a redesign. The chosen blueprint is a contract: follow its hero, its section skeletons, its type and its rhythm. Adapt the content to the business; do not fall back to a generic "heading left, content right" page.

## Variety (every generation)
- **No two pages alike.** Before you plan, read the pages already in this project (`pages/*/`) and choose a hero variant and a section order that differ from them. A regenerate or redesign changes the hero variant, the hero's alignment and at least half of the skeletons.
- **The sequence is a starting point.** Keep the blueprint's hero and signature, then reorder, swap or drop middle sections to fit what this business needs to say (a shop with one price needs no price table; a service needs steps before prices). FAQ, closing call to action and contact are optional, and they need not be the last three in that order.
- **Position follows content.** Vary where the main element sits: centered, lower left, right, full width, overlapping the next section. A page never has more than two sections with text on the left and a picture on the right.
- **Product photos always stay.** Every page shows the products: the hero has a product photo, and a product rail, bento or catalog shows each product with its photo, name and price. Without the user's photos each slot is the gray placeholder from `pb-architecture.md`, so the user only swaps the picture later.
- **Compose the photo slots.** A slot is part of the design, never one plain box filling half the screen. Give products a 4:5 or 1:1 frame and story photos 3:2; crop, overlap and layer them: a price or promise card overlapping the photo's edge, two photos of different sizes offset, a photo breaking out of a color band, a large photo with a small detail photo inset. The hero photo stays under 80vh and shares the screen with the headline.

## Hero library
Pick one by content, not habit; each blueprint lists the ones that fit.
- **H1 Full-bleed photo:** skeleton 1.
- **H2 Oversized type:** skeleton 2, the headline across the full width.
- **H3 Split with floating cards:** skeleton 3; the photo side alternates left or right between projects.
- **H4 Centered stack:** a small label, a centered headline at 96px+, one line, two buttons, then a wide product photo or a product row below the fold line.
- **H5 Type over color band (no photo):** the hero in the accent or dark color, headline in the lower left, a large price or promise in the upper right.
- **H6 Product collage:** three or four product photos of different sizes scattered on a grid around a centered headline.
- **H7 Bento hero:** the headline in the largest cell of a 4-cell bento, the other cells hold price from, a promise and one product.
- **H8 Marquee hero (no photo):** a giant word or brand name scrolling slowly across the width, the headline and buttons under it.

## Page rules (every blueprint)
- **Rhythm.** Two neighbouring sections never use the same skeleton. A page has 12 to 16 sections and uses at least 8 different skeletons from the library below.
- **Scale contrast.** Every section has one element that is clearly the biggest thing on screen: a display headline, a full-bleed photo, a huge number, or a product. Body copy stays small and quiet next to it.
- **Background rhythm.** Plan the section backgrounds as a sequence before you build, for example light, light, dark, light, accent, light, dark. At least one dark or full-color band and at least one full-bleed moment per page.
- **Width rhythm.** Mix the full width (edge to edge), the wide container (1280px) and a narrow column (720px) on the same page.
- **Type.** Choose the typeface pair from the business ("Typeface by business" below), not from habit, and set it with `set_design` so the header, footer and sections share it. A blueprint's typeface line is only a fallback when the business table has no clear fit. Display headlines 64–120px on desktop with `clamp()`, tight tracking (-0.03em), line height 0.95–1.05. Small labels in uppercase with 0.08–0.14em tracking.
- **Without photos yet.** Keep every photo slot the blueprint lists, filled with the gray placeholder and composed as above. The other sections stand on type, color, numbers and layout.

## Typeface by business
Every id below is in the app's catalog (`set_design` `typeface`). Read the business, its customer and its price level, pick the group that fits, then pick the pair in that group that best matches the mood the user gave. Two different businesses should rarely end up with the same pair; `syne-inter` and `spacegrotesk-inter` are not defaults.
- **Fashion, beauty, boutique:** `italiana-inter` (runway, high fashion), `bodoni-lato` (dramatic editorial), `tenorsans-lato` (minimal chic), `yesevaone-montserrat` (soft, feminine), `dmserif-inter` (contemporary editorial).
- **Luxury, jewelry, hotel, resort, spa:** `cinzeldecorative-sourcesans` (grand, ornate), `marcellus-manrope` (serene resort), `playfair-montserrat` (classic elegance), `cormorant-proza` (refined, quiet).
- **Wedding, florist, gifts, invitations:** `greatvibes-montserrat`, `pinyon-manrope`, `alexbrush-lato`, `parisienne-inter`. Script headings only for short headlines (5 words or fewer, 48px or larger); labels, buttons, prices and long headlines use the body font.
- **Food, coffee, bakery, handmade, craft:** `fraunces-dmsans` (warm artisan), `lora-merriweather` (homey, story-led), `abril-lato` (bold poster, street food), `bricolage-manrope` (playful, loud).
- **Sport, streetwear, youth brands, events:** `syne-inter` (sculptural), `unbounded-inter` (wide, futuristic), `bricolage-manrope` (outspoken), `abril-lato` (poster).
- **Tech, apps, SaaS, digital services, agencies:** `spacegrotesk-inter` (technical), `outfit-inter` (friendly product), `urbanist-inter` (sleek geometric), `plusjakartasans` (crisp, local-modern), `geist` (neutral).
- **Education, books, consulting, law, clinics, finance:** `instrumentserif-sourcesans` (academic editorial), `lora-merriweather` (long reading), `cormorant-proza` (tradition, trust), `plusjakartasans` (clear and modern).
- **Family, kids, pets, everyday retail:** `outfit-inter`, `bricolage-manrope`, `plusjakartasans`.

## Header and footer (every new page or redesign)
The app's default header and footer are a neutral starting point, not the design. Rebuild both for the chosen blueprint with `set_header` and `set_footer`, so they look like part of the same page. Tailwind classes and semantic color tokens only (no `style`, no CSS).
- **Header ideas (pick one that fits the blueprint):** a floating pill bar (`mx-auto mt-4 max-w-5xl rounded-full border bg-background/80 backdrop-blur`); a centered brand with links split around it; a thin top strip with one promise or the opening hours above the bar; a dark bar (`bg-foreground text-background`) for dark blueprints. Add one clear order button (WhatsApp or the main shop link) on the right.
- **Header hooks (the tool rejects the header without them):** one `<a data-slot="brand-logo">` (the app replaces its content with the logo or initial and the brand name; a giant wordmark is a separate element), one `<div class="nav-links …">` and one `<div id="mobile-menu" class="hidden …">` with no `<div>` inside (the app fills both with the menu links), one `<button data-action="toggle-mobile-menu">` (shown below `md`) and one `<button data-theme-toggle="true">` holding exactly two `<svg>`: the sun with `hidden dark:block` and the moon with `block dark:hidden` (without them both icons show). Style the generated links from the container, for example `[&_a]:uppercase [&_a]:tracking-[0.12em]`; the menu's link size setting still controls their size. Set the menu with `set_layout` `menu_links` (anchors to this page's sections, for example `{"id": "link-1", "label": "Harga", "url": "#price-table"}`): without it both containers stay empty.
- **Footer ideas:** a closing call-to-action band at the top (headline, one button, the response time), then the details; a giant brand wordmark across the width (line height 0.9 or more, never inside `overflow-hidden`, so letters are not cut); contact and hours as large readable rows instead of tiny link lists; a dark or accent footer that answers the hero. End with a thin bottom row: the copyright with the year, and the marketplace or social links the user gave.
- **Never:** the same gray 3- or 4-column link list on every site, links to pages that do not exist, invented social accounts, or a header that looks different from the hero's style.

## Section skeleton library
1. **Full-bleed hero:** a photo edge to edge at 90–100vh, a dark gradient at the bottom, the headline set large in the lower left, two buttons.
2. **Oversized type hero (no photo):** a 120px+ headline across the width, one line of copy, buttons, and a thin row of facts (price from, delivery, rating the user gave) under a hairline.
3. **Split hero with floating cards:** a photo on 55–60% of the width; two or three small cards (price, a promise, delivery) overlap the photo's edge.
4. **Bento grid:** 4 to 6 cells of mixed sizes (one 2×2, others 1×1 or 2×1) holding products, a stat, a short quote or a promise; one cell in the accent color.
5. **Product rail:** a horizontally scrolling row of product cards with scroll snap; each card has a photo, name, price and a small order button.
6. **Statement band (no photo):** one sentence at 56–88px on a dark or accent background, centered or set in a narrow column, nothing else but one small label.
7. **Big numbers (no photo):** three or four large figures (only real ones: years, products, cities served, price from) with short labels, on a hairline grid.
8. **Sticky split:** a heading and a button pinned on the left (`position: sticky`) while a list of steps, features or products scrolls on the right.
9. **Numbered steps (no photo):** large outlined or tinted numbers (01–04) in a row or staggered, each with a short title and one line.
10. **Price table (no photo):** clean rows or columns with the product, a short note, the price aligned right and an order link; one recommended item highlighted with the accent color.
11. **Marquee strip (no photo):** one line of short phrases (delivery, payment, promise) scrolling slowly between two hairlines; pauses on hover and under reduced motion.
12. **Editorial story:** a large photo beside a narrow text column with a drop-cap or a pull quote at display size.
13. **Accordion FAQ beside a heading:** the heading and a contact button on the left third, the questions on the right two thirds.
14. **Closing call to action:** a full-width dark or accent band, a large headline, one primary button and the opening hours or response time under it.
15. **Contact block:** a map link card, the hours as a table, WhatsApp and phone as large buttons.

## Blueprints
Offer 6 to 8 of these in round 6, chosen to fit the business, one recommended. Each line in the question names the blueprint and its feel in plain words.

### 1. Editorial premium
- **Fits:** fashion, beauty, coffee, craft, anything sold on taste.
- **Typeface:** `instrumentserif-sourcesans`, `fraunces-dmsans` or `cormorant-proza`. **Palette:** `rose-editorial`, `walnut-craft` or `monochrome-stark`.
- **Hero:** H1, H4 or H6. **Sequence:** 1 → 11 → 12 → 5 → 6 → 10 → 8 → 13 → 14 → 15.
- **Signature:** an italic serif word inside each big headline.
- **Photo slots:** hero, story, product rail.

### 2. Bento showcase
- **Fits:** shops with several product lines, gadgets, snacks, gifts.
- **Typeface:** `spacegrotesk-inter`, `outfit-inter` or `bricolage-manrope`. **Palette:** `slate-neutral`, `teal-ocean` or `orange-zest`.
- **Hero:** H7, H2 or H6. **Sequence:** 2 → 4 → 7 → 10 → 6 → 9 → 4 (a second bento for promises) → 13 → 14 → 15.
- **Signature:** one bento cell in the accent color with a large price.
- **Photo slots:** two bento cells.

### 3. Dark premium stage
- **Fits:** premium products, perfume, watches, specialty food, services sold on trust.
- **Typeface:** `syne-inter`, `bodoni-lato` or `dmserif-inter`. **Palette:** `indigo-night` or `monochrome-stark`, with the page mostly dark.
- **Hero:** H1, H5 or H4. **Sequence:** 1 → 6 → 5 → 12 → 7 → 10 → 8 → 13 → 14 → 15.
- **Signature:** spotlit product photos on near-black, thin light hairlines.
- **Photo slots:** hero, product rail, story.

### 4. Catalog first
- **Fits:** shops whose buyers already know what they want (clothing basics, frozen food, building supplies).
- **Typeface:** `plusjakartasans`, `urbanist-inter` or `outfit-inter`. **Palette:** `slate-neutral`, `forest-calm` or `amber-warm`.
- **Hero:** H2, H8 or H4. **Sequence:** a compact version of 2 → 11 → 10 → 5 → 9 → 8 → 13 → 14 → 15.
- **Signature:** the price table is the star, set large, with filter-like category labels.
- **Photo slots:** product rail.

### 5. Story scroll
- **Fits:** home industries, farms, bakeries, local brands with a founder story.
- **Typeface:** `lora-merriweather`, `fraunces-dmsans` or `marcellus-manrope`. **Palette:** `walnut-craft`, `forest-calm` or `amber-warm`.
- **Hero:** H1, H4 or H3. **Sequence:** 1 → 6 → 12 → 7 → 12 (reversed) → 10 → 9 → 13 → 14 → 15.
- **Signature:** chapter labels ("01 — Bahan") above each section.
- **Photo slots:** hero, two story photos.

### 6. Bold color blocks
- **Fits:** young brands, snacks, drinks, streetwear, when the owner wants fun.
- **Typeface:** `unbounded-inter`, `bricolage-manrope` or `syne-inter`. **Palette:** `citrus-sunny`, `orange-zest` or `amber-warm`.
- **Hero:** H5, H8 or H2. **Sequence:** 2 → 11 → 4 → 6 → 10 → 9 → 7 → 13 → 14 → 15.
- **Signature:** every band a different flat color from the palette, type set huge; no outlines, no tilts.
- **Photo slots:** two bento cells.

### 7. Minimal product focus
- **Fits:** one hero product or a small range, skincare, a single service package.
- **Typeface:** `geist`, `tenorsans-lato` or `italiana-inter`. **Palette:** `monochrome-stark`, `slate-neutral` or `rose-editorial`.
- **Hero:** H3, H4 or H1. **Sequence:** 3 → 7 → 8 → 6 → 12 → 10 → 13 → 14 → 15.
- **Signature:** a very large product photo with generous white space and one accent color used only on the buy button.
- **Photo slots:** hero, story.

### 8. Sticky split guide
- **Fits:** services, courses, rentals, anything that needs explaining.
- **Typeface:** `spacegrotesk-inter`, `plusjakartasans` or `dmserif-inter`. **Palette:** `teal-ocean`, `indigo-night` or `forest-calm`.
- **Hero:** H2, H5 or H7. **Sequence:** 2 → 11 → 8 → 4 → 9 → 10 → 6 → 13 → 14 → 15.
- **Signature:** the sticky split carries the main explanation with large numbered items.
- **Photo slots:** one bento cell.

## Before you finish
Compare the built page with its blueprint: the hero variant, the background rhythm, the typeface pair and the signature. Read the `verify_page` screenshots and fix any section that looks like a plain "heading left, text right" block, any empty image box, and any page that looks like the project's other pages.
