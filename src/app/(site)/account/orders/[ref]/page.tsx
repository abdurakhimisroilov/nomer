import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getDict } from "@/lib/i18n";
import { db } from "@/lib/db";
import { formatDate, formatDateTime, formatPrice } from "@/lib/format";
import { districtName, orderTotal, regionName } from "@/lib/delivery";
import { cancelOwnOrder } from "@/app/actions/orders";
import { ConfirmButton } from "@/components/Forms";
import { NumberDisplay } from "@/components/NumberDisplay";
import { DeliveryBadge, OrderStatusBadge, OwnershipBadge } from "@/components/OrderBadges";

const TASHKENT_FLOW = ["AWAITING_CONFIRMATION", "PREPARING", "READY", "COURIER_ASSIGNED", "IN_TRANSIT", "DELIVERED"];
const REGIONAL_FLOW = ["AWAITING_CONFIRMATION", "PREPARING", "READY", "SENT_BY_POST", "DELIVERED"];

export default async function OrderPage(props: PageProps<"/account/orders/[ref]">) {
  const { ref } = await props.params;
  const sp = await props.searchParams;
  const user = await requireUser("/account/orders");
  const n = Number.parseInt(ref, 10);
  if (!Number.isFinite(n)) notFound();
  const order = await db.order.findFirst({ where: { ref: n, userId: user.id }, include: { events: { orderBy: { createdAt: "asc" } } } });
  if (!order) notFound();
  const { t, lang } = await getDict();

  const flow = order.deliveryMethod === "TASHKENT" ? TASHKENT_FLOW : REGIONAL_FLOW;
  const current = order.deliveryStatus === "ISSUE" ? -1 : flow.indexOf(order.deliveryStatus);
  const feeKnown = order.deliveryFee !== null;
  const address =
    order.deliveryMethod === "TASHKENT"
      ? `${t.checkout.tashkent}: ${districtName(order.district, lang)}, ${order.address}`
      : `${regionName(order.region, lang)}, ${order.district}, ${order.address}`;

  const eventText = (kind: string, value: string | null) => {
    const base = t.orders.events[kind] ?? kind;
    if (kind === "delivery" && value) return `${base}: ${t.deliveryStatus[value] ?? value}`;
    if (kind === "ownership" && value) return `${base}: ${t.ownershipStatus[value] ?? value}`;
    if (kind === "fee" && value && /^\d+$/.test(value)) return `${base}: ${formatPrice(BigInt(value), lang)}`;
    if ((kind === "tracking" || kind === "courier") && value) return `${base}: ${value}`;
    return base;
  };

  return (
    <div className="space-y-6">
      {sp.new && (
        <div className="relative overflow-hidden rounded-3xl border border-emerald-400/30 bg-emerald-500/10 p-6 sm:p-8">
          <div className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-emerald-400/20 blur-3xl" />
          <p className="font-display text-2xl text-emerald-200">✓ {t.orders.placed}</p>
          <p className="mt-2 text-sm text-mist">{t.orders.placedSub}</p>
        </div>
      )}

      <section className="lux-card p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs text-fog">{t.orders.order} #{order.ref} · {t.orders.created} {formatDate(order.createdAt, lang)}</p>
            <div className="mt-3"><NumberDisplay number={order.number} size="lg" /></div>
          </div>
          <OrderStatusBadge status={order.status} t={t} />
        </div>

        {/* Delivery progress */}
        <div className="mt-8">
          <div className="flex items-center justify-between gap-3">
            <p className="label !mb-0">{t.orders.deliveryStatus}</p>
            <DeliveryBadge status={order.deliveryStatus} t={t} />
          </div>
          {order.status !== "CANCELLED" && (
            <ol className="mt-5 grid gap-2" style={{ gridTemplateColumns: `repeat(${flow.length}, minmax(0, 1fr))` }}>
              {flow.map((s, i) => {
                const done = current >= i;
                return (
                  <li key={s} className="flex flex-col gap-2">
                    <span className={`h-1.5 rounded-full transition-colors ${done ? "bg-gradient-to-r from-gold-400 to-gold-200" : "bg-white/10"}`} />
                    <span className={`hidden text-[0.68rem] leading-tight sm:block ${current === i ? "text-gold-200" : done ? "text-mist" : "text-fog"}`}>{t.deliveryStatus[s]}</span>
                  </li>
                );
              })}
            </ol>
          )}
          {order.deliveryStatus === "ISSUE" && <p className="mt-4 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">{t.deliveryStatus.ISSUE}</p>}
          <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
            {order.trackingNumber && <Info label={t.orders.tracking} value={`${order.trackingNumber}${order.postalService ? ` · ${order.postalService}` : ""}`} mono />}
            {order.courierName && <Info label={t.orders.courier} value={`${order.courierName}${order.courierPhone ? ` · ${order.courierPhone}` : ""}`} />}
            <Info label={t.orders.recipient} value={`${order.fullName} · ${order.phone}`} />
            <Info label={t.orders.address} value={address} />
            {order.instructions && <Info label={t.checkout.instructions} value={order.instructions} />}
          </dl>
          {order.customerComment && (
            <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <p className="label">{t.orders.comment}</p>
              <p className="whitespace-pre-line text-sm text-cream">{order.customerComment}</p>
            </div>
          )}
        </div>
      </section>

      {/* Ownership transfer — separate from delivery */}
      <section className="rounded-3xl border border-gold-300/25 bg-gold-300/[0.06] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg">{t.orders.ownershipStatus}</h2>
          <OwnershipBadge status={order.ownershipStatus} t={t} />
        </div>
        <p className="mt-3 text-sm leading-relaxed text-mist">{t.checkout.ownershipText}</p>
        {order.ownershipNote && <p className="mt-3 whitespace-pre-line text-sm text-cream">{order.ownershipNote}</p>}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="lux-card p-6 sm:p-8">
          <h2 className="font-display text-lg">{t.checkout.summary}</h2>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-mist">{t.checkout.numberPrice}</dt><dd className="tnum">{formatPrice(order.numberPrice, lang)}</dd></div>
            <div className="flex justify-between gap-4">
              <dt className="text-mist">{t.checkout.delivery}</dt>
              <dd className="text-right tnum">
                {feeKnown ? formatPrice(order.deliveryFee!, lang) : <span className="text-gold-200">{t.checkout.feeConfirm}</span>}
                <span className={`block text-xs ${order.deliveryFeeConfirmed ? "text-emerald-300" : "text-gold-300"}`}>
                  {order.deliveryFeeConfirmed ? t.orders.feeConfirmed : feeKnown ? t.checkout.feeEstimate : ""}
                </span>
              </dd>
            </div>
          </dl>
          <div className="divider-gold my-5" />
          <div className="flex items-end justify-between">
            <span className="text-sm text-mist">{t.checkout.total}</span>
            <span className="font-display text-2xl whitespace-nowrap text-gold tnum">{formatPrice(orderTotal(order), lang)}</span>
          </div>
          {!order.deliveryFeeConfirmed && <p className="mt-3 text-xs text-gold-200/90">{t.checkout.totalNote}</p>}
          {order.status === "ACTIVE" && order.deliveryStatus === "AWAITING_CONFIRMATION" && (
            <form action={cancelOwnOrder} className="mt-6">
              <input type="hidden" name="id" value={order.id} />
              <ConfirmButton label={t.orders.cancel} confirmLabel={t.orders.cancelConfirm} className="btn btn-danger h-10 px-4 text-sm" />
            </form>
          )}
        </section>

        <section className="lux-card p-6 sm:p-8">
          <h2 className="font-display text-lg">{t.orders.history}</h2>
          <ol className="mt-5 space-y-4 border-l border-gold-300/20 pl-5">
            {order.events.map((e) => (
              <li key={e.id} className="relative">
                <span className="absolute top-1.5 -left-[25px] h-2.5 w-2.5 rounded-full bg-gold-300 shadow-[0_0_10px] shadow-gold-300/60" />
                <p className="text-sm text-cream">{eventText(e.kind, e.value)}</p>
                <p className="text-xs text-fog">{formatDateTime(e.createdAt)}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <Link href="/account/orders" className="inline-block text-sm text-fog hover:text-cream">← {t.orders.title}</Link>
    </div>
  );
}

function Info({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-[0.65rem] font-semibold tracking-[0.16em] text-fog uppercase">{label}</dt>
      <dd className={`mt-1 text-cream ${mono ? "font-display tracking-wide" : ""}`}>{value}</dd>
    </div>
  );
}
