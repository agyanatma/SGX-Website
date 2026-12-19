import type { Metadata } from "next";
import Link from "next/link";
import { Join } from "@/components/channels";
import { mapLink } from "@/components/contact-links";
import contacts from "@/data/contacts.json";
import team from "@/data/team.json";
import { dict, pick, type Localized } from "@/lib/i18n";
import { href } from "@/lib/paths";
import { cards } from "@/lib/players";
import { profile } from "@/lib/profile";
import type { Locale } from "@/lib/paths";
import { pageMeta } from "@/lib/site";

export function pageMetadata(lang: Locale): Metadata {
  const t = dict(lang).about;
  return pageMeta(lang, "/tentang", { title: t.title, description: t.description, ogTitle: t.heading });
}

export default function About({ lang }: { lang: Locale }) {
  const t = dict(lang).about;
  const f = dict(lang).home.facts;
  return (
    <div className="wrap page">
      <h1>{t.heading}</h1>
      <p className="page-lead">
        {t.leadBefore(cards.length)} <Link href={href(lang, "/pemain")}>{t.leadLink}</Link>
        {t.leadAfter}
      </p>

      <dl className="facts">
        <div>
          <dt>{t.game}</dt>
          <dd>Tekken 8</dd>
        </div>
        <div>
          <dt>{t.city}</dt>
          <dd>{t.cityValue}</dd>
        </div>
        {profile.founded && (
          <div>
            <dt>{f.founded}</dt>
            <dd>{profile.founded}</dd>
          </div>
        )}
        {profile.activities && (
          <div>
            <dt>{f.activities}</dt>
            <dd>{pick(profile.activities, lang)}</dd>
          </div>
        )}
        {profile.base && (
          <div>
            <dt>{f.base}</dt>
            <dd>{pick(profile.base, lang)}</dd>
          </div>
        )}
        <div>
          <dt>{t.address}</dt>
          <dd>
            {contacts.address}{" "}
            <a href={mapLink} target="_blank" rel="noopener noreferrer">
              {t.map}
            </a>
          </dd>
        </div>
      </dl>

      <section aria-labelledby="pengurus" className="block team">
        <h2 id="pengurus">{t.team}</h2>
        <ul>
          {(team as { name: string; role: Localized }[]).map((m) => (
            <li key={m.name}>
              <span className="team-role">{pick(m.role, lang)}</span>
              <span className="team-name">{m.name}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="gabung" className="block">
        <h2 id="gabung">{t.joinTitle}</h2>
        <p className="section-lead">{t.joinText}</p>
        <div className="team-join">
          <Join className="button button-red" lang={lang} />
        </div>
      </section>
    </div>
  );
}
