# Rimba landing page (home)

## Terjemahan stack
Next.js/Tailwind/framer-motion/lucide diterjemahkan ke section native: HTML + CSS + JS murni per section. Tidak ada library tambahan (animasi kata memakai CSS transition pada transform/opacity/filter; ikon SVG inline). Teks dan data tetap terpusat di markup tiap section; tidak ada content.ts (tidak berlaku di proyek ini).

## Aset
- hero.mp4 = video hiker (sudah di assets/home), poster = foto hutan berkabut, hero-end = foto danau dan gunung.
- Poster film: gradien netral + judul, mudah diganti.

## Section (urutan)
1. `hero` – wrapper 350vh (250vh mobile), stage sticky 100svh, video scrub (lerp + rAF, tunggu loadedmetadata, lewati seek saat seeking, berhenti saat di luar layar), 3 scene teks kata-per-kata, overlay gradien, tombol scene tersembunyi tidak bisa difokus (inert), fallback poster untuk reduced-motion / Save-Data / video gagal.
2. `pilihan` – 1 judul besar kiri + 4 kecil kanan, scroll-snap horizontal di mobile.
3. `kenapa` – 3 baris teks/gambar selang-seling.
4. `suasana` – chip filter + grid poster, animasi layout (FLIP, transform/opacity).
5. `harga` – paket bulanan/tahunan, harga [ISI DATA].
6. `faq` – akordeon aksesibel (5 pertanyaan).
7. `penutup` – hero-end sebagai latar, 1 headline, 1 tombol.
- Footer lewat `set_footer` (navigasi, bantuan, legal, sosial).
- Navbar lewat `set_layout`: merek Rimba, tautan Film/Serial/Dokumenter/Harga, transparan di hero lalu solid. Tombol Masuk/Mulai Menonton dan ikon cari bergantung pada kemampuan header; bila tidak bisa, dilaporkan.

## Warna
Nilai terkunci (#0B0F0E, #141A18, #F4F1EA, #A9B0AB, #E3A857) sebagai custom property per section. Font Instrument Sans via add_library (Google Fonts).

## Verifikasi
verify_page dengan scroll [0,…], cek 5 poin di brief, laporkan yang tidak bisa diverifikasi (lebar 360/768/1024/1440 hanya sebagian bisa dicek).
