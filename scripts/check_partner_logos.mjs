import { existsSync, readFileSync, readdirSync } from "node:fs";

const partners = JSON.parse(readFileSync("data/partners.json", "utf8"));
const approved = new Set(partners.filter((p) => p.approved === true && p.logo).map((p) => p.logo.src));
const files = existsSync("public/mitra") ? readdirSync("public/mitra", { withFileTypes: true }) : [];
for (const file of files) {
  if (!file.isFile() || !approved.has(`/mitra/${file.name}`)) {
    throw new Error(`Berkas tanpa izin publikasi di public/mitra: ${file.name}`);
  }
}
