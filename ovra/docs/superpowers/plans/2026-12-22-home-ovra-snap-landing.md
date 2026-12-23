# Ovra snap landing page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Recreate the four-section Ovra pendant-lamp landing page (one-viewport sections, animated glide between sections, strip-masked giant words, load intro) from the brief.

**Architecture:** Four native sections (`hero`, `concept`, `exploded`, `preorder`). Each is `position: fixed; inset: 0` and is moved by the engine as `translate3d(0, (i - pos) * innerHeight)`. This replaces the brief's `#track` wrapper, because sections cannot be re-parented safely. The engine (layout, stepping, wheel/key/touch input, strips, intro, enter effects) lives in the `hero` script region and drives all four sections. Its cleanup restores everything it changed. The site header and footer are emptied, because every section draws its own logo, nav and social icons.

**Tech Stack:** Plain HTML, CSS and JS, Web Animations API, `requestAnimationFrame`. Inter and Inter Tight from the gstatic woff2 URLs in the brief, declared with `@font-face` in the hero style region. Three Higgsfield PNGs through images.higgs.ai.

**Spec:** the brief in the chat (sections 1-12). Locked values: `#F6F1EC`, `#21170F`, cord colours, crop boxes, 1600 ms easeInOutCubic, all element coordinates and copy.

## Global Constraints
- Colours, fonts, copy, coordinates, crop boxes and timings are copied verbatim from the brief. Colours are custom properties scoped to the sections, never on `:root`, `html` or `body`.
- Frames: landscape 1440×810, portrait 390×844 (portrait when `innerWidth/innerHeight < 1.05` or `innerWidth < 820`). `S = min(X, Y)`.
- The page never scrolls natively. The script sets `overflow: hidden` on `html` and `body` and restores it on cleanup.
- Reduced motion: no intro, no tween, no strips; input still steps one section per gesture.
- Keep the native cursor. Links use `href="#"` and `preventDefault`.

## Review Focus
- The Higgsfield or higgs.ai images fail to load: the lamps are empty and the cords hang alone. `verify_page` must show no failed requests.
- The giant-word fonts are not ready at measure time: wait for `document.fonts.load` before layout.
- A trackpad inertia tail causes extra steps: use the brief's wheel algorithm and a single pending step.
- Resize or rotation while mid-glide: relayout must keep `pos` and `idx` valid.
- The editor canvas re-mounts scripts: cleanup must remove window listeners, timers and animations.

## Tasks

### Task 1: Shell
- Create sections `hero`, `concept`, `exploded`, `preorder` with `add_section`, in that order.
- Call `set_header` and `set_footer` with empty, hidden markup. Call `set_layout` with `brand_name: "Ovra"`.
- Add the `@font-face` rules to the hero style region. Add the shared chrome (logo, nav, socials) markup to every section.
- Done when `preview` assembles without errors.

### Task 2: Section markup and CSS
- Write each section's absolutely positioned elements with the exact copy: lamps as `div.lamp[data-crop]`, giant words as `div.giant[data-word]`, buttons, spec bullets, line-art SVGs, price and tick.
- Style: the `.lamp::before` cord, the giant-word style, buttons and hover, spec dots, line-art cords, `.intro-hide`, the portrait cord mask, `html.port .soc { display: none }`.

### Task 3: Layout engine (hero script)
- `layout()` computes X, Y, S and the portrait flag, then places every text, button, lamp, giant word and line-art element from the tables in the brief. It is debounced 80 ms on resize.
- Giant words are measured from the ghost span, then built from strips.

### Task 4: Stepping and input
- `go(dir)` with the 1600 ms easeInOutCubic tween and the hero parallax (`translate` property).
- The wheel algorithm, `step(dir)` with the 1650 ms window and one pending step, keys, and touch (40 px).
- Input is enabled 3300 ms after the intro starts.

### Task 5: Motion
- Strip leave and arrive animations, the concept drift, the exploded bullet stagger, the preorder price count-down from 268 to 249.
- The load intro timeline (small word, grow, chrome, four lamp drops, text), the 6 s failsafe, and reduced-motion branches.

### Task 6: Verify
- Run `verify_page` at desktop and mobile with `scroll` offsets `[0, 810, 1620, 2430]` where that is possible. Check the console and requests.
- Audit each Acceptance item from the brief with evidence, then fix the gaps.
