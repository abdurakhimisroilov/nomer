import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { cache } from "react";
import { db } from "@/lib/db";
import { getDict } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/auth";
import { getSettings, siteUrl } from "@/lib/settings";
import { favoriteIdsFor, listingCardInclude } from "@/lib/listings";
import { formatDate, formatPrice } from "@/lib/format";
import { formatNumber, highlightLength } from "@/lib/phone";
import { getDeliveryConfig } from "@/lib/delivery";
import { NumberDisplay } from "@/components/NumberDisplay";
import { NumberCard } from "@/components/NumberCard";
import { FavoriteButton } from "@/components/FavoriteButton";
import { StatusBadge } from "@/components/StatusBadge";
import { ContactSeller, type Channels } from "@/components/ContactSeller";

const getListing = cache(async (number: string) => {
  if (!/^\d{9}$/.test(number)) return null;
  return db.listing.findUnique({ where: { number }, include: { category: true, seller: true } });
});

/** Published listings are public; unpublished ones only for their seller or an admin. */
async function visibleListing(number: string) {
  const listing = await getListing(number);
  if (!listing) return null;
  if (listing.published) return listing;
  const user = await getCurrentUser();
  if (user && (user.role === "ADMIN" || user.id === listing.sellerId)) return listing;
  return null;
}

export async function generateMetadata(props: PageProps<"/numbers/[number]">): Promise<Metadata> {
  const { number } = await props.params;
  const listing = await visibleListing(number);
  if (!listing) return {};
  const { t, lang } = await getDict();
  const price = formatPrice(listing.price, lang) ?? t.listing.onRequest;
  const title = `${formatNumber(listing.number)} — ${price}`;
  const description = `${listing.operator} · ${lang === "uz" ? listing.category.nameUz : listing.category.nameRu} · ${listing.patterns.map((p) => t.patterns[p]).join(", ")}`;
  return {
    title,
    description,
    alternates: { canonical: `/numbers/${listing.number}` },
    openGraph: { title, description, url: `/numbers/${listing.number}` },
    robots: listing.published ? undefined : { index: false },
  };
}

