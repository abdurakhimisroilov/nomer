import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { getDict } from "@/lib/i18n";
import { getSettings, siteUrl } from "@/lib/settings";
import { getCurrentUser } from "@/lib/auth";
import { favoriteIdsFor, priceGroups, readFilters, searchListings } from "@/lib/listings";
import { formatAmount } from "@/lib/format";
import { getDeliveryConfig } from "@/lib/delivery";
import { NumberRow } from "@/components/NumberRow";
import { DigitSearch } from "@/components/DigitSearch";

export default async function Home(props: PageProps<"/">) {
  const sp = await props.searchParams;
  const f = readFilters(sp);
  const user = await getCurrentUser();
  const [{ t, lang }, settings, result, prices, categories, favs, delivery, catalogCount] = await Promise.all([
    getDict(),
    getSettings(),
    searchListings(f),
    priceGroups(),
    db.category.findMany({
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { listings: { where: { published: true, status: { not: "SOLD" } } } } } },
    }),
    favoriteIdsFor(user?.id),
    getDeliveryConfig(),
    db.listing.count({ where: { published: true, status: { in: ["AVAILABLE", "RESERVED"] } } }),
  ]);
  const canBuy = delivery.tashkentEnabled || delivery.regionalEnabled;

  // keep the other active filters when toggling one
  const href = (patch: Record<string, string | undefined>) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...f, page: undefined, ...patch })) if (v) qs.set(k, v);
    const s = qs.toString();
    return s ? `/?${s}#list` : "/#list";
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: settings.brandName,
        url: siteUrl(),
        potentialAction: { "@type": "SearchAction", target: `${siteUrl()}/numbers?q={search_term_string}`, "query-input": "required name=search_term_string" },
      },
      { "@type": "FAQPage", mainEntity: t.home.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    ],
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pt-4">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      {/* Banner */}
      <section className="relative overflow-hidden rounded-[1.25rem] bg-gradient-to-br from-sky-500 via-sky-400 to-sky-300 p-5 shadow-[0_20px_50px_-25px] shadow-sky-400 sm:p-6">
        <div className="pointer-events-none absolute -top-16 -right-10 h-48 w-48 rounded-full bg-sky-100/25 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-40 w-40 rounded-full bg-ink-950/25 blur-2xl" />
        <div className="relative flex items-start gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/20 text-white">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="2.5" /><path d="M10 18.5h4" /><path d="m9 8 2 2 4-4" /></svg>
          </span>
          <div className="min-w-0">
            <h1 className="text-[1.3rem] leading-tight font-extrabold text-white sm:text-2xl">{t.hero.title.join(" ")}</h1>
            <p className="mt-1.5 text-sm text-sky-100/90 sm:text-[0.95rem]">{t.hero.subtitle}</p>
          </div>
        </div>
      </section>

      {/* Catalog button — full catalog with search, price/pattern filters and sorting */}
      <Link
        href="/numbers"
        className="group mt-3 flex min-h-16 items-center gap-4 rounded-[1.25rem] border border-sky-300/35 bg-ink-800 px-4 py-3 shadow-[0_12px_32px_-18px] shadow-sky-400 transition-colors hover:border-sky-200/70 hover:bg-ink-700 active:scale-[0.99] sm:px-5"
      >
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sky-200 text-ink-950">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><path d="M14 15.5h7M14 19.5h5" />
          </svg>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-extrabold tracking-wide text-white uppercase sm:text-lg">{t.home.catalogButton}</span>
          <span className="block truncate text-xs text-sky-200/80">
            <span className="font-bold text-sky-200">{catalogCount}</span> {t.home.catalogButtonSub}<span className="hidden sm:inline"> · {t.home.catalogButtonHint}</span>
          </span>
        </span>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sky-500 text-white transition-transform duration-300 group-hover:translate-x-1">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </span>
      </Link>

      {/* Digit search */}
      <section className="lux-card mt-3 p-4 sm:p-5">
        <Suspense>
          <DigitSearch label={t.home.digitSearch} clear={t.home.clear} />
        </Suspense>
        <p className="mt-2 text-xs text-fog">{t.home.emptyMask}</p>
      </section>

      {/* Price chips */}
      {prices.length > 0 && (
        <section className="lux-card mt-3 p-4 sm:p-5">
          <p className="label">{t.home.byPrice}</p>
          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {prices.map((p) => {
              const v = p.price.toString();
              const active = f.price === v;
              return (
                <Link
                  key={v}
                  href={href({ price: active ? undefined : v })}
                  scroll={false}
                  aria-pressed={active}
                  className={`rounded-xl border px-3 py-2 transition-colors ${active ? "border-sky-300 bg-sky-500/35" : "border-sky-300/15 bg-ink-900 hover:border-sky-300/45"}`}
                >
                  <span className="block text-[0.85rem] font-extrabold whitespace-nowrap text-white tnum sm:text-sm">{formatAmount(p.price)}</span>
                  <span className="block text-[0.7rem] text-mist">
                    <span className="font-bold text-sky-300">{p.count}</span> {t.home.numbersCount}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Category chips */}
      <nav id="categories" className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" aria-label={t.nav.categories}>
        <Link href={href({ category: undefined })} scroll={false} className={`btn h-9 shrink-0 px-4 text-xs ${!f.category ? "btn-secondary" : "btn-ghost"}`}>{t.home.all}</Link>
        {categories.filter((c) => c._count.listings > 0 || f.category === c.slug).map((c) => (
          <Link key={c.id} href={href({ category: f.category === c.slug ? undefined : c.slug })} scroll={false} className={`btn h-9 shrink-0 px-4 text-xs ${f.category === c.slug ? "btn-secondary" : "btn-ghost"}`}>
            {lang === "uz" ? c.nameUz : c.nameRu} <span className="opacity-60">{c._count.listings}</span>
          </Link>
        ))}
      </nav>

      {/* List */}
      <section id="list" className="mt-4 scroll-mt-20">
        <p className="mb-2 text-xs text-mist">
          {t.home.shown}: <span className="font-bold text-sky-300">{result.total}</span> {t.home.numbersCount}
        </p>
        {result.items.length === 0 ? (
          <div className="lux-card px-6 py-12 text-center">
            <p className="font-bold">{t.catalog.empty}</p>
            <p className="mt-1 text-sm text-mist">{t.catalog.emptyHint}</p>
            <Link href="/" className="btn btn-ghost mt-5 h-10 px-5 text-sm">{t.catalog.reset}</Link>
          </div>
        ) : (
          <div className="space-y-2">
            {result.items.map((l) => (
              <NumberRow key={l.id} listing={l} t={t} lang={lang} isFavorite={favs.has(l.id)} canBuy={canBuy} />
            ))}
          </div>
        )}
        {result.page < result.pages && (
          <div className="mt-4 text-center">
            <Link href={href({ page: String(result.page + 1) })} className="btn btn-ghost h-11 px-6 text-sm">{t.home.showMore} ↓</Link>
          </div>
        )}
        {result.page > 1 && (
          <div className="mt-2 text-center">
            <Link href={href({ page: String(result.page - 1) })} className="text-xs text-mist hover:text-cream">← {t.catalog.prev}</Link>
          </div>
        )}
      </section>

      {/* How it works */}
      <section id="how" className="mt-14 scroll-mt-20">
        <h2 className="text-xl font-extrabold">{t.home.howTitle}</h2>
        <ol className="mt-4 grid gap-2 sm:grid-cols-2">
          {t.home.howSteps.map(([title, text], i) => (
            <li key={title} className="lux-card flex gap-4 p-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sky-500 text-sm font-extrabold text-white">{i + 1}</span>
              <span>
                <span className="block font-bold text-white">{title}</span>
                <span className="mt-1 block text-sm leading-relaxed text-mist">{text}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      {/* Trust */}
      <section className="mt-10">
        <h2 className="text-xl font-extrabold">{t.home.trustTitle}</h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {t.home.trustItems.map(([title, text]) => (
            <li key={title} className="lux-card p-4">
              <span className="flex items-center gap-2 font-bold text-white">
                <svg viewBox="0 0 24 24" className="h-5 w-5 text-sky-300" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 3 5 6v6c0 4.5 3 8 7 9 4-1 7-4.5 7-9V6z" /><path d="m9 12 2 2 4-4" /></svg>
                {title}
              </span>
              <span className="mt-1 block text-sm leading-relaxed text-mist">{text}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* FAQ */}
      <section id="faq" className="mt-10 scroll-mt-20">
        <h2 className="text-xl font-extrabold">{t.home.faqTitle}</h2>
        <div className="mt-4 space-y-2">
          {t.home.faq.map(([q, a]) => (
            <details key={q} className="group lux-card px-4 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3.5 font-bold text-white">
                {q}
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-sky-500/30 text-sky-200 transition-transform duration-300 group-open:rotate-45">+</span>
              </summary>
              <p className="pb-4 text-sm leading-relaxed text-mist">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
