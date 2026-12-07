import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [listings, categories] = await Promise.all([
    db.listing.findMany({ where: { published: true }, select: { number: true, updatedAt: true, status: true } }),
    db.category.findMany({ select: { slug: true } }),
  ]);
  return [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/numbers`, changeFrequency: "hourly", priority: 0.9 },
    ...categories.map((c) => ({ url: `${base}/numbers?category=${c.slug}`, changeFrequency: "daily" as const, priority: 0.7 })),
    ...listings.map((l) => ({
      url: `${base}/numbers/${l.number}`,
      lastModified: l.updatedAt,
      changeFrequency: "weekly" as const,
      priority: l.status === "SOLD" ? 0.3 : 0.8,
    })),
  ];
}
