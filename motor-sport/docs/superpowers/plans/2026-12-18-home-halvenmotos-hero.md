# HalvenMotos Carousel Hero Implementation Plan

> Executed in this session with executing-plans. No git.

**Goal:** Recreate the one-screen HalvenMotos "Ride Out" superbike paint carousel hero exactly as your prompt describes it.

**Architecture:** One section (`hero`) on the Home page. Markup, styles and a plain JavaScript script (WebGL, 2D canvas fallback, Web Animations) in native section files. No animation libraries.

**Spec:** your prompt, sections 1 to 20. Every number, colour, path and timing is used as written.

## Decisions to check

1. **One screen only.** No extra sections, even though a business page is usually longer.
2. **The site's own header and footer are hidden on this page**, because the hero has its own nav. Deleting the hero brings them back.
3. **Brand name** of the site becomes `HalvenMotos`.
4. **Menu, Contact Now and View Full Specs do nothing**, as your prompt says.
5. **Page head items** (browser tab title, meta description, empty icon, preload, preconnect) are controlled by the app, so they cannot be set from the section.
6. **The nav and spec row use `div` elements** where your prompt says `header` and `section`, because the builder does not allow a header inside a section. They look and behave the same.

## Tasks

### 1. Setup
- [ ] Add the `hero` section, set the brand name, load Albert Sans 400 to 600.

### 2. Markup and styles
- [ ] Layers in the prompt's order, exact text and icons, locked colours scoped to the hero.
- [ ] Wide, short and tall tiers with the cols-3, narrow, roomy and tablet variants (prompt sections 5 to 10).

### 3. Script
- [ ] Layout geometry and the fitted RIDE OUT word.
- [ ] Sheet loading with PNG fallback, the four bike textures, tank mark removal and shadows.
- [ ] Renderer with blur, one progress value, colour gradient and dots.
- [ ] Autoplay, arrows with one queued step, drag and flick, load-in, reduced motion, announcements, full cleanup.

### 4. Verification
- [ ] Desktop and mobile check: no console errors or failed requests, screenshots compared with the prompt's geometry.
- [ ] Pass or fail for each item of the acceptance checklist, noting what a screenshot cannot prove (60 fps, touch feel).
