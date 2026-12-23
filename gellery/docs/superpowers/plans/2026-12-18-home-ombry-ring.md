# OMBRY Print Ring Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: use executing-plans, task by task, inline.

**Goal:** A single full-screen, non-scrolling night-portrait portfolio for OMBRY: 14 prints on a 3D ring that you can turn, tilt, open, re-theme and fill with your own photos.

**Architecture:** One section, `ring`, holds every element of the brief in the brief's order. Its script is plain JavaScript with WebGL2 (no libraries, no build step). The site header and footer are hidden, so the section is the whole screen.

**Tech Stack:** HTML, scoped CSS, WebGL2, Google Fonts (Roboto 500/700, Arvo 700).

**Spec:** the owner's OMBRY brief (sections 1-22). All its numbers, copy, colours, URLs and easings are locked and copied exactly.

## Global Constraints

- Page #fcf7fc / #4a1448, ink #4a1448 / #fcf7fc, muted #8a6689 / #a78aa6, rail #dccedc / #714670, paper #f5f2f6. Declared on `#ring` only.
- Exact copy, image URLs (with the original-URL fallback and the w=1400 rule), print table, story table, timings and breakpoints as written in the brief.
- No libraries, no other decoration, no nav links, no loader, no hint text.
- Nothing moves on load; all motion answers input. Reduced motion as in brief section 20.

## How the brief fits this app (no visual difference)

- The layout recipe (bento hero, 12-16 sections) is not used: the brief is one screen.
- "Fixed" layers become absolute layers inside a `100svh` section; with header and footer hidden this is the same.
- Title, description, theme colour, favicon, preconnect and preload are set by the script, because a section cannot hold `<meta>` or `<link>`. The page language is set the same way.
- The theme is stored on the section root, not on `html`.
- Cleanup stops the animation loop, listeners, textures and object URLs, so the editor canvas stays fast.

## Review Focus

- A photo host that refuses cross-origin loading: the print keeps its placeholder colour, no crash.
- Dropping non-image or broken files: ignored; the old ring stays.
- One or two visitor photos: the circumference floor still gives a full ring, no divide by zero.
- Resize or rotate while a project is open: the print stays on screen, paper is not kicked.
- Rapid repeated clicks (open/close/theme/thumbnails): no stuck state.

---

### Task 1: Shell
**Files:** `pages/home/sections/ring.html`, `style.css` region `ring`; header and footer via `set_header`/`set_footer`; fonts via `add_library`.
- [ ] Add section `ring`; hide header and footer.
- [ ] Markup for the nine elements of brief section 5, in order.
- [ ] CSS: tokens, desktop positions, focus ring, the responsive table of section 19 (container queries are not needed; media queries in the brief's order).

### Task 2: The static ring
**Files:** `script.js` region `ring`.
- [ ] Media: load sheets, cut cells, textures with placeholders (sections 1, 6).
- [ ] Scale, ring geometry, camera, print mesh and shaders, rail, marker, numbers, caption (7-10, 17).
- [ ] Check: `verify_page`; at 1440x900 rail front y≈198, print tops y≈211, print 03 under the marker.

### Task 3: Motion
- [ ] Wheel, drag, arrows, tilt, FRONT VIEW with the springs and béziers of sections 8 and 11.
- [ ] Paper physics and rail ripple (12).
- [ ] Check the wheel values for a two-print target: 0.25 at 0.2 s, 1.12 at 0.5 s, 1.83 at 1 s, 1.98 at 1.5 s.

### Task 4: Project view
- [ ] Open, close, thumbnails, ink-soak (13-15) and the outside-wide boxes (19).

### Task 5: Theme, visitor photos, robustness
- [ ] Theme drop with text gradients (16), LOAD PHOTOS and drag-and-drop (18), reduced motion, context loss, keys (20).

### Task 6: Verification
- [ ] Drive the built page in a headless browser at 1440x900 and 320x568 through turn, tilt, open, soak, close, theme drop and resize; compare screenshots with section 22.
- [ ] `verify_page`, then a pass/fail list for every acceptance item.
