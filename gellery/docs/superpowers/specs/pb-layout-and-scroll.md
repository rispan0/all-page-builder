<!-- cuanbro:managed-file v=28 | Managed by CuanBro: edits here are replaced when CuanBro updates its rules. Put your own rules in AGENTS.md, outside the managed block. -->
# Layout and scroll choreography

Pages are a site header, then the page's sections in order, then the site footer. Every design has to live inside that frame.

## Fixed stages become sticky stages
Some designs pin a video or panel with `position: fixed` and drive it with a tall scroll spacer. Inside a page with a header and footer, that pattern covers everything around it. Translate it this way:
1. **One section owns the effect.** Give it the spacer's height, for example `height: 400vh`.
2. **Put the stage inside it.** Use `position: sticky; top: 0; height: 100vh` (or `100svh`).
3. **Map the progress to that section's scroll:** `(scrollY - section.offsetTop) / (section.offsetHeight - innerHeight)`, clamped to 0..1. Do not use the whole page's scroll.

The visual result is the same: the stage stays pinned while the section scrolls past. The header still comes before it and the footer after it.

Content that scrolls over the stage (headlines, panels, cards) belongs in the same section. Layer it over the sticky stage, for example as later siblings with a higher `z-index` inside the section, or as one absolutely positioned track. Drive its fades from the same section progress.

Real `position: fixed` is only for overlays the user opens and closes, such as modals, lightboxes and drawers.

## Keep sticky working
- **Overflow:** `position: sticky` stops working inside any ancestor with `overflow: hidden`, `auto` or `scroll`. On wrappers, use `overflow: visible`, or `overflow-x: clip` to stop horizontal bleed. `clip` does not create a scroll container, so sticky keeps working and angled or rotated elements are not cut vertically.
- **Height:** do not give the sticky stage's parent `height: 100%` or a fixed height smaller than the scroll distance.

## Navbar
- **Opaque or sticky navbar:** offset the stage with `top: var(--pb-header-height, 0px)` and size it with `calc(100vh - var(--pb-header-height, 0px))`. The app sets `--pb-header-height` on the page; until it does, the fallback is `0px`.
- **Transparent fixed navbar:** the stage may sit under the navbar. Then keep the stage's top content clear of it (padding-top at least the header height) and keep the text contrast readable.
- **Z-index:** the site header uses `z-50`. Keep section layers below 50, except for an open overlay.

## Responsive
- **Small screens:** fixed-size stages (for example a `1440x900` stage scaled with `transform: scale(...)`) must reflow or scale down to 360px wide. Always provide a mobile layout.
- **Units:** prefer `svh` or `dvh` on mobile so browser bars do not cut the stage.
