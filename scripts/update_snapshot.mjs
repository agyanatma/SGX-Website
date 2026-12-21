// Job harian: baca Wavu Wank, tulis data/snapshot.json dan salinan bertanggal.
//
// - Rating dari halaman pemain (1 request per pemain).
// - Rank dari /api/replays: pemindaian match baru sejak run sebelumnya.
// - Pemain baru: pengisian cepat, yaitu rank pada match terakhir tiap karakter
//   yang dimainkan di season ini. Puncak rank yang sudah turun tidak terlihat.
//
// Kalau Wavu Wank gagal, snapshot lama tidak ditimpa.
import { snapshotInputs } from "./lib/strapi.mjs";
import { existsSync } from "node:fs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { applyMatches, catchUpRanks, characterId, derive, normalizeId } from "./lib/rules.mjs";
import { WINDOW, getPlayerPage, getReplays } from "./lib/wavu.mjs";

const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data");
const LAG = 600; // sisakan 10 menit terakhir agar data sudah lengkap

const readJson = async (file) => JSON.parse(await readFile(path.join(DATA, file), "utf8"));

async function main() {
  const { roster, season, characters, ranks } = await snapshotInputs(process.env);
  const previous = existsSync(path.join(DATA, "snapshot.json")) ? await readJson("snapshot.json") : null;
  const sameSeason = previous?.season === season.number;
  const before = new Map((previous?.players ?? []).map((p) => [p.tekkenId, p]));
  const seasonStart = Date.parse(`${season.startDate}T00:00:00Z`) / 1000;
  const end = Math.floor(Date.now() / 1000) - LAG;
  const { minGameVersion } = season;

  // Hanya pemain di Strapi yang ikut; yang dihapus hilang dari snapshot.
  const players = new Map(
    roster.map(({ documentId, tekkenId, slug, name }) => {
      const id = normalizeId(tekkenId);
      const old = before.get(id);
      return [id, {
        documentId,
        tekkenId: id,
        slug,
        name, // nama tampil, diisi pengurus di Strapi
        inGameName: old?.inGameName ?? null,
        ratings: old?.ratings ?? [],
        season: sameSeason ? structuredClone(old?.season ?? {}) : {},
        backfilled: sameSeason && Boolean(old?.backfilled),
      }];
    }),
  );

  // 1. Rating dan nama dari halaman pemain.
  const fresh = new Set();
  let failures = 0;
  for (const player of players.values()) {
    if (!fresh.size && failures >= 3) break; // Wavu Wank tampaknya mati.
    try {
      const page = await getPlayerPage(player.tekkenId);
      if (!page.ratings.length) throw new Error("tidak ada rating yang terbaca");
      player.inGameName = page.name ?? player.inGameName;
      player.ratings = page.ratings.map((r) => ({ charaId: characterId(characters, r.chara), ...r }));
      fresh.add(player.tekkenId);
      for (const r of player.ratings) {
        if (r.charaId === null) console.warn(`Karakter belum ada di characters.json: ${r.chara}`);
      }
    } catch (error) {
      failures += 1;
      console.warn(`${player.slug}: ${error.message}. Data lama dipertahankan.`);
    }
  }
  if (players.size && !fresh.size) {
    throw new Error("Tidak satu pun halaman pemain terbaca; snapshot lama tidak ditimpa.");
  }

  // Kelompokkan pemain baru agar tiap waktu replay cukup dibaca sekali.
  const pending = new Map();
  const backfills = new Map();
  for (const player of players.values()) {
    if (player.backfilled || !fresh.has(player.tekkenId)) continue;
    const played = player.ratings.filter((r) => r.charaId !== null && r.lastSeen >= seasonStart);
    backfills.set(player, played.length);
    for (const { lastSeen } of played) {
      const at = lastSeen + 1;
      if (!pending.has(at)) pending.set(at, new Map());
      pending.get(at).set(player.tekkenId, player);
    }
  }

  function fillAt(at, matches) {
    const group = pending.get(at);
    if (!group) return;
    applyMatches(group, matches, { minGameVersion });
    pending.delete(at);
  }

  // 2. Match baru sejak run sebelumnya, untuk pemain yang sudah pernah diisi.
  const known = new Map([...players].filter(([, p]) => p.backfilled));
  if (sameSeason && known.size) {
    const start = previous.scannedUntil;
    const total = Math.max(0, Math.ceil((end - start) / WINDOW));
    const seen = new Set();
    for (let i = 0; i < total; i++) {
      const at = end - i * WINDOW;
      const matches = await getReplays(at);
      fillAt(at, matches);
      const recent = matches.filter((m) => m.battle_at > start && m.battle_at <= end);
      applyMatches(known, recent, { minGameVersion, countGames: true, seen });
      if ((i + 1) % 25 === 0 || i + 1 === total) console.log(`Pindai ${i + 1}/${total}`);
    }
  }

  // 3. Ambil hanya waktu yang belum tercakup pemindaian harian.
  for (const at of pending.keys()) fillAt(at, await getReplays(at));
  for (const [player, count] of backfills) {
    player.backfilled = true;
    console.log(`${player.slug}: diisi, ${Object.keys(player.season).length}/${count} karakter`);
  }

  // 4. Rank untuk match yang sudah masuk ELO tetapi melewati batas pemindaian.
  const caughtUp = await catchUpRanks(players, getReplays, { seasonStart, minGameVersion });
  if (caughtUp) console.log(`Rank disusulkan: ${caughtUp} waktu replay`);

  const snapshot = {
    updatedAt: new Date(end * 1000).toISOString(),
    season: season.number,
    scannedUntil: end,
    // Jumlah game per karakter hanya dihitung sejak tanggal ini.
    gamesCountedSince: sameSeason ? previous.gamesCountedSince : new Date(end * 1000).toISOString(),
    players: [...players.values()].map((p) => ({ ...p, top: derive(p, characters, ranks) })),
  };

  const json = JSON.stringify(snapshot, null, 2) + "\n";
  const day = new Date(end * 1000).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  await mkdir(path.join(DATA, "snapshots"), { recursive: true });
  await writeFile(path.join(DATA, "snapshot.tmp"), json);
  await rename(path.join(DATA, "snapshot.tmp"), path.join(DATA, "snapshot.json"));
  await writeFile(path.join(DATA, "snapshots", `${day}.json`), json);
  console.log(`Tersimpan: ${snapshot.players.length} pemain, ${fresh.size} halaman terbaru`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
