# Render kartu pemain di browser

Pengunjung bisa mengganti ilustrasi dan format kartu pada situs statis, sehingga browser membuat PNG dan kode QR sesuai pilihan saat itu. Pratinjau interaktif memakai CSS 3D dan GSAP, sedangkan Canvas 2D menghasilkan PNG dengan resolusi dan pencahayaan tetap agar gerakan kartu tidak memengaruhi gambar yang dibagikan. Kedua tampilan memakai definisi desain yang sama dan modul kartu dimuat saat dialog dibuka.

## Consequences

Perubahan desain perlu diuji pada pratinjau dan PNG untuk memastikan tata letak, tipografi, dan statistik tetap selaras. Browser yang mendukung berbagi berkas memakai Web Share API, sementara unduhan PNG tetap tersedia di semua mode.
