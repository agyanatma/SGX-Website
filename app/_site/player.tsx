import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DataNote } from "@/components/data-note";
import { PlayerSchema } from "@/components/structured-data";
import { ShareButton } from "@/components/share";
import { dict } from "@/lib/i18n";
import { href, type Locale } from "@/lib/paths";
import { ago, players, season, updatedLabel, type Player } from "@/lib/players";
import { productionOrigin } from "@/lib/origin.mjs";
import { pageMeta } from "@/lib/site";

export type PlayerPageProps = { params: Promise<{ slug: string }> };

const find = (slug: string) => players.find((p) => p.slug === slug || encodeURIComponent(p.slug) === slug);

function summary(player: Player, lang: Locale) {
  const { data: t, player: labels } = dict(lang);
  const rating = player.rating ? `${labels.topElo} (Glicko-2) ${player.rating.value} (${player.rating.chara})` : t.noRating;
  const rank = player.rank ? `${labels.topRank(season)} ${player.rank.name} (${player.rank.chara})` : t.noRank(season);
  return `${rating}. ${rank}.`;
}

export async function playerMetadata(lang: Locale, { params }: PlayerPageProps): Promise<Metadata> {
  const player = find((await params).slug);
  if (!player) return {};
  const t = dict(lang).player;
  const details = summary(player, lang);
  return pageMeta(lang, `/pemain/${player.slug}`, {
    title: t.title(player.name),
    description: t.description(player.name, details, updatedLabel(lang)),
    ogTitle: `${player.name} | SGX`,
    image: { path: `/pemain/opengraph/${player.slug}.png`, alt: t.previewAlt(player.name, details) },
  });
}

export default async function PlayerPage({ lang, params }: PlayerPageProps & { lang: Locale }) {
  const player = find((await params).slug);
  if (!player) notFound();
  const t = dict(lang).player;
  const d = dict(lang).data;
  const primary = player.ratings.find((r) => r.chara === player.cardChara);
  const artwork = [
    {
      name: player.cardChara ?? "SGX",
      image: player.image,
      rating: primary?.rating ?? null,
      rank: primary?.rank ?? (player.rank?.chara === player.cardChara ? player.rank : null),
    },
    ...player.ratings
      .filter((r) => r !== primary && !r.image.endsWith("placeholder.svg"))
      .map(({ chara, image, rating, rank }) => ({ name: chara, image, rating, rank })),
  ];
  const number = (n: number) => n.toLocaleString(dict(lang).locale);

  return (
    <div className="wrap page">
      <PlayerSchema lang={lang} player={player} />
      <p className="back">
        <Link href={href(lang, "/pemain")}>{t.back}</Link>
      </p>
      <div className="profile">
        <div className="portrait">
          <Image
            src={player.image}
            alt={d.characterAlt(player.cardChara ?? d.unknown)}
            width={600}
            height={800}
            sizes="(max-width: 700px) 100vw, 400px"
            priority
          />
        </div>

        <div className="record">
          <h1>{player.name}</h1>
          <dl className="panels">
            <div className="panel panel-red">
              <dt>{t.topElo}</dt>
              <dd>
                {player.rating ? (
                  <>
                    <span className="big">{player.rating.value}</span>
                    <span>{t.with(player.rating.chara)}</span>
                  </>
                ) : (
                  <span>{d.noRating}</span>
                )}
              </dd>
            </div>
            <div className="panel">
              <dt>{t.topRank(season)}</dt>
              <dd>
                {player.rank ? (
                  <>
                    <span className="mid">{player.rank.name}</span>
                    <span>{t.with(player.rank.chara)}</span>
                  </>
                ) : (
                  <span>{d.noRank(season)}</span>
                )}
              </dd>
            </div>
          </dl>
          <p>
            {player.inGameName && (
              <>
                {t.inGame} <strong>{player.inGameName}</strong>.{" "}
              </>
            )}
            {player.latest && t.lastPlayed(ago(player.latest.at, lang), player.latest.chara)}
          </p>
          <ShareButton card={{
            lang, season, artwork, updated: updatedLabel(lang),
            url: new URL(href(lang, `/pemain/${player.slug}`), productionOrigin).href,
            name: player.name, slug: player.slug,
          }} />
          <DataNote lang={lang} />
        </div>
      </div>

      <section aria-labelledby="per-karakter" className="by-character">
        <h2 id="per-karakter">{t.byCharacter}</h2>
        {player.ratings.length ? (
          <table>
            <thead>
              <tr>
                <th scope="col">{t.colCharacter}</th>
                <th scope="col" className="num">
                  ELO
                </th>
                <th scope="col" className="num">
                  {t.colGames}
                </th>
                <th scope="col" className="num">
                  {t.colLast}
                </th>
              </tr>
            </thead>
            <tbody>
              {player.ratings.map((r) => (
                <tr key={r.chara}>
                  <th scope="row">
                    {r.chara}
                    {r.rank && <span>{r.rank.name}</span>}
                  </th>
                  <td className="num elo-cell">{r.rating}</td>
                  <td className="num">{number(r.games)}</td>
                  <td className="num">{ago(r.lastSeen, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>{t.noMatches}</p>
        )}
        <p className="data-note">{t.tableNote}</p>
      </section>
    </div>
  );
}
