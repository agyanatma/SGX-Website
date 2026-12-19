import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Collab, CollabChannels, Join, JoinChannels } from "@/components/channels";
import { HomeSchema } from "@/components/structured-data";
import { DataNote } from "@/components/data-note";
import { HeroParallax } from "@/components/hero-parallax";
import { Pending } from "@/components/pending";
import { PlayerCarousel } from "@/components/player-carousel";
import contacts from "@/data/contacts.json";
import { dict, pick } from "@/lib/i18n";
import { allPartners, partners } from "@/lib/partners";
import { href, type Locale } from "@/lib/paths";
import { cards, season } from "@/lib/players";
import { profile } from "@/lib/profile";
import { pageMeta } from "@/lib/site";
import { dateLabel, hosted, isUpcoming, type Tournament, tournaments } from "@/lib/tournaments";

// Bagian yang datanya kosong hanya tampil (sebagai placeholder) saat pengembangan.
const dev = process.env.NODE_ENV === "development";

// Turnamen SGX: yang akan datang paling dekat lebih dulu, lalu yang sudah lewat dari terbaru.
const events = [...hosted.filter(isUpcoming).reverse(), ...hosted.filter((t) => !isUpcoming(t))];
const [featured, ...others] = events;
// Foto bersama di pembuka. Kalau foto ini dihapus dari data, pakai sampul turnamen terakhir yang punya foto.
const HERO_SRC = "/turnamen/ko-arena-2026/1.webp";
const heroEvent =
  hosted.find((t) => t.photos?.some((p) => p.src === HERO_SRC)) ??
  events.find((t) => !isUpcoming(t) && t.photos?.length);
const heroPhoto = heroEvent?.photos?.find((p) => p.src === HERO_SRC) ?? heroEvent?.photos?.[0];
// Foto sampul sudah dipakai di pembuka, jadi sorotan turnamen memakai foto sesudahnya.
const featuredPhotos = (() => {
  const photos = featured?.photos ?? [];
  const rest = photos.filter((p) => p !== heroPhoto);
  return (rest.length ? rest : photos).slice(0, 3);
})();

export function pageMetadata(lang: Locale): Metadata {
  return pageMeta(lang, "/", { description: dict(lang).site.description, ogTitle: dict(lang).site.title });
}

function EventMeta({ t, lang }: { t: Tournament; lang: Locale }) {
  return (
    <span className="event-date">
      <time dateTime={t.date}>{dateLabel(t, lang)}</time>
      {isUpcoming(t) && <span className="event-soon">{dict(lang).home.upcoming}</span>}
    </span>
  );
}

