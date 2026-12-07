import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getDict } from "@/lib/i18n";
import { db } from "@/lib/db";
import { NumberCard } from "@/components/NumberCard";

export default async function FavoritesPage() {
  const user = await requireUser("/account/favorites");
  const { t, lang } = await getDict();
  const favs = await db.favorite.findMany({
    where: { userId: user.id, listing: { published: true } },
    include: { listing: { include: { category: true } } },
    orderBy: { createdAt: "desc" },
  });
  if (favs.length === 0)
    return (
      <div className="lux-card grid place-items-center px-6 py-20 text-center">
        <p className="text-mist">{t.account.noFavorites}</p>
        <Link href="/numbers" className="btn btn-gold mt-6 h-11 px-6 text-sm">{t.nav.catalog}</Link>
      </div>
    );
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {favs.map((f) => (
        <NumberCard key={f.listingId} listing={f.listing} t={t} lang={lang} isFavorite />
      ))}
    </div>
  );
}
