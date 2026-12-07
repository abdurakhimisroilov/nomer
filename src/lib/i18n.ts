import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { dictionaries, LANGS, type Lang } from "./dictionary";

export const LANG_COOKIE = "lang";

export const getLang = cache(async (): Promise<Lang> => {
  const v = (await cookies()).get(LANG_COOKIE)?.value;
  return (LANGS as readonly string[]).includes(v ?? "") ? (v as Lang) : "ru";
});

export async function getDict() {
  const lang = await getLang();
  return { lang, t: dictionaries[lang] };
}
