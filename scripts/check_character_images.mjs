// Build gagal bila karakter di data/characters.json tidak punya berkas gambar.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const characters = JSON.parse(readFileSync(path.join(ROOT, "data", "characters.json"), "utf8"));
const missing = characters.filter(({ slug }) => !existsSync(path.join(ROOT, "public", "characters", `${slug}.webp`)));

if (missing.length) {
  console.error(`Gambar karakter belum ada: ${missing.map((c) => c.name).join(", ")}. Jalankan: npm run sync`);
  process.exit(1);
}
