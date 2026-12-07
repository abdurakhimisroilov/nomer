"use server";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getDict } from "@/lib/i18n";
import { rateLimit } from "@/lib/rate-limit";
import { getSettings, siteUrl } from "@/lib/settings";
import { districtName, getDeliveryConfig, orderTotal, regionalFeeFor, regionName, REGIONS, TASHKENT_DISTRICTS } from "@/lib/delivery";
import { formatNumber } from "@/lib/phone";
import { formatPrice } from "@/lib/format";
import { notifyTelegram } from "@/lib/telegram";
import type { FormState } from "./types";

const text = (max: number) => z.string().trim().max(max);
const base = z.object({
  listingId: z.string().cuid(),
  fullName: text(120).min(3),
  phone: text(32).refine((v) => v.replace(/\D/g, "").length >= 9),
  instructions: text(500),
});
const tashkentSchema = base.extend({
  method: z.literal("TASHKENT"),
  district: z.string().refine((v) => v in TASHKENT_DISTRICTS),
  address: text(300).min(5),
});
const regionalSchema = base.extend({
  method: z.literal("REGIONAL"),
  region: z.string().refine((v) => v in REGIONS),
  city: text(120).min(2),
  address: text(300).min(5),
  postalService: text(80),
});

export async function placeOrder(_: FormState, form: FormData): Promise<FormState> {
  const { t, lang } = await getDict();
  const listingId = String(form.get("listingId") ?? "");
  const user = await requireUser();
  const fields: Record<string, string> = {};
  for (const k of ["method", "fullName", "phone", "district", "address", "instructions", "region", "city", "postalService"])
    fields[k] = String(form.get(k) ?? "");
  if (!(await rateLimit("order", 10, 60 * 60_000))) return { error: t.auth.errRate, fields };

  const schema = fields.method === "REGIONAL" ? regionalSchema : tashkentSchema;
  const parsed = schema.safeParse({ ...fields, listingId });
  if (!parsed.success) return { error: t.checkout.errFields, fields };
  const d = parsed.data;

  const cfg = await getDeliveryConfig();
  if ((d.method === "TASHKENT" && !cfg.tashkentEnabled) || (d.method === "REGIONAL" && !cfg.regionalEnabled))
    return { error: t.checkout.errMethod, fields };
  if (d.method === "REGIONAL" && d.postalService && !cfg.postalServices.includes(d.postalService))
    return { error: t.checkout.errFields, fields };

  const listing = await db.listing.findFirst({ where: { id: d.listingId, published: true } });
  if (!listing || listing.status !== "AVAILABLE") return { error: t.checkout.errUnavailable, fields };
  if (listing.price === null) return { error: t.checkout.errPrice, fields };

  // Tashkent fee is fixed and confirmed; a regional fee is only an estimate until a manager confirms it.
  const fee = d.method === "TASHKENT" ? cfg.tashkentFee : regionalFeeFor(cfg, d.region);
  const feeConfirmed = d.method === "TASHKENT";

  const order = await db.$transaction(async (tx) => {
    // atomic reservation: only one buyer can take an available number
    const reserved = await tx.listing.updateMany({ where: { id: listing.id, status: "AVAILABLE" }, data: { status: "RESERVED" } });
    if (reserved.count === 0) return null;
    return tx.order.create({
      data: {
        listingId: listing.id,
        number: listing.number,
        numberPrice: listing.price!,
        userId: user.id,
        deliveryMethod: d.method,
        deliveryFee: fee,
        deliveryFeeConfirmed: feeConfirmed,
        fullName: d.fullName,
        phone: d.phone,
        district: d.method === "TASHKENT" ? d.district : d.city,
        region: d.method === "REGIONAL" ? d.region : null,
        address: d.address,
        postalService: d.method === "REGIONAL" ? d.postalService || cfg.postalServices[0] || null : null,
        instructions: d.instructions || null,
        events: { create: { kind: "created" } },
      },
    });
  });
  if (!order) return { error: t.checkout.errUnavailable, fields };

  const s = await getSettings();
  await notifyTelegram([
    `🛒 ${s.brandName} — новый заказ #${order.ref}`,
    ``,
    `Номер: ${formatNumber(order.number)} (ID #${listing.ref})`,
    `Цена номера: ${formatPrice(order.numberPrice, "ru")}`,
    `Доставка: ${d.method === "TASHKENT" ? "Ташкент" : "регион"} — ${fee !== null ? formatPrice(fee, "ru") : "цена уточняется"}${feeConfirmed ? "" : " (не подтверждена)"}`,
    `Итого сейчас: ${formatPrice(orderTotal(order), "ru")}`,
    ``,
    `Получатель: ${d.fullName}, ${d.phone}`,
    d.method === "TASHKENT"
      ? `Адрес: ${districtName(d.district, "ru")} р-н, ${d.address}`
      : `Адрес: ${regionName(d.region, "ru")}, ${d.city}, ${d.address} (${order.postalService ?? "почта"})`,
    ...(d.instructions ? [`Указания: ${d.instructions}`] : []),
    `Язык: ${lang}`,
    ``,
    `${siteUrl()}/admin/delivery/${order.id}`,
  ]);

  redirect(`/account/orders/${order.ref}?new=1`);
}

/** A customer may cancel only while the order still awaits confirmation. */
export async function cancelOwnOrder(form: FormData) {
  const user = await requireUser("/account/orders");
  const id = z.string().cuid().parse(form.get("id"));
  const order = await db.order.findFirst({ where: { id, userId: user.id } });
  if (!order || order.status !== "ACTIVE" || order.deliveryStatus !== "AWAITING_CONFIRMATION") return;
  await db.$transaction([
    db.order.update({ where: { id }, data: { status: "CANCELLED", cancelledAt: new Date(), events: { create: { kind: "cancelled", value: "customer" } } } }),
    ...(order.listingId ? [db.listing.updateMany({ where: { id: order.listingId, status: "RESERVED" }, data: { status: "AVAILABLE" } })] : []),
  ]);
  refresh();
}
