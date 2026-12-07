"use server";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { hashPassword, requireUser, verifyPassword } from "@/lib/auth";
import { getDict } from "@/lib/i18n";
import { rateLimit } from "@/lib/rate-limit";
import { detectPatterns, normalizeNumber, operatorFor, suggestCategory } from "@/lib/phone";
import type { FormState } from "./types";

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().max(32),
  telegram: z
    .string()
    .trim()
    .max(40)
    .transform((s) => s.replace(/^@/, "").replace(/^https?:\/\/t\.me\//, ""))
    .refine((s) => s === "" || /^[A-Za-z0-9_]{4,32}$/.test(s)),
});

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { t } = await getDict();
  const parsed = profileSchema.safeParse({
    name: form.get("name") ?? "",
    phone: form.get("phone") ?? "",
    telegram: form.get("telegram") ?? "",
  });
  if (!parsed.success) return { error: t.common.required };
  await db.user.update({
    where: { id: user.id },
    data: { name: parsed.data.name, phone: parsed.data.phone || null, telegram: parsed.data.telegram || null },
  });
  refresh();
  return { ok: true, message: t.account.saved };
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { t } = await getDict();
  if (!(await rateLimit("pw", 10, 15 * 60_000))) return { error: t.auth.errRate };
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  if (next.length < 8 || next.length > 200) return { error: t.auth.passwordHint };
  const row = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  if (!(await verifyPassword(current, row.passwordHash))) return { error: t.account.errPassword };
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(next) } });
  return { ok: true, message: t.account.saved };
}

const listingSchema = z.object({
  number: z.string(),
  price: z.string().trim().max(20),
  description: z.string().trim().max(1000),
});

/** A user submits their own number; it waits for admin moderation (published=false). */
export async function submitListing(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/account/listings/new");
  const { t, lang } = await getDict();
  if (!(await rateLimit("submit", 20, 60 * 60_000))) return { error: t.auth.errRate };
  const raw = {
    number: String(form.get("number") ?? ""),
    price: String(form.get("price") ?? ""),
    description: String(form.get("description") ?? ""),
  };
  const parsed = listingSchema.safeParse(raw);
  if (!parsed.success) return { error: t.common.required, fields: raw };
  const number = normalizeNumber(parsed.data.number);
  if (!number) return { error: t.account.errNumber, fields: raw };
  const priceDigits = parsed.data.price.replace(/\D/g, "");
  if (priceDigits.length > 15) return { error: t.common.required, fields: raw };

  if (await db.listing.findUnique({ where: { number } })) return { error: t.account.errDuplicate, fields: raw };
  const category = await db.category.findFirst({ where: { slug: suggestCategory(number) } }) ?? (await db.category.findFirst({ orderBy: { sortOrder: "asc" } }));
  if (!category) return { error: t.common.error, fields: raw };

  await db.listing.create({
    data: {
      number,
      prefix: number.slice(0, 2),
      operator: operatorFor(number),
      price: priceDigits ? BigInt(priceDigits) : null,
      patterns: detectPatterns(number),
      categoryId: category.id,
      sellerId: user.id,
      published: false,
      ...(lang === "uz" ? { descriptionUz: parsed.data.description || null } : { descriptionRu: parsed.data.description || null }),
    },
  });
  redirect("/account/listings?sent=1");
}

export async function deleteOwnListing(form: FormData) {
  const user = await requireUser();
  const id = z.string().cuid().parse(form.get("id"));
  await db.listing.deleteMany({ where: { id, sellerId: user.id } });
  refresh();
}
