import Link from "next/link";
import type { ListingWithCategory } from "@/lib/listings";
import type { Dict, Lang } from "@/lib/dictionary";
import { formatPrice } from "@/lib/format";
import { NumberDisplay } from "./NumberDisplay";
import { FavoriteButton } from "./FavoriteButton";
import { StatusBadge } from "./StatusBadge";

export function NumberCard({
  listing,
  t,
  lang,
  isFavorite,
}: {
  listing: ListingWithCategory;
  t: Dict;
  lang: Lang;
  isFavorite: boolean;
}) {
  const price = formatPrice(listing.price, lang);
  const cat = lang === "uz" ? listing.category.nameUz : listing.category.nameRu;
  const pattern = listing.patterns[0] ? t.patterns[listing.patterns[0]] : null;
  return (
    <article className="lux-card lux-card-hover group relative flex flex-col overflow-hidden p-6">
      <div className="pointer-events-none absolute -top-24 -right-24 h-48 w-48 rounded-full bg-emerald-500/10 blur-3xl transition-opacity duration-700 group-hover:opacity-100 opacity-40" />
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-gold-300/20 bg-gold-300/5 px-2.5 py-1 text-[0.65rem] font-semibold tracking-[0.14em] text-gold-200 uppercase">
            {listing.operator}
          </span>
          <StatusBadge status={listing.status} t={t} />
        </div>
        <FavoriteButton listingId={listing.id} initial={isFavorite} labels={{ add: t.listing.addFav, remove: t.listing.removeFav }} />
      </div>

      <Link href={`/numbers/${listing.number}`} className="mt-7 block after:absolute after:inset-0" aria-label={`${t.listing.details}: +998 ${listing.number}`}>
        <NumberDisplay number={listing.number} />
      </Link>

      <p className="mt-3 text-xs text-fog">
        {cat}
        {pattern && <> · {pattern}</>}
      </p>

      <div className="divider-gold my-5" />

      <div className="mt-auto flex items-end justify-between gap-3">
        <div>
          <p className="text-[0.65rem] font-semibold tracking-[0.18em] text-fog uppercase">{t.listing.price}</p>
          <p className={`mt-1 font-display tnum ${price ? "text-lg text-cream" : "text-sm text-gold-200"}`}>{price ?? t.listing.onRequest}</p>
        </div>
        <span className="flex items-center gap-1.5 text-xs font-semibold text-gold-300 transition-transform duration-500 group-hover:translate-x-1">
          {t.listing.details}
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
      </div>
      <span className="sr-only">ID #{listing.ref}</span>
    </article>
  );
}
