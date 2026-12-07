"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession, dummyHash, hashPassword, verifyPassword } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { getDict } from "@/lib/i18n";
import type { FormState } from "./types";

// Only allow same-site relative redirects after login (no open redirect).
function safeNext(v: FormDataEntryValue | null): string {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") ? s : "/account";
}

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(1).max(200),
});

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const { t } = await getDict();
  if (!(await rateLimit("login", 10, 10 * 60_000))) return { error: t.auth.errRate };
  const parsed = loginSchema.safeParse({ email: form.get("email"), password: form.get("password") });
  const email = String(form.get("email") ?? "");
  if (!parsed.success) return { error: t.auth.errInvalid, fields: { email } };

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  // Always run bcrypt to keep timing similar for unknown emails
  const ok = await verifyPassword(parsed.data.password, user?.passwordHash ?? (await dummyHash()));
  if (!user || !ok) return { error: t.auth.errInvalid, fields: { email } };
  if (user.blocked) return { error: t.auth.errBlocked, fields: { email } };

  await createSession(user.id);
  redirect(user.role === "ADMIN" && !form.get("next") ? "/admin" : safeNext(form.get("next")));
}

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(200),
  phone: z.string().trim().max(32).optional(),
  password: z.string().min(8).max(200),
});

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const { t } = await getDict();
  if (!(await rateLimit("register", 5, 60 * 60_000))) return { error: t.auth.errRate };
  const raw = {
    name: String(form.get("name") ?? ""),
    email: String(form.get("email") ?? ""),
    phone: String(form.get("phone") ?? ""),
  };
  const parsed = registerSchema.safeParse({ ...raw, password: form.get("password") });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = String(issue?.path[0] ?? "");
    const msg = field === "password" ? t.auth.passwordHint : field === "email" ? t.auth.email + ": ✕" : t.common.required;
    return { error: msg, fields: raw };
  }
  const exists = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (exists) return { error: t.auth.errExists, fields: raw };

  const user = await db.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone || null,
      passwordHash: await hashPassword(parsed.data.password),
    },
  });
  await createSession(user.id);
  redirect(safeNext(form.get("next")));
}

export async function logout() {
  await destroySession();
  redirect("/");
}
