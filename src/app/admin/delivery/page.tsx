import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { dictionaries } from "@/lib/dictionary";
import { formatAmount, formatDateTime } from "@/lib/format";
import { formatNumber } from "@/lib/phone";
import { DELIVERY_STATUSES, districtName, orderTotal, regionName } from "@/lib/delivery";
import { DeliveryBadge, OrderStatusBadge, OwnershipBadge } from "@/components/OrderBadges";
import { AutoSubmit } from "@/components/AutoSubmit";
import type { Prisma } from "@/generated/prisma/client";

export const metadata = { title: "Доставка" };
const t = dictionaries.ru;

export default async function DeliveryOrders(props: PageProps<"/admin/delivery">) {
  await requireAdmin();
  const sp = await props.searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const status = one("status") || "ACTIVE";
  const ds = one("ds");
  const method = one("method");
  const q = one("q").replace(/\D/g, "").slice(0, 12);

  const where: Prisma.OrderWhereInput = {};
  if (status === "ACTIVE" || status === "COMPLETED" || status === "CANCELLED") where.status = status;
  if ((DELIVERY_STATUSES as readonly string[]).includes(ds)) where.deliveryStatus = ds as (typeof DELIVERY_STATUSES)[number];
  if (method === "TASHKENT" || method === "REGIONAL") where.deliveryMethod = method;
  if (q) where.OR = [{ number: { contains: q.replace(/^998/, "") } }, { phone: { contains: q.slice(-7) } }, ...(q.length <= 6 ? [{ ref: Number(q) }] : [])];

  const [orders, counts] = await Promise.all([
    db.order.findMany({ where, orderBy: { createdAt: "desc" }, include: { user: { select: { email: true } } }, take: 300 }),
    db.order.groupBy({ by: ["deliveryStatus"], where: { status: "ACTIVE" }, _count: true }),
  ]);
  const count = (s: string) => counts.find((c) => c.deliveryStatus === s)?._count ?? 0;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Заказы</p>
          <h1 className="mt-3 font-display text-3xl">Управление доставкой</h1>
        </div>
        <Link href="/admin/delivery/settings" className="btn btn-ghost h-11 px-6 text-sm">Настройки доставки</Link>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        {(["AWAITING_CONFIRMATION", "PREPARING", "IN_TRANSIT", "ISSUE"] as const).map((s) => (
          <Link key={s} href={`/admin/delivery?ds=${s}`} className={`lux-card lux-card-hover p-5 ${s === "ISSUE" && count(s) ? "ring-1 ring-red-400/50" : ""}`}>
            <p className="text-xs text-fog">{t.deliveryStatus[s]}</p>
            <p className="mt-2 font-display text-3xl tnum">{s === "IN_TRANSIT" ? count("IN_TRANSIT") + count("SENT_BY_POST") + count("COURIER_ASSIGNED") : count(s)}</p>
          </Link>
        ))}
      </div>

      <form method="get" className="mt-6 flex flex-wrap gap-3">
        <AutoSubmit />
        <input name="q" defaultValue={one("q")} placeholder="№ заказа, номер или телефон" className="field max-w-xs" />
        <select name="status" defaultValue={status} className="field w-auto">
          <option value="ACTIVE">Активные</option>
          <option value="COMPLETED">Завершённые</option>
          <option value="CANCELLED">Отменённые</option>
          <option value="ALL">Все</option>
        </select>
        <select name="ds" defaultValue={ds} className="field w-auto">
          <option value="">Любой статус доставки</option>
          {DELIVERY_STATUSES.map((s) => <option key={s} value={s}>{t.deliveryStatus[s]}</option>)}
        </select>
        <select name="method" defaultValue={method} className="field w-auto">
          <option value="">Любой способ</option>
          <option value="TASHKENT">Ташкент</option>
          <option value="REGIONAL">Регионы</option>
        </select>
        <button className="btn btn-ghost h-[46px] px-5 text-sm">Найти</button>
      </form>

      <div className="mt-6 space-y-3">
        {orders.length === 0 && <p className="lux-card px-6 py-12 text-center text-fog">Заказов нет.</p>}
        {orders.map((o) => (
          <Link key={o.id} href={`/admin/delivery/${o.id}`} className={`lux-card lux-card-hover grid gap-4 p-5 md:grid-cols-[1.1fr_1.4fr_auto] md:items-center ${o.deliveryStatus === "AWAITING_CONFIRMATION" && o.status === "ACTIVE" ? "ring-1 ring-gold-300/30" : ""}`}>
            <div>
              <p className="text-xs text-fog">#{o.ref} · {formatDateTime(o.createdAt)}</p>
              <p className="mt-1 font-display text-lg">{formatNumber(o.number)}</p>
              <p className="text-sm text-mist tnum">
                {formatAmount(orderTotal(o))} сум
                {!o.deliveryFeeConfirmed && <span className="ml-2 text-xs text-gold-300">доставка не подтверждена</span>}
              </p>
            </div>
            <div className="text-sm">
              <p className="text-cream">{o.fullName} · {o.phone}</p>
              <p className="mt-1 text-xs text-fog">
                {o.deliveryMethod === "TASHKENT" ? `Ташкент, ${districtName(o.district, "ru")}` : `${regionName(o.region, "ru")}, ${o.district}`} — {o.address}
              </p>
              {o.trackingNumber && <p className="mt-1 text-xs text-gold-200">Трек: {o.trackingNumber}</p>}
            </div>
            <div className="flex flex-wrap gap-1.5 md:justify-end">
              <OrderStatusBadge status={o.status} t={t} />
              <DeliveryBadge status={o.deliveryStatus} t={t} />
              <OwnershipBadge status={o.ownershipStatus} t={t} />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
