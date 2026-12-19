# Website SGX Esport Semarang

Situs komunitas fighting game SGX di Semarang, yang saat ini fokus di Tekken 8. Isinya profil SGX, turnamen yang dijalankan, sponsor dan mitra, serta katalog pemain dengan rating dari Wavu Wank.

Dibuat dengan Next.js (TypeScript). Setiap build mengambil konten terbit dan media dari Strapi. Situs statis dapat disajikan tanpa koneksi ke CMS.

## Menjalankan di komputer sendiri

Butuh Node.js 22.19 atau lebih baru.

```bash
git clone https://github.com/AsyRio/SGX-Website
cd SGX-Website
npm ci
# Siapkan .env.local sesuai docs/strapi-build.md
npm run sync
npm run dev
```

Buka http://localhost:3000. Pengembangan memakai hasil sinkronisasi terakhir dan dapat berjalan offline. Lihat [konfigurasi Strapi](docs/strapi-build.md).

## Pratinjau produksi dengan Wrangler

```bash
NEXT_PUBLIC_SITE_URL=http://localhost:8788 npm run build
npm run preview
```

Buka http://localhost:8788. Next.js membuat HTML untuk setiap halaman, termasuk profil pemain, serta sitemap dan gambar pratinjau di `out/`. Wrangler menyajikan folder itu sebagai Cloudflare Pages. Jalankan build lagi setelah mengubah kode atau data. Untuk pratinjau di port 3000, gunakan `npm start`.

## Deploy ke Cloudflare Pages

Untuk deploy otomatis dari Git, sambungkan repo ke proyek Pages. Gunakan branch produksi `main`, perintah build `npm run build:production`, dan direktori output `out`. Atur `NODE_VERSION` ke versi Node.js 22.19 atau lebih baru di pengaturan build Pages.

Workflow **Snapshot harian** memperbarui `data/snapshot.json` setiap hari dan mendorong perubahan ke `main`. Cloudflare Pages menjalankan build produksi saat menerima push tersebut. Untuk memperbarui data di luar jadwal, jalankan **Snapshot harian** dari tab Actions pada branch `main`.

Untuk upload manual lewat Wrangler, gunakan proyek Pages yang sudah ada atau buat dengan `npx wrangler pages project create`. Samakan `name` di `wrangler.jsonc` dengan nama proyek. Setelah login lewat `npx wrangler login`, jalankan build dan upload dalam satu langkah:

```bash
npm run deploy
```

Domain kanonis adalah `https://sgxesports.web.id` di `lib/origin.mjs`. Hubungkan domain ini ke proyek Cloudflare Pages. Hapus nilai lama `NEXT_PUBLIC_SITE_URL` di pengaturan build atau samakan dengan domain kanonis. Build produksi menolak domain lain. Untuk pratinjau lokal, gunakan alamat localhost seperti contoh di atas.

## SEO dan pencarian AI

Setiap build membuat ulang [sitemap](https://sgxesports.web.id/sitemap.xml) dan [llms.txt](https://sgxesports.web.id/llms.txt) dari daftar halaman di `lib/discovery.ts`. Keduanya memuat dua bahasa, semua profil pemain, dan halaman turnamen saat datanya tersedia. Halaman yang menampilkan tanggal pembaruan data pemain menggunakan tanggal tersebut sebagai `lastmod`. Perubahan pada data baru muncul di situs setelah build dan deploy berikutnya.

`npm run build:production` menjalankan `npm run test:seo -- --production` sebelum deploy. Pemeriksaan ini mencakup domain, akses perayap di robots.txt, tautan antarbahasa, metadata, data terstruktur, gambar pratinjau, dan kesesuaian daftar URL dengan HTML di `out/`. Untuk hasil build lokal, jalankan `NEXT_PUBLIC_SITE_URL=http://localhost:8788 npm run test:seo`.

Setelah deploy, pastikan Cloudflare mengizinkan perayap pencarian mengakses halaman publik. Daftarkan `https://sgxesports.web.id/sitemap.xml` di Google Search Console dan Bing Webmaster Tools.

## Mengelola konten

Terbitkan perubahan di Strapi. Publikasi di CMS tidak memicu deploy. Setiap build berikutnya mengambil perubahan, termasuk build akibat push snapshot jika integrasi Git Pages aktif. Untuk kontrol manual penuh, nonaktifkan deploy otomatis dari Git dan gunakan `npm run deploy`.

| Perintah | Fungsi |
|---|---|
| `npm run sync` | Perbarui JSON dan gambar lokal dari Strapi |
| `npm run dev` | Jalankan pengembangan dengan konten lokal |
| `npm test` | Uji statistik dan sinkronisasi dengan API tiruan |
| `npm run build` | Sinkronkan, validasi, lalu buat situs di `out/` |
| `npm run snapshot` | Ambil daftar pemain dan data game dari Strapi lalu perbarui statistik dari Wavu Wank |

Lihat [kontrak API dan konfigurasi CI](docs/strapi-build.md) sebelum build pertama.
