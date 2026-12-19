import { z } from "zod";

export const text = z.string().trim().min(1);
export const media = z.object({ url: text });
const player = z.object({ documentId: text, name: text, slug: z.string().regex(/^[a-z0-9_\u200b-]+$/) });
const character = z.object({
  characterId: z.int().nonnegative(), name: text, slug: z.string().regex(/^[a-z0-9-]+$/),
  wavuName: z.string().nullish(),
});
const rank = z.object({ name: text, rankId: z.int().nonnegative() });
const season = z.object({ number: z.int().positive(), startDate: z.iso.date(), minGameVersion: z.int().nonnegative() });

export function origin(value) {
  const url = new URL(value);
  const local = url.protocol === "http:" && ["127.0.0.1", "localhost"].includes(url.hostname);
  if ((!local && url.protocol !== "https:") || url.username || url.password || url.href !== url.origin + "/") {
    throw new Error("Use an HTTPS origin without credentials or path");
  }
  return url.origin;
}

export function cms(env, key) {
  if (!env.STRAPI_URL || !env[key]?.trim()) throw new Error("Missing STRAPI_URL or " + key);
  const base = origin(env.STRAPI_URL);
  async function get(resource, params) {
    const url = new URL("/api/" + resource, base);
    url.search = new URLSearchParams({ status: "published", ...params });
    const response = await fetch(url, {
      headers: { Authorization: "Bearer " + env[key], Accept: "application/json" },
      redirect: "error", signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error("GET " + url.pathname + " returned " + response.status);
    return response.json();
  }

  function validate(resource, schema, data) {
    const result = schema.safeParse(data);
    if (!result.success) {
      const issue = result.error.issues[0];
      throw new Error("Invalid " + resource + "." + issue.path.join(".") + " (" + issue.code + ")");
    }
    return result.data;
  }

  async function single(resource, schema, params = {}) {
    return validate(resource, schema, (await get(resource, params)).data);
  }

  async function list(resource, schema, params = {}, sort = "position:asc") {
    const rows = [];
    for (let page = 1; ; page++) {
      const { data, meta } = await get(resource, {
        "sort[0]": sort, "sort[1]": "documentId:asc", ...params,
        "pagination[page]": String(page), "pagination[pageSize]": "100",
      });
      const count = meta?.pagination?.pageCount;
      if (!Number.isSafeInteger(count) || count < 0 || (count && !data?.length)) {
        throw new Error("Invalid pagination for " + resource);
      }
      rows.push(...validate(resource, z.array(schema), data));
      if (page >= count) return rows;
    }
  }
  return { single, list, base };
}

export function populate(...fields) {
  return Object.fromEntries(fields.map((field, i) => ["populate[" + i + "]", field]));
}

function unique(rows, field) {
  if (new Set(rows.map((row) => row[field])).size !== rows.length) throw new Error("Duplicate " + field);
}

export async function roster(api, privateIds = false) {
  const rows = privateIds
    ? await api.list("snapshot-players", player.extend({ tekkenId: z.string().regex(/^[A-Za-z0-9]{4}(-[A-Za-z0-9]{4}){2}$/) }))
    : await api.list("players", player, { "fields[0]": "name", "fields[1]": "slug" });
  if (!rows.length) throw new Error("Empty player roster");
  unique(rows, "documentId");
  unique(rows, "slug");
  if (privateIds) unique(rows, "tekkenId");
  return rows;
}

export async function gameTables(api, images) {
  const current = await api.single("season", season);
  const characters = await api.list("characters", images ? character.extend({ portrait: media }) : character,
    images ? populate("portrait") : {}, "characterId:asc");
  const ranks = await api.list("ranks", images ? rank.extend({ icon: media }) : rank,
    images ? populate("icon") : {}, "rankId:asc");
  if (!characters.length || !ranks.length) throw new Error("Missing characters or ranks");
  unique(characters, "characterId");
  unique(characters, "slug");
  for (const [index, row] of ranks.entries()) {
    if (row.rankId !== index) throw new Error("Missing rank " + index);
  }
  return {
    season: current,
    characters: characters.map(({ characterId, ...rest }) => ({ id: characterId, ...rest })),
    ranks,
  };
}

export async function snapshotInputs(env) {
  const api = cms(env, "STRAPI_SNAPSHOT_API_TOKEN");
  const tables = await gameTables(api, false);
  return { ...tables, ranks: tables.ranks.map(({ name }) => name), roster: await roster(api, true) };
}
