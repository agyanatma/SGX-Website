import qr from "qrcode-generator";
import type { Player } from "@/lib/players";
import type { Locale } from "@/lib/paths";

export type Card = Pick<Player, "name" | "slug"> & {
  artwork: {
    name: string;
    image: string;
    rating: number | null;
    rank: Player["ratings"][number]["rank"];
  }[];
  updated: string;
  season: number;
  url: string;
  lang: Locale;
};
export const formats = ["Kartu", "Story"] as const;
export type Format = (typeof formats)[number];
type Context = CanvasRenderingContext2D;

function finish(id?: number) {
  if (id === undefined) return "#aeb9c8";
  return (
    (
      [
        [5, "#e1e8f4"],
        [8, "#34e1aa"],
        [11, "#ffda43"],
        [14, "#ff9349"],
        [17, "#ff4264"],
        [20, "#ce86ff"],
        [24, "#529aff"],
        [26, "#ffbc50"],
        [28, "#ff4566"],
      ] as const
    ).find(([end]) => id <= end)?.[1] ?? "#99f6ff"
  );
}

function surface(w = 1500, h = 2100) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d");
  if (!c) throw Error("Canvas");
  c.scale(w / 500, h / 700);
  return c;
}
function gradient(c: Context, colors: string[], x = 500, y = 700) {
  const g = c.createLinearGradient(0, 0, x, y);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}
async function picture(src?: string | null) {
  if (!src || src.endsWith("placeholder.svg")) return null;
  const image = new Image();
  image.src = src;
  try {
    await image.decode();
    return image;
  } catch {
    return null;
  }
}
function code(c: Context, url: string, x: number, y: number, size: number) {
  const q = qr(0, "M");
  q.addData(url);
  q.make();
  const n = q.getModuleCount();
  const unit = Math.floor(size / (n + 8));
  c.fillStyle = "white";
  c.fillRect(x, y, size, size);
  x += Math.floor((size - n * unit) / 2);
  y += Math.floor((size - n * unit) / 2);
  c.fillStyle = "#00041f";
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) if (q.isDark(i, j)) c.fillRect(x + j * unit, y + i * unit, unit, unit);
}

function png(canvas: HTMLCanvasElement, name: string) {
  return new Promise<File>((resolve, reject) =>
    canvas.toBlob((blob) =>
      blob ? resolve(new File([blob], name, { type: "image/png" })) : reject(Error("PNG")),
    ),
  );
}

