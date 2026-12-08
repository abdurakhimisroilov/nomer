import Link from "next/link";
import type { ListingWithCategory } from "@/lib/listings";
import type { Dict, Lang } from "@/lib/dictionary";
import { formatPrice } from "@/lib/format";
import { highlightLength, numberGroups } from "@/lib/phone";
import { FavoriteButton } from "./FavoriteButton";

/** Compact list row: number + tags on the left, price + order button on the right. */
export function NumberRow({
  listing,
  t,
  lang,
  isFavorite,
  canBuy,
}: {
  listing: ListingWithCategory;
  t: Dict;
  lang: Lang;
  isFavorite: boolean;
  canBuy: boolean;
}) {
  const price = formatPrice(listing.price, lang);
  const hl = highlightLength(listing.number);
  let i = 0;
  const buyable = canBuy && listing.status === "AVAILABLE" && listing.price !== null;
  return (
    <article className={`lux-card lux-card-hover group relative flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5 ${listing.status === "SOLD" ? "opacity-60" : ""}`}>
      <div className="min-w-0">
        <Link href={`/numbers/${listing.number}`} className="block after:absolute after:inset-0" aria-label={`+998 ${listing.number}`}>
          <span className="block text-[1.35rem] leading-tight font-extrabold tracking-tight whitespace-nowrap tnum sm:text-[1.45rem]">
            {numberGroups(listing.number).map((g, gi) => (
              <span key={gi} className={gi ? "ml-[0.28em]" : ""}>
                {g.split("").map((d) => {
                  const idx = i++;
                  return (
                    <span key={idx} className={hl && idx >= 9 - hl ? "text-sky-200" : "text-white"}>
                      {d}
                    </span>
                  );
                })}
              </span>
            ))}
          </span>
        </Link>
        <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <span className="pill pill-blue">{listing.operator}</span>
          <span className="pill pill-dark">{listing.prefix}</span>
          {listing.status !== "AVAILABLE" && (
            <span className={`pill ${listing.status === "RESERVED" ? "bg-amber-400/15 text-amber-200" : "pill-dark"}`}>{t.status[listing.status]}</span>
          )}
        </span>
      </div>
      <div className="relative z-10 flex shrink-0 flex-col items-end gap-1.5">
        <span className={`font-extrabold whitespace-nowrap tnum ${price ? "text-[0.95rem] sm:text-base" : "text-sm text-sky-200"}`}>{price ?? t.listing.onRequest}</span>
        <span className="flex items-center gap-1.5">
          <span className="hidden sm:block">
            <FavoriteButton listingId={listing.id} initial={isFavorite} labels={{ add: t.listing.addFav, remove: t.listing.removeFav }} small />
          </span>
          <Link href={buyable ? `/checkout/${listing.number}` : `/numbers/${listing.number}`} className="btn btn-primary h-9 px-4 text-[0.8rem]">
            {buyable ? t.listing.order : t.listing.details}
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </Link>
        </span>
      </div>
    </article>
  );
}
