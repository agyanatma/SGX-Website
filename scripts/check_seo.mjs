import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { load } from "cheerio";
import robotsParser from "robots-parser";
import { siteOrigin } from "../lib/origin.mjs";

const origin = siteOrigin(process.env.NEXT_PUBLIC_SITE_URL, process.argv.includes("--production"));
const read = (file) => readFileSync(`out/${file}`, "utf8");
const robots = robotsParser(`${origin}/robots.txt`, read("robots.txt"));
assert.deepEqual(robots.getSitemaps(), [`${origin}/sitemap.xml`]);

function checkAccess(url) {
  for (const bot of ["Googlebot", "bingbot", "OAI-SearchBot", "PerplexityBot", "Claude-SearchBot"]) {
    assert.equal(robots.isAllowed(url, bot), true, `${url} diblokir untuk ${bot}`);
  }
}

checkAccess(`${origin}/sitemap.xml`);
checkAccess(`${origin}/llms.txt`);
const xml = load(read("sitemap.xml"), { xml: true });
const pages = new Map();
for (const entry of xml("urlset > url")) {
  const node = xml(entry);
  const url = node.children("loc").text();
  assert.equal(new URL(url).origin, origin, url);
  assert(!pages.has(url), `URL ganda di sitemap ${url}`);
  const links = {};
  for (const link of node.children('[rel="alternate"]')) {
    links[xml(link).attr("hreflang")] = xml(link).attr("href");
  }
  assert(links.id && links.en && links.id !== links.en, url);
  assert.equal(links["x-default"], links.id, url);
  pages.set(url, { links, date: node.children("lastmod").text() });
}
assert(pages.has(`${origin}/`), "Beranda tidak ada di sitemap");
const roster = JSON.parse(readFileSync("data/roster.json", "utf8"));
const { players, season } = JSON.parse(readFileSync("data/snapshot.json", "utf8"));
const ranks = JSON.parse(readFileSync("data/ranks.json", "utf8"));
const guide = read("llms.txt");
const entries = [...guide.matchAll(/^- \[(.*)\]\((https?:\/\/[^)]+)\)(?: — (.+))?$/gm)];
const unescapeText = (text) => text.replace(/\\(.)/g, "$1");
const profiles = new Map(entries.map(([, label, url, rank]) => [url, [unescapeText(label), unescapeText(rank ?? "")]]));
for (const path of ["pemain", "en/players"]) {
  const $ = load(read(`${path}.html`));
  const links = new Set($("a[href]").toArray().map((a) => $(a).attr("href")));
  const noRank = path === "pemain" ? `Belum ada rank Season ${season}` : `No Season ${season} rank yet`;
  for (const { slug, documentId, name } of roster) {
    const profile = `/${path}/${slug}`;
    const url = new URL(profile, origin).href;
    assert(links.has(profile), `${profile} tidak ada di katalog`);
    assert(pages.has(url), `${profile} tidak ada di sitemap`);
    const stats = players.find((p) => p.documentId === documentId) ?? players.find((p) => !p.documentId && p.slug === slug);
    const rank = stats?.top.rank;
    const expected = rank ? ranks[rank.rankId] ?? rank.rankName : noRank;
    assert.deepEqual(profiles.get(url), [name, expected], `Nama atau rank llms.txt berbeda untuk ${profile}`);
  }
}
assert.match(guide, /^# SGX Esport Semarang\n/);
const listed = entries.map(([, , url]) => url);
assert.deepEqual(listed.sort(), [...pages.keys()].sort(), "Tautan llms.txt berbeda dari sitemap");

function checkGraph($, url, lang, links) {
  const graph = $('script[type="application/ld+json"]').toArray().flatMap((script) => {
    const json = JSON.parse($(script).text());
    assert.equal(json["@context"], "https://schema.org", url);
    return json["@graph"] ?? [json];
  });
  const get = (type) => {
    const entity = graph.find((item) => item["@type"] === type);
    assert(entity, `${url} tidak memiliki ${type}`);
    return entity;
  };
  const path = new URL(url).pathname;
  if (path === "/" || path === "/en") {
    const website = get("WebSite");
    const org = get("Organization");
    assert.equal(website.url, `${origin}/`, url);
    assert.equal(org.url, website.url, url);
    assert.equal(org.name, "SGX Esport Semarang", url);
    assert.equal(website.name, org.name, url);
    assert.equal(org["@id"], `${origin}/#organization`, url);
    assert.equal(website.publisher?.["@id"], org["@id"], url);
    assert.equal(org.logo, `${origin}/sgx-logo.webp`, url);
  }
  if (/^\/(pemain|en\/players)\//.test(path)) {
    const profile = get("ProfilePage");
    const person = profile.mainEntity;
    assert.equal(profile.url, url, url);
    assert.equal(profile.inLanguage, lang, url);
    assert.equal(person?.["@type"], "Person", `${url} mainEntity`);
    assert.equal(person.name, $("h1").text(), url);
    assert.equal(person["@id"], `${links.id}#player`, url);
    assert.equal(person.memberOf?.["@id"], `${origin}/#organization`, url);
    const crumbs = get("BreadcrumbList").itemListElement;
    assert.equal(crumbs?.length, 3, url);
    crumbs.forEach((crumb, i) => {
      assert.equal(crumb["@type"], "ListItem", url);
      assert.equal(crumb.position, i + 1, url);
      assert(crumb.name, url);
      if (i < 2) assert(pages.has(crumb.item), url);
    });
    assert.equal(crumbs[2].name, person.name, url);
  }
}

const found = new Set();
for (const file of readdirSync("out", { recursive: true }).filter((path) => path.endsWith(".html"))) {
  const url = new URL(file === "index.html" ? "/" : file.slice(0, -5), origin).href;
  const $ = load(read(file));
  const directives = $('meta[name="robots"], meta[name="googlebot"], meta[name="bingbot"]')
    .toArray().map((tag) => $(tag).attr("content")).join(",");
  const noindex = /\b(noindex|none)\b/i.test(directives);
  if (/(^|\/)(404|_not-found)\.html$/.test(file)) assert(noindex, file);
  assert.equal(pages.has(url), !noindex, file);
  if (noindex) continue;
  found.add(url);
  checkAccess(url);
  const { links, date } = pages.get(url);
  const field = (selector, attr) => {
    const elements = $(selector);
    assert.equal(elements.length, 1, `${url} harus punya satu ${selector}`);
    const value = attr ? elements.attr(attr) : elements.text().trim();
    assert(value, `${url} ${selector} ${attr ?? "teks"} kosong`);
    return value;
  };
  const lang = field("html", "lang");
  assert.equal(links[lang], url, url);
  field("head title");
  field("h1");
  field('meta[name="description"]', "content");
  assert.equal(field('link[rel="describedby"]', "href"), "/llms.txt", url);
  assert.equal(new URL(field('link[rel="canonical"]', "href")).href, url, url);
  assert.equal(new URL(field('meta[property="og:url"]', "content")).href, url, url);
  for (const code of ["id", "en", "x-default"]) {
    assert.deepEqual(pages.get(links[code])?.links, links, url);
    const alternate = field(`link[rel="alternate"][hreflang="${code}"]`, "href");
    assert.equal(new URL(alternate).href, links[code], url);
  }
  const image = new URL(field('meta[property="og:image"]', "content"));
  assert.equal(image.origin, origin, url);
  assert(existsSync(`out${decodeURIComponent(image.pathname)}`), image.href);
  field('meta[property="og:image:alt"]', "content");
  if (date || $(".data-note time").length) {
    assert.equal(date, field(".data-note time", "datetime"), url);
    assert(Number.isFinite(Date.parse(date)), url);
  }
  checkGraph($, url, lang, links);
}
assert.deepEqual(found, new Set(pages.keys()), "Halaman sitemap dan HTML berbeda");
console.log(`SEO OK — ${pages.size} halaman di ${origin}`);
