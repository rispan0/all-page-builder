# Home: cinematic scroll hero (VoltRide) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace the current "panggung" hero with the cinematic scroll rig from the user's prompt (title rises away, the vehicle parts in two halves, panels cross-fade, a card slider flies in), filled with VoltRide content.

**Architecture:** Only the `hero` section changes. A tall track (`calc(100svh + 3700px)`) holds one sticky stage. One script drives CSS custom properties from the section scroll progress with the prompt's exact segment math (smoothstep, lerp 0.14, pointer parallax). No GSAP in the loop; rAF with full cleanup.

**Tech Stack:** Native section HTML/CSS/JS, inline Lucide icons, the existing hero photo. `pernyataan` stays a one-shot reveal.

**Spec:** the user's "Mostar city" prompt (choreography, numbers, media queries) with the user's answers: content = VoltRide, placement = replace the current hero.

## Global Constraints
- Timing and math verbatim from the prompt: track `calc(100vh + 3700px)`; frame2 `segmentInOut(560, 900, 1300, 1620)`; frame3 `(1760, 2140, 2540, 2700)`; progress `/2700`; introExit `smoothstep(90, 650)`; sights enter `smoothstep(2760, 3560)^1.55`; controls `smoothstep(3360, 3660)`, clickable past 0.98; smoothing lerp 0.14 (snap if reduced motion); pointer lerp 0.12; slider track transition `640ms cubic-bezier(0.22, 1, 0.36, 1)`, 3 cloned sets, instant-jump normalization.
- Sticky stage sits under the fixed header: `top: var(--pb-header-height, 65px)`, height `calc(100svh - that)`. No `overflow: hidden` on the section or the track; only the stage clips. Layers stay below z-index 50.
- Colours via semantic tokens / the section's `--hero-ink` and `--hero-paper`; no hex.
- No remote Mostar assets, no remote fonts. Space Grotesk stays (the page font); the Ogg Medium serif is dropped because the content is VoltRide.
- Content is readable without JS and with reduced motion (the stage turns into the normal static hero).
- Never invent facts: copy only from facts the page already states (7 brands, DP Rp1 juta, servis gratis 1 tahun, 09.00–20.00, antar gratis Bandung Raya, test ride gratis).

## Review Focus
- Reduced motion: no stage, intro + panels + cards stack as static blocks, all links usable.
- Short or narrow screens (phones, landscape): stage disabled below the height limit; no horizontal scroll.
- Slider keyboard use: cards and arrows reachable by Tab, Enter and Space select a card.
- Hidden panels and the off-screen slider must not be focusable or clickable (visibility hidden).
- Dark and light mode: the stage is dark in both; text contrast stays readable.
- Anchor links (#model, #harga) still land correctly after a 3700px track.

## Layer mapping (one photo, no cutouts available)
| Prompt layer | VoltRide stand-in |
|---|---|
| sky, back "four" glow, bazaar | CSS gradient ground, a teal radial glow (screen blend), the photo blurred in the back-stack |
| bridge | the scooter photo (grows 67.2vw to 105vw, then launches up) |
| splitframe left/right | two copies of the same photo clipped to its left and right half, parting to ∓46vw |
| frame-two close-up | the same photo cropped on the headlight, fading in behind |
| sight cards | brand cards (Polytron, Alva, United E-Motor, Selis, Gesits, Yadea, Honda), each with an inline Lucide icon tile |

A later upgrade (separate cutout PNG layers of the scooter) would only swap image files.

## Task 1: Markup and styles for the stage
**Files:** Modify `pages/home/sections/hero.html`, the hero region of `pages/home/style.css` (keep the shared helper block at its top).
**Produces:** class hooks `.hero-track`, `.hero-stage`, `.hero-world`, `.hero-title`, `.hero-intro`, `.hero-panel-a`, `.hero-panel-b`, `.hero-sights`, `.hero-sights-track`, `.hero-card`, `.hero-prev`, `.hero-next`, plus the `--hero-*` variables listed in the prompt's `:root` block (scoped to `#hero`).
- [ ] Rewrite the hero markup in the prompt's source order (world layers, title, photo halves, close-up, shade, then intro, panel A "Ngecas, bukan isi bensin." with two facts, panel B "Tujuh merek, satu showroom." with a Booking test ride button); keep the facts strip after the track.
- [ ] Port the prompt's positioning and its three media queries to `#hero`-scoped CSS; add the static (no-stage) layout as the default and the cinematic layout under `.is-stage`.
- [ ] Verify: `verify_page` at scroll 0 shows the title, photo and intro, no console errors.

## Task 2: Scroll engine and slider
**Files:** Modify the hero region of `pages/home/script.js`.
**Produces:** `(function (root, { signal } = {}) {…});` that adds `.is-stage`, runs `update()` per the prompt's variable table, and returns a cleanup that cancels the frame and removes window listeners.
- [ ] Implement helpers `clamp`, `smoothstep`, `lerp`, `segmentInOut`, `getScrollDistance` and the per-frame variable writes exactly as the prompt lists them.
- [ ] Implement the slider (`setup`, `update`, `move`, `select`, `jump`, `normalize`) with 3 cloned sets and Enter/Space handling.
- [ ] Enable the stage only with motion allowed and height at least 560px (phones: at least 620px). Otherwise leave the static layout.
- [ ] Keep the load reveal of the title (line mask, descender padding) for the static layout only.

## Task 3: Neighbour change and verification
**Files:** Modify nothing new; `pernyataan` is already a one-shot reveal.
- [ ] Run `verify_page` with scroll `[0, 650, 1000, 1620, 2200, 2700, 3560, 4200]`, read each screenshot at desktop and mobile, compare with the prompt's acceptance list (steps 1 to 5).
- [ ] Check the anchors, the arrows and card clicks, and the static fallback by narrowing the height.
- [ ] Audit every acceptance item and "Do not" item with pass or fail evidence; report plain-language results.
