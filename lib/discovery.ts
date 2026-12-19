import { dict } from "./i18n";
import type { Locale } from "./paths";
import { players, snapshotDate } from "./players";
import { navRoutes, pageUrls } from "./site";

// Hanya halaman yang menampilkan tanggal snapshot memakai tanggal itu sebagai lastmod.
export const publicPages = [
  ...navRoutes.map(({ route, key }) => ({
    urls: pageUrls(route),
    title: (lang: Locale) => dict(lang).nav[key],
    lastModified: ["home", "players", "dashboard"].includes(key) ? snapshotDate : undefined,
  })),
  ...players.map(({ slug, name }) => ({
    urls: pageUrls(`/pemain/${slug}`),
    title: (lang: Locale) => `${dict(lang).catalog.title} · ${name}`,
    lastModified: snapshotDate,
  })),
];
