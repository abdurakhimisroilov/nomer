"use server";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { DELIVERY_KEYS, DELIVERY_STATUSES, OWNERSHIP_STATUSES, REGIONS } from "@/lib/delivery";
import type { FormState } from "./types";

const cuid = z.string().cuid();
const str = (f: FormData, k: string, max = 500) => String(f.get(k) ?? "").trim().slice(0, max);

function parseFee(v: string): bigint | null | "invalid" {
  const d = v.replace(/[\s ,.]/g, "");
  if (!d) return null;
  if (!/^\d{1,12}$/.test(d)) return "invalid";
  return BigInt(d);
}

/** Main order form: delivery status, fee, tracking, courier, comments, ownership. */
export async function updateOrder(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = cuid.parse(form.get("id"));
  const order = await db.order.findUnique({ where: { id } });
  if (!order) return { error: "Заказ не найден." };
  if (order.status !== "ACTIVE") return { error: "Заказ уже закрыт — изменения недоступны." };

  const deliveryStatus = z.enum(DELIVERY_STATUSES).safeParse(form.get("deliveryStatus"));
  const ownershipStatus = z.enum(OWNERSHIP_STATUSES).safeParse(form.get("ownershipStatus"));
  if (!deliveryStatus.success || !ownershipStatus.success) return { error: "Неверный статус." };
  const fee = parseFee(str(form, "deliveryFee", 20));
  if (fee === "invalid") return { error: "Стоимость доставки — только цифры (сум)." };
  const feeConfirmed = form.get("deliveryFeeConfirmed") === "on";
  if (feeConfirmed && fee === null) return { error: "Нельзя подтвердить доставку без указанной стоимости." };

  const data = {
    deliveryStatus: deliveryStatus.data,
    ownershipStatus: ownershipStatus.data,
    deliveryFee: fee,
    deliveryFeeConfirmed: feeConfirmed,
    trackingNumber: str(form, "trackingNumber", 80) || null,
    postalService: str(form, "postalService", 80) || order.postalService,
    courierName: str(form, "courierName", 80) || null,
    courierPhone: str(form, "courierPhone", 32) || null,
    customerComment: str(form, "customerComment", 1000) || null,
    internalNote: str(form, "internalNote", 2000) || null,
    ownershipNote: str(form, "ownershipNote", 1000) || null,
    deliveredAt: deliveryStatus.data === "DELIVERED" ? order.deliveredAt ?? new Date() : null,
  };

  const events: { kind: string; value?: string }[] = [];
  if (data.deliveryStatus !== order.deliveryStatus) events.push({ kind: "delivery", value: data.deliveryStatus });
  if (data.ownershipStatus !== order.ownershipStatus) events.push({ kind: "ownership", value: data.ownershipStatus });
  if (data.deliveryFeeConfirmed && (!order.deliveryFeeConfirmed || data.deliveryFee !== order.deliveryFee))
    events.push({ kind: "fee", value: String(data.deliveryFee) });
  if (data.trackingNumber && data.trackingNumber !== order.trackingNumber) events.push({ kind: "tracking", value: data.trackingNumber });
  if (data.courierName && data.courierName !== order.courierName) events.push({ kind: "courier", value: data.courierName });

  await db.order.update({ where: { id }, data: { ...data, events: { create: events } } });
  refresh();
  return { ok: true, message: "Заказ обновлён." };
}

/** Quick action: confirm successful delivery. */
export async function markDelivered(form: FormData) {
  await requireAdmin();
  const id = cuid.parse(form.get("id"));
  const order = await db.order.findUnique({ where: { id } });
  if (!order || order.status !== "ACTIVE" || order.deliveryStatus === "DELIVERED") return;
  await db.order.update({
    where: { id },
    data: { deliveryStatus: "DELIVERED", deliveredAt: new Date(), events: { create: { kind: "delivery", value: "DELIVERED" } } },
  });
  refresh();
}

/**
 * Completing a purchase requires BOTH a delivered SIM and an administrator-verified
 * ownership transfer. Delivery alone never completes an order.
 */
export async function completeOrder(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = cuid.parse(form.get("id"));
  const order = await db.order.findUnique({ where: { id } });
  if (!order || order.status !== "ACTIVE") return { error: "Заказ не активен." };
  if (order.deliveryStatus !== "DELIVERED") return { error: "Сначала подтвердите доставку." };
  if (order.ownershipStatus !== "VERIFIED") return { error: "Сначала подтвердите переоформление номера на покупателя." };
  if (order.deliveryFee !== null && !order.deliveryFeeConfirmed)
    return { error: "Стоимость доставки не подтверждена: подтвердите её или очистите поле." };
  await db.$transaction([
    db.order.update({ where: { id }, data: { status: "COMPLETED", completedAt: new Date(), events: { create: { kind: "completed" } } } }),
    ...(order.listingId ? [db.listing.update({ where: { id: order.listingId }, data: { status: "SOLD" } })] : []),
  ]);
  refresh();
  return { ok: true, message: "Заказ завершён, номер отмечен как проданный." };
}

export async function cancelOrder(form: FormData) {
  await requireAdmin();
  const id = cuid.parse(form.get("id"));
  const order = await db.order.findUnique({ where: { id } });
  if (!order || order.status !== "ACTIVE") return;
  await db.$transaction([
    db.order.update({ where: { id }, data: { status: "CANCELLED", cancelledAt: new Date(), events: { create: { kind: "cancelled", value: "admin" } } } }),
    // release the number unless another active order holds it
    ...(order.listingId
      ? [db.listing.updateMany({ where: { id: order.listingId, status: "RESERVED", orders: { none: { status: "ACTIVE", id: { not: id } } } }, data: { status: "AVAILABLE" } })]
      : []),
  ]);
  refresh();
}

/** Delivery configuration (Admin → Доставка → Настройки). */
export async function saveDeliveryConfig(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const tashkentFee = parseFee(str(form, "tashkentFee", 20));
  if (tashkentFee === "invalid" || tashkentFee === null) return { error: "Укажите стоимость доставки по Ташкенту (цифрами)." };
  const def = parseFee(str(form, "regionalDefaultFee", 20));
  if (def === "invalid") return { error: "Базовая стоимость доставки в регионы — только цифры или пусто." };
  const fees: Record<string, string> = {};
  for (const key of Object.keys(REGIONS)) {
    const v = parseFee(str(form, `fee_${key}`, 20));
    if (v === "invalid") return { error: `Неверная цена для региона: ${REGIONS[key].ru}` };
    if (v !== null) fees[key] = v.toString();
  }
  const postal = str(form, "postalServices", 1000)
    .split("\n")
    .map((s) => s.trim().slice(0, 80))
    .filter(Boolean)
    .slice(0, 10)
    .join("\n");

  const values: Record<(typeof DELIVERY_KEYS)[number], string> = {
    "delivery.tashkentEnabled": form.get("tashkentEnabled") === "on" ? "1" : "0",
    "delivery.tashkentFee": tashkentFee.toString(),
    "delivery.regionalEnabled": form.get("regionalEnabled") === "on" ? "1" : "0",
    "delivery.regionalDefaultFee": def === null ? "" : def.toString(),
    "delivery.regionalFees": JSON.stringify(fees),
    "delivery.postalServices": postal,
    "delivery.instructionsRu": str(form, "instructionsRu", 2000),
    "delivery.instructionsUz": str(form, "instructionsUz", 2000),
  };
  await db.$transaction(
    Object.entries(values).map(([key, value]) => db.setting.upsert({ where: { key }, update: { value }, create: { key, value } })),
  );
  refresh();
  return { ok: true, message: "Настройки доставки сохранены." };
}
