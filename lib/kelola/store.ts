// Baca dan tulis berkas data untuk halaman /kelola. Hanya dipakai saat `npm run dev`.
import { copyFile, mkdir, readFile, rename, rm, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import type { Localized } from "@/lib/i18n";
import { type Partner, partnerTypes } from "@/lib/partners";
import type { Profile } from "@/lib/profile";
import type { Photo, Tournament } from "@/lib/tournaments";

export type Contacts = {
  whatsapp: string;
  discord: string;
  instagram: string;
  youtube: string;
  tiktok?: string;
  email?: string;
  address: string;
};

const root = process.cwd();
const file = (name: string) => path.join(root, "data", `${name}.json`);

export async function read<T>(name: "tournaments" | "partners" | "profile" | "contacts"): Promise<T> {
  return JSON.parse(await readFile(file(name), "utf8")) as T;
}

// Ditulis ke berkas sementara dulu, supaya data lama tidak rusak bila penulisan terputus.
async function write(name: string, data: Tournament[] | Partner[] | Profile | Contacts) {
  const temp = `${file(name)}.tmp`;
  await writeFile(temp, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  await rename(temp, file(name));
}

// Pesan kesalahan yang boleh ditampilkan ke pengisi.
export class InputError extends Error {}

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

function required(form: FormData, key: string, label: string) {
  const value = text(form, key);
  if (!value) throw new InputError(`${label} wajib diisi.`);
  return value;
}

// Dua bahasa: Inggris boleh kosong, lalu versi Inggris memakai teks Indonesia.
function localized(form: FormData, key: string, label: string): Localized | undefined {
  const id = text(form, `${key}_id`);
  const en = text(form, `${key}_en`);
  if (!id && !en) return undefined;
  if (!id) throw new InputError(`${label}: isi teks Indonesianya dulu.`);
  return en ? { id, en } : id;
}

function url(form: FormData, key: string, label: string) {
  const value = text(form, key);
  if (!value) return undefined;
  if (!/^https?:\/\/\S+$/i.test(value)) throw new InputError(`${label} harus diawali https://`);
  return value;
}

function date(value: string, label: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) throw new InputError(`${label} tidak valid.`);
  return value;
}

const slug = (name: string) =>
  name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{Mark}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "tanpa-nama";

const uploads = (form: FormData, key: string) =>
  form.getAll(key).filter((f): f is File => typeof f !== "string" && f.size > 0);

// Gambar diperkecil, diubah ke WebP, dan metadatanya (termasuk lokasi GPS) dibuang.
async function saveImage(upload: File, folder: string, name: string, maxSize: number, publish = true) {
  if (upload.size > 15 * 1024 * 1024) throw new InputError(`${upload.name} lebih besar dari 15 MB.`);
  let image: { data: Buffer; info: { width: number; height: number } };
  try {
    const source = sharp(Buffer.from(await upload.arrayBuffer()), { limitInputPixels: 40_000_000 });
    const { format, pages } = await source.metadata();
    if (!["jpeg", "png", "webp"].includes(format) || (pages ?? 1) > 1) throw new InputError("Format gambar tidak didukung.");
    image = await source
      .rotate()
      .resize({ width: maxSize, height: maxSize, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    throw new InputError(`${upload.name} bukan gambar yang bisa dibaca. Pakai JPG, PNG, atau WebP.`);
  }
  const directory = path.join(root, publish ? "public" : ".private", folder);
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, `${name}.webp`), image.data);
  return { src: `/${folder}/${name}.webp`, width: image.info.width, height: image.info.height };
}

// Hanya berkas unggahan di public/turnamen yang boleh dihapus.
async function removeImage(src: string) {
  const base = path.join(root, "public");
  const target = path.resolve(base, `.${src}`);
  const allowed = target.startsWith(path.join(base, "turnamen") + path.sep);
  if (allowed) await unlink(target).catch(() => {});
}

export const tournamentKey = (t: Pick<Tournament, "date" | "name">) => `${t.date}|${t.name}`;

export async function saveTournament(form: FormData) {
  const list = await read<Tournament[]>("tournaments");
  const key = text(form, "key");
  const index = key ? list.findIndex((t) => tournamentKey(t) === key) : -1;
  if (key && index < 0) throw new InputError("Turnamen ini sudah berubah. Muat ulang halaman, lalu coba lagi.");
  const old: Partial<Tournament> = list[index] ?? {};

  const name = required(form, "name", "Nama turnamen");
  const start = date(required(form, "date", "Tanggal mulai"), "Tanggal mulai");
  const until = text(form, "until") ? date(text(form, "until"), "Tanggal selesai") : undefined;
  if (until && until < start) throw new InputError("Tanggal selesai lebih awal dari tanggal mulai.");
  if (list.some((t, i) => i !== index && tournamentKey(t) === tournamentKey({ name, date: start }))) {
    throw new InputError("Sudah ada turnamen dengan nama dan tanggal itu.");
  }
  const kind = text(form, "kind") === "sgx" ? "sgx" : "diikuti";
  const partnerNames = text(form, "partners").split(",").map((p) => p.trim()).filter(Boolean);
  const results = text(form, "results")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = /^(\d+)[.)]?\s+(.+)$/.exec(line);
      if (!match) throw new InputError(`Baris juara "${line}" harus diawali nomor, contoh: 1 Dori`);
      return { place: Number(match[1]), name: match[2] };
    });
  const location = localized(form, "location", "Lokasi");
  const about = localized(form, "about", "Keterangan");
  const link = url(form, "link", "Tautan");

  // Foto lama: keterangan diperbarui, yang dicentang hapus dibuang, yang dipilih jadi sampul pindah ke depan.
  const removed: string[] = [];
  const photos: Photo[] = [];
  const cover = text(form, "cover");
  for (const [i, photo] of (old.photos ?? []).entries()) {
    if (form.get(`remove_${i}`)) {
      removed.push(photo.src);
      continue;
    }
    const updated = { ...photo, alt: localized(form, `alt_${i}`, `Keterangan foto ${i + 1}`) ?? `Foto ${name}` };
    if (photo.src === cover) photos.unshift(updated);
    else photos.push(updated);
  }
  const folder = `turnamen/${slug(`${name} ${start.slice(0, 4)}`)}`;
  const added: string[] = [];
  try {
    const files = uploads(form, "newPhotos");
    if (files.length > 10) throw new InputError("Maksimal 10 foto sekali simpan.");
    for (const [i, upload] of files.entries()) {
      const image = await saveImage(upload, folder, `${Date.now()}-${i + 1}`, 1800);
      added.push(image.src);
      photos.push({ ...image, alt: `Foto ${name}` });
    }
  } catch (error) {
    await Promise.all(added.map(removeImage));
    throw error;
  }

  const entry: Tournament = {
    ...old,
    name,
    date: start,
    until,
    kind,
    partners: partnerNames.length ? partnerNames : undefined,
    location,
    about,
    link,
    results: results.length ? results : undefined,
    photos: photos.length ? photos : undefined,
  };
  if (index < 0) list.push(entry);
  else list[index] = entry;
  await write("tournaments", list);
  await Promise.all(removed.map(removeImage));
}

