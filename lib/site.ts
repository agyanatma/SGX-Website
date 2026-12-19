import type { Metadata } from "next";
import tournaments from "@/data/tournaments.json";
import { dict, type NavKey } from "./i18n";
import { siteOrigin } from "./origin.mjs";
import { href, type Locale } from "./paths";

// CF_PAGES_URL bisa berubah tiap deploy. Gunakan domain produksi yang tetap.
export const siteName = "SGX Esport Semarang";
export const siteUrl = siteOrigin(
  process.env.NEXT_PUBLIC_SITE_URL || (process.env.NODE_ENV === "development" ? "http://localhost:3000" : undefined),
  Boolean(process.env.CF_PAGES || process.env.VERCEL),
);

export function pageUrls(route: string) {
  const id = new URL(href("id", route), siteUrl).href;
  const en = new URL(href("en", route), siteUrl).href;
  return { id, en, "x-default": id };
}

// Menu utama, berupa folder halaman. Turnamen baru muncul setelah ada data di data/tournaments.json.
export const navRoutes: { route: string; key: NavKey }[] = [
  { route: "/", key: "home" },
  { route: "/pemain", key: "players" },
  { route: "/dashboard", key: "dashboard" },
  ...(tournaments.length ? [{ route: "/turnamen", key: "tournaments" as const }] : []),
  { route: "/tentang", key: "about" },
  { route: "/kontak", key: "contact" },
];

// Metadata halaman beserta alamat versi bahasa lain.
export function pageMeta(
  lang: Locale,
  route: string,
  { title, description, ogTitle, image }: {
    title?: string;
    description: string;
    ogTitle?: string;
    image?: { path: string; alt: string };
  },
): Metadata {
  const languages = pageUrls(route);
  const canonical = languages[lang];
  return {
    ...(title && { title }),
    description,
    alternates: { canonical, languages },
    openGraph: {
      ...(ogTitle && { title: ogTitle }),
      description,
      siteName,
      url: canonical,
      alternateLocale: dict(lang === "id" ? "en" : "id").ogLocale,
      locale: dict(lang).ogLocale,
      type: "website",
      images: [{
        url: href(lang, image?.path ?? "/opengraph-image.png"),
        type: "image/png",
        width: 1200,
        height: 630,
        alt: image?.alt ?? dict(lang).site.previewAlt,
      }],
    },
  };
}
