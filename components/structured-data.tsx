import contacts from "@/data/contacts.json";
import { dict } from "@/lib/i18n";
import { locales, type Locale } from "@/lib/paths";
import type { Player } from "@/lib/players";
import { pageUrls, siteName, siteUrl } from "@/lib/site";

const organizationId = `${siteUrl}/#organization`;

function JsonLd({ graph }: { graph: object[] }) {
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json.replace(/</g, "\\u003c") }} />;
}

export function HomeSchema({ lang }: { lang: Locale }) {
  const url = pageUrls("/").id;
  const organization = {
    "@type": "Organization",
    "@id": organizationId,
    name: siteName,
    url,
    logo: `${siteUrl}/sgx-logo.webp`,
    description: dict(lang).site.description,
    address: contacts.address || undefined,
    email: contacts.email || undefined,
    sameAs: [contacts.instagram, contacts.youtube, contacts.tiktok].filter(Boolean),
  };
  const website = {
    "@type": "WebSite",
    "@id": `${url}#website`,
    name: siteName,
    url,
    inLanguage: locales,
    publisher: { "@id": organizationId },
  };
  return <JsonLd graph={[website, organization]} />;
}

export function PlayerSchema({ lang, player }: { lang: Locale; player: Pick<Player, "name" | "slug"> }) {
  const t = dict(lang);
  const urls = pageUrls(`/pemain/${player.slug}`);
  const profile = {
    "@type": "ProfilePage",
    url: urls[lang],
    inLanguage: lang,
    mainEntity: {
      "@type": "Person",
      "@id": `${urls.id}#player`,
      name: player.name,
      memberOf: { "@type": "Organization", "@id": organizationId, name: siteName },
    },
  };
  const breadcrumbs = {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: t.nav.home, item: pageUrls("/")[lang] },
      { "@type": "ListItem", position: 2, name: t.catalog.heading, item: pageUrls("/pemain")[lang] },
      { "@type": "ListItem", position: 3, name: player.name },
    ],
  };
  return <JsonLd graph={[profile, breadcrumbs]} />;
}
