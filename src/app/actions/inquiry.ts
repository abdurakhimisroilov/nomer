"use server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { getDict } from "@/lib/i18n";
import { getSettings, siteUrl } from "@/lib/settings";
import { formatNumber } from "@/lib/phone";
import { formatPrice } from "@/lib/format";
import { notifyTelegram } from "@/lib/telegram";
import type { FormState } from "./types";

const schema = z.object({
  listingId: z.string().cuid(),
  name: z.string().trim().min(2).max(80),
  contact: z.string().trim().min(3).max(100),
  message: z.string().trim().max(1000).optional(),
});

export async function createInquiry(_: FormState, form: FormData): Promise<FormState> {
  const { t, lang } = await getDict();
  const raw = {
    name: String(form.get("name") ?? ""),
    contact: String(form.get("contact") ?? ""),
    message: String(form.get("message") ?? ""),
  };
  // honeypot field — real users never fill it
  if (form.get("website")) return { ok: true, message: t.contact.sent };
  if (!(await rateLimit("inquiry", 8, 60 * 60_000))) return { error: t.auth.errRate, fields: raw };

  const parsed = schema.safeParse({ ...raw, listingId: form.get("listingId") });
  if (!parsed.success) return { error: t.common.required, fields: raw };

  const listing = await db.listing.findFirst({
    where: { id: parsed.data.listingId, published: true },
    include: { seller: true },
  });
  if (!listing) return { error: t.common.notFound, fields: raw };

  const user = await getCurrentUser();
  const inquiry = await db.inquiry.create({
    data: {
      listingId: listing.id,
      number: listing.number,
      userId: user?.id,
      name: parsed.data.name,
      contact: parsed.data.contact,
      message: parsed.data.message || null,
    },
  });

  const settings = await getSettings();
  const sent = await notifyTelegram([
    `📩 ${settings.brandName} — новая заявка`,
    ``,
    `Номер: ${formatNumber(listing.number)}`,
    `ID объявления: #${listing.ref}`,
    `Цена: ${formatPrice(listing.price, "ru") ?? "по запросу"}`,
    listing.seller ? `Продавец: ${listing.seller.name} (${listing.seller.phone ?? listing.seller.email})` : `Продавец: площадка`,
    ``,
    `Имя: ${parsed.data.name}`,
    `Контакт: ${parsed.data.contact}`,
    ...(parsed.data.message ? [`Сообщение: ${parsed.data.message}`] : []),
    `Язык: ${lang}`,
    ``,
    `${siteUrl()}/numbers/${listing.number}`,
  ]);
  if (sent) await db.inquiry.update({ where: { id: inquiry.id }, data: { telegramSent: true } });

  return { ok: true, message: t.contact.sent };
}
