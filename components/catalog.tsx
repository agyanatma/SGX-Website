"use client";

import { type CSSProperties, useState } from "react";
import { dict } from "@/lib/i18n";
import type { Locale } from "@/lib/paths";
import type { PlayerCardData } from "@/lib/players";
import { PlayerRow } from "./player-row";

// Nama dalam game bisa berisi karakter tak terlihat, jadi dibersihkan sebelum dicari.
const clean = (text: string) =>
  text.normalize("NFKC").replace(/\p{Cf}/gu, "").toLowerCase().trim();

const unique = (values: string[]) => [...new Set(values)];

export function Catalog({ players, lang, season }: { players: PlayerCardData[]; lang: Locale; season: number }) {
  const t = dict(lang).catalog;
  const [query, setQuery] = useState("");
  const [chara, setChara] = useState("");
  const [rank, setRank] = useState("");

  const charas = unique(
    players.flatMap((p) => [p.rating?.chara, p.rank?.chara].filter((c): c is string => Boolean(c))),
  ).sort((a, b) => a.localeCompare(b));
  const rankOptions = unique(
    [...players]
      .sort((a, b) => (b.rank?.id ?? -1) - (a.rank?.id ?? -1))
      .flatMap((p) => (p.rank ? [p.rank.name] : [])),
  );

  const needle = clean(query);
  const shown = players.filter(
    (p) =>
      (!needle || clean(`${p.name} ${p.inGameName ?? ""}`).includes(needle)) &&
      (!chara || p.rating?.chara === chara || p.rank?.chara === chara) &&
      (!rank || p.rank?.name === rank),
  );
  const rowsPerColumn = Math.ceil(shown.length / 2);
  const filtered = Boolean(query || chara || rank);
  const reset = () => {
    setQuery("");
    setChara("");
    setRank("");
  };

  return (
    <>
      <form className="filters" role="search" onSubmit={(e) => e.preventDefault()}>
        <label className="field field-wide">
          <span>{t.search}</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
        </label>
        <label className="field">
          <span>{t.character}</span>
          <select value={chara} onChange={(e) => setChara(e.target.value)}>
            <option value="">{t.allCharacters}</option>
            {charas.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{t.rank}</span>
          <select value={rank} onChange={(e) => setRank(e.target.value)}>
            <option value="">{t.allRanks}</option>
            {rankOptions.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
      </form>

      <p className="result-count" aria-live="polite">
        {filtered ? t.filtered(shown.length, players.length) : t.all(players.length)}
        {filtered && (
          <button type="button" className="link-button" onClick={reset}>
            {t.clear}
          </button>
        )}
      </p>

      {shown.length ? (
        <ul className="roster" style={{ "--roster-rows": rowsPerColumn } as CSSProperties}>
          {shown.map((p, i) => (
            <li key={p.slug} className={i === rowsPerColumn ? "second-column" : undefined}>
              <PlayerRow
                player={p}
                lang={lang}
                season={season}
                priority={i < 3}
                place={p.rating ? players.indexOf(p) + 1 : undefined}
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty">
          <p>{t.empty}</p>
          <button type="button" className="button button-red" onClick={reset}>
            {t.clear}
          </button>
        </div>
      )}
    </>
  );
}
