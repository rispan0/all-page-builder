# Copperline Gym fly-through hero: plan

**Goal:** Recreate your brief exactly on the Home page: a pinned 900vh scroll film with every UI beat driven by reel time `T` (0 to 9.8 s).

**Spec:** your brief. Its colors, fonts, copy, asset URLs, easings, timings and sizes are used as written.

## How your brief fits this app

| Your brief | On this page |
|---|---|
| One `index.html` | One section, `flythrough` (markup, style, script). No full-page file. |
| `.stage` fixed + `#track` 900vh | Section 900vh tall with a sticky full-screen stage; progress is measured on that section. Same look. |
| Own `header.nav` | The site header, restyled to your nav (two-line logo, six links with carets, Login, search, apricot pill, transparent over the film). |
| Base64 fonts | The same Montserrat and Outfit variable fonts, loaded from Google Fonts. |
| Links with no target | Trial, plan and coach buttons open a placeholder WhatsApp link; "Explore" scrolls to the plans; the round dot goes back to the top. |
| 12 to 16 sections (app default) | Not applied: your brief says the whole page is one hero. |
| Site footer | Cannot be left off from here, so it becomes one small dark "Copperline Gym" line. |

## Tasks

1. **Shell.** Load the two fonts, set the brand name and menu links, write the transparent header and the small footer.
2. **Markup and style.** Plate, film canvas, vignette, the 1600x900 scene (two signs, wall slogan, zone card, three plan cards), headline, two slides, arrows, dots, corner dot. Units `--u` and `--s`, small-screen rules, reduced motion.
3. **Script.** Scroll smoothing, the `T` to film-time keys, every beat formula from sections 6 to 8, visible-frame clamp, hover states, arrow buttons.
4. **Film scrubbing.** Worker with mp4box 0.5.2 and `VideoDecoder`, 36-bitmap cache, frame blending; the poster stays if decoding is not possible. Full cleanup on re-render.
5. **Verify.** Screenshots at reel moments T = 0, 1.6, 3.4, 4.6, 6.9, 8.3, 9.6 on desktop and mobile; no console errors or failed requests; check every requirement, keyboard access and reduced motion.

## Review focus

- Film cannot decode (no `VideoDecoder`, or blocked): poster stays, all beats still work.
- Tall screens (390x844, 768x1024): cards stay fully on screen.
- Scrolling up: every beat plays backwards.
- Editing in the canvas: no leftover loops or bitmaps.
