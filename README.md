# All Page Builder

Kumpulan 18 landing page statis yang dibuat dengan CuanBro Page Builder. Setiap folder adalah satu situs yang berdiri sendiri: HTML, Tailwind CSS (lewat CDN), dan JavaScript, tanpa proses build.

## Daftar proyek

| Folder | Nama | Tentang | Library tambahan |
| --- | --- | --- | --- |
| [`apk-baju`](apk-baju) | KaosLab | Aplikasi mockup kaos di browser | - |
| [`arsitek`](arsitek) | Saltline Builders | Jasa pembangunan rumah di pesisir | Lenis, MP4Box |
| [`barbershop`](barbershop) | Harlow & Sons | Barbershop | Lenis, MP4Box |
| [`coffea`](coffea) | LEAF / STILL | Toko matcha | Lenis, MP4Box |
| [`food`](food) | Daisy BAKEHOUSE | Toko kue kering dan gift box | - |
| [`gellery`](gellery) | OMBRY | Galeri cetak foto potret | WebGL2 |
| [`gim`](gim) | Copperline Gym | Gym dan membership | MP4Box |
| [`harly`](harly) | Arunika Touring | Konsep motor touring 650 cc | GSAP, model-viewer |
| [`jualan-motor`](jualan-motor) | VoltRide | Showroom skuter listrik berbagai merek | GSAP |
| [`modern-new`](modern-new) | Maison Levain | Toko roti dengan tampilan 3D | WebGL, MP4Box |
| [`motor-sport`](motor-sport) | HalvenMotos | Katalog motor sport | WebGL |
| [`nature`](nature) | Rimba | Streaming film, serial, dan dokumenter | - |
| [`ovra`](ovra) | ovra | Halaman produk lampu gantung | - |
| [`photo`](photo) | ATRIUM MTL | Arsip foto arsitektur brutalis | - |
| [`sample-1`](sample-1) | Bosnia and Herzegovina | Panduan wisata kota Mostar | - |
| [`sample-2`](sample-2) | Cincin Manis | Toko donat di Bandung | GSAP |
| [`vesion`](vesion) | Nike | Lookbook "Try the Look" | - |
| [`widtroot-pai`](widtroot-pai) | Wildroot | Toko pai apel | WebGL |

## Menjalankan secara lokal

Yang dibutuhkan: Git, Python 3 (atau server statis lain), dan koneksi internet, karena library, font, dan sebagian media dimuat dari luar.

```bash
git clone -c core.symlinks=true https://github.com/rispan0/all-page-builder.git
cd all-page-builder
python -m http.server 8000
```

Lalu buka `http://localhost:8000/<folder>/`, misalnya <http://localhost:8000/coffea/>.

> **Windows:** aktifkan Developer Mode sebelum clone. `index.html`, `style.css`, dan `script.js` di root tiap proyek adalah symlink ke `pages/home/`. Tanpa dukungan symlink, ketiganya menjadi file teks biasa dan halaman tidak tampil.

## Struktur proyek

```text
<proyek>/
├── index.html, style.css, script.js   # symlink ke pages/home/
├── project.json                       # data proyek: layout, halaman, section
├── AGENTS.md                          # aturan untuk agen AI
├── assets/                            # gambar, video, dan model 3D
├── layout/                            # header.html dan footer.html
├── pages/home/
│   ├── index.html                     # hasil kompilasi
│   ├── sections/*.html                # sumber tiap section
│   ├── style.css, script.js           # gaya dan perilaku tiap section
│   └── libs.json                      # library CDN (jika ada)
└── docs/superpowers/                  # rencana dan spesifikasi
```

## Mengedit

- Ubah konten di `pages/home/sections/`, lalu gaya dan perilakunya di `style.css` dan `script.js`, di antara penanda `/* @section <key> */` dan `/* @end <key> */`.
- Jangan mengedit `pages/home/index.html` langsung. File itu dibuat oleh aplikasi builder dari section, jadi perubahan section baru muncul setelah halaman dikompilasi ulang di aplikasi.
- `layout/`, `project.json`, dan `libs.json` juga dikelola aplikasi.

Aturan lengkapnya ada di `AGENTS.md` dan `docs/superpowers/specs/` di tiap proyek.

## Yang tidak disimpan di repo

- `.workspace/`: database lokal aplikasi builder
- `.claude/pb-verify/`: screenshot verifikasi otomatis

## Catatan

- Sebagian gambar dan video dimuat dari server pihak ketiga, sehingga bisa hilang sewaktu-waktu.
- Nama merek, foto, dan media milik pihak lain tetap menjadi hak pemiliknya. Periksa izinnya sebelum memublikasikan situs.
