// Data pemain untuk halaman, dibaca saat build.
// Tekken ID sengaja tidak ikut disalin, jadi tidak pernah sampai ke halaman.
import characters from "@/data/characters.json";
import roster from "@/data/roster.json";
import snapshot from "@/data/snapshot.json";
import ranks from "@/data/ranks.json";
import images from "@/public/characters/index.json";
import { dict } from "./i18n";
import type { Locale } from "./paths";

type Snapshot = {
  updatedAt: string;
  season: number;
  scannedUntil: number;
  players: {
    documentId?: string;
    slug: string;
    name: string;
    inGameName: string | null;
    ratings: { charaId: number | null; chara: string; rating: number; games: number; lastSeen: number }[];
    season: Record<string, { rank: number; lastSeen: number }>;
    top: {
      rating: { charaId: number | null; chara: string; value: number } | null;
      rank: { charaId: number; chara: string; rankId: number; rankName: string } | null;
      cardCharaId: number | null;
    };
  }[];
};

// Bentuk "season" beda tiap pemain, jadi tipe JSON bawaan tidak bisa dipakai langsung.
const data = snapshot as unknown as Snapshot;

export const season = data.season;
export const snapshotDate = data.updatedAt;
export const updatedLabel = (lang: Locale) =>
  new Date(data.updatedAt).toLocaleDateString(dict(lang).locale, { dateStyle: "long", timeZone: "Asia/Jakarta" });

// Nomor hari kalender di Semarang (WIB, UTC+7).
const dayNumber = (seconds: number) => Math.floor((seconds + 7 * 3600) / 86400);

export function ago(seconds: number | null, lang: Locale) {
  const t = dict(lang).data.ago;
  if (!seconds) return t.never;
  const days = Math.max(0, dayNumber(data.scannedUntil) - dayNumber(seconds));
  if (days === 0) return t.today;
  if (days === 1) return t.yesterday;
  if (days < 60) return t.days(days);
  return new Date(seconds * 1000).toLocaleDateString(dict(lang).locale, {
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
}

function characterName(charaId: number | null, fallback: string): string;
function characterName(charaId: number | null, fallback: null): string | null;
function characterName(charaId: number | null, fallback: string | null) {
  return characters.find((c) => c.id === charaId)?.name ?? fallback;
}

function characterImage(charaId: number | null) {
  const slug = characters.find((c) => c.id === charaId)?.slug;
  return (slug && (images as Record<string, string>)[slug]) || "/characters/placeholder.svg";
}

// Lambang rank (public/ranks/<id>.webp, 400×200). Id di luar daftar tidak punya lambang.
function rankEmblem(rankId: number) {
  return Number.isInteger(rankId) && rankId >= 0 && rankId < ranks.length ? `/ranks/${rankId}.webp` : null;
}

// Snapshot sebelum migrasi Strapi hanya memiliki slug.
const byId = new Map(data.players.filter((p) => p.documentId).map((p) => [p.documentId, p]));
const legacyBySlug = new Map(data.players.filter((p) => !p.documentId).map((p) => [p.slug, p]));

const playerData = roster
  .map((member) => {
    // Pemain yang baru terbit belum tentu masuk snapshot harian.
    const p: Pick<Snapshot["players"][number], "inGameName" | "ratings" | "season" | "top"> =
      byId.get(member.documentId) ?? legacyBySlug.get(member.slug) ?? {
        inGameName: null,
        ratings: [],
        season: {},
        top: { rating: null, rank: null, cardCharaId: null },
      };
    const ratings = p.ratings
      .map((r) => {
        const rankId = r.charaId === null ? undefined : p.season[String(r.charaId)]?.rank;
        return {
          chara: characterName(r.charaId, r.chara),
          image: characterImage(r.charaId),
          rating: r.rating,
          games: r.games,
          lastSeen: r.lastSeen,
          rank: rankId === undefined ? null : {
            id: rankId,
            name: ranks[rankId] ?? `Rank #${rankId}`,
            emblem: rankEmblem(rankId),
          },
        };
      })
      .sort((a, b) => b.rating - a.rating);
    const latest = [...ratings].sort((a, b) => b.lastSeen - a.lastSeen)[0] ?? null;
    const player = {
      slug: member.slug,
      name: member.name,
      inGameName: p.inGameName,
      image: characterImage(p.top.cardCharaId),
      cardChara: characterName(p.top.cardCharaId, null),
      rating: p.top.rating && {
        value: p.top.rating.value,
        chara: characterName(p.top.rating.charaId, p.top.rating.chara),
      },
      rank: p.top.rank && {
        id: p.top.rank.rankId,
        name: ranks[p.top.rank.rankId] ?? p.top.rank.rankName,
        chara: characterName(p.top.rank.charaId, p.top.rank.chara),
        emblem: rankEmblem(p.top.rank.rankId),
      },
      latest: latest && { chara: latest.chara, at: latest.lastSeen },
      ratings,
    };
    const topRank = p.top.rank;
    const rankedRating = topRank ? p.ratings.find((r) => r.charaId === topRank.charaId) : undefined;
    const mainRating = rankedRating
      ? {
        value: rankedRating.rating,
        chara: characterName(rankedRating.charaId, rankedRating.chara),
      }
      : topRank ? null : player.rating;
    const mainCharaId = topRank?.charaId ?? p.top.rating?.charaId ?? null;
    return { player, mainRating, mainCharaId };
  });

export const players = playerData
  .map(({ player }) => player)
  // ELO tertinggi di atas; pemain tanpa rating di bawah.
  .sort((a, b) => (b.rating?.value ?? -1) - (a.rating?.value ?? -1));

export type Player = (typeof players)[number];
export type PlayerCardData = Omit<Player, "ratings">;

export const cards: PlayerCardData[] = players.map(({ ratings: _ratings, ...card }) => card);

export const catalogCards: PlayerCardData[] = playerData
  .map(({ player: { ratings: _ratings, ...card }, mainRating, mainCharaId }) => ({
    ...card,
    image: characterImage(mainCharaId),
    cardChara: characterName(mainCharaId, null),
    rating: mainRating,
  }))
  .sort((a, b) => (b.rating?.value ?? -1) - (a.rating?.value ?? -1));

export function playerParams() {
  return players.map(({ slug }) => ({ slug }));
}

export const activeThisWeek = players.filter(
  (p) => p.latest && data.scannedUntil - p.latest.at < 7 * 86400,
).length;
