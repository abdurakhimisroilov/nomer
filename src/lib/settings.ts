import "server-only";
import { cache } from "react";
import { db } from "./db";

// Global, admin-editable settings. The brand name is intentionally a neutral
// placeholder until the owner sets a real one in Admin → Settings.
export const SETTING_DEFAULTS = {
  brandName: "[BRAND NAME]",
  taglineRu: "Твой номер. Твой стиль.",
  taglineUz: "Sening raqaming. Sening uslubing.",
  contactTelegram: "", // username without @
  contactPhone: "", // shown as a call link, e.g. +998 99 000 00 00
  contactWhatsApp: "", // digits for wa.me, e.g. 998990000000
  contactEmail: "",
  instagram: "", // username
  address: "",
};

export type SiteSettings = typeof SETTING_DEFAULTS;
export type SettingKey = keyof SiteSettings;
export const SETTING_KEYS = Object.keys(SETTING_DEFAULTS) as SettingKey[];

export const getSettings = cache(async (): Promise<SiteSettings> => {
  const rows = await db.setting.findMany();
  const out: SiteSettings = { ...SETTING_DEFAULTS };
  for (const r of rows) {
    if ((SETTING_KEYS as string[]).includes(r.key)) out[r.key as SettingKey] = r.value;
  }
  if (!out.brandName.trim()) out.brandName = SETTING_DEFAULTS.brandName;
  return out;
});

export function siteUrl(): string {
  return (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
