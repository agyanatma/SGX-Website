// Penanda data yang belum diisi. Hanya dipakai saat pengembangan; situs publik tidak merendernya.
export function Pending({ label, detail }: { label: string; detail?: string }) {
  return (
    <p className="pending">
      <strong>[{label}]</strong> Belum diisi. {detail} Isi di Strapi dan jalankan npm run sync.
      <span>Kotak ini hanya terlihat di localhost.</span>
    </p>
  );
}
