# Website SGX Esport Semarang

Situs komunitas fighting game SGX di Semarang, yang saat ini fokus di Tekken 8. Isinya profil SGX, turnamen yang dijalankan, sponsor dan mitra, serta katalog pemain dengan rating dari Wavu Wank.

Dibuat dengan Next.js (TypeScript). Isi situs disimpan sebagai berkas JSON di folder `data/`, jadi tidak ada database.

## Menjalankan di komputer sendiri

Butuh Node.js 22.19 atau lebih baru.

```bash
git clone https://github.com/AsyRio/SGX-Website
cd SGX-Website
npm install
npm run dev
```

Buka http://localhost:3000. Server pengembangan dan port Docker Compose dibatasi ke 127.0.0.1 karena /kelola dapat mengubah berkas proyek tanpa login.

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

## Mengisi data lewat /kelola

Buka http://localhost:3000/kelola. Halaman ini hanya ada di komputer sendiri dan tidak ikut terbit ke situs publik. Di sana ada formulir untuk turnamen, sponsor dan mitra, profil SGX, dan kontak. Bagian "Yang belum diisi" di atas halaman menunjukkan data yang masih kosong.

Hasil isian tersimpan sebagai berkas di folder proyek:

| Isian | Berkas |
| --- | --- |
| Turnamen | `data/tournaments.json`, foto di `public/turnamen/` |
| Sponsor dan mitra | `data/partners.json`, logo berizin di `public/mitra/`, draf lokal di `.private/mitra/` |
| Profil SGX | `data/profile.json` |
| Kontak | `data/contacts.json` |
| Pemain | `data/players.json` (diedit langsung) |

Aturan isian:
- Teks bahasa Indonesia wajib. Bahasa Inggris boleh kosong.
- Logo tanpa izin disimpan di `.private/mitra/` dan tidak masuk Git. Setujui logo di komputer tempat mengunggahnya atau unggah ulang di komputer lain. Data nama mitra tetap tersimpan di JSON.
- Saat izin dicabut, logo kembali ke folder lokal. Commit penghapusan logo publik dan deploy ulang. Salinan di riwayat Git atau deployment lama tetap ada.
- Build berhenti jika ada berkas di `public/mitra/` yang tidak tercantum sebagai logo berizin.
- Gunakan JPG, PNG, atau WebP statis hingga 40 megapiksel dan 15 MB per gambar. Maksimal 10 foto per pengiriman dan 32 MB untuk seluruh formulir.
- Bagian yang datanya kosong disembunyikan di situs publik.

## Cara kerja bareng

Perubahan dari `/kelola` baru masuk ke repo setelah di-commit dan di-push. Urutannya:

```bash
git pull                  # ambil perubahan terbaru dulu
# isi data lewat /kelola
git add -A
git commit -m "Tambah sponsor X"
git pull                  # ambil lagi kalau ada yang push saat Anda bekerja
git push
```

Aturan singkat:
- Selalu `git pull` sebelum mulai dan sebelum push. Bot GitHub juga commit data pemain setiap hari.
- Kerjakan bagian sendiri saja supaya tidak bentrok. `data/partners.json` dan `data/tournaments.json` masing-masing satu berkas, jadi dua orang yang mengisi berkas yang sama bisa menimbulkan konflik. Pembagian di bawah sudah dibuat untuk menghindarinya.
- Push segera setelah selesai, jangan ditunda berhari-hari.
- Jangan commit berkas `.env`.

## Pembagian tugas untuk 4 orang

| Orang | Tugas | Berkas yang dipegang |
| --- | --- | --- |
| 1. Turnamen | Kumpulkan data semua turnamen yang SGX jalankan (nama, tanggal, lokasi, juara, foto, mitra). Lengkapi K.O Arena 2026 dan K.O Festival 2025. Tambah turnamen yang diikuti member, kalau ada. | `data/tournaments.json`, `public/turnamen/` |
| 2. Sponsor dan mitra | Kumpulkan sponsor dan mitra yang pernah bekerja sama, lengkap dengan logo dan izin menampilkannya. | `data/partners.json`, `public/mitra/` |
| 3. Profil dan kontak | Isi profil SGX (tahun berdiri, kegiatan rutin, fungsi markas di Jl. Setiabudi No. 5C, pencapaian yang paling dibanggakan). Isi tautan TikTok dan cek ulang tautan Instagram, WhatsApp, dan Discord. | `data/profile.json`, `data/contacts.json` |
| 4. Pemain dan teknis | Jaga daftar pemain (tambah atau hapus pemain, cek nama tampil dan Tekken ID). Pantau job snapshot harian di tab Actions dan pastikan situs ter-deploy. Pastikan `npm run build` dan `npm test` lolos sebelum merge besar. | `data/players.json`, `.github/workflows/` |

Semua orang boleh membuka situs di HP dan laptop untuk mengecek tampilan, lalu melapor ke orang 4 kalau ada yang rusak.

## Perintah yang sering dipakai

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Jalankan situs dan halaman /kelola di komputer sendiri |
| `npm test` | Jalankan tes data dan keamanan /kelola di folder sementara |
| `npm run build` | Buat berkas statis produksi di `out/` |
| `npm run preview` | Sajikan hasil build lewat Wrangler di port 8788 |
| `npm run deploy` | Build dan unggah ke Cloudflare Pages lewat Wrangler |
| `npm run snapshot` | Ambil rating terbaru dari Wavu Wank (lama, bisa lebih dari 10 menit) |

## Struktur folder

- `app/` halaman situs. `app/kelola/` halaman isi data (hanya localhost).
- `components/`, `lib/` bagian-bagian halaman dan kode pendukung.
- `data/` semua isi situs dalam bentuk JSON.
- `scripts/` job pengambilan data Wavu Wank dan tesnya.
- `public/` gambar.
- `docs/` catatan keputusan dan verifikasi data. `DESIGN.md` berisi aturan tampilan, `GLOSSARY.md` berisi istilah.