export default async function NumberPage(props: PageProps<"/numbers/[number]">) {
  const { number } = await props.params;
  const listing = await visibleListing(number);
  if (!listing) notFound();

  const user = await getCurrentUser();
  const [{ t, lang }, settings, favs, similar, delivery] = await Promise.all([
    getDict(),
    getSettings(),
    favoriteIdsFor(user?.id),
    db.listing.findMany({
      where: {
        published: true,
        status: { not: "SOLD" },
        id: { not: listing.id },
        OR: [{ categoryId: listing.categoryId }, { number: { endsWith: listing.number.slice(-2) } }, { prefix: listing.prefix }],
      },
      include: listingCardInclude,
      orderBy: { createdAt: "desc" },
      take: 3,
    }),
    getDeliveryConfig(),
  ]);

  if (listing.published) {
    after(() => db.listing.update({ where: { id: listing.id }, data: { views: { increment: 1 } } }).catch(() => {}));
  }

  const formatted = formatNumber(listing.number);
  const price = formatPrice(listing.price, lang);
  const catName = lang === "uz" ? listing.category.nameUz : listing.category.nameRu;
  const hl = highlightLength(listing.number);
  const tail = hl ? listing.number.slice(-hl) : "";
  const custom = lang === "uz" ? listing.descriptionUz ?? listing.descriptionRu : listing.descriptionRu ?? listing.descriptionUz;

  const patternText =
    lang === "uz"
      ? `${listing.operator} operatori raqami (kod ${listing.prefix}).${listing.patterns.length ? ` ${listing.patterns.map((p) => t.patterns[p]).join(", ")}${tail ? ` — ${tail}` : ""}.` : ""} Raqam oson eslab qolinadi va sizning maqomingizni ta’kidlaydi.`
      : `Номер оператора ${listing.operator} (код ${listing.prefix}).${listing.patterns.length ? ` ${listing.patterns.map((p) => t.patterns[p]).join(", ")}${tail ? ` — ${tail}` : ""}.` : ""} Номер легко запомнить, и он подчёркивает ваш статус.`;

  // Seller-listed numbers use the seller's own contacts; platform listings use the site contacts.
  const s = listing.seller && listing.seller.role !== "ADMIN" ? listing.seller : null;
  const channels: Channels = s
    ? { telegram: s.telegram ?? undefined, phone: s.phone ?? undefined, whatsapp: s.phone ? s.phone.replace(/\D/g, "") : undefined }
    : { telegram: settings.contactTelegram || undefined, phone: settings.contactPhone || undefined, whatsapp: settings.contactWhatsApp || undefined };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: formatted,
    sku: `N-${listing.ref}`,
    category: catName,
    brand: { "@type": "Brand", name: listing.operator },
    url: `${siteUrl()}/numbers/${listing.number}`,
    ...(listing.price !== null
      ? {
          offers: {
            "@type": "Offer",
            priceCurrency: "UZS",
            price: listing.price.toString(),
            availability: listing.status === "AVAILABLE" ? "https://schema.org/InStock" : listing.status === "RESERVED" ? "https://schema.org/LimitedAvailability" : "https://schema.org/SoldOut",
          },
        }
      : {}),
  };

  return (
    <div className="relative pt-[72px]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[640px] overflow-hidden">
        <div className="aurora" />
        <div className="grid-lines" />
        <div className="grain" />
      </div>

      <div className="relative mx-auto max-w-7xl px-5 pt-10 lg:px-8">
        <nav className="flex items-center gap-2 text-xs text-fog" aria-label="breadcrumb">
          <Link href="/" className="hover:text-cream">{settings.brandName}</Link>
          <span>/</span>
          <Link href="/numbers" className="hover:text-cream">{t.nav.catalog}</Link>
          <span>/</span>
          <Link href={`/numbers?category=${listing.category.slug}`} className="hover:text-cream">{catName}</Link>
        </nav>

        {!listing.published && (
          <p className="mt-6 rounded-xl border border-gold-300/30 bg-gold-300/10 px-4 py-3 text-sm text-gold-100">
            {t.account.moderation} — {lang === "uz" ? "e’lon hali nashr qilinmagan." : "объявление ещё не опубликовано."}
          </p>
        )}

        <section className="mt-10 grid gap-10 lg:grid-cols-[1.25fr_0.75fr]">
          <div className="glass relative overflow-hidden rounded-[2rem] p-7 sm:p-12">
            <div className="pointer-events-none absolute -right-20 -bottom-24 h-72 w-72 rounded-full bg-emerald-500/15 blur-3xl" />
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-gold-300/25 bg-gold-300/5 px-3 py-1 text-xs font-semibold tracking-[0.14em] text-gold-200 uppercase">{listing.operator}</span>
              <StatusBadge status={listing.status} t={t} />
              <span className="text-xs text-fog">ID #{listing.ref}</span>
            </div>
            <h1 className="mt-10 animate-rise">
              <NumberDisplay number={listing.number} size="xl" />
            </h1>
            <p className="mt-6 max-w-xl text-sm leading-relaxed text-mist">{patternText}</p>
            {listing.patterns.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-2">
                {listing.patterns.map((p) => (
                  <li key={p}>
                    <Link href={`/numbers?pattern=${p}`} className="rounded-full border border-emerald-400/20 bg-emerald-500/5 px-3 py-1.5 text-xs text-emerald-300 hover:border-emerald-400/50">
                      {t.patterns[p]}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <aside className="lux-card flex flex-col p-7 sm:p-9">
            <p className="label">{t.listing.price}</p>
            <p className={`mt-2 font-display tnum ${price ? "text-4xl text-gold" : "text-2xl text-gold-200"}`}>{price ?? t.listing.onRequest}</p>
            <div className="divider-gold my-7" />
            <dl className="grid grid-cols-2 gap-x-4 gap-y-5 text-sm">
              <Info label={t.listing.operator} value={`${listing.operator} · ${listing.prefix}`} />
              <Info label={t.listing.category} value={catName} />
              <Info label={t.listing.status} value={t.status[listing.status]} />
              <Info label={t.listing.id} value={`#${listing.ref}`} />
              <Info label={t.listing.added} value={formatDate(listing.createdAt, lang)} />
              <Info label={t.listing.seller} value={s ? s.name : t.listing.sellerSite} />
            </dl>
            <div className="mt-8 flex flex-col gap-3">
              {listing.status === "SOLD" ? (
                <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-mist">{t.listing.notAvailable}</p>
              ) : (
                <>
                {listing.status === "AVAILABLE" && listing.price !== null && (delivery.tashkentEnabled || delivery.regionalEnabled) && (
                  <Link href={`/checkout/${listing.number}`} className="btn btn-emerald h-14 w-full px-8 text-base">
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></svg>
                    {t.checkout.buy}
                  </Link>
                )}
                <ContactSeller
                  listingId={listing.id}
                  listingRef={listing.ref}
                  formatted={formatted}
                  channels={channels}
                  t={{ ...t.contact, button: t.listing.contact }}
                  defaults={{ name: user?.name ?? "", contact: user?.phone ?? (user?.telegram ? `@${user.telegram}` : "") }}
                />
                </>
              )}
              <FavoriteButton variant="wide" listingId={listing.id} initial={favs.has(listing.id)} labels={{ add: t.listing.addFav, remove: t.listing.removeFav }} />
            </div>
            <p className="mt-6 flex gap-3 text-xs leading-relaxed text-fog">
              <span className="text-emerald-400">◆</span>
              {t.listing.safeDeal}
            </p>
          </aside>
        </section>

        {custom && (
          <section className="mt-10 max-w-3xl">
            <h2 className="font-display text-xl">{t.listing.aboutTitle}</h2>
            <p className="mt-4 whitespace-pre-line text-mist">{custom}</p>
          </section>
        )}

        {similar.length > 0 && (
          <section className="mt-24">
            <h2 className="font-display text-3xl font-medium tracking-tight">{t.listing.similar}</h2>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {similar.map((l) => (
                <NumberCard key={l.id} listing={l} t={t} lang={lang} isFavorite={favs.has(l.id)} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[0.65rem] font-semibold tracking-[0.16em] text-fog uppercase">{label}</dt>
      <dd className="mt-1 text-cream">{value}</dd>
    </div>
  );
}
