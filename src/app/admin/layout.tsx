import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { db } from "@/lib/db";
import { logout } from "@/app/actions/auth";
import { Logo } from "@/components/Emblem";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return { title: { default: "Админ-панель", template: `%s · Админ · ${s.brandName}` }, robots: { index: false, follow: false } };
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const [s, newInquiries, pending, newOrders] = await Promise.all([
    getSettings(),
    db.inquiry.count({ where: { status: "NEW" } }),
    db.listing.count({ where: { published: false, sellerId: { not: null } } }),
    db.order.count({ where: { status: "ACTIVE", deliveryStatus: "AWAITING_CONFIRMATION" } }),
  ]);
  const nav: [string, string, number?][] = [
    ["/admin", "Обзор"],
    ["/admin/listings", "Номера", pending],
    ["/admin/listings/new", "Добавить номер"],
    ["/admin/delivery", "Доставка", newOrders],
    ["/admin/inquiries", "Заявки", newInquiries],
    ["/admin/users", "Пользователи"],
    ["/admin/categories", "Категории"],
    ["/admin/settings", "Настройки"],
  ];
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="border-b border-white/5 bg-ink-900 lg:sticky lg:top-0 lg:h-dvh lg:border-r lg:border-b-0">
        <div className="flex h-full flex-col gap-6 p-5">
          <Link href="/admin"><Logo brand={s.brandName} /></Link>
          <nav className="flex gap-1 overflow-x-auto lg:flex-col">
            {nav.map(([href, label, badge]) => (
              <Link key={href} href={href} className="flex shrink-0 items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm text-mist transition-colors hover:bg-white/5 hover:text-cream">
                {label}
                {badge ? <span className="rounded-full bg-gold-300 px-2 py-0.5 text-[0.65rem] font-bold text-ink-950">{badge}</span> : null}
              </Link>
            ))}
          </nav>
          <div className="mt-auto hidden space-y-2 text-xs text-fog lg:block">
            <p className="truncate">{admin.email}</p>
            <Link href="/" className="block hover:text-cream">← На сайт</Link>
            <form action={logout}><button className="hover:text-cream">Выйти</button></form>
          </div>
        </div>
      </aside>
      <main className="min-w-0 px-5 py-8 lg:px-10 lg:py-10">{children}</main>
    </div>
  );
}
