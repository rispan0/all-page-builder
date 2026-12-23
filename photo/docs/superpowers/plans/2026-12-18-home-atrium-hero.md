# ATRIUM MTL — one-screen hero plan

**Goal:** Build the ATRIUM MTL screen exactly as the brief describes: floating white header card, oversized headline on the left, endlessly scrolling photo mosaic on the right, five screen layouts.

**How it fits this builder**
- The brief asks for one `index.html`. Here it becomes one native section, `atrium`, with its own styles and script. Look and behaviour stay as written.
- The builder's standard header and footer are hidden, because the design has its own header and no footer.
- The suggested 12 to 16 section recipe is **not** used: the brief is a single screen with no page scroll.
- Page title and `viewport-fit=cover` are set by the section script (the builder owns the page head).

**Spec:** the brief in the chat. All copy, colors, image URLs, sizes and timings are locked.

## Tasks

- [ ] **1. Fonts.** Download the Archivo (weight 100–900, width 62–125%) and Inter (100–900) variable woff2 files from jsDelivr (Fontsource) into `assets/fonts/archivo.woff2` and `assets/fonts/inter.woff2`.
- [ ] **2. Structure.** Add section `atrium`. Markup: `.stage` > `.grid[aria-hidden]` (6 columns, 5 cells each, order as in the brief), header card (utility strip, logo, nav, menu button, Tickets), hero (4 headline lines, paragraph, actions). Set the brand name to ATRIUM MTL and hide the standard header and footer.
- [ ] **3. Styles.** Tokens scoped to `#atrium` (never global). Font faces, solid and photo tiles with grain and exact crops, column loop (14.6s, alternating), desktop scaled canvas with extra columns, then mobile, landscape phone, tablet portrait and tablet landscape.
- [ ] **4. Behaviour.** Mode detection from `--mode`, desktop fit and scale, column cloning, menu (toggle, Escape, outside click, link click, keyboard focus), load entrance with the brief's timings and easings, reduced-motion support, full cleanup.
- [ ] **5. Verify.** `verify_page` desktop and mobile: no console errors, no failed requests, no page scroll, screenshots match the brief. Audit each brief requirement, keyboard access and reduced motion.

## Review focus
- Very wide or tall desktop windows: no letterboxing; extra columns appear; headline stays centred.
- Short landscape phone: headline and buttons stay visible.
- Window resized across layouts with the menu open: menu closes cleanly.
- Reduced motion: everything visible and still.
- Canvas re-render: cloned tiles and listeners are removed.

## To-dos for the owner afterwards
- Nav links (Programmes, Events, etc.) and Tickets have no real destinations in the brief; they point to `#` placeholders.
