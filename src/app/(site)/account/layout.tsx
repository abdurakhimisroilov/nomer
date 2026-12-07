import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getDict } from "@/lib/i18n";

export const metadata = { robots: { index: false } };

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const { t } = await getDict();
  const tabs = [
    ["/account", t.account.profile],
    ["/account/orders", t.orders.title],
    ["/account/favorites", t.account.favorites],
    ["/account/listings", t.account.myListings],
  ];
  return (
    <div className="relative pt-[72px]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-80 overflow-hidden"><div className="aurora opacity-50" /></div>
      <div className="relative mx-auto max-w-5xl px-5 pt-14 lg:px-8">
        <p className="eyebrow">{user.email}</p>
        <h1 className="mt-4 font-display text-4xl font-medium">{t.account.title}</h1>
        <nav className="mt-8 flex flex-wrap gap-2">
          {tabs.map(([href, label]) => (
            <Link key={href} href={href} className="btn btn-ghost h-10 px-5 text-sm">{label}</Link>
          ))}
          <Link href="/account/listings/new" className="btn btn-emerald h-10 px-5 text-sm">+ {t.account.addListing}</Link>
        </nav>
        <div className="mt-10">{children}</div>
      </div>
    </div>
  );
}
