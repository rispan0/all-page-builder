# LEAF / STILL four-beat scroll story: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Recreate the "Stone Mill Matcha" landing page (Grind, Pour, Sip, Shop) as native page sections, with the exact copy, colors, fonts, asset URLs, easing and timings from the user's prompt.

**Architecture:** One section, `story`, owns the whole effect. It is `3H + E + S` tall (E = 45vh, S = 55vh). Inside it, one sticky 100vh stage holds the film canvas, hero loop, sip loop, the explode word, the shop panel and the chat button. A text track sits above the stage in the same section, so the hero, Pour and Sip text scroll over the stage as in the spec. The pinned `#film` becomes this sticky stage. The fixed nav becomes the site header (`set_header` and `set_layout`). One script in the `story` region runs Lenis, the film timeline, the WebCodecs frame cache (a Blob worker with mp4box), the dissolve and the shop entrance. Its cleanup undoes all of it.

**Tech Stack:** Plain HTML and CSS, Lenis 1.1.13 (unpkg), mp4box 0.5.2 (inside the worker), Google Fonts (Rammetto One, Outfit 500, DM Sans 400/500/700), WebCodecs.

**Spec:** the user's "Stone Mill Matcha: exact recreation prompt", plus `pb-architecture.md`, `pb-layout-and-scroll.md` and `pb-section-scripts.md`.

## Global Constraints
- Locked: colors `#FAF6F3 #98A648 #3C4732 #1A2817 #5E625A #CCD5A3 #B4C08A #F6F1E4 #F3F1EA`, all asset URLs, all copy, easings, frame constants FA=50, FB=104, FP=178, last=249, and the 2.4 s pour and 0.9 s rewind clocks. Colors are custom properties scoped to `#story`, never `:root`.
- The 1440×900 frame uses `--u` (cover unit) and `--n` (contain unit, shop and nav). Phones (`W <= 820 || W/H < 1`) use `--m`.
- A section may hold no `<script>`, `<link>`, `data:` URL or `on*` attribute. Fonts and Lenis go through `add_library`. The worker runs from a Blob URL, which cleanup revokes.
- Media sits in the markup with its real `src`, so the page shows posters if the script fails. Cleanup closes every ImageBitmap and cancels the rAF loop.
- Reduced motion: no Lenis, no loops, no worker, stills only. `.rv` and `.bz` have no transitions.
- Everything stays inside the project folder.

## Review Focus
- The film MP4 fetch fails (CORS) or `VideoDecoder` is missing: the hero stays, the pour still shows, and there are no console errors.
- The editor canvas re-renders the section: no duplicate Lenis or rAF loop, and no worker left running.
- A narrow, tall or short window (390×844, 1280×500): the shop stays inside the screen and nothing is cropped.
- A fast scroll-back during the pour: the pour clock rewinds in 0.9 s and the frame never goes out of range.
- Text blur-out under the nav does not hide hero text at scroll 0.

### Task 1: Libraries, design and site shell
**Files:** `project.json` through tools only.
- [ ] `add_library("google-fonts","css2", css=<one URL with Rammetto One, Outfit:wght@500, DM Sans:wght@400;500;700>)`
- [ ] `add_library("lenis","1.1.13", js="https://unpkg.com/lenis@1.1.13/dist/lenis.min.js")`
- [ ] `set_layout(brand_name="LEAF / STILL", navbar_behavior=fixed and transparent, nav_alignment="right", show_theme_toggle=false)`
- [ ] `set_header(html)`: Outfit logo linking to `#s1`, "Log in", the dark "Sign in" pill, and the three icon links (search, bag, menu). Keep the mandatory slots (brand-logo, nav-links, mobile-menu, toggle-mobile-menu, theme-toggle).
- [ ] `set_footer(html)`: a small footer in the page's ink and stage colors.

### Task 2: Section markup
**Files:** create `pages/home/sections/story.html` through `add_section("story")`.
- [ ] Build `#story` with the sticky `.stage` (`#film` canvas, `#fd1`, `still1`, `loop1`, `#word`, `#sipwrap` with `still3`, `loop3` and `#fd3`, `#shop`, the chat link) and the text track (`#f1`, `#f2`, `#f3`, `#f4`), using the spec's text, positions and SVGs verbatim.
- [ ] Write the four cards with tin crops, the head spans and the swoosh SVG.

### Task 3: Styles
**Files:** the `story` region of `pages/home/style.css`.
- [ ] Add the tokens, the units, the frame, the type pieces, the `.rv` and `.bz` states and the shop entrance transitions.
- [ ] Add the phone layout (`--m`, `--k`, the swipe row) and the reduced-motion rules.

### Task 4: Script
**Files:** the `story` region of `pages/home/script.js`.
- [ ] Add the rect placement with the 1.4% bleed, the MOB layout and the wall sampling.
- [ ] Add the worker with mp4box, the frame cache (an LRU of 40) and `frame(i, dir)`.
- [ ] Add the film timeline (p1, arrive, tPour, q, p3), idle and docked3, the hero and sip loop control, the word motion and the dissolve and shop toggle.
- [ ] Add the load entrance with its 2.5 s failsafe, the nav-band blur-out, the Lenis loop with anchor scroll, the debug hooks and cleanup.

### Task 5: Verify
- [ ] Run `preview`, then `verify_page` with `scroll` offsets `[0, 200, 405, 900, 1305, 2000, 2705, 3100]`, and read each screenshot at desktop and mobile.
- [ ] Check for console errors and failed requests.
- [ ] Audit the prompt's items (copy, colors, timings, reduced motion, keyboard focus) with pass or fail and evidence.
- [ ] Give the report to the owner, with the notes on what needs a real browser to see.
