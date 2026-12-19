import { dict } from "@/lib/i18n";
import type { Locale } from "@/lib/paths";
import { season, snapshotDate, updatedLabel } from "@/lib/players";

export function DataNote({ lang }: { lang: Locale }) {
  const t = dict(lang).data;
  return (
    <p className="data-note">
      {t.updated(season)} <time dateTime={snapshotDate}>{updatedLabel(lang)}</time> {t.source}{" "}
      <a href="https://wank.wavu.wiki">Wavu Wank</a>. {t.explanation}
    </p>
  );
}
