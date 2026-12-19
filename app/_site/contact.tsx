import type { Metadata } from "next";
import { ContactLinks, mapLink } from "@/components/contact-links";
import contacts from "@/data/contacts.json";
import { dict } from "@/lib/i18n";
import type { Locale } from "@/lib/paths";
import { pageMeta } from "@/lib/site";

export function pageMetadata(lang: Locale): Metadata {
  const t = dict(lang).contact;
  return pageMeta(lang, "/kontak", { title: t.title, description: t.description, ogTitle: `${t.title} SGX` });
}

export default function Contact({ lang }: { lang: Locale }) {
  const t = dict(lang).contact;
  return (
    <div className="wrap page">
      <h1>{t.heading}</h1>
      <p className="page-lead">{t.lead}</p>
      <ContactLinks className="contact-cards" lang={lang} notes />
      <section aria-labelledby="alamat" className="address">
        <h2 id="alamat">{t.address}</h2>
        <p>{contacts.address}</p>
        <a className="button button-line button-small" href={mapLink} target="_blank" rel="noopener noreferrer">
          {t.map}
        </a>
      </section>
    </div>
  );
}
