import type { MetadataRoute } from "next";
import { href, locales } from "@/lib/paths";
import { players } from "@/lib/players";
import { navRoutes, siteUrl } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [...navRoutes.map((n) => n.route), ...players.map((p) => `/pemain/${p.slug}`)];
  const url = (path: string) => new URL(path, siteUrl).toString();
  return routes.flatMap((route) =>
    locales.map((lang) => ({
      url: url(href(lang, route)),
      alternates: { languages: Object.fromEntries(locales.map((l) => [l, url(href(l, route))])) },
    })),
  );
}
