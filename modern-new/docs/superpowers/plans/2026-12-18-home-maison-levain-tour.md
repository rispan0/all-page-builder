# Maison Levain interactive tour: plan

**Goal:** the home page becomes the full-screen, non-scrolling tour of Maison Levain, exactly as your spec describes it.

**Source of truth:** your spec. All copy, colours, photo and clip links, playback tables, pin positions, sizes and timings are used as written.

## How it fits this project

- **One section, `tour`,** one screen tall. It holds the scene, the pins, the interface, the box panel and the loader. Its styles and script live with it (not a single HTML file).
- **The site header and footer are hidden** on screen. The tour has its own logo and tabs, and nothing may scroll. The brand name is set to Maison Levain.
- **Your layout recipe (bento hero, 12 to 16 sections) is not used:** it conflicts with "one fixed canvas, nothing scrolls".
- **Loaded from outside:** the Archivo and Figtree fonts (Google Fonts), and mp4box 0.5.2 inside the video worker.
- **No JavaScript:** the bakery photo, heading and paragraph still show.

## Steps

- [ ] **1. Shell:** brand name, hidden header and footer, fonts, the `tour` section markup.
- [ ] **2. Look:** colours, the design-pixel unit, every interface piece at desktop and at 820px and narrower.
- [ ] **3. Scene:** the WebGL picture, the framing maths, switch blending, shade, loader.
- [ ] **4. Interface:** headings, switches, tabs, chips, pins, pop cards, the box, the minimap.
- [ ] **5. Movement:** trips between places, W/S and wheel, A/D and drag, parallax, Escape, the door rule.
- [ ] **6. Film:** the video worker, frame cache, blending between frames, the night tint, the fallbacks.
- [ ] **7. Check:** desktop and mobile screenshots, console and network errors, then each of your six acceptance checks, keyboard access and reduced motion.

## Limits of checking

The checker takes screenshots and reports errors. It cannot click, drag or hold a key. Those behaviours will be checked by reading the code, and I will list what you should try by hand.
