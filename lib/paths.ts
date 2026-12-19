// Bahasa situs dan alamat halaman.
// Rute Indonesia langsung di root, sedangkan rute Inggris memakai nama Inggris di bawah /en.

export const locales = ["id", "en"] as const;
export type Locale = (typeof locales)[number];

// Segmen rute Indonesia -> segmen rute Inggris.
export const englishSegments: Record<string, string> = {
  pemain: "players",
  turnamen: "tournaments",
  tentang: "about",
  kontak: "contact",
};

export const routeSegments: Record<string, string> = Object.fromEntries(
  Object.entries(englishSegments).map(([route, english]) => [english, route]),
);

// href("en", "/pemain/dori") -> "/en/players/dori"; href("id", "/pemain/dori") -> "/pemain/dori"
export function href(lang: Locale, route: string) {
  if (lang === "id") return route;
  const [path, hash] = route.split("#");
  const parts = path.split("/").filter(Boolean);
  if (parts[0]) parts[0] = englishSegments[parts[0]] ?? parts[0];
  return `/${["en", ...parts].join("/")}${hash ? `#${hash}` : ""}`;
}
