import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function config(phase: string): NextConfig {
  const dev = phase === PHASE_DEVELOPMENT_SERVER;
  return {
    output: dev ? undefined : "export",
    images: { unoptimized: true },
    experimental: { globalNotFound: true },
    pageExtensions: [...(dev ? ["dev.tsx", "dev.ts"] : []), "tsx", "ts", "jsx", "js"],
    typescript: { tsconfigPath: dev ? "tsconfig.json" : "tsconfig.build.json" },
  };
}
