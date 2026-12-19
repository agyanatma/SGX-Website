import type { Metadata } from "next";
import { BarList } from "@/components/bar-list";
import { DataNote } from "@/components/data-note";
import quotes from "@/data/quotes.json";
import { dict, type Localized, pick } from "@/lib/i18n";
import { season } from "@/lib/players";
import type { Locale } from "@/lib/paths";
import { pageMeta } from "@/lib/site";
import { characterRows, rankRows, summary } from "@/lib/stats";

const sayings = quotes as { text: Localized; name: string; role?: Localized }[];
const shown = 10;

export function pageMetadata(lang: Locale): Metadata {
  const t = dict(lang).dashboard;
  return pageMeta(lang, "/dashboard", {
    title: t.metaTitle,
    description: t.description(summary.players, season),
    ogTitle: `${t.metaTitle} | SGX`,
  });
}

export default function Dashboard({ lang }: { lang: Locale }) {
  const t = dict(lang).dashboard;
  const topCharacters = characterRows.slice(0, shown);
  return (
    <div className="wrap page">
      <h1>{t.title}</h1>
      <p className="page-lead">{t.overview(summary.players, summary.ranked, season, summary.charactersPlayed)}</p>
      <DataNote lang={lang} />

      <dl className="tiles">
        <div className="tile">
          <dt>{t.players}</dt>
          <dd>
            <span className="tile-value">{summary.players}</span>
            <span>{t.playersNote}</span>
          </dd>
        </div>
        <div className="tile">
          <dt>{t.ranked(season)}</dt>
          <dd>
            <span className="tile-value">{summary.ranked}</span>
            <span>{t.of(summary.players)}</span>
          </dd>
        </div>
        <div className="tile">
          <dt>{t.topElo}</dt>
          <dd>
            {summary.top ? (
              <>
                <span className="tile-value">{summary.top.value}</span>
                <span>{t.heldBy(summary.top.name)}</span>
              </>
            ) : (
              <span>{dict(lang).data.noRating}</span>
            )}
          </dd>
        </div>
        <div className="tile">
          <dt>{t.characters}</dt>
          <dd>
            <span className="tile-value">{summary.charactersPlayed}</span>
            <span>{t.ofCharacters(summary.charactersTotal)}</span>
          </dd>
        </div>
      </dl>

      <div className="charts">
        <section aria-labelledby="karakter" className="chart">
          <h2 id="karakter">{t.charactersTitle}</h2>
          <p className="section-lead">{t.charactersLead(shown)}</p>
          <BarList rows={topCharacters} unit={t.unit} />
          <details className="table-view">
            <summary>{t.table(characterRows.length)}</summary>
            <table>
              <thead>
                <tr>
                  <th scope="col">{t.colCharacter}</th>
                  <th scope="col" className="num">
                    {t.colPlayers}
                  </th>
                </tr>
              </thead>
              <tbody>
                {characterRows.map((r) => (
                  <tr key={r.label}>
                    <th scope="row">{r.label}</th>
                    <td className="num">{r.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </section>

        <section aria-labelledby="rank" className="chart">
          <h2 id="rank">{t.rankTitle(season)}</h2>
          <p className="section-lead">{t.rankLead(season)}</p>
          {rankRows.length ? (
            <BarList rows={rankRows} unit={t.unit} />
          ) : (
            <p className="empty">{t.noRanks(season)}</p>
          )}
        </section>
      </div>

      {sayings.length > 0 && (
        <section aria-labelledby="kata" className="block">
          <h2 id="kata">{t.quotes}</h2>
          <ul className="quotes">
            {sayings.map((q) => (
              <li key={q.name + pick(q.text, "id")}>
                <figure>
                  <blockquote>
                    <p>{pick(q.text, lang)}</p>
                  </blockquote>
                  <figcaption>
                    {q.name}
                    {q.role && <span>{pick(q.role, lang)}</span>}
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
