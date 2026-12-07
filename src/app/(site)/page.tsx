import Link from "next/link";
import { db } from "@/lib/db";
import { getDict } from "@/lib/i18n";
import { getSettings, siteUrl } from "@/lib/settings";
import { getCurrentUser } from "@/lib/auth";
import { favoriteIdsFor, listingCardInclude } from "@/lib/listings";
import { formatPrice } from "@/lib/format";
import { OPERATOR_NAMES } from "@/lib/phone";
import { NumberCard } from "@/components/NumberCard";
import { NumberDisplay } from "@/components/NumberDisplay";
import { SearchBar } from "@/components/SearchBar";
import { Emblem } from "@/components/Emblem";

const tierStyle: Record<string, string> = {
  bronze: "from-[#7a4a2a] via-[#c58a5c] to-[#5a3520]",
  silver: "from-[#6b7178] via-[#e6e9ec] to-[#80868d]",
  gold: "from-[#8a6f3d] via-[#f6ecd2] to-[#a88a4e]",
  platinum: "from-[#8fa3a8] via-[#f4fbfb] to-[#7e9499]",
  vip: "from-[#0b6b4d] via-[#6ee3b4] to-[#0b6b4d]",
};
const categoryGlyph: Record<string, string> = {
  repeating: "7777",
  mirror: "1221",
  combination: "1234",
  vip: "VIP",
  bronze: "III",
  silver: "II",
  gold: "I",
  platinum: "∞",
};

