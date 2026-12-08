import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getDict } from "@/lib/i18n";
import { db } from "@/lib/db";
import { formatDate, formatPrice } from "@/lib/format";
import { formatNumber } from "@/lib/phone";
import { orderTotal } from "@/lib/delivery";
import { DeliveryBadge, OrderStatusBadge, OwnershipBadge } from "@/components/OrderBadges";

export default async function MyOrders() {
  const user = await requireUser("/account/orders");
  const { t, lang } = await getDict();
  const orders = await db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  if (orders.length === 0)
    return (
      <div className="lux-card grid place-items-center px-6 py-20 text-center">
        <p className="text-mist">{t.orders.empty}</p>
        <Link href="/numbers" className="btn btn-primary mt-6 h-11 px-6 text-sm">{t.nav.catalog}</Link>
      </div>
    );
  return (
    <div className="space-y-4">
      {orders.map((o) => (
        <Link key={o.id} href={`/account/orders/${o.ref}`} className="lux-card lux-card-hover flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <p className="text-xs text-fog">{t.orders.order} #{o.ref} · {formatDate(o.createdAt, lang)}</p>
            <p className="mt-1 font-display text-xl">{formatNumber(o.number)}</p>
            <p className="mt-1 text-sm text-mist tnum">{t.checkout.total}: {formatPrice(orderTotal(o), lang)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <OrderStatusBadge status={o.status} t={t} />
            <DeliveryBadge status={o.deliveryStatus} t={t} />
            <OwnershipBadge status={o.ownershipStatus} t={t} />
          </div>
        </Link>
      ))}
    </div>
  );
}
