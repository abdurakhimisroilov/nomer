import type { Lang } from "./dictionary";

/** 4700000n → "4 700 000" (narrow no-break spaces). */
export function formatAmount(value: bigint | number): string {
  return BigInt(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

export function formatPrice(value: bigint | number | null, lang: Lang): string | null {
  if (value === null || value === undefined) return null;
  return `${formatAmount(value)} ${lang === "uz" ? "so‘m" : "сум"}`;
}

export function formatDate(d: Date, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === "uz" ? "uz-Latn-UZ" : "ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Tashkent",
  }).format(d);
}

export function formatDateTime(d: Date): string {
  return new Intl.DateTimeFormat("ru-RU", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Asia/Tashkent",
  }).format(d);
}
