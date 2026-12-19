// Akses Wavu Wank: satu request pada satu waktu, dengan jeda dan ulang bertahap.
const BASE = process.env.WAVU_BASE ?? "https://wank.wavu.wiki";
// Wavu mengizinkan request berurutan tanpa jeda (https://wank.wavu.wiki/api).
// Jarak minimum antar awal request, termasuk waktu menunggu respons.
const DELAY_MS = Number(process.env.WAVU_DELAY_MS ?? 0);
const ATTEMPTS = 5;

export const WINDOW = 700; // detik data replay per request

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let nextRequestAt = 0;

async function get(path) {
  for (let attempt = 1; ; attempt++) {
    const wait = nextRequestAt - performance.now();
    if (wait > 0) await sleep(Math.ceil(wait));
    nextRequestAt = performance.now() + DELAY_MS;
    try {
      const response = await fetch(BASE + path, {
        headers: { "User-Agent": "sgx-player-catalog" },
        signal: AbortSignal.timeout(90_000),
      });
      if (!response.ok) {
        await response.body?.cancel();
        throw Object.assign(new Error(`HTTP ${response.status}`), { status: response.status });
      }
      return await response.text();
    } catch (error) {
      if (attempt === ATTEMPTS || (error.status === 404 && path.startsWith("/player/"))) {
        throw new Error(`Gagal mengambil ${path}: ${error.message}`);
      }
      await sleep(5000 * 2 ** (attempt - 1));
    }
  }
}

export async function getReplays(before) {
  return JSON.parse(await get(`/api/replays?before=${before}`));
}

export async function getPlayerPage(id) {
  return parsePlayerPage(await get(`/player/${id}`));
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function decode(text) {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, code) => {
    if (code[0] !== "#") return ENTITIES[code.toLowerCase()] ?? match;
    const hex = code[1].toLowerCase() === "x";
    return String.fromCodePoint(parseInt(code.slice(hex ? 2 : 1), hex ? 16 : 10));
  });
}

// Halaman pemain tidak punya JSON, jadi rating dibaca dari HTML.
const RATING_BLOCK =
  /<div class="char">([^<]+)<\/div>\s*<div class="mu">μ (\d+)<\/div>\s*<div class="sigma"><sup>σ² (\d+)<\/sup><\/div>\s*<div class="games">(\d+) games<\/div>\s*<div class="last-seen">[\s\S]*?printDate\((\d+)\)/g;

export function parsePlayerPage(html) {
  const name = html.match(/<div class="name">\s*([\s\S]*?)\s*<\/div>/);
  const ratings = [...html.matchAll(RATING_BLOCK)].map((m) => ({
    chara: decode(m[1].trim()),
    rating: Number(m[2]),
    deviation: Number(m[3]),
    games: Number(m[4]),
    lastSeen: Number(m[5]),
  }));
  return { name: name ? decode(name[1]) : null, ratings };
}
