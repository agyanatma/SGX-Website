import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { sync } from "./sync.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { snapshotInputs } from "./strapi.mjs";

const env = { STRAPI_URL: "https://cms.example", STRAPI_API_TOKEN: "build", STRAPI_SNAPSHOT_API_TOKEN: "stats" };
const player = { documentId: "abc", name: "Rio", slug: "rio", tekkenId: "ABCD-1234-5678" };
const resources = {
  season: { number: 3, startDate: "2026-03-17", minGameVersion: 30000 },
  characters: [{ characterId: 48, name: "Roger", slug: "roger" }],
  ranks: [{ rankId: 0, name: "Beginner" }],
  "snapshot-players": [player, { ...player, documentId: "def", slug: "two", tekkenId: "ABCD-1234-5679" }],
};

function mockApi(t, records, token, download) {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (!url.pathname.startsWith("/api/")) {
      assert.equal(options.headers?.Authorization, undefined);
      return download(url);
    }
    assert.equal(options.headers.Authorization, "Bearer " + token);
    assert.equal(url.searchParams.get("status"), "published");
    const rows = records[url.pathname.slice(5)];
    assert.ok(rows, url.pathname);
    if (!Array.isArray(rows)) return Response.json({ data: rows });
    const page = Number(url.searchParams.get("pagination[page]"));
    return Response.json({ data: rows.slice(page - 1, page), meta: { pagination: { pageCount: rows.length } } });
  });
}

test("snapshot uses only its own token and loads every roster page and game table", async (t) => {
  mockApi(t, resources, "stats");
  const result = await snapshotInputs(env);
  assert.deepEqual(result.roster, resources["snapshot-players"]);
  assert.deepEqual(result.characters, [{ id: 48, name: "Roger", slug: "roger" }]);
  assert.deepEqual(result.ranks, ["Beginner"]);
  assert.deepEqual(result.season, resources.season);
});

const image = { url: "/uploads/picture.png?signature=secret" };
const role = { indonesian: "Ketua", english: "Chair" };
const site = {
  ...resources,
  characters: [{ ...resources.characters[0], portrait: image }],
  ranks: [{ ...resources.ranks[0], icon: image }],
  players: [player],
  profile: { activities: null, highlight: null, logo: image, banner: image, brandArtwork: image, characterPlaceholder: image, base: role },
  contact: { whatsapp: "https://wa.me/1", discord: "https://discord.gg/x", instagram: "https://instagram.com/x", address: "Semarang" },
  "team-members": [{ name: "Rio", role }],
  quotes: [{ role: null, name: "Rio", text: { indonesian: "Halo" } }],
  partners: [{ name: "A", documentId: "a", approved: true, type: "media", support: null, logo: image },
    { name: "B", documentId: "b", approved: false, type: "media", support: null, logo: { url: "https://untrusted.example/image" } }],
  tournaments: [{ name: "Open", location: null, about: null, date: "2026-01-02", partners: [{ documentId: "a" }, { documentId: "b" }],
    results: [], photos: [{ image, alt: role }] }],
};

async function workspace(t) {
  const root = await mkdtemp(join(tmpdir(), "sgx-sync-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  return root;
}

test("sync produces local media and bilingual JSON, excluding unapproved partners and private fields", async (t) => {
  const root = await workspace(t);
  const png = await sharp({ create: { width: 4, height: 5, channels: 3, background: "red" } }).png().toBuffer();
  mockApi(t, site, "build", () => new Response(png));
  await sync(root, env);
  const json = async (path) => JSON.parse(await readFile(join(root, path), "utf8"));
  assert.deepEqual(await json("data/team.json"), [{ name: "Rio", role: { id: "Ketua", en: "Chair" } }]);
  assert.deepEqual(await json("data/quotes.json"), [{ name: "Rio", text: "Halo" }]);
  assert.deepEqual(await json("data/roster.json"), [{ documentId: "abc", slug: "rio", name: "Rio" }]);
  assert.deepEqual(await json("public/characters/index.json"), { roger: "/characters/roger.webp" });
  const [event] = await json("data/tournaments.json");
  assert.deepEqual(event.partners, ["A"]);
  assert.match(event.photos[0].src, /^\/turnamen\/sgx-[a-f0-9]{24}\.webp$/);
  assert.equal((await sharp(join(root, "public", event.photos[0].src)).metadata()).format, "webp");
});

test("failed media leaves the last sync intact without logging signed query parameters", async (t) => {
  const root = await workspace(t);
  await writeFile(join(root, "public"), "previous");
  mockApi(t, site, "build", () => new Response("", { status: 403 }));
  await assert.rejects(sync(root, env), (error) => {
    assert.match(error.message, /A .*picture.png.*403/);
    assert.doesNotMatch(error.message, /signature|secret/);
    return true;
  });
  assert.equal(await readFile(join(root, "public"), "utf8"), "previous");
});

test("sync refuses an untrusted storage host before sending a request", async (t) => {
  const root = await workspace(t);
  const logo = { url: "https://other.example/logo" };
  mockApi(t, { ...site, partners: [{ ...site.partners[0], logo }] }, "build", () => assert.fail());
  await assert.rejects(sync(root, env), /Untrusted media origin/);
});

test("missing rank and empty roster cannot replace snapshot inputs", async (t) => {
  const records = { ...resources, ranks: [{ rankId: 1, name: "Dan" }] };
  mockApi(t, records, "stats");
  await assert.rejects(snapshotInputs(env), /Missing rank 0/);
  records.ranks = resources.ranks;
  records["snapshot-players"] = [];
  await assert.rejects(snapshotInputs(env), /Empty player roster/);
});

test("sync rolls back previously replaced paths if installation fails", async (t) => {
  const root = await workspace(t);
  const png = await sharp({ create: { width: 4, height: 5, channels: 3, background: "blue" } }).png().toBuffer();
  mockApi(t, site, "build", () => new Response(png));
  await writeFile(join(root, "assets"), "conflict");
  await assert.rejects(sync(root, env), /EEXIST/);
  await assert.rejects(readFile(join(root, "public/naga.webp")), /ENOENT/);
});
