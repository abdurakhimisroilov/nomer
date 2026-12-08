import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { getDict } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/auth";
import { favoriteIdsFor, readFilters, searchListings } from "@/lib/listings";
import { OPERATOR_NAMES, PATTERN_KEYS, PREFIXES } from "@/lib/phone";
import { NumberRow } from "@/components/NumberRow";
import { getDeliveryConfig } from "@/lib/delivery";
import { AutoSubmit } from "@/components/AutoSubmit";
import { FiltersDetails } from "@/components/FiltersDetails";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDict();
  return { title: t.catalog.title, alternates: { canonical: "/numbers" } };
}

export default async function Catalog(props: PageProps<"/numbers">) {
  const sp = await props.searchParams;
  const f = readFilters(sp);
  const user = await getCurrentUser();
  const [{ t, lang }, categories, result, favs, delivery] = await Promise.all([
    getDict(),
    db.category.findMany({ orderBy: { sortOrder: "asc" } }),
    searchListings(f),
    favoriteIdsFor(user?.id),
    getDeliveryConfig(),
  ]);
  const canBuy = delivery.tashkentEnabled || delivery.regionalEnabled;
  const active = Object.entries(f).filter(([k, v]) => v && k !== "page" && k !== "sort").length;

  const pageHref = (p: number) => {
    const qs = new URLSearchParams(Object.entries({ ...f, page: String(p) }).filter(([, v]) => v) as [string, string][]);
    return `/numbers?${qs}`;
  };

  return (
    <div className="relative">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] overflow-hidden">

      </div>
      <div className="relative mx-auto max-w-5xl px-4 pt-6">
        <p className="eyebrow">{t.hero.eyebrow}</p>
        <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">{t.catalog.title}</h1>

        <div className="mt-6 grid gap-5 lg:grid-cols-[280px_1fr]">
          {/* Filters */}
          <aside>
            <FiltersDetails className="group lux-card p-0 lg:sticky lg:top-20">
              <summary className="flex cursor-pointer list-none items-center justify-between px-6 py-5 font-display text-sm lg:pointer-events-none [&::-webkit-details-marker]:hidden">
                {t.catalog.filters}
                {active > 0 && <span className="rounded-full bg-sky-300 px-2 py-0.5 text-xs text-ink-950">{active}</span>}
              </summary>
              <form action="/numbers" method="get" className="space-y-5 px-6 pb-6">
                <AutoSubmit />
                <div>
                  <label className="label" htmlFor="f-q">{t.catalog.search}</label>
                  <input id="f-q" name="q" defaultValue={f.q} inputMode="tel" maxLength={20} placeholder="4444 / 95***7777" className="field font-display" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label" htmlFor="f-min">{t.catalog.priceFrom}</label>
                    <input id="f-min" name="min" defaultValue={f.min} inputMode="numeric" maxLength={15} placeholder="0" className="field tnum" />
                  </div>
                  <div>
                    <label className="label" htmlFor="f-max">{t.catalog.priceTo}</label>
                    <input id="f-max" name="max" defaultValue={f.max} inputMode="numeric" maxLength={15} placeholder="∞" className="field tnum" />
                  </div>
                </div>
                <Select id="f-category" name="category" label={t.catalog.category} value={f.category} any={t.catalog.anyF}
                  options={categories.map((c) => [c.slug, lang === "uz" ? c.nameUz : c.nameRu])} />
                <div className="grid grid-cols-2 gap-3">
                  <Select id="f-operator" name="operator" label={t.catalog.operator} value={f.operator} any={t.catalog.any}
                    options={OPERATOR_NAMES.map((o) => [o, o])} />
                  <Select id="f-prefix" name="prefix" label={t.catalog.prefix} value={f.prefix} any={t.catalog.any}
                    options={PREFIXES.map((p) => [p, p])} />
                </div>
                <Select id="f-pattern" name="pattern" label={t.catalog.pattern} value={f.pattern} any={t.catalog.any}
                  options={PATTERN_KEYS.map((p) => [p, t.patterns[p]])} />
                <Select id="f-status" name="status" label={t.catalog.availability} value={f.status} any={t.catalog.statusActive}
                  options={[["available", t.status.AVAILABLE], ["reserved", t.status.RESERVED], ["sold", t.status.SOLD], ["all", t.catalog.statusAll]]} />
                <Select id="f-sort" name="sort" label={t.catalog.sort} value={f.sort} any={t.catalog.sortNew}
                  options={[["price_asc", t.catalog.sortPriceAsc], ["price_desc", t.catalog.sortPriceDesc]]} />
                <div className="flex gap-2 pt-1">
                  <button type="submit" className="btn btn-primary h-11 flex-1 text-sm">{t.catalog.apply}</button>
                  <Link href="/numbers" className="btn btn-ghost h-11 px-4 text-sm">{t.catalog.reset}</Link>
                </div>
              </form>
            </FiltersDetails>
          </aside>

          {/* Results */}
          <section aria-live="polite">
            <p className="text-sm text-mist">
              {t.catalog.found}: <span className="font-display text-cream tnum">{result.total}</span>
            </p>
            {result.items.length === 0 ? (
              <div className="lux-card mt-6 grid place-items-center px-6 py-20 text-center">
                <p className="font-display text-xl">{t.catalog.empty}</p>
                <p className="mt-2 text-sm text-mist">{t.catalog.emptyHint}</p>
                <Link href="/numbers" className="btn btn-ghost mt-6 h-11 px-6 text-sm">{t.catalog.reset}</Link>
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {result.items.map((l) => (
                  <NumberRow key={l.id} listing={l} t={t} lang={lang} isFavorite={favs.has(l.id)} canBuy={canBuy} />
                ))}
              </div>
            )}
            {result.pages > 1 && (
              <nav className="mt-10 flex items-center justify-center gap-3" aria-label={t.catalog.page}>
                {result.page > 1 && <Link href={pageHref(result.page - 1)} className="btn btn-ghost h-11 px-5 text-sm">← {t.catalog.prev}</Link>}
                <span className="text-sm text-mist tnum">{t.catalog.page} {result.page} / {result.pages}</span>
                {result.page < result.pages && <Link href={pageHref(result.page + 1)} className="btn btn-ghost h-11 px-5 text-sm">{t.catalog.next} →</Link>}
              </nav>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function Select({ id, name, label, value, any, options }: { id: string; name: string; label: string; value?: string; any: string; options: [string, string][] }) {
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <select id={id} name={name} defaultValue={value ?? ""} className="field">
        <option value="">{any}</option>
        {options.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </div>
  );
}
