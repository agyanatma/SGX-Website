// Gambar pratinjau saat tautan dibagikan, dibuat saat build.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { dict } from "./i18n";
import type { Locale } from "./paths";
import { cards, players, season } from "./players";

const size = { width: 1200, height: 630 };

const NAVY = "#000834";

// Pembuat gambar pratinjau tidak membaca WebP, jadi diubah ke PNG.
async function png(publicPath: string, height: number) {
  const image = await sharp(path.join(process.cwd(), "public", publicPath)).resize({ height }).png().toBuffer();
  const { width = height } = await sharp(image).metadata();
  return { src: `data:image/png;base64,${image.toString("base64")}`, width, height };
}

async function preview({
  title,
  lines,
  image,
  banner,
}: {
  title: string;
  lines: string[];
  image?: string;
  banner?: string;
}) {
  const [logo, art, wide, sign, text] = await Promise.all([
    png("sgx-logo.webp", 130),
    image && !image.endsWith(".svg") ? png(image, 630) : null,
    banner ? png(banner, 260) : null,
    readFile(path.join(process.cwd(), "node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff")),
    readFile(path.join(process.cwd(), "node_modules/@fontsource/inter/files/inter-latin-500-normal.woff")),
  ]);

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: NAVY, color: "#fcfcfc" }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: 48, justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignSelf: "flex-start", background: "#fcfcfc", padding: 8 }}>
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img {...logo} />
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
          {wide && <img {...wide} style={{ alignSelf: "center" }} />}
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontFamily: "Barlow Condensed", fontSize: 92, lineHeight: 1, textTransform: "uppercase" }}>
              {title}
            </div>
            {lines.map((line) => (
              <div key={line} style={{ display: "flex", marginTop: 14, fontFamily: "Inter", fontSize: 32, color: "#b9bfd6" }}>
                {line}
              </div>
            ))}
          </div>
        </div>
        {art && (
          <div style={{ display: "flex", borderLeft: "2px solid #d40404" }}>
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img {...art} />
          </div>
        )}
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Barlow Condensed", data: sign, weight: 700 },
        { name: "Inter", data: text, weight: 500 },
      ],
    },
  );
}

export function sitePreview(lang: Locale) {
  return preview({
    title: "Welcome to SGX",
    banner: "naga.webp",
    lines: [dict(lang).home.description(cards.length)],
  });
}

export function playerPreview(lang: Locale, slug: string) {
  const player = players.find((entry) => entry.slug === slug);
  if (!player) return new Response(null, { status: 404 });

  const t = dict(lang).data;
  return preview({
    title: player.name,
    image: player.image,
    lines: [
      player.rating ? `ELO ${player.rating.value}, ${player.rating.chara}` : t.noRating,
      player.rank ? `${player.rank.name}, ${player.rank.chara}` : t.noRank(season),
    ],
  });
}
