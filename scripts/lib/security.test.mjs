import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { once } from "node:events";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import sharp from "sharp";

// Gunakan salinan sementara agar formulir tidak menyentuh data pengurus.
test("kelola membatasi unggahan dan hanya menerbitkan logo berizin", { timeout: 60000 }, async (t) => {
  const cwd = mkdtempSync(path.join(tmpdir(), "sgx-kelola-"));

  for (const file of ["app/kelola/api", "lib", "next.config.ts", "tsconfig.json", "package.json"]) {
    cpSync(file, path.join(cwd, file), { recursive: true });
  }
  symlinkSync(path.resolve("node_modules"), path.join(cwd, "node_modules"), "junction");
  mkdirSync(path.join(cwd, "data"));
  for (const name of ["partners", "tournaments"]) writeFileSync(path.join(cwd, "data", name + ".json"), "[]");
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--webpack", "--hostname", "127.0.0.1", "--port", "0"], {
    cwd, env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", NO_COLOR: "1" }, stdio: ["ignore", "pipe", "inherit"],
  });
  t.after(async () => {
    if (server.exitCode === null && server.signalCode === null) {
      const stopped = once(server, "close");
      server.kill();
      await stopped;
    }
    rmSync(cwd, { recursive: true, force: true });
  });
  const origin = await new Promise((resolve, reject) => {
    server.on("exit", () => reject(new Error("Server berhenti")));
    server.stdout.on("data", (data) => {
      const url = data.toString().match(/http:\/\/127\.0\.0\.1:\d+/);
      if (url) resolve(url[0]);
    });
  });
  const send = async (body, source = origin) => {
    const response = await fetch(origin + "/kelola/api", { method: "POST", headers: { origin: source }, body });
    return response.status;
  };
  const form = new FormData();
  form.set("action", "savePartner");
  form.set("name", "Contoh");
  assert.equal(await send(form, "https://example.org"), 403);
  form.set("logo", new Blob(["bukan gambar"], { type: "image/png" }), "logo.png");
  assert.equal(await send(form), 400);
  const image = await sharp({ create: { width: 8, height: 8, channels: 3, background: "red" } }).png().toBuffer();
  form.set("logo", new Blob([image]), "logo.png");
  assert.equal(await send(form), 200);
  const [partner] = JSON.parse(readFileSync(path.join(cwd, "data/partners.json"), "utf8"));
  const file = path.join(cwd, "public", partner.logo.src);
  const draft = path.join(cwd, ".private", partner.logo.src);
  const check = () => spawnSync(process.execPath, [path.resolve("scripts/check_partner_logos.mjs")], { cwd }).status;
  assert.ok(existsSync(draft) && !existsSync(file));
  form.delete("logo");
  form.set("key", partner.name);
  form.set("approved", "on");
  assert.equal(await send(form), 200);
  assert.ok(!existsSync(draft) && existsSync(file));
  assert.equal(check(), 0);
  form.delete("approved");
  assert.equal(await send(form), 200);
  assert.ok(existsSync(draft) && !existsSync(file));
  cpSync(draft, file);
  assert.equal(check(), 1);

  const photos = new FormData();
  photos.set("action", "saveTournament");
  photos.set("name", "Contoh");
  photos.set("date", "2026-12-01");
  for (let i = 0; i < 11; i++) photos.append("newPhotos", new Blob([image]), "foto.png");
  assert.equal(await send(photos), 400);
  photos.set("newPhotos", new Blob([image]), "foto.png");
  assert.equal(await send(photos), 200);
  photos.set("newPhotos", new Blob([new Uint8Array(32 * 1024 * 1024)]), "besar.png");
  assert.equal(await send(photos), 413);
});
