# VoltRide Home Page Implementation Plan

> **For agentic workers:** Execute inline with executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** A ready-to-sell landing page for VoltRide, a multi-brand electric scooter showroom in Bandung, that gets commuters to book a free test ride on WhatsApp.

**Architecture:** 11 native sections in `pages/home/sections/<key>.html`, each with its own `style.css` / `script.js` region. Structure only via MCP tools. Blueprint: **Bento showcase** (pb-layouts #2).

**Tech Stack:** HTML, semantic Tailwind tokens, plain CSS, vanilla JS (calculator, FAQ). No extra libraries.

**Spec:** Approved brief (ask_user brief check, 2026-12-11).

## Global Constraints
- Language: Bahasa Indonesia, plain, friendly.
- Design: `set_design` palette `teal-ocean`, typeface `spacegrotesk-inter`. Semantic color tokens only.
- Brand: `set_layout brand_name "VoltRide"`, menu anchors to Model, Hemat, Harga, Cara Beli, FAQ, Lokasi.
- WhatsApp placeholder: `https://wa.me/62XXXXXXXXXX?text=<pesan>` with the model named; `data-placeholder` on it.
- Prices OTR = placeholder `Rp XX.XXX.XXX` with `data-placeholder`. No invented testimonials, ratings, sales numbers, ranges or specs.
- Photo slots: 3 only (hero is type-only): two large bento model cells + one small bento cell. Gray placeholder from pb-architecture.
- Facts allowed: 7 brands, DP mulai Rp1 juta, gratis servis 1 tahun, test ride gratis, buka setiap hari 09.00–20.00, antar gratis Bandung Raya, tunai/transfer, leasing Adira/FIF/BAF, QRIS, Tokopedia & Shopee.
- Quality bar: 8px scale, section padding 96–128 / 64–80px, container 1280px, radius family 20px, display headline clamp up to ~96px, tracking -0.03em, `text-wrap: balance`.

## Section sequence & background rhythm
| # | key | skeleton | background |
|---|-----|----------|-----------|
| 1 | hero | 2 Oversized type hero + fact row | background |
| 2 | model | 4 Bento (2 photo cells, accent cell "DP Rp1 jt") | background |
| 3 | angka | 7 Big numbers (7 merek, Rp1 jt DP, 1 th servis, 0 rupiah test ride) | foreground (dark) |
| 4 | hemat | Interactive calculator (bensin vs listrik, estimasi, editable assumptions) | muted |
| 5 | harga | 10 Price table, model rows, WA button per row, one highlighted | background |
| 6 | pernyataan | 6 Statement band | primary (saturated) |
| 7 | cara | 9 Numbered steps 01–04 | background |
| 8 | jaminan | 4 Second bento: bengkel, garansi, cicilan & leasing, antar, pembayaran | muted |
| 9 | faq | 13 Accordion beside heading | background |
| 10 | ajakan | 14 Closing CTA band | foreground (dark) |
| 11 | lokasi | 15 Contact block: maps, hours table, WA/phone, store links | background |

## Tasks
- [ ] **Task 1: Design & layout** — `set_design(teal-ocean, spacegrotesk-inter)`, `set_layout` (brand, menu), `set_footer` (brand, hours, links, payment).
- [ ] **Task 2: Sections 1–3** — add_section, write markup + CSS. Verify with `preview`.
- [ ] **Task 3: Calculator (4)** — inputs km/hari, harga BBM (default Rp10.000/L), konsumsi (default 40 km/L), tarif listrik (default Rp1.700/kWh), konsumsi listrik (default 30 km/kWh); outputs biaya bulanan each + selisih. Labelled "estimasi". Script follows section-script contract (signal, cleanup). Readable without JS (default result rendered in markup).
- [ ] **Task 4: Sections 5–8** — price table rows: Polytron Fox-R, Alva Cervo, United T1800, Gesits G1, Honda EM1 e:, Yadea (model placeholder), Selis (model placeholder); each WA link with model in message.
- [ ] **Task 5: Sections 9–11** — FAQ uses native `<details>`; contact with `tel:`, maps search link "VoltRide Bandung" (placeholder), store home pages.
- [ ] **Task 6: Verify** — `verify_page` desktop+mobile, read screenshots, fix against quality bar; no console errors; keyboard on calculator/FAQ; reduced-motion respected.

## Review Focus
- Calculator: empty or zero input → shows Rp0, never NaN.
- Long model names wrap cleanly on mobile in price table.
- Every button has a working href (no `#` dead links).
- Headlines no single-word orphan at 375px.
- Marquee/motion none yet; static page must be fully readable.