export async function deleteTournament(form: FormData) {
  const list = await read<Tournament[]>("tournaments");
  const found = list.find((t) => tournamentKey(t) === text(form, "key"));
  if (!found) throw new InputError("Turnamen tidak ditemukan. Muat ulang halaman.");
  await write("tournaments", list.filter((t) => t !== found));
  await Promise.all((found.photos ?? []).map((p) => removeImage(p.src)));
}

function logoPath(src: string, approved = false) {
  if (!/^\/mitra\/[a-z0-9-]+\.webp$/.test(src)) throw new InputError("Lokasi logo tidak valid.");
  return path.join(root, approved ? "public" : ".private", src);
}

export async function previewLogo(partner: Partner) {
  if (!partner.logo || partner.approved) return partner.logo?.src;
  const bytes = await readFile(logoPath(partner.logo.src)).catch(() => null);
  return bytes ? `data:image/webp;base64,${bytes.toString("base64")}` : undefined;
}

export async function savePartner(form: FormData) {
  const list = await read<Partner[]>("partners");
  const key = text(form, "key");
  const index = key ? list.findIndex((p) => p.name === key) : -1;
  if (key && index < 0) throw new InputError("Mitra ini sudah berubah. Muat ulang halaman, lalu coba lagi.");
  const old: Partial<Partner> = list[index] ?? {};

  const name = required(form, "name", "Nama mitra");
  if (list.some((p, i) => i !== index && p.name === name)) throw new InputError("Sudah ada mitra dengan nama itu.");
  const type = partnerTypes.find((t) => t === text(form, "type")) ?? "lainnya";
  const support = localized(form, "support", "Bentuk dukungan");
  const events = text(form, "events") || undefined;
  const link = url(form, "link", "Tautan");

  const files = uploads(form, "logo");
  if (files.length > 1) throw new InputError("Pilih satu logo.");
  const approved = form.has("approved");
  let logo = old.logo;
  if (files.length) {
    logo = await saveImage(files[0], "mitra", `${slug(name)}-${Date.now()}`, 600, approved);
  } else if (form.has("removeLogo")) {
    logo = undefined;
  } else if (logo && Boolean(old.approved) !== approved) {
    const destination = logoPath(logo.src, approved);
    await mkdir(path.dirname(destination), { recursive: true });
    await copyFile(logoPath(logo.src, old.approved), destination).catch(() => {
      throw new InputError("Logo tidak tersedia di komputer ini. Unggah ulang logo.");
    });
  }

  const entry: Partner = { ...old, name, type, support, events, link, logo, approved };
  if (index < 0) list.push(entry);
  else list[index] = entry;
  await write("partners", list);
  if (old.logo && (old.logo.src !== logo?.src || Boolean(old.approved) !== approved)) {
    await rm(logoPath(old.logo.src, old.approved), { force: true });
  }
}

