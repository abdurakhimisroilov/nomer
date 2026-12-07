import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getDict } from "@/lib/i18n";
import { getSettings } from "@/lib/settings";
import { logout } from "@/app/actions/auth";
import { HeaderShell } from "./HeaderShell";
import { LangSwitch } from "./LangSwitch";
import { Logo } from "./Emblem";

export async function Header() {
  const [{ t, lang }, settings, user] = await Promise.all([getDict(), getSettings(), getCurrentUser()]);
  const links = [
    { href: "/numbers", label: t.nav.catalog },
    { href: "/#categories", label: t.nav.categories },
    { href: "/#how", label: t.nav.how },
    { href: "/#faq", label: t.nav.faq },
  ];
  const authLinks = user ? (
    <>
      {user.role === "ADMIN" && (
        <Link href="/admin" className="btn btn-ghost h-10 px-4 text-xs">
          {t.nav.admin}
        </Link>
      )}
      <Link href="/account" className="btn btn-gold h-10 px-5 text-xs">
        {t.nav.account}
      </Link>
      <form action={logout}>
        <button className="btn h-10 px-3 text-xs text-mist hover:text-cream">{t.nav.logout}</button>
      </form>
    </>
  ) : (
    <>
      <Link href="/login" className="btn h-10 px-4 text-xs text-mist hover:text-cream">
        {t.nav.login}
      </Link>
      <Link href="/register" className="btn btn-gold h-10 px-5 text-xs">
        {t.nav.register}
      </Link>
    </>
  );

  return (
    <HeaderShell
      menuLabel={t.nav.menu}
      mobile={
        <nav className="flex flex-col gap-1 px-5 pt-2 pb-6">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-xl px-3 py-3 font-display text-lg text-cream hover:bg-white/5">
              {l.label}
            </Link>
          ))}
          <div className="divider-gold my-3" />
          <div className="flex flex-wrap items-center gap-2">
            <LangSwitch lang={lang} />
            {authLinks}
          </div>
        </nav>
      }
    >
      <Link href="/" aria-label={settings.brandName}>
        <Logo brand={settings.brandName} />
      </Link>
      <nav className="hidden items-center gap-1 lg:flex">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="relative rounded-full px-4 py-2 text-sm text-mist transition-colors hover:text-cream after:absolute after:inset-x-4 after:bottom-1 after:h-px after:origin-left after:scale-x-0 after:bg-gold-300 after:transition-transform after:duration-500 hover:after:scale-x-100">
            {l.label}
          </Link>
        ))}
      </nav>
      <div className="hidden items-center gap-2 lg:flex">
        <LangSwitch lang={lang} />
        {authLinks}
      </div>
    </HeaderShell>
  );
}
