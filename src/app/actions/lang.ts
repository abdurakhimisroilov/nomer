"use server";
import { cookies } from "next/headers";
import { refresh } from "next/cache";

export async function setLang(lang: string) {
  const value = lang === "uz" ? "uz" : "ru";
  (await cookies()).set("lang", value, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  refresh();
}
