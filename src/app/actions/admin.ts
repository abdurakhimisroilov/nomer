"use server";
// Every action here starts with requireAdmin(): the dashboard UI being hidden is
// not a security boundary, these server-side checks are.
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { detectPatterns, normalizeNumber, OPERATOR_NAMES, operatorFor } from "@/lib/phone";
import { SETTING_KEYS, type SettingKey } from "@/lib/settings";
import type { FormState } from "./types";

const cuid = z.string().cuid();
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const bool = (f: FormData, k: string) => f.get(k) === "on" || f.get(k) === "true";

function parsePrice(v: string): bigint | null | "invalid" {
  const d = v.replace(/[\s ,.]/g, "");
  if (!d) return null;
  if (!/^\d{1,15}$/.test(d)) return "invalid";
  return BigInt(d);
}

// ── Listings ────────────────────────────────────────────────────────────────

const listingSchema = z.object({
  number: z.string().min(1),
  price: z.string().max(25),
  operator: z.string().max(40),
  categoryId: cuid,
  status: z.enum(["AVAILABLE", "RESERVED", "SOLD"]),
  descriptionRu: z.string().max(2000),
  descriptionUz: z.string().max(2000),
});

export async function saveListing(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = str(form, "id");
  const raw = {
    number: str(form, "number"),
    price: str(form, "price"),
    operator: str(form, "operator"),
    categoryId: str(form, "categoryId"),
    status: str(form, "status") || "AVAILABLE",
    descriptionRu: str(form, "descriptionRu"),
    descriptionUz: str(form, "descriptionUz"),
  };
  const fields = { ...raw, published: String(bool(form, "published")), featured: String(bool(form, "featured")) };
  const parsed = listingSchema.safeParse(raw);
  if (!parsed.success) return { error: "Проверьте поля формы.", fields };

  const number = normalizeNumber(parsed.data.number);
  if (!number) return { error: "Номер должен содержать 9 цифр после +998, например 95 732 44 44.", fields };
  const price = parsePrice(parsed.data.price);
  if (price === "invalid") return { error: "Цена — только цифры (сум). Пусто = «Цена по запросу».", fields };
  const operator = (OPERATOR_NAMES as string[]).includes(parsed.data.operator) ? parsed.data.operator : operatorFor(number);
  if (!(await db.category.findUnique({ where: { id: parsed.data.categoryId } }))) return { error: "Категория не найдена.", fields };

  const dup = await db.listing.findUnique({ where: { number } });
  if (dup && dup.id !== id) return { error: `Номер уже есть в каталоге (ID #${dup.ref}).`, fields };

  const data = {
    number,
    prefix: number.slice(0, 2),
    operator,
    price,
    status: parsed.data.status,
    categoryId: parsed.data.categoryId,
    published: bool(form, "published"),
    featured: bool(form, "featured"),
    patterns: detectPatterns(number),
    descriptionRu: parsed.data.descriptionRu || null,
    descriptionUz: parsed.data.descriptionUz || null,
  };
  if (id) {
    cuid.parse(id);
    await db.listing.update({ where: { id }, data });
  } else {
    await db.listing.create({ data });
  }
  redirect("/admin/listings?saved=1");
}

export async function setListingStatus(form: FormData) {
  await requireAdmin();
  const id = cuid.parse(form.get("id"));
  const status = z.enum(["AVAILABLE", "RESERVED", "SOLD"]).parse(form.get("status"));
  await db.listing.update({ where: { id }, data: { status } });
  refresh();
}

export async function toggleListingFlag(form: FormData) {
  await requireAdmin();
  const id = cuid.parse(form.get("id"));
  const flag = z.enum(["published", "featured"]).parse(form.get("flag"));
  const l = await db.listing.findUniqueOrThrow({ where: { id }, select: { published: true, featured: true } });
  await db.listing.update({ where: { id }, data: { [flag]: !l[flag] } });
  refresh();
}

export async function updateListingPrice(form: FormData) {
  await requireAdmin();
  const id = cuid.parse(form.get("id"));
  const price = parsePrice(str(form, "price"));
  if (price === "invalid") return;
  await db.listing.update({ where: { id }, data: { price } });
  refresh();
}

export async function deleteListing(form: FormData) {
  await requireAdmin();
  const id = cuid.parse(form.get("id"));
  if ((await db.order.count({ where: { listingId: id, status: "ACTIVE" } })) > 0) return; // active order holds it
  await db.listing.delete({ where: { id } });
  if (form.get("redirect")) redirect("/admin/listings");
  refresh();
}

// ── Users ───────────────────────────────────────────────────────────────────