export default async function Home() {
  const user = await getCurrentUser();
  const [{ t, lang }, settings, categories, featured, recent, total, favs] = await Promise.all([
    getDict(),
    getSettings(),
    db.category.findMany({
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { listings: { where: { published: true, status: { not: "SOLD" } } } } } },
    }),
    db.listing.findMany({
      where: { published: true, featured: true, status: { not: "SOLD" } },
      orderBy: [{ price: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
      include: listingCardInclude,
      take: 6,
    }),
    db.listing.findMany({
      where: { published: true, status: { not: "SOLD" } },
      orderBy: { createdAt: "desc" },
      include: listingCardInclude,
      take: 6,
    }),
    db.listing.count({ where: { published: true, status: { not: "SOLD" } } }),
    favoriteIdsFor(user?.id),
  ]);
  const showcase = featured.slice(0, 3);
  const tagline = lang === "uz" ? settings.taglineUz : settings.taglineRu;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: settings.brandName,
        url: siteUrl(),
        potentialAction: {
          "@type": "SearchAction",
          target: `${siteUrl()}/numbers?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: t.home.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="relative isolate overflow-hidden pt-[72px]">
        <div className="aurora" />
        <div className="grid-lines" />
        <div className="grain" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-5 pt-16 pb-24 lg:grid-cols-[1.15fr_0.85fr] lg:px-8 lg:pt-24 lg:pb-32">
          <div>
            <p className="eyebrow animate-rise">{t.hero.eyebrow}</p>
            <h1 className="mt-7 font-display text-[2.15rem] leading-[1.08] font-medium tracking-tight sm:text-5xl lg:text-[3.9rem]">
              {t.hero.title.map((line, i) => (
                <span key={i} className="block overflow-hidden pb-1">
                  <span className={`block animate-rise ${i === 2 ? "text-gold text-gold-anim" : ""}`} style={{ animationDelay: `${0.12 + i * 0.14}s` }}>
                    {line}
                  </span>
                </span>
              ))}
            </h1>
            <p className="mt-7 max-w-xl animate-rise text-lg leading-relaxed text-mist [animation-delay:.6s]">{t.hero.subtitle}</p>
            <p className="mt-2 animate-rise font-display text-sm tracking-wide text-gold-300/80 [animation-delay:.7s]">{tagline}</p>
            <div className="mt-10 max-w-2xl animate-rise [animation-delay:.8s]">
              <SearchBar placeholder={t.hero.searchPlaceholder} cta={t.hero.cta} hint={t.hero.searchHint} />
            </div>
            <dl className="mt-12 grid max-w-lg animate-rise grid-cols-3 gap-6 [animation-delay:1s]">
              {[
                [String(total), t.hero.statNumbers],
                [String(OPERATOR_NAMES.length), t.hero.statOperators],
                ["100%", t.hero.statSafe],
              ].map(([v, l]) => (
                <div key={l} className="border-l border-gold-300/20 pl-4">
                  <dt className="sr-only">{l}</dt>
                  <dd className="font-display text-2xl text-cream">{v}</dd>
                  <dd className="mt-1 text-xs leading-snug text-fog">{l}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Floating showcase of the top featured numbers */}
          <div className="relative hidden h-[460px] lg:block" aria-hidden="true">
            <div className="absolute top-1/2 left-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold-300/10 [animation:spin-slow_60s_linear_infinite]">
              <span className="absolute -top-1 left-1/2 h-2 w-2 rounded-full bg-gold-300 shadow-[0_0_16px_4px] shadow-gold-300/50" />
            </div>
            <div className="absolute top-1/2 left-1/2 h-[260px] w-[260px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-emerald-400/10" />
            {showcase.map((l, i) => (
              <div
                key={l.id}
                className="glass absolute w-[330px] animate-rise rounded-3xl p-6 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9)]"
                style={{
                  top: `${[8, 38, 68][i]}%`,
                  left: `${[2, 22, 6][i]}%`,
                  transform: `translateY(-50%) rotate(${[-4, 3, -2][i]}deg)`,
                  animationDelay: `${0.5 + i * 0.18}s`,
                  zIndex: 3 - i,
                  opacity: 1 - i * 0.12,
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[0.65rem] font-semibold tracking-[0.2em] text-gold-300 uppercase">{l.operator}</span>
                  <Emblem className="h-6 w-6 opacity-70" />
                </div>
                <div className="mt-4">
                  <NumberDisplay number={l.number} />
                </div>
                <p className="mt-3 font-display text-sm text-mist">{formatPrice(l.price, lang) ?? t.listing.onRequest}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="divider-gold" />
      </section>

      {/* ── Categories ───────────────────────────────────────── */}
      <section id="categories" className="mx-auto max-w-7xl scroll-mt-24 px-5 pt-24 lg:px-8">
        <SectionHead title={t.home.categoriesTitle} sub={t.home.categoriesSub} />
        <div className="mt-12 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/numbers?category=${c.slug}`}
              className="lux-card lux-card-hover group flex min-h-40 flex-col justify-between overflow-hidden p-5 sm:p-6"
            >
              <span
                className={`font-display text-3xl font-light sm:text-4xl ${tierStyle[c.slug] ? `bg-gradient-to-r bg-clip-text text-transparent ${tierStyle[c.slug]}` : "text-gold"}`}
              >
                {categoryGlyph[c.slug] ?? "◆"}
              </span>
              <span>
                <span className="block font-display text-sm text-cream sm:text-base">{lang === "uz" ? c.nameUz : c.nameRu}</span>
                <span className="mt-1 flex items-center justify-between text-xs text-fog">
                  <span className="tnum">{c._count.listings}</span>
                  <span className="text-gold-300 transition-transform duration-500 group-hover:translate-x-1">→</span>
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Featured ─────────────────────────────────────────── */}
      {featured.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 pt-28 lg:px-8">
          <SectionHead title={t.home.featuredTitle} sub={t.home.featuredSub} link={{ href: "/numbers", label: t.home.viewAll }} />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((l) => (
              <NumberCard key={l.id} listing={l} t={t} lang={lang} isFavorite={favs.has(l.id)} />
            ))}
          </div>
        </section>
      )}

      {/* ── Recent ───────────────────────────────────────────── */}
      {recent.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 pt-28 lg:px-8">
          <SectionHead title={t.home.recentTitle} sub={t.home.recentSub} link={{ href: "/numbers?sort=new", label: t.home.viewAll }} />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {recent.map((l) => (
              <NumberCard key={l.id} listing={l} t={t} lang={lang} isFavorite={favs.has(l.id)} />
            ))}
          </div>
        </section>
      )}

      {/* ── How it works ─────────────────────────────────────── */}
      <section id="how" className="mx-auto max-w-7xl scroll-mt-24 px-5 pt-32 lg:px-8">
        <SectionHead title={t.home.howTitle} />
        <ol className="mt-14 grid gap-px overflow-hidden rounded-3xl border border-white/5 bg-white/5 md:grid-cols-2 lg:grid-cols-4">
          {t.home.howSteps.map(([title, text], i) => (
            <li key={title} className="group relative bg-ink-900 p-8 transition-colors duration-500 hover:bg-ink-850">
              <span className="font-display text-5xl font-light text-gold opacity-80">0{i + 1}</span>
              <h3 className="mt-8 font-display text-lg text-cream">{title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-mist">{text}</p>
              <span className="absolute inset-x-8 bottom-0 h-px origin-left scale-x-0 bg-gradient-to-r from-gold-300 to-transparent transition-transform duration-700 group-hover:scale-x-100" />
            </li>
          ))}
        </ol>
      </section>

      {/* ── Trust ────────────────────────────────────────────── */}
      <section className="relative mx-auto mt-32 max-w-7xl px-5 lg:px-8">
        <div className="relative isolate overflow-hidden rounded-[2rem] border border-emerald-400/10 bg-emerald-deep px-6 py-14 sm:px-12 lg:py-20">
          <div className="grid-lines opacity-60" />
          <div className="pointer-events-none absolute -top-40 -right-40 h-96 w-96 rounded-full bg-gold-300/10 blur-3xl" />
          <div className="relative grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="eyebrow">{settings.brandName}</p>
              <h2 className="mt-5 font-display text-3xl leading-tight sm:text-4xl">{t.home.trustTitle}</h2>
              <svg viewBox="0 0 64 64" className="mt-10 h-20 w-20" fill="none" aria-hidden="true">
                <path d="M32 4 8 14v16c0 15 10 26 24 30 14-4 24-15 24-30V14L32 4Z" stroke="url(#sh)" strokeWidth="1.5" />
                <path d="m21 32 8 8 15-16" stroke="#6ee3b4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <defs>
                  <linearGradient id="sh" x1="0" y1="0" x2="1" y2="1">
                    <stop stopColor="#f6ecd2" />
                    <stop offset="1" stopColor="#a88a4e" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <ul className="grid gap-8 sm:grid-cols-2">
              {t.home.trustItems.map(([title, text]) => (
                <li key={title}>
                  <span className="block h-px w-10 bg-gold-300" />
                  <h3 className="mt-5 font-display text-base text-cream">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-mist">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────── */}
      <section id="faq" className="mx-auto max-w-3xl scroll-mt-24 px-5 pt-32 lg:px-8">
        <SectionHead title={t.home.faqTitle} center />
        <div className="mt-12 space-y-3">
          {t.home.faq.map(([q, a]) => (
            <details key={q} className="group lux-card overflow-hidden px-6 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 font-display text-[0.95rem] text-cream">
                {q}
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-gold-300/25 text-gold-300 transition-transform duration-500 group-open:rotate-45">+</span>
              </summary>
              <p className="pb-6 text-sm leading-relaxed text-mist">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}

function SectionHead({ title, sub, link, center }: { title: string; sub?: string; link?: { href: string; label: string }; center?: boolean }) {
  return (
    <div className={`flex flex-wrap items-end justify-between gap-6 ${center ? "justify-center text-center" : ""}`}>
      <div>
        <h2 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">{title}</h2>
        {sub && <p className="mt-3 text-mist">{sub}</p>}
      </div>
      {link && (
        <Link href={link.href} className="btn btn-ghost h-11 px-6 text-sm">
          {link.label} <span className="text-gold-300">→</span>
        </Link>
      )}
    </div>
  );
}
