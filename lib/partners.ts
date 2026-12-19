// Mitra SGX dari data/partners.json, diisi lewat Strapi.
import data from "@/data/partners.json";
import type { Localized } from "./i18n";

export const partnerTypes = ["sponsor", "tempat", "media", "komunitas", "lainnya"] as const;
export type PartnerType = (typeof partnerTypes)[number];

export type Partner = {
  name: string;
  type: PartnerType;
  support?: Localized;
  events?: string;
  link?: string;
  logo?: { src: string; width: number; height: number };
  // Mitra hanya tampil setelah izin memajang nama dan logonya dicatat.
  approved?: boolean;
};

export const allPartners = data as unknown as Partner[];
export const partners = allPartners.filter((p) => p.approved);
