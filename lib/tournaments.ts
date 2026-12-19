// Daftar turnamen dari data/tournaments.json, diisi pengurus.
// Contoh satu entri (semua kolom selain name dan date boleh dihapus):
// {
//   "name": "SGX Weekly #1",
//   "date": "2026-12-20",
//   "kind": "sgx",                      // "sgx" = dikelola SGX, "diikuti" = diikuti anggota
//   "partners": ["Nama mitra"],
//   "until": "2026-12-21",
//   "location": "Jl. Setiabudi No. 5C, Semarang",
//   "about": "Double elimination, FT2.",
//   "link": "https://...",
//   "photos": [{ "src": "/turnamen/weekly-1/1.webp", "alt": "Isi foto", "width": 1800, "height": 1200 }],
//   "results": [{ "place": 1, "name": "Dori" }, { "place": 2, "name": "Muteki" }]
// }
// Foto pertama tampil paling besar dan jadi sampul.
// Teks bisa ditulis dua bahasa: "alt": { "id": "...", "en": "..." }.
import data from "@/data/tournaments.json";
import { dict, type Localized } from "./i18n";
import type { Locale } from "./paths";

export type Photo = { src: string; alt: Localized; width: number; height: number };

export type Tournament = {
  name: string;
  date: string;
  until?: string;
  kind?: "sgx" | "diikuti";
  partners?: string[];
  location?: Localized;
  about?: Localized;
  link?: string;
  photos?: Photo[];
  results?: { place: number; name: string }[];
};

// Tanggal hari ini di Semarang saat situs dibangun, dalam bentuk YYYY-MM-DD.
const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

const all = [...(data as unknown as Tournament[])].sort((a, b) => b.date.localeCompare(a.date));

export const tournaments = all;
export const isUpcoming = (t: Tournament) => (t.until ?? t.date) >= today;
// Entri tanpa "kind" dianggap hanya diikuti, supaya situs tidak mengklaim SGX mengelolanya.
export const hosted = all.filter((t) => t.kind === "sgx");
export const followed = all.filter((t) => t.kind !== "sgx");

const parse = (date: string) => new Date(`${date}T00:00:00+07:00`);
const format = (date: string, parts: Intl.DateTimeFormatOptions, lang: Locale) =>
  parse(date).toLocaleDateString(dict(lang).locale, { ...parts, timeZone: "Asia/Jakarta" });

// "27 September 2026", atau "1–2 Februari 2025" untuk acara beberapa hari.
export function dateLabel(t: Pick<Tournament, "date" | "until">, lang: Locale) {
  const full = { day: "numeric", month: "long", year: "numeric" } as const;
  if (!t.until || t.until === t.date) return format(t.date, full, lang);
  const sameMonth = t.date.slice(0, 7) === t.until.slice(0, 7);
  const sameYear = t.date.slice(0, 4) === t.until.slice(0, 4);
  const start = sameMonth
    ? format(t.date, { day: "numeric" }, lang)
    : format(t.date, sameYear ? { day: "numeric", month: "long" } : full, lang);
  return `${start}–${format(t.until, full, lang)}`;
}