export async function setUserRole(form: FormData) {
  const me = await requireAdmin();
  const id = cuid.parse(form.get("id"));
  const role = z.enum(["USER", "ADMIN"]).parse(form.get("role"));
  if (id === me.id) return; // never demote yourself and lock everyone out
  await db.user.update({ where: { id }, data: { role } });
  if (role === "USER") await db.session.deleteMany({ where: { userId: id } });
  refresh();
}

export async function toggleUserBlocked(form: FormData) {
  const me = await requireAdmin();
  const id = cuid.parse(form.get("id"));
  if (id === me.id) return;
  const u = await db.user.findUniqueOrThrow({ where: { id } });
  await db.user.update({ where: { id }, data: { blocked: !u.blocked } });
  if (!u.blocked) await db.session.deleteMany({ where: { userId: id } });
  refresh();
}

export async function deleteUser(form: FormData) {
  const me = await requireAdmin();
  const id = cuid.parse(form.get("id"));
  if (id === me.id) return;
  // Users with orders are kept: orders are business records (block the account instead).
  if ((await db.order.count({ where: { userId: id } })) > 0) return;
  // A deleted seller's numbers must not silently turn into platform listings.
  await db.$transaction([db.listing.deleteMany({ where: { sellerId: id } }), db.user.delete({ where: { id } })]);
  refresh();
}

// ── Inquiries ───────────────────────────────────────────────────────────────

export async function setInquiryStatus(form: FormData) {
  await requireAdmin();
  const id = cuid.parse(form.get("id"));
  const status = z.enum(["NEW", "IN_PROGRESS", "CLOSED"]).parse(form.get("status"));
  await db.inquiry.update({ where: { id }, data: { status } });
  refresh();
}

export async function deleteInquiry(form: FormData) {
  await requireAdmin();
  await db.inquiry.delete({ where: { id: cuid.parse(form.get("id")) } });
  refresh();
}

// ── Categories ──────────────────────────────────────────────────────────────

const categorySchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{2,40}$/),
  nameRu: z.string().trim().min(1).max(60),
  nameUz: z.string().trim().min(1).max(60),
  descriptionRu: z.string().trim().max(300),
  descriptionUz: z.string().trim().max(300),
  sortOrder: z.coerce.number().int().min(0).max(999),
});

export async function saveCategory(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = str(form, "id");
  const parsed = categorySchema.safeParse({
    slug: str(form, "slug"),
    nameRu: str(form, "nameRu"),
    nameUz: str(form, "nameUz"),
    descriptionRu: str(form, "descriptionRu"),
    descriptionUz: str(form, "descriptionUz"),
    sortOrder: str(form, "sortOrder") || "0",
  });
  if (!parsed.success) return { error: "Slug: латиница, цифры и дефис (2–40). Названия обязательны." };
  const dup = await db.category.findUnique({ where: { slug: parsed.data.slug } });
  if (dup && dup.id !== id) return { error: "Такой slug уже используется." };
  const data = {
    ...parsed.data,
    descriptionRu: parsed.data.descriptionRu || null,
    descriptionUz: parsed.data.descriptionUz || null,
  };
  if (id) await db.category.update({ where: { id: cuid.parse(id) }, data });
  else await db.category.create({ data });
  refresh();
  return { ok: true, message: "Категория сохранена." };
}

export async function deleteCategory(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = cuid.parse(form.get("id"));
  const used = await db.listing.count({ where: { categoryId: id } });
  if (used > 0) return { error: `Нельзя удалить: в категории ${used} объявл. Сначала перенесите их.` };
  await db.category.delete({ where: { id } });
  refresh();
  return { ok: true };
}

// ── Settings ────────────────────────────────────────────────────────────────

export async function saveSettings(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const values: Partial<Record<SettingKey, string>> = {};
  for (const key of SETTING_KEYS) {
    let v = str(form, key).slice(0, 200);
    if (key === "contactTelegram" || key === "instagram") v = v.replace(/^@/, "").replace(/^https?:\/\/(t\.me|instagram\.com)\//, "");
    if (key === "contactWhatsApp") v = v.replace(/\D/g, "");
    if ((key === "contactTelegram" || key === "instagram") && v && !/^[A-Za-z0-9_.]{3,40}$/.test(v))
      return { error: `Неверный username: ${key}` };
    if (key === "brandName" && !v) return { error: "Название бренда не может быть пустым." };
    values[key] = v;
  }
  await db.$transaction(
    Object.entries(values).map(([key, value]) =>
      db.setting.upsert({ where: { key }, update: { value: value! }, create: { key, value: value! } }),
    ),
  );
  refresh();
  return { ok: true, message: "Настройки сохранены." };
}
