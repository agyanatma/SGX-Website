import { sync } from "./lib/sync.mjs";

try {
  await sync(process.cwd(), process.env);
  console.log("Konten Strapi siap.");
} catch (error) {
  console.error("Sinkronisasi Strapi gagal:", error.message);
  process.exitCode = 1;
}
