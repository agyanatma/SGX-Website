import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Join } from "@/components/channels";
import { ContactLinks } from "@/components/contact-links";
import { Nav } from "@/components/nav";
import contacts from "@/data/contacts.json";
import { fontClasses } from "@/lib/fonts";
import { dict } from "@/lib/i18n";
import { href, type Locale } from "@/lib/paths";
import { navRoutes, siteName, siteUrl } from "@/lib/site";
import "../globals.css";

export function layoutMetadata(lang: Locale): Metadata {
  const t = dict(lang);
  return {
    robots: { googleBot: { "max-image-preview": "large" } },
    metadataBase: new URL(siteUrl),
    title: { default: t.site.title, template: `%s | ${siteName}` },
    description: t.site.description,
    openGraph: { siteName, locale: t.ogLocale, type: "website" },
  };
}

export const viewport: Viewport = { themeColor: "#ffffff" };

export function SiteLayout({ children, lang }: { children: ReactNode; lang: Locale }) {
  const t = dict(lang);
  const items = navRoutes.map(({ route, key }) => ({ route, label: t.nav[key] }));

  return (
    <html lang={lang} className={fontClasses}>
      <head>
        <link rel="describedby" href="/llms.txt" />
      </head>
      <body>
        <a className="skip" href="#isi">
          {t.site.skip}
        </a>
        <header className="site-header">
          <div className="header wrap">
            <Link href={href(lang, "/")} className="logo">
              <Image src="/sgx-logo.webp" alt={t.site.logoAlt} width={480} height={537} priority />
            </Link>
            <Nav items={items} lang={lang} />
            <Join className="button button-navy button-small" lang={lang} />
          </div>
        </header>
        <main id="isi">{children}</main>
        <footer className="footer" id="kontak">
          <div className="wrap">
            <h2>{t.site.contactTitle}</h2>
            <ContactLinks className="contacts" lang={lang} />
            <p>{contacts.address}</p>
            <p className="fine">
              {t.site.fineBefore} <a href="https://wank.wavu.wiki">Wavu Wank</a>
              {t.site.fineAfter} <a href="/sitemap.xml">{t.site.sitemap}</a>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
