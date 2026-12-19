import Link from "next/link";
import { dict } from "@/lib/i18n";
import { href, type Locale } from "@/lib/paths";

export function NotFoundContent({ lang }: { lang: Locale }) {
  const t = dict(lang).notFound;
  return (
    <div className="wrap page">
      <h1>{t.title}</h1>
      <p>{t.text}</p>
      <p>
        <Link className="button button-red" href={href(lang, "/pemain")}>
          {t.action}
        </Link>
      </p>
    </div>
  );
}
