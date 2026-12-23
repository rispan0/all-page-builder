# Home: Wildroot scroll story

Goal: recreate the Wildroot Orchard Pie scroll story as native page parts, keeping every copy, colour, URL and motion value from the brief.

## Translation to the builder
- **One section, `story`.** It is as tall as the scroll spacer (`H + 151 × 20 × H/900`). A sticky 100vh stage inside it holds the plum layer, the WebGL video canvas and the text layers. The fixed items (dot rail, chevrons, help button) sit inside the stage, so they stay on screen while the section is pinned.
- **Site header** (transparent, over the stage) carries the logo, seven links, the Sign In pill and the menu button. The story script switches its colour between plum and cream. The theme toggle is hidden.
- **Fonts:** Fraunces and Outfit through Google Fonts (`add_library`), not self-hosted.
- **Colours** are locked, so they are custom properties scoped to `#story` (and the header rules).
- **Script:** the whole story logic in the section script: scroll warp, spring playhead, monotone cubic video map, seam skipping, WebGL chroma key, frame cache (two passes plus decode window), layer transforms, UI colour switching, reduced motion, mobile tier. The script cleans up its loops, observers, listeners, bitmaps and the header colour.
- **No JS fallback:** the poster is an `<img>` in the markup and the hero text is visible.

## Steps
1. Set the layout (transparent header, menu links, no theme toggle), header markup, footer, fonts.
2. Add section `story`; write HTML, CSS and script.
3. Preview, then `verify_page` at scroll offsets (hero, section 2, oven, final) on desktop and mobile; fix what differs.
4. Report, with the audit of the brief.
