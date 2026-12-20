# Konfigurasi Strapi untuk situs statis

Situs dan CMS berjalan terpisah. Administrator CMS perlu mengaktifkan rute REST Strapi 5 dan menyiapkan dua token **Custom**. Biarkan akses publik API dinonaktifkan. Token hanya memberikan izin pada rute yang sudah terdaftar.

## Website dan Cloudflare Pages

Untuk Cloudflare Pages, buka **Workers & Pages → proyek Pages → Settings → Variables and Secrets**, lalu pasang variabel berikut pada lingkungan yang sesuai dengan deployment (**Production** atau **Preview**). Simpan token sebagai secret dan jalankan deployment baru setelah mengubah variabel. Pages memasukkan variabel langsung ke proses build.

Untuk pengembangan lokal, simpan variabel di `.env.local`. Nilai dari lingkungan proses diprioritaskan, kemudian `.env.local` dan `.env`. Gunakan origin HTTPS tanpa path. HTTP hanya untuk localhost atau 127.0.0.1.

```dotenv
STRAPI_URL=https://cms.example.com
STRAPI_API_TOKEN=token-website
STRAPI_MEDIA_ORIGIN=https://media.example.com
```

Hilangkan `STRAPI_MEDIA_ORIGIN` jika semua media diambil dari origin CMS. Untuk MinIO privat, CMS perlu mengembalikan URL bertanda tangan yang dapat dijangkau dari mesin build dan berlaku sampai unduhan selesai. Unduhan tidak membawa token dan tidak mengikuti redirect. Batas gambar 32 MiB dan 40 juta piksel. Gunakan PNG, JPEG atau WebP. Placeholder karakter juga menerima SVG yang dirasterisasi.

Berikan izin `find` pada sepuluh tipe berikut. Semua permintaan memakai `Authorization: Bearer <token>` dan `status=published`. Respons mengikuti format datar Strapi 5. Tipe tunggal mengembalikan objek `data`, koleksi mengembalikan array `data` dan `meta.pagination.pageCount`. Sertakan komponen dan relasi yang diminta lewat `populate`. Kolom terjemahan berisi `indonesian` dan opsional `english`.

| GET | Persyaratan |
|---|---|
| /api/profile | Logo, banner, brandArtwork dan characterPlaceholder wajib. Sertakan activities, base dan highlight atau null |
| /api/contact | WhatsApp, Discord, Instagram dan alamat wajib |
| /api/season | number, startDate dan minGameVersion |
| /api/team-members | Nama dan role |
| /api/quotes | Nama, text dan role opsional |
| /api/characters | characterId unik, slug, nama, portrait dan wavuName opsional |
| /api/ranks | rankId berurutan dari nol, nama dan icon |
| /api/partners | Hanya approved, sertakan support dan logo atau null |
| /api/tournaments | Sertakan location, about, partners, results dan photos dengan image serta alt. Foto pertama menjadi sampul |
| /api/players | documentId, name dan slug unik per pemain. Minimal satu pemain |

Jalankan `npm ci`, `npm run sync`, lalu `npm run dev`. Gunakan `npm run build` untuk ekspor statis atau `npm run build:production` untuk sekaligus memeriksa SEO. Pemanggilan langsung `next build` melewati prebuild npm. Untuk Docker gunakan `docker build --no-cache-filter build --secret id=strapi,src=.env.local .` agar tahap build mengambil konten terbaru. Berikan hanya konfigurasi website kepada build.

Sinkronisasi mengganti berkas JSON editorial, `data/roster.json`, folder `public/{characters,ranks,mitra,turnamen}`, `public/sgx-logo.webp`, `public/naga.webp` dan `assets/SGX.png`. Simpan perubahan lokal ke CMS sebelum sinkronisasi pertama. Berkas ini diabaikan Git. Kegagalan permintaan, media, atau validasi menghentikan build. Periksa izin token untuk 401/403, rute dan status publikasi untuk 404.

## Snapshot harian

Pasang GitHub Actions secrets `STRAPI_URL` dan `STRAPI_SNAPSHOT_API_TOKEN`. Untuk menjalankan `npm run snapshot` lokal, tambahkan kedua variabel ke `.env.local`. Token snapshot perlu akses baca ke season, characters, ranks dan rute khusus **GET /api/snapshot-players**. Batasi rute khusus ini hanya untuk token snapshot. Token website tidak memerlukan akses. REST standar menyembunyikan tekkenId.

Rute khusus harus mendukung `status=published`, `sort[0]=position:asc`, `sort[1]=documentId:asc`, `pagination[page]` dan `pagination[pageSize]`. Gunakan documentId yang sama dengan /api/players. Contoh respons satu halaman

```json
{
  "data": [
    { "documentId": "abc123", "slug": "contoh", "name": "Contoh", "tekkenId": "ABCD-1234-5678" }
  ],
  "meta": { "pagination": { "pageCount": 1 } }
}
```

Job menyimpan statistik di `data/snapshot.json` dan `data/snapshots/`. Keduanya tetap di Git dan memuat ID Tekken seperti sebelumnya. Batasi akses repo sesuai kebutuhan. ID tidak ditampilkan di situs. Website menggabungkan pemain yang terbit dengan statistik berdasarkan documentId, atau slug untuk snapshot lama. Pemain yang sudah terbit muncul setelah build dan deploy berikutnya. ELO dan rank baru tampil setelah snapshot memuat statistik pemain tersebut dan situs dibangun serta diterbitkan ulang. Jalankan snapshot setelah mengganti season dan sebelum membangun situs untuk musim baru.

### Snapshot setelah perubahan pemain

Aktifkan pemicu di server CMS dengan `SNAPSHOT_DISPATCH_TOKEN` sesuai README CMS. Saat pemain diterbitkan, ditarik dari publikasi, atau dihapus dari daftar terbit, CMS meminta GitHub Actions menjalankan workflow yang sama di `main`. Menyimpan draft tidak memicu snapshot. Token pemicu hanya dipasang di CMS. Jadwal harian pukul 03.47 WIB tetap berjalan.
