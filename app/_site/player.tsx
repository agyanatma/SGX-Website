import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DataNote } from "@/components/data-note";
import { ShareButton } from "@/components/share";
import { dict } from "@/lib/i18n";
import { href, type Locale } from "@/lib/paths";
import { ago, players, season, type Player } from "@/lib/players";
import { pageMeta } from "@/lib/site";

export type PlayerPageProps = { params: Promise<{ slug: string }> };

const find = (slug: string) => players.find((p) => p.slug === slug);

function summary(player: Player, lang: Locale) {
  const t = dict(lang).data;
  const rating = player.rating ? `ELO ${player.rating.value} (${player.rating.chara})` : t.noRating;
  const rank = player.rank ? `${player.rank.name} (${player.rank.chara})` : t.noRank(season);
  return `${rating}. ${rank}.`;
}

export async function playerMetadata(lang: Locale, { params }: PlayerPageProps): Promise<Metadata> {
  const player = find((await params).slug);
  if (!player) return {};
  return pageMeta(lang, `/pemain/${player.slug}`, {
    title: player.name,
    description: dict(lang).player.description(summary(player, lang)),
    ogTitle: `${player.name} | SGX`,
    imagePath: `/pemain/opengraph/${player.slug}.png`,
  });
}

export default async function PlayerPage({ lang, params }: PlayerPageProps & { lang: Locale }) {
  const player = find((await params).slug);
  if (!player) notFound();
  const t = dict(lang).player;
  const d = dict(lang).data;
  const number = (n: number) => n.toLocaleString(dict(lang).locale);

  return (
    <div className="wrap page">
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
          <ShareButton title={`${player.name} | SGX Esport Semarang`} lang={lang} />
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
                    {r.rankName && <span>{r.rankName}</span>}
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
