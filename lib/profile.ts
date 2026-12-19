// Fakta "Apa itu SGX" dari data/profile.json, diisi lewat Strapi. Yang kosong tidak ditampilkan.
import data from "@/data/profile.json";
import type { Localized } from "./i18n";

export type Profile = {
  founded?: string;
  activities?: Localized;
  base?: Localized;
  highlight?: Localized;
};

export const profile = data as Profile;