export async function render(card: Card, character: Card["artwork"][number], format: Format, signal: AbortSignal) {
  const { name, url, season } = card;
  const { image, rating, rank } = character;
  const en = card.lang === "en";
  const host = new URL(url).hostname;
  const style = getComputedStyle(document.body);
  const display = style.getPropertyValue("--display"),
    sans = style.getPropertyValue("--sans");
  const [portrait, logo, emblem] = await Promise.all([
    picture(image),
    picture("/sgx-logo.webp"),
    picture(rank?.emblem),
    document.fonts.ready,
  ]);
  signal.throwIfAborted();
  const accent = finish(rank?.id);
  const foil =
    (rank?.id ?? 0) >= 29
      ? [accent, "#faacff", "#ffe6a0", "#9cffe6", "#aabaff", accent]
      : [accent, "#ffffff", accent];
  const title = name.toUpperCase();
  const scan = en ? "SCAN FOR PROFILE" : "Pindai untuk profil";
  const base = "SGX-" + name.replace(/[^\p{L}\p{N}_-]+/gu, "-") + "-Season" + season;
  function label(
    c: Context,
    value: string,
    x: number,
    y: number,
    size: number,
    width: number,
    heading = false,
    color = "#ffffff",
    align: CanvasTextAlign = "left",
  ) {
    c.font = heading ? "700 " + size + "px " + display : "600 " + size + "px " + sans;
    c.textAlign = align;
    c.fillStyle = color;
    c.fillText(value, x, y, width);
  }
  function brand(c: Context, x: number, y: number, w: number) {
    if (logo) c.drawImage(logo, x, y, w, (w * logo.height) / logo.width);
    else label(c, "SGX", x, y + w * 0.8, w, w, true);
  }
  function backdrop(c: Context) {
    c.fillStyle = gradient(c, ["#030823", "#19284d", "#04071e"]);
    c.fillRect(0, 0, 500, 700);
    c.fillStyle = gradient(c, foil);
    c.save();
    c.transform(1, 0, -0.45, 1, 0, 0);
    c.globalAlpha = 0.18;
    c.fillRect(325, 0, 200, 700);
    for (let i = 0; i < 850; i += 9) {
      c.globalAlpha = i % 45 === 0 ? 0.22 : 0.065;
      c.fillRect(i, 0, 2, 700);
    }
    c.restore();
  }
  function frame(c: Context) {
    c.fillStyle = gradient(c, [
      "#ffffff00",
      "#ffffff00",
      "#ffffff19",
      "#ffffff00",
      "#ffffff00",
      "#ffffff0c",
      "#ffffff00",
    ]);
    c.fillRect(0, 0, 500, 700);
    c.strokeStyle = gradient(c, foil);
    c.lineWidth = 8;
    c.strokeRect(4, 4, 492, 692);
    c.lineWidth = 1;
    c.strokeRect(14, 14, 472, 672);
    c.fillStyle = c.strokeStyle;
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.moveTo(412 + i * 15, 14);
      c.lineTo(422 + i * 15, 14);
      c.lineTo(413 + i * 15, 32);
      c.lineTo(403 + i * 15, 32);
      c.fill();
    }
  }
  // Draw one layer at a time in 500 × 700 design units. Only the smaller
  // preview copies move. The composite always stays at print resolution.
  const front = surface(),
    scratch = surface();
  const layers: HTMLCanvasElement[] = [];
  function layer(depth: number, draw: (c: Context) => void) {
    scratch.clearRect(0, 0, 500, 700);
    scratch.save();
    draw(scratch);
    scratch.restore();
    front.drawImage(scratch.canvas, 0, 0, 500, 700);
    if (format === "Kartu") {
      const preview = surface(800, 1120);
      preview.drawImage(scratch.canvas, 0, 0, 500, 700);
      preview.canvas.style.setProperty("--depth", String(depth));
      layers.push(preview.canvas);
      return preview.canvas;
    }
  }
  layer(0, backdrop);
  layer(-0.6, (c) => {
    c.save();
    c.globalAlpha = 0.32;
    c.translate(107, 405);
    c.rotate(-Math.PI / 2);
    label(c, title, 0, 0, 121, 356, true, accent);
    c.restore();
  });
  const portraitLayer = layer(1, (c) => {
    if (portrait) {
      const w = Math.min(550, (640 * portrait.width) / portrait.height);
      c.drawImage(portrait, (500 - w) / 2, 21, w, (w * portrait.height) / portrait.width);
    } else brand(c, 120, 85, 260);
    c.fillStyle = gradient(
      c,
      ["#04072100", "#04072100", "#04072100", "#04072100", "#040721aa", "#040721fc", "#040721", "#040721"],
      0,
      700,
    );
    c.fillRect(0, 0, 500, 700);
  });
  if (portraitLayer) portraitLayer.dataset.art = image;
  layer(1.35, (c) => {
    brand(c, 31, 30, 72);
    c.fillStyle = "#060b28ec";
    c.fillRect(345, 46, 140, 37);
    label(c, "SEASON " + season, 468, 73, 25, 110, true, accent, "right");
    label(c, title, 34, 494, 92, 429, true);
    c.fillStyle = "#e31527";
    c.fillRect(37, 510, 65, 5);
    c.fillStyle = "#ffffff55";
    c.fillRect(102, 511, 361, 1);
    c.fillRect(37, 634, 426, 1);
    label(c, "ELO", 37, 545, 15, 110, false, accent);
    label(c, String(rating ?? "—"), 35, 610, 70, 127, true);
    label(c, en ? "CHARACTER" : "KARAKTER", 237, 545, 15, 138, false, accent, "center");
    label(c, character.name.toUpperCase(), 237, 603, 42, 136, true, "white", "center");
    label(c, "RANK", 462, 545, 15, 120, false, accent, "right");
    if (!emblem) {
      const fallback = rank?.name ?? (en ? "Unranked" : "Belum Ranked");
      label(c, fallback.toUpperCase(), 462, 599, 26, 140, true, "white", "right");
    }
    const footer = "#ced7e9";
    label(c, en ? "SGX Member Card" : "Kartu Member SGX", 37, 667, 16, 210, false, footer);
    const dateWidth = 196;
    label(c, card.updated, 462, 667, 16, dateWidth, false, footer, "right");

    // Keep the history icon next to the localized date as its width changes.
    c.save();
    c.translate(462 - Math.min(dateWidth, c.measureText(card.updated).width) - 17, 661);
    c.strokeStyle = footer;
    c.lineWidth = 1.8;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.beginPath();
    c.arc(0, 0, 8, Math.PI * 0.82, -Math.PI, true);
    c.lineTo(-8, -5);
    c.moveTo(-8, 0);
    c.lineTo(-3.5, 0);
    c.moveTo(0, -4);
    c.lineTo(0, 0);
    c.lineTo(3, 2);
    c.stroke();
    c.restore();
  });
  layer(1.65, (c) => {
    if (emblem) c.drawImage(emblem, 315, 550, 148, 74);
  });
  layer(0, frame);
  scratch.canvas.width = 0;
  let backCanvas: HTMLCanvasElement | null = null;
  let backFile: File | null = null;
  if (format === "Kartu") {
    const back = surface();
    backCanvas = back.canvas;
    backdrop(back);
    brand(back, 160, 67, 180);
    label(back, "SGX ESPORT SEMARANG", 250, 311, 34, 390, true, "white", "center");
    back.save();
    back.resetTransform();
    code(back, url, 444, 1014, 612);
    back.restore();
    label(back, title, 250, 592, 44, 400, true, "white", "center");
    label(back, scan, 250, 621, 19, 390, false, "white", "center");
    label(back, "SEASON " + season, 250, 661, 21, 320, true, accent, "center");
    frame(back);
    backFile = await png(back.canvas, base + "-Back.png");
  }
  let output = front.canvas;
  if (format === "Story") {
    const post = surface(1080, 1920);
    backdrop(post);
    post.resetTransform();
    const width = 880;
    const height = width * 1.4;
    const left = (post.canvas.width - width) / 2;
    const right = left + width;
    const qrSize = 246;
    const gap = 40;
    const top = Math.round((post.canvas.height - height - gap - qrSize) / 2);
    post.drawImage(front.canvas, left, top, width, height);
    const y = top + height + gap;
    const textWidth = width - qrSize - gap;
    code(post, url, left, y, qrSize);
    label(post, scan, right, y + 114, 86, textWidth, true, "white", "right");
    label(post, host, right, y + 193, 62, textWidth, false, accent, "right");
    output = post.canvas;
  }
  signal.throwIfAborted();
  const file = await png(output, base + (format === "Kartu" ? "" : "-" + format) + ".png");
  if (format !== "Kartu") layers.push(output);
  front.canvas.width = 0;
  return { layers, portraitLayer, back: backCanvas, file, backFile };
}
