"use server";
import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";

/** Returns the new favorite state, or "login" when nobody is signed in. */
export async function toggleFavorite(listingId: string): Promise<boolean | "login"> {
  const user = await getCurrentUser();
  if (!user) return "login";
  if (!(await rateLimit("fav", 120, 60_000))) throw new Error("rate");
  const id = z.string().cuid().parse(listingId);
  const key = { userId_listingId: { userId: user.id, listingId: id } };
  const existing = await db.favorite.findUnique({ where: key });
  if (existing) {
    await db.favorite.delete({ where: key });
    refresh();
    return false;
  }
  const listing = await db.listing.findFirst({ where: { id, published: true }, select: { id: true } });
  if (!listing) throw new Error("not found");
  await db.favorite.create({ data: { userId: user.id, listingId: id } });
  refresh();
  return true;
}
