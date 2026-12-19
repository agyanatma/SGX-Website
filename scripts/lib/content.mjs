import { z } from "zod";
import { gameTables, media, populate, roster, text } from "./strapi.mjs";

const translation = z.object({ indonesian: text, english: z.string().nullish() })
  .transform(({ indonesian, english }) => english ? { id: indonesian, en: english } : indonesian);
const link = z.url({ protocol: /^https?$/ });
const optionalLink = link.or(z.literal("")).nullish();
const contact = z.object({
  whatsapp: link, discord: link, instagram: link, address: text,
  youtube: optionalLink.transform((v) => v ?? ""), tiktok: optionalLink.transform((v) => v ?? ""),
  email: z.email().or(z.literal("")).nullish().transform((v) => v ?? ""),
});
export const branding = {
  logo: "public/sgx-logo.webp", banner: "public/naga.webp",
  brandArtwork: "assets/SGX.png", characterPlaceholder: "public/characters/placeholder.svg",
};
const profile = z.object({
  founded: z.string().nullish(), activities: translation.nullable(), base: translation.nullable(),
  highlight: translation.nullable(), logo: media, banner: media, brandArtwork: media, characterPlaceholder: media,
});
const member = z.object({ name: text, role: translation });
const quote = member.extend({ role: translation.nullish(), text: translation });
const partner = z.object({
  documentId: text, name: text, type: z.enum(["sponsor", "tempat", "media", "komunitas", "lainnya"]),
  approved: z.boolean(), support: translation.nullable(), events: z.string().nullish(), link: optionalLink,
  logo: media.nullable(),
});
const tournament = z.object({
  name: text, date: z.iso.date(), until: z.iso.date().nullish(), kind: z.enum(["sgx", "diikuti"]).nullish(),
  location: translation.nullable(), about: translation.nullable(), link: optionalLink,
  partners: z.array(z.object({ documentId: text })),
  results: z.array(z.object({ name: text, place: z.int().positive() })),
  photos: z.array(z.object({ image: media, alt: translation })),
}).refine(({ date, until }) => !until || until >= date);

export async function content(api, writer) {
  const info = await api.single("profile", profile, populate(...Object.keys(branding), "activities", "base", "highlight"));
  const { founded, activities, base, highlight } = info;
  const tables = await gameTables(api, true);
  const data = {
    profile: { founded, activities, base, highlight },
    contacts: await api.single("contact", contact),
    season: tables.season,
    roster: await roster(api),
    team: await api.list("team-members", member, populate("role")),
    quotes: await api.list("quotes", quote, populate("role", "text")),
    characters: tables.characters.map(({ portrait, ...row }) => row),
    ranks: tables.ranks.map(({ name }) => name),
    partners: [], tournaments: [],
  };

  const partners = await api.list("partners", partner, {
    ...populate("support", "logo"), "filters[approved][$eq]": "true",
  });
  const approved = new Map();
  for (const { documentId, logo, ...row } of partners) {
    if (!row.approved) continue;
    approved.set(documentId, row.name);
    data.partners.push({ ...row, logo: logo && await writer.photo(logo, "mitra", 600, row.name) });
  }

  const events = await api.list("tournaments", tournament, {
    "populate[location]": "true", "populate[about]": "true", "populate[partners]": "true",
    "populate[results]": "true", "populate[photos][populate][0]": "image", "populate[photos][populate][1]": "alt",
  }, "date:desc");
  for (const { photos, partners, results, ...event } of events) {
    const names = partners.map((row) => approved.get(row.documentId)).filter(Boolean);
    const gallery = [];
    for (const { image, alt } of photos) {
      gallery.push({ ...await writer.photo(image, "turnamen", 1800, event.name), alt });
    }
    if (gallery.length) event.photos = gallery;
    if (names.length) event.partners = names;
    if (results.length) event.results = results;
    data.tournaments.push(event);
  }

  for (const [field, path] of Object.entries(branding)) await writer.artwork(info[field], path);
  const index = {};
  for (const { slug, portrait } of tables.characters) {
    index[slug] = "/characters/" + slug + ".webp";
    await writer.artwork(portrait, "public" + index[slug]);
  }
  for (const { rankId, icon } of tables.ranks) await writer.artwork(icon, "public/ranks/" + rankId + ".webp");
  return { data, index };
}
