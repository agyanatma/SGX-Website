import { notFound } from "next/navigation";

// Alamat yang tidak dikenal tetap memakai tata letak situs dan halaman "tidak ditemukan" sesuai bahasanya.
export default function Unknown() {
  notFound();
}
