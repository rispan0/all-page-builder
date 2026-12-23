# Saltline Builders (Cliff House): implementation plan

> Executed in this session with executing-plans. No git, no subagents.

**Goal:** rebuild your Cliff House prompt on the Home page, with the same copy, colours, asset links, timings and interactions.

**Spec:** your prompt. Every value in it is locked and copied as written.

## What the page will have

1. **Top pill navigation:** wave mark, Process, Services, Projects, FAQ and "Get a quote".
2. **Hero:** the sketch is built into the finished villa as you scroll. Two copy blocks with letter-by-letter blur, and the bar reveal on load.
3. **Proof:** the dark heading with four stats.
4. **Gallery:** four projects on a pinned 3D track, with the title scramble, value count, arrows and progress line.
5. **Process:** four stages with a sticky photo that wipes between them.
6. **Band:** the sand strip and the full-screen photo with "Cliff House / Built for a higher life".

## Differences from a standalone file

- The page is built as separate sections inside this app, not as one `index.html`. It looks and behaves the same.
- The font comes from the Google Fonts link rather than being embedded in the file.
- Lenis 1.1.13 is added as a pinned page library. mp4box 0.5.2 still loads inside the worker.
- If the browser or the video host blocks the frame decoding, the hero falls back to scrubbing the video directly.
- The footer is left empty, because your design ends on the photo band.
- The app's general layout suggestion (12 to 16 sections, product collage hero) is **not** applied. It conflicts with your exact design.

## Global constraints

- Only two libraries: Lenis 1.1.13 and mp4box 0.5.2. The only typeface is Inter Tight.
- Colours are set per section and the site theme is not changed.
- Small screens are `(max-width: 820px)` or portrait.
- Reduced motion shows text at once, skips the bar reveal and Lenis, and keeps the scroll scrub.
- Every script cleans up its loops, listeners, workers, bitmaps and links when the section reloads.

## Tasks

- [ ] **1. Shell:** brand name "Saltline Builders", the font and Lenis libraries, the transparent pill header, an empty footer, and the sections `hero`, `proof`, `gallery`, `process`, `band` in that order.
- [ ] **2. Hero:** markup, styles and script (spec §5): bar reveal, character blur, worker decode with a 96/48 frame cache, damped scrub, both copy blocks, Lenis driver.
- [ ] **3. Proof:** heading line masks, fade-ups and stats (spec §6).
- [ ] **4. Gallery:** pinned track, sheet crops, card turn, scramble and count, arrows, progress line (spec §7).
- [ ] **5. Process:** intro, four stages, sticky card and wipe (spec §8).
- [ ] **6. Band:** strip, held photo, wash, shade, headline and stat (spec §9).
- [ ] **7. Verify:** desktop and mobile screenshots at several scroll positions, then fix differences. Check the console, asset requests, keyboard access and reduced motion.

## Review focus

1. The video cannot be fetched or decoded: the hero still shows the still image and scrubs the video.
2. The page is reloaded while scrolled down: it starts at the top, with no stuck cover bars.
3. Phone or portrait screen: copy stays readable and the camera follows the villa.
4. Very fast scrolling: the scrub stays within 4 clip-seconds per second without blank frames.
5. Window resize: the photo crops and gallery positions recalculate.
