export const productionOrigin = "https://sgxesports.web.id";

/** @param {string | undefined} value */
export function siteOrigin(value, production = false) {
  const url = new URL(value || productionOrigin);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.username || url.password || url.pathname !== "/" || url.search || url.hash ||
      (url.origin !== productionOrigin && (production || !local || !["http:", "https:"].includes(url.protocol)))) {
    throw new Error(`NEXT_PUBLIC_SITE_URL harus ${productionOrigin} atau alamat localhost untuk pratinjau lokal.`);
  }
  return url.origin;
}
