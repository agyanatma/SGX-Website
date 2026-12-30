import { navPages, playerPages } from "@/lib/discovery";
import { dict } from "@/lib/i18n";
import { locales } from "@/lib/paths";
import { season, updatedLabel } from "@/lib/players";
import { siteName } from "@/lib/site";

export const dynamic = "force-static";

function linkText(text: string) {
  return text.replace(/[\r\n]+/g, " ").replaceAll("\\", "\\\\").replaceAll("[", "\\[").replaceAll("]", "\\]");
}

export function GET() {
  const lines = [`# ${siteName}`, "", `> ${dict("id").home.whatLead} ${dict("en").home.whatLead}`, ""];
  for (const lang of locales) {
    const t = dict(lang);
    lines.push(
      lang === "id" ? "## Bahasa Indonesia" : "## English",
      "",
      t.home.whatText,
      `${t.data.updated(season)} ${updatedLabel(lang)} ${t.data.source} [Wavu Wank](https://wank.wavu.wiki/). ${t.data.explanation}`,
      "",
      ...navPages.map(({ urls, title }) => `- [${linkText(title(lang))}](${urls[lang]})`),
      "",
      `### ${t.catalog.heading} · Tekken 8 · ${t.player.topRank(season)}`,
      "",
      ...playerPages.map(({ urls, name, rank }) =>
        `- [${linkText(name)}](${urls[lang]}) — ${linkText(rank ?? t.data.noRank(season))}`,
      ),
      "",
    );
  }
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
