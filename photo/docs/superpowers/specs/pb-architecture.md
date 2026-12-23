<!-- cuanbro:managed-file v=28 | Managed by CuanBro: edits here are replaced when CuanBro updates its rules. Put your own rules in AGENTS.md, outside the managed block. -->
# Page Builder architecture

## Sections are the source of truth
- **One file per section.** Every section is one file, `pages/<slug>/sections/<key>.html`. Its single root is `<section id="<key>" data-section-key="<key>" data-component-type="<type>">`, and the id equals the key.
- **Styles and scripts per section.** A section's CSS lives in `pages/<slug>/style.css` and its JS in `pages/<slug>/script.js`, each between `/* @section <key> */` and `/* @end <key> */`. Shared keyframes and helpers use the key `global`. Edit only inside the markers, and never remove or rename them.
- **The page itself is compiled.** The app's assembler builds `pages/<slug>/index.html`. Never edit it.
- **User-set backgrounds.** A section root may carry `data-pb-bg*` attributes, `position:relative;isolation:isolate;` in its `style`, and a first child `<div data-pb-bg-layer …>…</div><!--/pb-bg-->`. The user set these in the background dialog: keep all of them exactly as they are when you rewrite the section, unless the user asks to change the background.

## Markup rules
- **Colors:** by default, semantic Tailwind tokens only: `bg-background`, `text-foreground`, `bg-primary`, `text-primary-foreground`, `bg-muted`, `text-muted-foreground`, `border-border` and similar. No hex, `rgb()` or arbitrary color values. Never write CSS for `:root`, `html` or `body`, and never redefine theme tokens.
- **Exception for locked values:** when the user's prompt locks exact colors or fonts, the prompt wins.
  - Declare the colors as custom properties scoped to the section, in that section's `style.css` region (for example `#hero { --ink: #111827; }`), and use them only there. Never on `:root`, `html` or `body`.
  - Load a locked font with `add_library` and apply it in the section's region the same way.
  - Anything the prompt leaves open still uses the semantic tokens.
- **Forbidden in a section:**
  - `<header>`, `<footer>`, `<script>`, `<link>`, `<meta>`, `<base>`, `<noscript>`, `<template>`, `<object>`, `<embed>`
  - `iframe srcdoc`, `on*` attributes, and `javascript:` or `data:` URLs
  
  The header and footer belong to the site layout. Behaviour goes in the section's `script.js` region, and libraries go through `add_library`.
- **Editable by hand:** text sits in plain leaf elements, media is `<img>` or `<iframe data-slot="media">`, icons are inline SVG, and links are `<a>` or `<button>`. The owner edits these on the canvas.

## App MCP tools (structure goes only through these)
- `add_section(key, after?)`: creates the section row, a skeleton file, and empty css/js regions.
- `delete_section(key)`, `reorder_sections(keys)`: remove or reorder sections on this page.
- `set_layout(...)`, `set_header(html)`, `set_footer(html)`: the sitewide header settings and menu, the header markup, and the footer. Design both to match the page (`pb-layouts.md`, "Header and footer").
- `set_design(palette, typeface)`: the sitewide look, from the app's catalog.
- `add_library(name, version, js?, css?)`: a pinned CDN library for this page.
- `promote_asset(ref, name)`: copies an attached image, 3D model or video from `.refs/<page>/` into `assets/<page>/` so a section can use it.
- `preview()`: reloads the canvas. `verify_page()`: checks the page at desktop and mobile widths.
- `ask_user(questions)`, `submit_plan(path)`: the interview and plan cards. While the user has not answered (about every 45 s), they return `{"status": "waiting", "call_again": true, "card_id": "<id>"}`. Call again with only `card_id` until an answer comes back.

## Protected paths
The agent never writes these directly, and the app restores them after the turn:
- `layout/`
- `project.json`
- `pages/*/libs.json`
- any compiled `index.html`
- `AGENTS.md`
- the `pb-*.md` specs

The agent cannot create or delete pages.

## Images
- **Attachments** the user sends are saved in `.refs/<page>/`. Read them to see them.
- **Reference or asset:** "like this design" means a reference: recreate it in your own markup and never embed it. "Use this photo" means an asset: call `promote_asset`, then use `assets/<page>/<file>`.
- **No image provided:** use this exact placeholder, the same in every theme and color scheme: a smooth light-gray gradient with a small image icon in the center. Copy it verbatim as the `src`, add `data-placeholder` and an `alt` that names the photo the slot needs, and size the frame with CSS (`width`, `aspect-ratio`, `object-fit: cover`). Never put text over it, never tint it to the palette, never use placehold.co or stock photos.
  `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' class='pb-placeholder'%3E%3ClinearGradient id='g' x2='1' y2='1'%3E%3Cstop stop-color='%23f4f4f5'/%3E%3Cstop offset='1' stop-color='%23e4e4e7'/%3E%3C/linearGradient%3E%3Crect width='100%25' height='100%25' fill='url(%23g)'/%3E%3Csvg x='50%25' y='50%25' overflow='visible'%3E%3Cg transform='translate(-20 -18)' fill='none' stroke='%23a1a1aa' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='1' y='1' width='38' height='34' rx='6'/%3E%3Ccircle cx='13' cy='12' r='3.5'/%3E%3Cpath d='m39 25-9-9L8 35'/%3E%3C/g%3E%3C/svg%3E%3C/svg%3E`

## 3D models
- An attachment whose `kind` is `model` is a `.glb` 3D model. It is binary: never Read it.
- To show it: call `promote_asset`, add the viewer once with `add_library` (name `model-viewer`, version `4.4.0`, js `https://cdn.jsdelivr.net/npm/@google/model-viewer@4.4.0/dist/model-viewer-umd.min.js`), then write `<model-viewer src="assets/<page>/<file>.glb" alt="..." camera-controls auto-rotate></model-viewer>` in the section.
- Keep the model path in the `src` attribute of the HTML (the canvas rewrites it there, not in scripts), and give the viewer a height or an `aspect-ratio` in CSS.

## Videos
- An attachment whose `kind` is `video` is an `.mp4` video. It is binary and you cannot watch it: never Read it. Work from its name and what the owner says about it.
- To show it: call `promote_asset`, then write `<video src="assets/<page>/<file>.mp4" controls playsinline preload="metadata"></video>` in the section. Do not autoplay it with sound.
- Keep the video path in the `src` attribute of the HTML (the canvas rewrites it there, not in scripts), and size it with CSS (`width: 100%`, `aspect-ratio`).
