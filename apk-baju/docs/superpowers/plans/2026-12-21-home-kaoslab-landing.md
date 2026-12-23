# KaosLab Landing Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use executing-plans to implement this plan task-by-task.

**Goal:** Build the KaosLab landing page (home) in Bahasa Indonesia: a mint, bright page that sells a browser-based T-shirt mockup editor.

**Architecture:** Native sections on page `home`, blueprint 8 "Sticky split guide" (hero H7 bento-style demo frame, sticky split for the steps). Header and footer rebuilt to match. No testimonials or invented numbers.

**Tech Stack:** Native HTML sections, Tailwind semantic tokens, per-section CSS/JS. Palette `teal-ocean` (mint-leaning) with the brand green `#5E8C61` scoped to sections as `--brand`, typeface `outfit-inter`.

**Spec:** `docs/superpowers/specs/pb-layouts.md`, `pb-architecture.md`

## Global Constraints
- Language: Bahasa Indonesia. Brand: KaosLab. One action: "Coba gratis".
- 14 sections, at least 8 different skeletons, no neighbouring repeat, one dark band right after the hero area, one accent band.
- Photo slots use the gray placeholder (hero demo, catalog photo, story); list them as to-dos.
- Prices: Gratis, Pro Rp79rb/bln (recommended), Studio Rp199rb/bln. Links to the editor and contact are placeholders.
- Only real facts: 6 pola panel, 300 DPI, snapshot 1x/2x/4x, export PNG/PDF/JSON.

## Review Focus
- Mobile layout of the sticky split (must stack, no overlap).
- Long Indonesian headlines wrapping (balance, no one-word lines).
- Header hooks present (brand-logo, nav-links, mobile-menu, theme toggle).
- Placeholders marked `data-placeholder`.

---

### Task 1: Design, header, footer
- [ ] `set_design(palette, typeface)`, `set_layout` (brand_name KaosLab, menu anchors: Produk, Galeri, Harga, FAQ, Yang Baru), `set_header` (floating pill + "Coba gratis"), `set_footer` (CTA band + wordmark).

### Task 2: Sections (add_section then edit files)
Order and skeleton: 1 hero (demo in browser frame, auto-rotating CSS shirt mock) → 2 trust strip, marquee (11) → 3 dark band: statement (6) → 4 steps 01–04 sticky split (8) → 5 features bento (4) → 6 big numbers (7) → 7 catalog photos (12 editorial) → 8 print files + spec sheet (9 steps style) → 9 comparison table → 10 who it is for (5 rail) → 11 price table (10) → 12 what's new changelog → 13 FAQ (13) → 14 closing CTA (14).

### Task 3: Verify
- [ ] `preview`, `verify_page` desktop and mobile, read screenshots, fix; sloplint; report with to-dos.
