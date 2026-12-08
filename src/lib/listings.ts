import "server-only";
import { db } from "./db";
import { parseSearch, PATTERN_KEYS } from "./phone";
import type { Prisma } from "@/generated/prisma/client";

export const PAGE_SIZE = 24;

export const listingCardInclude = { category: true } satisfies Prisma.ListingInclude;
export type ListingWithCategory = Prisma.ListingGetPayload<{ include: typeof listingCardInclude }>;

export type CatalogFilters = {
  q?: string;
  min?: string;
  max?: string;
  price?: string; // exact price (price chips)
  operator?: string;
  prefix?: string;
  pattern?: string;
  category?: string;
  status?: string; // "" (available+reserved) | available | reserved | sold | all
  sort?: string; // new | price_asc | price_desc
  page?: string;
};

function toBigInt(v?: string): bigint | null {
  if (!v) return null;
  const d = v.replace(/\D/g, "");
  if (!d || d.length > 15) return null;
  return BigInt(d);
}

export function readFilters(sp: Record<string, string | string[] | undefined>): CatalogFilters {
  const one = (k: string) => {
    const v = sp[k];
    return (Array.isArray(v) ? v[0] : v)?.slice(0, 64) ?? "";
  };
  return {
    q: one("q"),
    min: one("min"),
    max: one("max"),
    price: one("price"),
    operator: one("operator"),
    prefix: one("prefix"),
    pattern: one("pattern"),
    category: one("category"),
    status: one("status"),
    sort: one("sort"),
    page: one("page"),
  };
}

export async function searchListings(f: CatalogFilters) {
  const where: Prisma.ListingWhereInput = { published: true };
  const and: Prisma.ListingWhereInput[] = [];

  switch (f.status) {
    case "available":
      where.status = "AVAILABLE";
      break;
    case "reserved":
      where.status = "RESERVED";
      break;
    case "sold":
      where.status = "SOLD";
      break;
    case "all":
      break;
    default:
      where.status = { in: ["AVAILABLE", "RESERVED"] };
  }

  const search = parseSearch(f.q ?? "");
  if (search?.kind === "digits") {
    and.push({ number: { contains: search.value } });
  } else if (search?.kind === "regex") {
    // regex contains only digits, "." and anchors (see parseSearch) and is passed as a bound parameter
    const rows = await db.$queryRaw<{ id: string }[]>`SELECT id FROM "Listing" WHERE number ~ ${search.value}`;
    and.push({ id: { in: rows.map((r) => r.id) } });
  }

  const min = toBigInt(f.min);
  const max = toBigInt(f.max);
  if (min !== null || max !== null) {
    and.push({ price: { ...(min !== null ? { gte: min } : {}), ...(max !== null ? { lte: max } : {}) } });
  }
  const exact = toBigInt(f.price);
  if (exact !== null) and.push({ price: exact });
  if (f.operator) and.push({ operator: f.operator });
  if (f.prefix && /^\d{2}$/.test(f.prefix)) and.push({ prefix: f.prefix });
  if (f.pattern && (PATTERN_KEYS as readonly string[]).includes(f.pattern)) and.push({ patterns: { has: f.pattern } });
  if (f.category) and.push({ category: { slug: f.category } });
  if (and.length) where.AND = and;

  let orderBy: Prisma.ListingOrderByWithRelationInput[];
  if (f.sort === "price_asc") orderBy = [{ price: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }];
  else if (f.sort === "price_desc") orderBy = [{ price: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }];
  else orderBy = [{ createdAt: "desc" }, { ref: "desc" }];

  const page = Math.max(1, Math.min(1000, Number.parseInt(f.page ?? "1", 10) || 1));
  const [total, items] = await Promise.all([
    db.listing.count({ where }),
    db.listing.findMany({
      where,
      orderBy,
      include: listingCardInclude,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);
  return { total, items, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function favoriteIdsFor(userId: string | undefined): Promise<Set<string>> {
  if (!userId) return new Set();
  const favs = await db.favorite.findMany({ where: { userId }, select: { listingId: true } });
  return new Set(favs.map((f) => f.listingId));
}

export const publicListingWhere: Prisma.ListingWhereInput = { published: true };

/** Price chips: distinct prices of listings for sale with their counts. */
export async function priceGroups() {
  const rows = await db.listing.groupBy({
    by: ["price"],
    where: { published: true, status: "AVAILABLE", price: { not: null } },
    _count: true,
    orderBy: { price: "asc" },
  });
  return rows.map((r) => ({ price: r.price as bigint, count: r._count }));
}
