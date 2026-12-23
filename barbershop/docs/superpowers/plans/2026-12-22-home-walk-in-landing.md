# Harlow & Sons: scroll walk-in landing page (home)

This is a precise spec, so its locked values (copy, colours, fonts, asset URLs, timings) win. That includes the 4-part structure, which replaces the generic 12-section recipe and the bento hero.

## Requirement map
- **Fonts and libraries:** Google Fonts (Archivo wdth 125, Instrument Serif italic, Inter, DM Mono) and Lenis, all pinned. mp4box.js is added the same way.
- **Colours and units:** the locked colours are custom properties scoped per section. The fluid unit `u` is `--u` (100vw/1440, 1000 on tablet, 420 on mobile).
- **Site header and footer:** the site header becomes a hidden stub, because the spec's own fixed nav (burger, Book now, wordmark, wipe-down menu) lives in the `nav` section. The footer is a slim dark footer.

## Sections (in order)
1. **nav:** fixed nav, burger-to-X, wordmark that fades in with walk progress, light state, full-screen menu overlay (Story, Services, Prices), and the on-load reveal.
2. **hero:** the pinned track and sticky stage. It holds the poster, the canvas, and the idle loop with two cross-fading videos. It also has the bottom gradient, the payoff with three buttons, and the scroll cue. The script runs Lenis from its own rAF loop, decodes frames with WebCodecs and mp4box, and drops near-duplicate frames. It uses a 36-bitmap LRU with 3 behind and 8 ahead. It scrubs with a cross-fade, handles scroll-to-link, and sets `scrollRestoration=manual`.
3. **story:** the bone sheet with a -100vh top margin, "Our story", the headline, the body, and an ink button. It also has the razor loop card, which plays only while visible and loops seamlessly.
4. **services:** four portrait cards cut from the 2×2 sheet, with rise and parallax.
5. **prices:** a pinned track with three calculators and receipts that print on scroll. Counting LCDs, the zig-zag edge, and a non-pinned mobile variant.

## Fallbacks
- If WebCodecs or fetch fails, the script falls back to scrubbing a `<video>` by `currentTime`, and finally to the poster.
- Reduced motion stops the chevron nudge.
- Content is readable without JS.

## Verification
Run `verify_page` with scroll offsets through the walk, the chair, the sheet and the prices. Check the console and network, then audit against the spec's acceptance items.
