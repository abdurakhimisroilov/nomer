import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getDict } from "@/lib/i18n";
import { getSettings } from "@/lib/settings";
import { logout } from "@/app/actions/auth";
import { HeaderShell } from "./HeaderShell";
import { LangSwitch } from "./LangSwitch";
import { Emblem } from "./Emblem";

export async function Header() {
  const [{ t, lang }, s, user] = await Promise.all([getDict(), getSettings(), getCurrentUser()]);
  const tagline = lang === "uz" ? s.taglineUz : s.taglineRu;
  const links: [string, string][] = [
    ["/", t.nav.catalog],
    ["/numbers", t.catalog.filters],
    ["/#how", t.nav.how],
    ["/#faq", t.nav.faq],
    ...(user
      ? ([
          ["/account/orders", t.orders.title],
          ["/account/favorites", t.account.favorites],
          ["/account/listings", t.account.myListings],
          ["/account", t.account.profile],
          ...(user.role === "ADMIN" ? [["/admin", t.nav.admin]] : []),
        ] as [string, string][])
      : ([
          ["/login", t.nav.login],
          ["/register", t.nav.register],
        ] as [string, string][])),
  ];

  return (
    <HeaderShell
      menuLabel={t.nav.menu}
      menu={
        <nav className="lux-card grid gap-1 p-2 shadow-2xl shadow-black/50 sm:grid-cols-2">
          <div className="px-3 py-2 sm:hidden"><LangSwitch lang={lang} /></div>
          {links.map(([href, label]) => (
            <Link key={href} href={href} className="rounded-xl px-4 py-3 text-[0.95rem] font-semibold text-cream hover:bg-sky-500/20">
              {label}
            </Link>
          ))}
          {user && (
            <form action={logout} className="sm:col-span-2">
              <button className="w-full rounded-xl px-4 py-3 text-left text-[0.95rem] font-semibold text-mist hover:bg-white/5">{t.nav.logout}</button>
            </form>
          )}
        </nav>
      }
    >
      <Link href="/" className="flex min-w-0 items-center gap-3" aria-label={s.brandName}>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sky-100 shadow-[0_0_0_3px] shadow-sky-500/30">
          <Emblem className="h-7 w-7" />
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[0.95rem] font-extrabold text-white">{s.brandName}</span>
          <span className="block truncate text-xs text-mist">{tagline}</span>
        </span>
      </Link>
      <div className="ml-auto flex items-center gap-2">
        {s.contactPhone && (
          <a href={`tel:${s.contactPhone.replace(/[^\d+]/g, "")}`} aria-label={t.contact.call} title={s.contactPhone} className="grid h-10 w-10 place-items-center rounded-full bg-emerald-500 text-white shadow-[0_6px_18px_-6px] shadow-emerald-500/70 transition-transform hover:scale-105">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2Z" /></svg>
          </a>
        )}
        <span className="hidden sm:block"><LangSwitch lang={lang} /></span>
        <Link href={user ? "/account" : "/login"} aria-label={user ? t.nav.account : t.nav.login} title={user ? user.name : t.nav.login} className="grid h-10 w-10 place-items-center rounded-full border border-sky-300/20 bg-ink-800 text-sky-200 hover:border-sky-300/50">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>
        </Link>
      </div>
    </HeaderShell>
  );
}
