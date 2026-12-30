import { dict } from "./i18n";
import type { Locale } from "./paths";
import { players, snapshotDate } from "./players";
import { navRoutes, pageUrls } from "./site";

// Hanya halaman yang menampilkan tanggal snapshot memakai tanggal itu sebagai lastmod.
export const navPages = navRoutes.map(({ route, key }) => ({
  urls: pageUrls(route),
  title: (lang: Locale) => dict(lang).nav[key],
  lastModified: ["home", "players", "dashboard"].includes(key) ? snapshotDate : undefined,
}));

export const playerPages = players.map(({ slug, name, rank }) => ({
  urls: pageUrls(`/pemain/${slug}`),
  name,
  rank: rank?.name,
  lastModified: snapshotDate,
}));

export const publicPages = [...navPages, ...playerPages];
