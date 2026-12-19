import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function config(phase: string): NextConfig {
  // Berkas *.dev.tsx dan *.dev.ts (halaman isi data di /kelola) hanya dikenali saat `npm run dev`,
  // jadi tidak pernah ikut ter-build ke situs publik. Lihat docs/adr/0001-isi-data-lewat-localhost.md.
  const dev = phase === PHASE_DEVELOPMENT_SERVER;
  return {
    output: dev ? undefined : "export",
    images: { unoptimized: true },
    experimental: { globalNotFound: true },
    pageExtensions: [...(dev ? ["dev.tsx", "dev.ts"] : []), "tsx", "ts", "jsx", "js"],
    // Build tidak memeriksa tipe rute sisa server pengembangan, yang masih memuat /kelola.
    typescript: { tsconfigPath: dev ? "tsconfig.json" : "tsconfig.build.json" },
  };
}
