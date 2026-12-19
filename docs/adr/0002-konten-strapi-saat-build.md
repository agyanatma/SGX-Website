# Ambil konten Strapi setiap kali situs dibangun

Strapi menjadi sumber konten editorial dan menggantikan editor lokal `/kelola` dalam ADR 0001 agar pengurus cukup menyunting di satu tempat. Karena situs dan CMS berjalan di server terpisah, setiap build mengambil konten terbit melalui API Strapi dengan token privat dan berhenti jika sinkronisasi gagal. Pengurus tetap menentukan kapan situs diperbarui melalui build manual atau push Git, tanpa webhook dari Strapi.

## Consequences

Pengembangan lokal memakai hasil sinkronisasi terakhir dan dapat diperbarui dengan `npm run sync`. Pekerjaan harian situs tetap menghitung statistik pemain secara terpisah.

JSON dan media dari CMS dihasilkan saat sinkronisasi dan diabaikan oleh Git. Build mengunduh dan mengoptimalkan media agar situs tetap berfungsi setelah tautan unduhan kedaluwarsa. Kegagalan unduhan atau validasi menghentikan build.

Strapi mengelola daftar pemain. Karena REST standar menyembunyikan `tekkenId`, pekerjaan snapshot memakai endpoint khusus dengan token terpisah untuk membaca daftar pemain beserta ID tersebut. Token build hanya membaca data publik yang sudah terbit. Snapshot dan riwayatnya tetap disimpan di Git.