export default function Home({ lang }: { lang: Locale }) {
  const t = dict(lang).home;
  const words = dict(lang).tournaments;
  const f = t.facts;

  const facts: { label: string; value: string | undefined }[] = [
    { label: f.founded, value: profile.founded },
    { label: f.activities, value: profile.activities && pick(profile.activities, lang) },
    { label: f.base, value: profile.base && pick(profile.base, lang) },
  ];

  return (
    <>
      <HomeSchema lang={lang} />
      <HeroParallax
        title={t.welcome}
        tagline={t.tagline}
        scrollLabel={t.scroll}
        photo={
          heroEvent && heroPhoto
            ? {
                src: heroPhoto.src,
                alt: pick(heroPhoto.alt, lang),
                width: heroPhoto.width,
                height: heroPhoto.height,
                caption: `${heroEvent.name}, ${dateLabel(heroEvent, lang)}`,
              }
            : undefined
        }
      >
        <Join className="button button-red button-big" lang={lang} />
        <Collab className="button button-line button-big" lang={lang} />
        <Link className="button button-line button-big" href={href(lang, "/pemain")}>
          {t.seePlayers}
        </Link>
      </HeroParallax>

      <section className="about-home" aria-labelledby="apa-itu">
        <div className="wrap about-grid reveal">
          <div>
            <h2 id="apa-itu" className="slash">
              {t.whatTitle}
            </h2>
            <p className="about-lead">{t.whatLead}</p>
            <p className="about-text">{t.whatText}</p>
            {profile.highlight ? (
              <p className="about-highlight">{pick(profile.highlight, lang)}</p>
            ) : (
              dev && <Pending label="KEBANGGAAN SGX" />
            )}
            <Link className="button button-line" href={href(lang, "/tentang")}>
              {t.whatMore}
            </Link>
          </div>
          <dl className="fact-list">
            <div>
              <dt>{f.game}</dt>
              <dd>Tekken 8</dd>
            </div>
            <div>
              <dt>{f.city}</dt>
              <dd>{f.cityValue}</dd>
            </div>
            <div>
              <dt>{f.address}</dt>
              <dd>{contacts.address}</dd>
            </div>
            {facts.map(({ label, value }) =>
              value || dev ? (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value ?? <span className="pending-word">[BELUM DIISI]</span>}</dd>
                </div>
              ) : null,
            )}
            <div>
              <dt>{f.players}</dt>
              <dd>
                <Link href={href(lang, "/pemain")}>{f.playersValue(cards.length)}</Link>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {(featured || dev) && (
        <section className="events-home" aria-labelledby="turnamen-sgx">
          <div className="wrap reveal">
            <div className="section-head">
              <div>
                <h2 id="turnamen-sgx" className="slash">
                  {t.eventsTitle}
                </h2>
                <p>{t.eventsLead}</p>
              </div>
              {tournaments.length > 0 && (
                <Link className="button button-line button-small" href={href(lang, "/turnamen")}>
                  {t.allTournaments}
                </Link>
              )}
            </div>

            {featured ? (
              <article className="feature">
                {featuredPhotos.length > 0 && (
                  <ul className="feature-photos" data-count={featuredPhotos.length}>
                    {featuredPhotos.map((photo, i) => (
                      <li key={photo.src}>
                        <Image
                          src={photo.src}
                          alt={pick(photo.alt, lang)}
                          width={photo.width}
                          height={photo.height}
                          sizes={i === 0 ? "(min-width: 56rem) 44rem, 100vw" : "(min-width: 56rem) 22rem, 50vw"}
                        />
                      </li>
                    ))}
                  </ul>
                )}
                <div className="feature-text">
                  <EventMeta t={featured} lang={lang} />
                  <h3>{featured.name}</h3>
                  {featured.location && <p>{pick(featured.location, lang)}</p>}
                  {featured.partners && featured.partners.length > 0 && <p>{words.with(featured.partners.join(", "))}</p>}
                  {featured.about && <p>{pick(featured.about, lang)}</p>}
                  {featured.results && featured.results.length > 0 && (
                    <ol className="event-results" aria-label={words.results(featured.name)}>
                      {[...featured.results]
                        .sort((a, b) => a.place - b.place)
                        .slice(0, 3)
                        .map((r) => (
                          <li key={r.place + r.name}>
                            <span>{words.place(r.place)}</span> {r.name}
                          </li>
                        ))}
                    </ol>
                  )}
                </div>
              </article>
            ) : (
              <Pending label="DATA TURNAMEN SGX" />
            )}

            {others.length > 0 && (
              <ul className="event-rows">
                {others.slice(0, 3).map((event) => {
                  const thumb = event.photos?.[0];
                  return (
                    <li key={event.date + event.name}>
                      <Link href={href(lang, "/turnamen")}>
                        {thumb ? (
                          <Image src={thumb.src} alt="" width={thumb.width} height={thumb.height} sizes="12rem" />
                        ) : (
                          <span className="event-nophoto" />
                        )}
                        <span className="event-row-text">
                          <span className="event-row-name">{event.name}</span>
                          <EventMeta t={event} lang={lang} />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      )}

      {(partners.length > 0 || dev) && (
        <section className="partners" aria-labelledby="mitra">
          <div className="wrap reveal">
            <div className="section-head">
              <div>
                <h2 id="mitra" className="slash">
                  {t.partnersTitle}
                </h2>
                <p>{t.partnersLead}</p>
              </div>
              <Collab className="button button-red button-small" lang={lang} />
            </div>
            {partners.length > 0 ? (
              <ul className="partner-list">
                {partners.map((partner) => {
                  const body = (
                    <>
                      <span className="partner-mark">
                        {partner.logo ? (
                          <Image
                            src={partner.logo.src}
                            alt=""
                            width={partner.logo.width}
                            height={partner.logo.height}
                            sizes="12rem"
                          />
                        ) : (
                          <span aria-hidden="true">{partner.name}</span>
                        )}
                      </span>
                      <span className="partner-name">{partner.name}</span>
                      <span className="partner-note">
                        {[
                          t.partnerTypes[partner.type] ?? t.partnerTypes.lainnya,
                          partner.support && pick(partner.support, lang),
                          partner.events,
                        ]
                          .filter(Boolean)
                          .join(". ")}
                      </span>
                    </>
                  );
                  return (
                    <li key={partner.name}>
                      {partner.link ? (
                        <a href={partner.link} target="_blank" rel="noopener noreferrer">
                          {body}
                        </a>
                      ) : (
                        <div>{body}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <>
                <ul className="partner-list" aria-hidden="true">
                  {[1, 2, 3, 4].map((n) => (
                    <li key={n}>
                      <div className="partner-empty">[LOGO MITRA]</div>
                    </li>
                  ))}
                </ul>
                <Pending
                  label="DATA SPONSOR DAN MITRA"
                  detail={allPartners.length ? `${allPartners.length} mitra belum dicentang "boleh dipajang".` : undefined}
                />
              </>
            )}
          </div>
        </section>
      )}

      <section className="showcase" aria-labelledby="teratas">
        <h2 id="teratas" lang="en">
          Meet Our Players
        </h2>
        <p className="showcase-mark" aria-hidden="true">
          SG<span>X</span>
        </p>
        <PlayerCarousel players={cards} lang={lang} season={season} />
        <div className="showcase-foot wrap">
          <Link className="button button-line" href={href(lang, "/pemain")}>
            {t.allPlayers(cards.length)}
          </Link>
          <DataNote lang={lang} />
        </div>
      </section>

      <div className="closing wrap reveal">
        <section className="closing-join" aria-labelledby="ikut">
          <h2 id="ikut">{t.inviteTitle}</h2>
          <p>{t.inviteText}</p>
          <JoinChannels lang={lang} />
        </section>
        <section className="closing-collab" aria-labelledby="kerja-sama">
          <h2 id="kerja-sama">{t.collabTitle}</h2>
          <p>{dict(lang).collab.text}</p>
          <CollabChannels lang={lang} />
        </section>
      </div>
    </>
  );
}
