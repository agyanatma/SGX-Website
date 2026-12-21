// Aturan data tanpa akses jaringan, supaya bisa diuji.

export const normalizeId = (tekkenId) => tekkenId.replaceAll("-", "").trim();

// Catat rank dari replay untuk pemain yang dilacak.
// players: Map tekkenId -> { season: { charaId: { rank, lastSeen, games } } }
// countGames hanya true pada pemindaian harian, agar jumlah game tidak dobel.
export function applyMatches(players, matches, { minGameVersion, countGames = false, seen = new Set() }) {
  for (const match of matches) {
    if (match.game_version < minGameVersion) continue;
    if (!players.has(match.p1_polaris_id) && !players.has(match.p2_polaris_id)) continue;
    // API tidak mengirim ID match, jadi pakai waktu + kedua pemain.
    const key = `${match.battle_at}:${match.p1_polaris_id}:${match.p2_polaris_id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    for (const side of ["p1", "p2"]) {
      const player = players.get(match[`${side}_polaris_id`]);
      if (!player) continue;
      const charaId = match[`${side}_chara_id`];
      const rank = match[`${side}_rank`];
      const stats = (player.season[charaId] ??= { rank, lastSeen: 0, games: 0 });
      stats.rank = Math.max(stats.rank, rank);
      stats.lastSeen = Math.max(stats.lastSeen, match.battle_at);
      if (countGames) stats.games += 1;
    }
  }
}

// ELO dari halaman pemain bisa lebih baru daripada batas pemindaian replay.
// Ambil rank pada match terakhir tiap karakter yang tertinggal. Game tidak
// dihitung di sini karena pemindaian berikutnya akan membaca match yang sama.
export async function catchUpRanks(players, fetchReplays, { seasonStart, minGameVersion }) {
  const pending = new Map();
  for (const [id, player] of players) {
    for (const { charaId, lastSeen } of player.ratings) {
      if (charaId === null || lastSeen < seasonStart) continue;
      if (lastSeen <= (player.season[charaId]?.lastSeen ?? 0)) continue;
      const at = lastSeen + 1;
      if (!pending.has(at)) pending.set(at, new Map());
      pending.get(at).set(id, player);
    }
  }
  for (const [at, group] of pending) applyMatches(group, await fetchReplays(at), { minGameVersion });
  return pending.size;
}

export function characterName(characters, charaId) {
  return characters.find((c) => c.id === charaId)?.name ?? `Karakter #${charaId}`;
}

export function characterId(characters, wavuName) {
  return characters.find((c) => (c.wavuName ?? c.name) === wavuName)?.id ?? null;
}

const highest = (items, ...keys) =>
  [...items].sort((a, b) => {
    for (const key of keys) if (key(b) !== key(a)) return key(b) - key(a);
    return 0;
  })[0];

// Rating tertinggi, rank tertinggi season ini, dan karakter untuk foto kartu.
export function derive(player, characters, ranks) {
  const best = highest(player.ratings, (r) => r.rating, (r) => r.lastSeen);
  const ratingOf = (charaId) => player.ratings.find((r) => r.charaId === charaId)?.rating ?? 0;
  const season = Object.entries(player.season).map(([id, stats]) => ({ charaId: Number(id), ...stats }));
  // Seri di rank tertinggi: pilih rating tertinggi, lalu yang paling baru dimainkan.
  const top = highest(season, (s) => s.rank, (s) => ratingOf(s.charaId), (s) => s.lastSeen);
  const mostPlayed = highest(player.ratings, (r) => r.games, (r) => r.lastSeen);
  return {
    rating: best ? { charaId: best.charaId, chara: best.chara, value: best.rating } : null,
    rank: top
      ? {
          charaId: top.charaId,
          chara: characterName(characters, top.charaId),
          rankId: top.rank,
          rankName: ranks[top.rank] ?? `Rank #${top.rank}`,
        }
      : null,
    cardCharaId: top?.charaId ?? mostPlayed?.charaId ?? null,
  };
}
