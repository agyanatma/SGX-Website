import assert from "node:assert/strict";
import { test } from "node:test";
import { applyMatches, catchUpRanks, characterId, derive } from "./rules.mjs";
import { getPlayerPage, parsePlayerPage } from "./wavu.mjs";

const characters = [{ id: 38, name: "Eddy" }, { id: 24, name: "Panda" }, { id: 48, name: "Roger Jr.", wavuName: "Roger" }];
const ranks = ["Beginner", "1st Dan", "2nd Dan"];
const rating = (charaId, value, games = 1) => ({ charaId, chara: String(charaId), rating: value, games, lastSeen: 1 });
const match = (over) => ({
  battle_at: 100, game_version: 30000,
  p1_polaris_id: "A", p1_chara_id: 38, p1_rank: 2,
  p2_polaris_id: "B", p2_chara_id: 24, p2_rank: 1,
  ...over,
});

test("rank seri: karakter dengan rating tertinggi yang dipilih", () => {
  const player = {
    ratings: [rating(24, 2046, 999), rating(38, 2097)],
    season: { 24: { rank: 2, lastSeen: 9, games: 50 }, 38: { rank: 2, lastSeen: 1, games: 1 } },
  };
  const top = derive(player, characters, ranks);
  assert.equal(top.rank.charaId, 38);
  assert.equal(top.cardCharaId, 38);
  assert.equal(top.rating.value, 2097);
});

test("rank lebih tinggi menang atas rating lebih tinggi", () => {
  const player = {
    ratings: [rating(24, 1500), rating(38, 2097)],
    season: { 24: { rank: 2, lastSeen: 1, games: 0 }, 38: { rank: 1, lastSeen: 1, games: 0 } },
  };
  assert.equal(derive(player, characters, ranks).rank.charaId, 24);
});

test("tanpa match season ini: foto memakai karakter paling sering dimainkan", () => {
  const top = derive({ ratings: [rating(38, 2000, 5), rating(24, 1000, 50)], season: {} }, characters, ranks);
  assert.equal(top.rank, null);
  assert.equal(top.cardCharaId, 24);
});

test("tanpa data sama sekali tidak error", () => {
  assert.deepEqual(derive({ ratings: [], season: {} }, characters, ranks), { rating: null, rank: null, cardCharaId: null });
});

test("replay: season lama diabaikan, puncak dipertahankan, duplikat tidak dihitung", () => {
  const players = new Map([["A", { season: {} }]]);
  const options = { minGameVersion: 30000, countGames: true, seen: new Set() };
  applyMatches(players, [match({ game_version: 20901, p1_rank: 9, battle_at: 50 })], options);
  applyMatches(players, [match(), match(), match({ battle_at: 200, p1_rank: 1 })], options);
  assert.deepEqual(players.get("A").season[38], { rank: 2, lastSeen: 200, games: 2 });
});

test("nama Roger di Wavu dipetakan ke ID 48", () => {
  assert.equal(characterId(characters, "Roger"), 48);
  assert.equal(characterId(characters, "Yujiro"), null);
});

test("halaman pemain terbaca, termasuk entitas HTML pada nama", () => {
  const html = `<div class="name">
      A &amp; B
    </div>
    <div class="rating">
      <div class="char">Eddy</div>
      <div class="mu">μ 2097</div>
      <div class="sigma"><sup>σ² 67</sup></div>
      <div class="games">10726 games</div>
      <div class="last-seen"><sup><time><noscript>11 Nov 26</noscript><script>printDate(1794402706)</script></time></sup></div>
    </div>`;
  assert.deepEqual(parsePlayerPage(html), {
    name: "A & B",
    ratings: [{ chara: "Eddy", rating: 2097, deviation: 67, games: 10726, lastSeen: 1794402706 }],
  });
});

test("replay: hanya match pemain terdaftar yang disimpan untuk deduplikasi", () => {
  const players = new Map([["B", { season: {} }]]);
  const seen = new Set();
  applyMatches(players, [match({ p2_polaris_id: "C" }), match()], {
    minGameVersion: 30000, countGames: true, seen,
  });
  assert.equal(seen.size, 1);
  assert.equal(players.get("B").season[24].games, 1);
});

test("halaman pemain yang tidak ditemukan tidak diminta ulang", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async () => new Response("", { status: 404 }));
  await assert.rejects(getPlayerPage("A"), /HTTP 404/);
  assert.equal(request.mock.callCount(), 1);
});

test("rank menyusul ELO bila match terakhir terjadi setelah batas pemindaian", async () => {
  const minGameVersion = 30000;
  const player = {
    ratings: [{ ...rating(38, 1839), lastSeen: 1100 }, { ...rating(24, 1500), lastSeen: 900 }],
    season: { 38: { rank: 1, lastSeen: 500, games: 5 }, 24: { rank: 1, lastSeen: 900, games: 3 } },
  };
  const players = new Map([["A", player]]);
  const late = match({ battle_at: 1100, p1_rank: 2 });
  const requested = [];
  const fetchReplays = async (before) => {
    requested.push(before);
    return [late];
  };

  await catchUpRanks(players, fetchReplays, { seasonStart: 100, minGameVersion });
  assert.deepEqual(requested, [1101]); // karakter 24 tidak tertinggal
  assert.deepEqual(player.season[38], { rank: 2, lastSeen: 1100, games: 5 });

  // Run berikutnya menghitung game yang sama tepat satu kali.
  applyMatches(players, [late], { minGameVersion, countGames: true });
  assert.equal(player.season[38].games, 6);
  await catchUpRanks(players, fetchReplays, { seasonStart: 100, minGameVersion });
  assert.equal(requested.length, 1);
});

test("rank menyusul: season lama dan karakter tak dikenal dilewati, waktu sama diminta sekali", async () => {
  const player = (...ratings) => ({ ratings, season: {} });
  const at = (charaId, lastSeen) => ({ ...rating(charaId, 1500), lastSeen });
  const players = new Map([["A", player(at(38, 200), at(24, 50), at(null, 300))], ["B", player(at(24, 200))]]);
  const requested = [];
  await catchUpRanks(players, async (before) => {
    requested.push(before);
    return [match({ battle_at: 200 })];
  }, { seasonStart: 100, minGameVersion: 30000 });
  assert.deepEqual(requested, [201]);
  assert.equal(players.get("A").season[38].rank, 2);
  assert.equal(players.get("B").season[24].rank, 1);
});
