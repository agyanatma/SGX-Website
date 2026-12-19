import type { Metadata } from "next";
import { JoinChannels } from "@/components/channels";
import { Pending } from "@/components/pending";
import { PhotoGrid } from "@/components/photo-grid";
import { dict, pick } from "@/lib/i18n";
import type { Locale } from "@/lib/paths";
import { pageMeta } from "@/lib/site";
import { dateLabel, followed, hosted, isUpcoming, type Tournament, tournaments } from "@/lib/tournaments";

export function pageMetadata(lang: Locale): Metadata {
  const t = dict(lang).tournaments;
  const meta = pageMeta(lang, "/turnamen", { title: t.title, description: t.description, ogTitle: `${t.title} SGX` });
  const cover = tournaments[0]?.photos?.[0];
  if (!tournaments.length) return { ...meta, robots: { index: false } };
  if (!cover) return meta;
  const image = { url: cover.src, width: cover.width, height: cover.height, alt: pick(cover.alt, lang) };
  return { ...meta, openGraph: { ...meta.openGraph, images: [image] } };
}

function Event({ t, lang }: { t: Tournament; lang: Locale }) {
  const text = dict(lang).tournaments;
  return (
    <li className="event">
      <div className="event-body">
        <p className="event-date">
          <time dateTime={t.date}>{dateLabel(t, lang)}</time>
          {isUpcoming(t) && <span className="event-soon">{text.upcoming}</span>}
        </p>
        <h3>{t.name}</h3>
        {t.location && <p>{pick(t.location, lang)}</p>}
        {t.partners && t.partners.length > 0 && <p>{text.with(t.partners.join(", "))}</p>}
        {t.about && <p>{pick(t.about, lang)}</p>}
        {t.results && t.results.length > 0 && (
          <ol className="event-results" aria-label={text.results(t.name)}>
            {[...t.results]
              .sort((a, b) => a.place - b.place)
              .map((r) => (
                <li key={r.place + r.name}>
                  <span>{text.place(r.place)}</span> {r.name}
                </li>
              ))}
          </ol>
        )}
        {t.link && (
          <a className="button button-line button-small" href={t.link} target="_blank" rel="noopener noreferrer">
            {text.details}
          </a>
        )}
      </div>
      {t.photos && t.photos.length > 0 && (
        <PhotoGrid photos={t.photos.map((p) => ({ ...p, alt: pick(p.alt, lang) }))} title={t.name} lang={lang} />
      )}
    </li>
  );
}

function Group({ id, title, list, lang }: { id: string; title: string; list: Tournament[]; lang: Locale }) {
  if (!list.length) return null;
  return (
    <section aria-labelledby={id} className="events">
      <h2 id={id}>{title}</h2>
      <ul>
        {list.map((t) => (
          <Event key={t.date + t.name} t={t} lang={lang} />
        ))}
      </ul>
    </section>
  );
}

export default function Tournaments({ lang }: { lang: Locale }) {
  const t = dict(lang).tournaments;
  return (
    <div className="wrap page">
      <h1>{t.title}</h1>
      {tournaments.length === 0 ? (
        <div className="empty">
          <p>{t.empty}</p>
          <JoinChannels lang={lang} />
        </div>
      ) : (
        <>
          <p className="page-lead">{t.lead}</p>
          <Group id="turnamen-sgx" title={t.hosted} list={hosted} lang={lang} />
          <Group id="diikuti" title={t.followed} list={followed} lang={lang} />
          {process.env.NODE_ENV === "development" && followed.length === 0 && (
            <section className="events">
              <h2>{t.followed}</h2>
              <Pending label="DATA TURNAMEN YANG DIIKUTI" />
            </section>
          )}
        </>
      )}
    </div>
  );
}
