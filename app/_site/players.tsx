import type { Metadata } from "next";
import { Catalog } from "@/components/catalog";
import { DataNote } from "@/components/data-note";
import { dict } from "@/lib/i18n";
import { cards, season } from "@/lib/players";
import type { Locale } from "@/lib/paths";
import { pageMeta } from "@/lib/site";

export function pageMetadata(lang: Locale): Metadata {
  const t = dict(lang).catalog;
  return pageMeta(lang, "/pemain", {
    title: t.title,
    description: t.description(cards.length, season),
    ogTitle: `${t.heading}`,
  });
}

export default function Players({ lang }: { lang: Locale }) {
  return (
    <div className="wrap page">
      <h1>{dict(lang).catalog.heading}</h1>
      <DataNote lang={lang} />
      <Catalog players={cards} lang={lang} season={season} />
    </div>
  );
}
