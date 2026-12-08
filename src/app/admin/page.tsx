import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatAmount, formatDateTime } from "@/lib/format";
import { formatNumber } from "@/lib/phone";
import { telegramConfigured } from "@/lib/telegram";

export const metadata = { title: "Обзор" };

export default async function AdminHome() {
  await requireAdmin();
  const [ordersActive, ordersAwaiting, ordersCompleted, byStatus, unpublished, users, inquiriesNew, inquiriesTotal, favorites, views, inventory, top, recentInq] = await Promise.all([
    db.order.count({ where: { status: "ACTIVE" } }),
    db.order.count({ where: { status: "ACTIVE", deliveryStatus: "AWAITING_CONFIRMATION" } }),
    db.order.count({ where: { status: "COMPLETED" } }),
    db.listing.groupBy({ by: ["status"], _count: true }),
    db.listing.count({ where: { published: false } }),
    db.user.count(),
    db.inquiry.count({ where: { status: "NEW" } }),
    db.inquiry.count(),
    db.favorite.count(),
    db.listing.aggregate({ _sum: { views: true } }),
    db.listing.aggregate({ _sum: { price: true }, where: { status: "AVAILABLE", published: true } }),
    db.listing.findMany({ orderBy: { views: "desc" }, take: 5, include: { _count: { select: { favorites: true, inquiries: true } } } }),
    db.inquiry.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
  ]);
  const count = (s: string) => byStatus.find((b) => b.status === s)?._count ?? 0;
  const stats: [string, string, string?][] = [
    ["В продаже", String(count("AVAILABLE")), "/admin/listings?status=AVAILABLE"],
    ["Забронировано", String(count("RESERVED")), "/admin/listings?status=RESERVED"],
    ["Продано", String(count("SOLD")), "/admin/listings?status=SOLD"],
    ["Скрыто / модерация", String(unpublished), "/admin/listings?published=no"],
    ["Новые заявки", `${inquiriesNew} / ${inquiriesTotal}`, "/admin/inquiries"],
    ["Пользователи", String(users), "/admin/users"],
    ["Заказы: ждут подтверждения", String(ordersAwaiting), "/admin/delivery?ds=AWAITING_CONFIRMATION"],
    ["Заказы активные / завершённые", `${ordersActive} / ${ordersCompleted}`, "/admin/delivery"],
    ["В избранном", String(favorites)],
    ["Просмотры", String(views._sum.views ?? 0)],
  ];
  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Админ-панель</p>
          <h1 className="mt-3 font-display text-3xl">Обзор</h1>
        </div>
        <Link href="/admin/listings/new" className="btn btn-primary h-11 px-6 text-sm">+ Добавить номер</Link>
      </header>

      {!telegramConfigured() && (
        <p className="rounded-xl border border-sky-300/30 bg-sky-300/10 px-4 py-3 text-sm text-sky-100">
          Telegram-бот не настроен: заявки сохраняются здесь, но уведомления в Telegram не отправляются. Добавьте TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID в .env сервера.
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([label, value, href]) => {
          const inner = (
            <>
              <p className="text-xs text-fog">{label}</p>
              <p className="mt-2 font-display text-3xl tnum">{value}</p>
            </>
          );
          return href ? (
            <Link key={label} href={href} className="lux-card lux-card-hover p-5">{inner}</Link>
          ) : (
            <div key={label} className="lux-card p-5">{inner}</div>
          );
        })}
      </div>
      <div className="lux-card p-6">
        <p className="text-xs text-fog">Стоимость номеров в продаже (с указанной ценой)</p>
        <p className="mt-2 font-display text-3xl text-accent tnum">{formatAmount(inventory._sum.price ?? 0n)} сум</p>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="lux-card p-6">
          <h2 className="font-display text-lg">Самые просматриваемые</h2>
          <table className="mt-4 w-full text-sm">
            <thead className="text-left text-xs text-fog"><tr><th className="py-2 font-normal">Номер</th><th className="font-normal">Просм.</th><th className="font-normal">♥</th><th className="font-normal">Заявки</th></tr></thead>
            <tbody>
              {top.map((l) => (
                <tr key={l.id} className="border-t border-white/5">
                  <td className="py-2.5"><Link className="hover:text-sky-200" href={`/admin/listings/${l.id}`}>{formatNumber(l.number)}</Link></td>
                  <td className="tnum">{l.views}</td><td className="tnum">{l._count.favorites}</td><td className="tnum">{l._count.inquiries}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="lux-card p-6">
          <div className="flex items-center justify-between"><h2 className="font-display text-lg">Последние заявки</h2><Link href="/admin/inquiries" className="text-xs text-sky-300">Все →</Link></div>
          {recentInq.length === 0 ? <p className="mt-4 text-sm text-fog">Заявок пока нет.</p> : (
            <ul className="mt-4 divide-y divide-white/5 text-sm">
              {recentInq.map((q) => (
                <li key={q.id} className="flex justify-between gap-4 py-2.5">
                  <span><span className="text-cream">{q.name}</span> <span className="text-fog">· {q.contact}</span></span>
                  <span className="shrink-0 text-xs text-fog">{formatNumber(q.number)} · {formatDateTime(q.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
