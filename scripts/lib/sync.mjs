import { mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { cms } from "./strapi.mjs";
import { branding, content } from "./content.mjs";
import { mediaWriter } from "./media.mjs";

const folders = ["public/characters", "public/ranks", "public/mitra", "public/turnamen"];
const artwork = Object.values(branding).filter((path) => !folders.includes(dirname(path)));

async function json(path, value) {
  await writeFile(path, JSON.stringify(value, (_, v) => v ?? undefined, 2) + "\n");
}

export async function sync(root, env) {
  const api = cms(env, "STRAPI_API_TOKEN");
  const stage = await mkdtemp(join(root, ".strapi-"));
  const undo = [];
  let cleanup = true;
  try {
    for (const dir of ["data", "assets", ...folders]) await mkdir(join(stage, dir), { recursive: true });
    const { data, index } = await content(api, mediaWriter(stage, api.base, env.STRAPI_MEDIA_ORIGIN));
    await json(join(stage, "public/characters/index.json"), index);
    const files = [...folders, ...artwork];
    for (const [key, value] of Object.entries(data)) {
      const path = "data/" + key + ".json";
      await json(join(stage, path), value);
      files.push(path);
    }
    for (const file of files) {
      const target = join(root, file);
      await mkdir(dirname(target), { recursive: true });
      const backup = join(stage, "previous", file);
      await mkdir(dirname(backup), { recursive: true });
      try {
        await rename(target, backup);
        undo.push(() => rename(backup, target));
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
      await rename(join(stage, file), target);
      undo.push(() => rename(target, join(stage, file)));
    }
  } catch (error) {
    cleanup = false;
    for (const rollback of undo.reverse()) await rollback();
    cleanup = true;
    throw error;
  } finally {
    if (cleanup) await rm(stage, { recursive: true, force: true });
  }
}
