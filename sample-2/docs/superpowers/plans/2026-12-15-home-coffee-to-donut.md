# Home Page: Coffee to Donut Rewrite Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Turn the Sangrai & Seduh coffee page into **Cincin Manis**, a donut shop in Bandung, keeping the structure, hero scrub, layout and animations.

**Architecture:** No structural change: same 14 sections, same keys (`biji` now holds the donut variants), same CSS and scripts. Only copy, alt texts, links text, brand name, menu label and footer change. The palette stays `teal-ocean` (set by the owner); the hero keeps its locked paper/ink values.

**Spec:** the owner's answers this turn + the original prompt (hero is locked).

## Global Constraints
- Brand: Cincin Manis. City Bandung, hours 08.00–21.00, WhatsApp/address/store links stay placeholders.
- Prices from the owner: Gula halus Rp 6.000, Cokelat Rp 8.000, Glaze Matcha Rp 10.000, box isi 6 Rp 45.000. Any other price is a sample, marked `data-placeholder`.
- Shipping: instant courier in Bandung and pick-up at the shop (fresh donuts do not ship nationwide).
- No invented testimonials, ratings or sales numbers.
- Video, scrub logic, cues, animation scripts stay as they are.

## Tasks
1. **Brand and navigation:** `set_layout` brand "Cincin Manis", menu label "Biji" becomes "Varian"; `set_footer` wordmark and text.
2. **Hero panels (`scrub`):** three donut panels (copy only).
3. **Content sections:** rewrite `biji`, `pernyataan`, `seduh` (dough to bite steps), `angka`, `menu` (drinks to go with donuts, sample prices), `kirim`, `paket` (box of 6 Rp 45.000), `cerita`, `pesan`, `beda`, `faq`, `lokasi`, `penutup`.
4. **Verify:** `verify_page` desktop and mobile with scroll offsets, check no console errors and no leftover coffee words (grep for kopi, biji, sangrai, seduh, espresso).
