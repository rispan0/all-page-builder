<!-- cuanbro:managed-file v=28 | Managed by CuanBro: edits here are replaced when CuanBro updates its rules. Put your own rules in AGENTS.md, outside the managed block. -->
# CuanBro Page Builder: motion recipes

Read this before the animation pass. Motion must make the page feel crafted and expensive, never like a template. The same fade-up on every section is the basic look: never ship it.

## Setup
- Add `gsap` and its plugins with `add_library`, pinned to `3.13.0` on jsDelivr: `https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js`, then `ScrollTrigger.min.js` and, for text reveals, `SplitText.min.js` from the same folder. All of them are free to use.
- Each section's code lives in its own `script.js` region (`pb-section-scripts.md`), inside `gsap.matchMedia()` with `(prefers-reduced-motion: no-preference)`, and returns a cleanup that calls `mm.revert()`.
- Content is visible without JavaScript: use `gsap.from` or `fromTo` so the start state is set by the script, never hide content in CSS.
- Animate `transform`, `opacity`, `clip-path` and `filter: blur()` only (blur of 8px at most, short).

## Page choreography
- **Hero (always):** a load timeline of 1.2 to 1.8s. The headline reveals line by line from a mask (SplitText `type: "lines"`, `mask: "lines"`, `yPercent: 100`, stagger 0.08–0.12, `expo.out` or `power4.out`). A mask clips to the line box, so tight leading cuts descenders (g, j, p, y): give each mask room (`split.masks.forEach((m) => { m.style.paddingBottom = "0.15em"; m.style.marginBottom = "-0.15em"; })`) and call `split.revert()` when the reveal ends. The same applies to every other masked reveal. The hero photo opens with a `clip-path: inset()` reveal and settles from `scale: 1.12` to `1`. The buttons and facts arrive last with a short fade and 16px rise.
- **Every other section gets a motion chosen from its skeleton** (table below), so neighbouring sections never move the same way.
- **One scroll moment per page** that is scrubbed to the scroll (`scrub: 0.6` to `1`): a parallax photo, a statement band whose words light up, or a pinned sticky split.
- **Hover and press (CSS):** photo cards zoom their image to `scale(1.04)` over 600ms; buttons get an arrow or underline that slides; press scales to 0.97. Use `cubic-bezier(0.22, 1, 0.36, 1)`.
- **Timing:** entrances 0.6–1.0s, staggers 0.06–0.12s, `power3.out`, `power4.out` or `expo.out`. Never `linear` or the default ease for an entrance. Triggers at `top 80%`, `once: true`, except the scrubbed moment.

## Motion per skeleton (numbers from `pb-layouts.md`)
1. **Full-bleed hero:** the hero timeline, plus a slow scrubbed parallax of the photo (`yPercent: 12`) as the page scrolls away.
2. **Oversized type hero:** the masked line reveal at a large size, then the fact row counts or slides in from the left one item at a time.
3. **Split hero with floating cards:** the photo clip reveal, then the floating cards pop in from `scale: 0.9` and `y: 24` with `back.out(1.4)`, staggered.
4. **Bento grid:** cells reveal with `clip-path: inset(12% 12% 12% 12% round 24px)` to `inset(0 round 24px)` in a diagonal stagger (`stagger: { each: 0.08, grid: "auto", from: "start" }`).
5. **Product rail:** cards slide in from `x: 80` with a stagger; on desktop the rail may move horizontally with the scroll (scrubbed) if it is the page's scroll moment.
6. **Statement band:** words go from `opacity: 0.15` to `1` scrubbed across the band's scroll (SplitText `type: "words"`).
7. **Big numbers:** counters count up from 0 over 1.6s (`snap` to whole numbers, formatted for the locale), with the labels fading in after.
8. **Sticky split:** the left column pins; each item on the right brightens as it reaches the middle of the screen, and a thin progress line fills.
9. **Numbered steps:** the numbers rise from a mask one after another, then a connecting line draws across (`scaleX` from 0, `transformOrigin: "left"`).
10. **Price table:** rows slide in from `x: -24` with a fast stagger; the recommended row gets a soft highlight sweep.
11. **Marquee strip:** a seamless loop (`xPercent: -50`, `repeat: -1`, `ease: "none"`, 25–40s), slowed on hover with `timeScale`.
12. **Editorial story:** the photo opens with a vertical clip reveal and a small counter-parallax; the pull quote reveals by line.
13. **FAQ:** items fade up with a short stagger; opening an item animates its height with CSS `grid-template-rows` from `0fr` to `1fr`.
14. **Closing call to action:** the band scales from `0.94` to `1` with its radius going from 32px to 0 as it enters (scrubbed), then the headline line reveal.
15. **Contact:** the hours rows fade in; the WhatsApp button gets a soft pulse once, never looping.

## Levels
- **Smooth and premium (recommended):** everything above, with distances under 40px for entrances, and one scrubbed moment.
- **Bold and cinematic:** everything above, plus a larger hero sequence (characters instead of lines, a photo that zooms through), up to two scrubbed or pinned moments, and stronger parallax. Never pin more than two sections, and never block reading or clicking.

## Check before done
- Run `verify_page`, then read the screenshots: every section must be fully visible in its final state.
- No layout shift, no horizontal scroll, no motion on `prefers-reduced-motion: reduce`.
- In the report, describe the motion in plain words per section (for example "the headline rises line by line, the photos open like a curtain").
