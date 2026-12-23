# Sangrai & Seduh Home Page Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** A coffee landing page (kedai + biji kopi, Bandung) whose hero is the scroll-scrubbed video with three cross-fading panels, followed by 13 selling sections.

**Architecture:** The prompt's fixed-stage design becomes one tall section (`scrub`, 560vh, min 3200px) holding a sticky 100svh stage: video, veil, grain, three panels. Progress is mapped from that section's own scroll. The page's header/footer come from the site layout (`set_header`, `set_footer`). Other sections are native section files.

**Tech Stack:** Native sections, Inter Tight 400/500 (locked, via `add_library` Google Fonts), no JS libraries. Vanilla section script (rAF loop, blob preload with direct-URL fallback).

**Spec:** the user's prompt (locked values: `#f2f0ec`, `#0d0c0b`, cue table, easing 0.115, DRIFT 22, veil/grain, video URL) + `pb-layout-and-scroll.md`, `pb-section-scripts.md`.

## Global Constraints
- Colors/fonts locked by the prompt are scoped custom properties inside `#scrub` only; other sections use semantic tokens.
- Cues: `[0,0,.15,.23] [.35,.43,.57,.65] [.77,.85,1.10,1.20]`; seek easing `0.115`; DRIFT `22`.
- Video URL exactly as in the prompt; fetch to Blob, fallback to direct URL; 15s bail, 12s start timeout.
- No IntersectionObserver / CSS transitions on panel opacity or transform; no real `position: fixed` stage.
- Reduced motion: no drift, panels switch without movement.
- Copy is Indonesian coffee copy for Sangrai & Seduh; no invented testimonials, ratings or numbers.
- WhatsApp `https://wa.me/62XXXXXXXXXX?text=...`, store links to Shopee/Tokopedia home, all marked `data-placeholder`.
- Product photo slots use the gray placeholder from `pb-architecture.md`.

## Review Focus
- JS off: the video element keeps its `src`, panel 1 is visible.
- Blob fetch fails (CORS): falls back to streaming `VIDEO_URL`.
- Canvas re-render: cleanup cancels rAF, listeners and revokes the Blob URL.
- 320px width: no horizontal overflow.
- Header (z-50) does not cover the sticky stage's top content.

---

### Task 1: Design, layout, header, footer
- `set_design(palette: "monochrome-stark", typeface: "geist")`; `add_library` Google Fonts Inter Tight 400;500.
- `set_layout(brand_name: "Sangrai & Seduh", navbar_behavior: "static", menu_links to #menu, #cerita, #lokasi)`.
- `set_header` (pill bar, WhatsApp order button) and `set_footer` (wordmark + hours/address rows), both per `pb-layouts.md`.

### Task 2: `scrub` hero section
- Create section `scrub`: sticky stage (video, veil, grain, meter hairline), 3 panels (coffee copy, CTAs to `#biji`, `#cerita`, `#lokasi`), preloader inside the stage.
- Script region implements the prompt's cue/ramp/paint/frame/preload/attach/unlock logic against section progress.
- Verify with `verify_page` at scroll offsets across the track.

### Task 3: Selling sections (in order)
`biji` rail (5) → `pernyataan` dark band (6) → `seduh` steps (9) → `angka` real numbers (7) → `menu` price table (10) → `faq` (13) → `kirim` marquee (11) → `paket` bento (4) → `cerita` editorial story (12) → `pesan` sticky split how-to-order (8) → `beda` fresh vs packaged comparison → `lokasi` contact (15) → `penutup` closing CTA (14). Neighbours never share a skeleton; one dark band, one accent band.

### Task 4: Verify and report
- `verify_page` desktop + mobile, scroll states for `scrub`, read screenshots, fix gaps.
- Ask about the animation pass; report placeholders (WhatsApp, store links, address, photos, video).
