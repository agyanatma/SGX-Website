// Satu baris per pemain, dengan rank dan ELO karakter utamanya.
import Image from "next/image";
import Link from "next/link";
import { dict } from "@/lib/i18n";
import { href, type Locale } from "@/lib/paths";
import type { PlayerCardData } from "@/lib/players";

export function PlayerRow({
  player,
  lang,
  season,
  priority = false,
  place,
}: {
  player: PlayerCardData;
  lang: Locale;
  season: number;
  priority?: boolean;
  place?: number;
}) {
  const t = dict(lang).data;
  return (
    <Link href={href(lang, `/pemain/${player.slug}`)} className="player">
      <span className="place">{place ?? "–"}</span>
      <span className="face">
        <Image
          src={player.image}
          alt={t.characterAlt(player.cardChara ?? t.unknown)}
          width={600}
          height={800}
          sizes="64px"
          priority={priority}
        />
      </span>
      <span className="who">
        <span className="name">{player.name}</span>
        <span className="rank">{player.rank ? `${player.rank.name}, ${player.rank.chara}` : t.noRank(season)}</span>
      </span>
      <span className="score">
        {player.rating ? (
          <>
            <span className="elo">{player.rating.value}</span>
            <span className="meta">ELO, {player.rating.chara}</span>
          </>
        ) : (
          <span className="meta">{t.noRating}</span>
        )}
      </span>
    </Link>
  );
}
