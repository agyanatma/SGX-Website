import type { MetadataRoute } from "next";
import { publicPages } from "@/lib/discovery";
import { locales } from "@/lib/paths";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return publicPages.flatMap(({ urls, lastModified }) =>
    locales.map((lang) => ({
      url: urls[lang],
      lastModified,
      alternates: { languages: urls },
    })),
  );
}