export async function deletePartner(form: FormData) {
  const list = await read<Partner[]>("partners");
  const found = list.find((p) => p.name === text(form, "key"));
  if (!found) throw new InputError("Mitra tidak ditemukan. Muat ulang halaman.");
  await write("partners", list.filter((p) => p !== found));
  if (found.logo) await rm(logoPath(found.logo.src, found.approved), { force: true });
}

export async function saveProfile(form: FormData) {
  const founded = text(form, "founded");
  if (founded && !/^(19|20)\d{2}$/.test(founded)) throw new InputError("Tahun berdiri diisi empat angka.");
  const profile: Profile = {
    founded: founded || undefined,
    activities: localized(form, "activities", "Kegiatan rutin"),
    base: localized(form, "base", "Tempat main"),
    highlight: localized(form, "highlight", "Kebanggaan"),
  };
  await write("profile", profile);
}

export async function saveContacts(form: FormData) {
  const old = await read<Contacts>("contacts");
  const email = text(form, "email");
  if (email && !/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(email)) throw new InputError("Alamat email tidak valid.");
  const link = (key: string, label: string) => {
    const value = url(form, key, label);
    if (!value) throw new InputError(`${label} wajib diisi.`);
    return value;
  };
  await write("contacts", {
    ...old,
    whatsapp: link("whatsapp", "Tautan WhatsApp"),
    discord: link("discord", "Server Discord"),
    instagram: link("instagram", "Instagram"),
    youtube: link("youtube", "YouTube"),
    tiktok: url(form, "tiktok", "TikTok") ?? "",
    email,
    address: required(form, "address", "Alamat"),
  });
}
