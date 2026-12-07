import "server-only";
import { db } from "./db";
import type { Lang } from "./dictionary";

// ── Reference data ────────────────────────────────────────────────────────

export const TASHKENT_DISTRICTS: Record<string, { ru: string; uz: string }> = {
  bektemir: { ru: "Бектемирский", uz: "Bektemir" },
  chilonzor: { ru: "Чиланзарский", uz: "Chilonzor" },
  mirobod: { ru: "Мирабадский", uz: "Mirobod" },
  mirzo_ulugbek: { ru: "Мирзо-Улугбекский", uz: "Mirzo Ulug‘bek" },
  olmazor: { ru: "Алмазарский", uz: "Olmazor" },
  sergeli: { ru: "Сергелийский", uz: "Sergeli" },
  shayxontohur: { ru: "Шайхантахурский", uz: "Shayxontohur" },
  uchtepa: { ru: "Учтепинский", uz: "Uchtepa" },
  yakkasaroy: { ru: "Яккасарайский", uz: "Yakkasaroy" },
  yashnobod: { ru: "Яшнабадский", uz: "Yashnobod" },
  yunusobod: { ru: "Юнусабадский", uz: "Yunusobod" },
  yangihayot: { ru: "Янгихаётский", uz: "Yangihayot" },
};

export const REGIONS: Record<string, { ru: string; uz: string }> = {
  tashkent_region: { ru: "Ташкентская область", uz: "Toshkent viloyati" },
  andijan: { ru: "Андижанская область", uz: "Andijon viloyati" },
  bukhara: { ru: "Бухарская область", uz: "Buxoro viloyati" },
  fergana: { ru: "Ферганская область", uz: "Farg‘ona viloyati" },
  jizzakh: { ru: "Джизакская область", uz: "Jizzax viloyati" },
  kashkadarya: { ru: "Кашкадарьинская область", uz: "Qashqadaryo viloyati" },
  khorezm: { ru: "Хорезмская область", uz: "Xorazm viloyati" },
  namangan: { ru: "Наманганская область", uz: "Namangan viloyati" },
  navoi: { ru: "Навоийская область", uz: "Navoiy viloyati" },
  samarkand: { ru: "Самаркандская область", uz: "Samarqand viloyati" },
  surkhandarya: { ru: "Сурхандарьинская область", uz: "Surxondaryo viloyati" },
  syrdarya: { ru: "Сырдарьинская область", uz: "Sirdaryo viloyati" },
  karakalpakstan: { ru: "Республика Каракалпакстан", uz: "Qoraqalpog‘iston Respublikasi" },
};

export const regionName = (key: string | null | undefined, lang: Lang) => (key && REGIONS[key] ? REGIONS[key][lang] : key ?? "");
export const districtName = (key: string | null | undefined, lang: Lang) =>
  key && TASHKENT_DISTRICTS[key] ? TASHKENT_DISTRICTS[key][lang] : key ?? "";

export const DELIVERY_STATUSES = [
  "AWAITING_CONFIRMATION",
  "PREPARING",
  "READY",
  "COURIER_ASSIGNED",
  "IN_TRANSIT",
  "SENT_BY_POST",
  "DELIVERED",
  "ISSUE",
] as const;
export const OWNERSHIP_STATUSES = ["PENDING", "IN_PROGRESS", "VERIFIED", "FAILED"] as const;

// ── Admin-editable configuration (stored in the Setting table) ─────────────

export type DeliveryConfig = {
  tashkentEnabled: boolean;
  tashkentFee: bigint;
  regionalEnabled: boolean;
  /** default regional fee; null = "Цена уточняется менеджером" */
  regionalDefaultFee: bigint | null;
  /** per-region overrides; a missing key falls back to the default */
  regionalFees: Record<string, bigint | null>;
  postalServices: string[];
  instructionsRu: string;
  instructionsUz: string;
};

export const DELIVERY_KEYS = [
  "delivery.tashkentEnabled",
  "delivery.tashkentFee",
  "delivery.regionalEnabled",
  "delivery.regionalDefaultFee",
  "delivery.regionalFees",
  "delivery.postalServices",
  "delivery.instructionsRu",
  "delivery.instructionsUz",
] as const;

const DEFAULTS: Record<(typeof DELIVERY_KEYS)[number], string> = {
  "delivery.tashkentEnabled": "1",
  "delivery.tashkentFee": "20000",
  "delivery.regionalEnabled": "1",
  "delivery.regionalDefaultFee": "",
  "delivery.regionalFees": "{}",
  "delivery.postalServices": "O‘zbekiston pochtasi (Uzpost)\nEMS Uzbekistan",
  "delivery.instructionsRu":
    "Курьер привезёт SIM-карту по указанному адресу. Перед получением проверьте номер на SIM-карте. Переоформление номера на ваш паспорт выполняется отдельно, в офисе оператора.",
  "delivery.instructionsUz":
    "Kuryer SIM-kartani ko‘rsatilgan manzilga olib keladi. Qabul qilishdan oldin SIM-kartadagi raqamni tekshiring. Raqamni pasportingizga qayta rasmiylashtirish alohida, operator ofisida amalga oshiriladi.",
};

const toFee = (v: string | null | undefined): bigint | null => {
  const d = (v ?? "").replace(/\D/g, "");
  return d && d.length <= 12 ? BigInt(d) : null;
};

export async function getDeliveryConfig(): Promise<DeliveryConfig> {
  const rows = await db.setting.findMany({ where: { key: { in: [...DELIVERY_KEYS] } } });
  const v = { ...DEFAULTS };
  for (const r of rows) v[r.key as keyof typeof DEFAULTS] = r.value;
  let fees: Record<string, string> = {};
  try {
    fees = JSON.parse(v["delivery.regionalFees"]);
  } catch {}
  const regionalFees: Record<string, bigint | null> = {};
  for (const [k, val] of Object.entries(fees)) if (REGIONS[k] && String(val).trim()) regionalFees[k] = toFee(String(val));
  return {
    tashkentEnabled: v["delivery.tashkentEnabled"] === "1",
    tashkentFee: toFee(v["delivery.tashkentFee"]) ?? 0n,
    regionalEnabled: v["delivery.regionalEnabled"] === "1",
    regionalDefaultFee: toFee(v["delivery.regionalDefaultFee"]),
    regionalFees,
    postalServices: v["delivery.postalServices"].split("\n").map((s) => s.trim()).filter(Boolean),
    instructionsRu: v["delivery.instructionsRu"],
    instructionsUz: v["delivery.instructionsUz"],
  };
}

/** The regional fee estimate for a region (null = to be confirmed by a manager). */
export function regionalFeeFor(cfg: DeliveryConfig, region: string): bigint | null {
  return region in cfg.regionalFees ? cfg.regionalFees[region] : cfg.regionalDefaultFee;
}

/** Number price + confirmed delivery fee. An unconfirmed fee is never included. */
export function orderTotal(o: { numberPrice: bigint; deliveryFee: bigint | null; deliveryFeeConfirmed: boolean }): bigint {
  return o.numberPrice + (o.deliveryFeeConfirmed && o.deliveryFee !== null ? o.deliveryFee : 0n);
}
