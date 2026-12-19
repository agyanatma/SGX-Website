import { createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { origin } from "./strapi.mjs";

const maxBytes = 32 * 1024 * 1024;

async function download(url) {
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error("HTTP " + response.status);
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > maxBytes) throw new Error("Image exceeds 32 MiB");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export function mediaWriter(root, base, storage) {
  const allowed = new Set([base, ...(storage ? [origin(storage)] : [])]);

  async function load(media, label, svg = false) {
    const url = new URL(media.url, base);
    if (!allowed.has(url.origin) || url.username || url.password) throw new Error("Untrusted media origin for " + label);
    try {
      const image = sharp(await download(url), { limitInputPixels: 40000000 });
      const { format } = await image.metadata();
      if (!["png", "webp", "jpeg"].includes(format) && !(svg && format === "svg")) {
        throw new Error("Unsupported image");
      }
      return image.rotate();
    } catch (error) {
      throw new Error("Media " + label + " (" + url.pathname + "): " + error.message);
    }
  }

  async function artwork(media, path) {
    const fallback = path.endsWith(".svg");
    const image = await load(media, path, fallback);
    if (fallback) {
      const png = await image.resize(600, 800, { fit: "contain" }).png().toBuffer();
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800"><image width="600" height="800" href="data:image/png;base64,${png.toString("base64")}"/></svg>`;
      await writeFile(join(root, path), svg);
    } else {
      await image.toFile(join(root, path));
    }
  }

  async function photo(media, folder, size, label) {
    const image = await load(media, label);
    const { data, info } = await image.resize(size, size, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 85 }).toBuffer({ resolveWithObject: true });
    const hash = createHash("sha256").update(data).digest("hex").slice(0, 24);
    const src = "/" + folder + "/sgx-" + hash + ".webp";
    await writeFile(join(root, "public", src), data);
    return { src, width: info.width, height: info.height };
  }
  return { artwork, photo };
}
