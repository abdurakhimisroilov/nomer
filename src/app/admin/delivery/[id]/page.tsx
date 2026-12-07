import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { dictionaries } from "@/lib/dictionary";
import { formatAmount, formatDateTime } from "@/lib/format";
import { formatNumber } from "@/lib/phone";
import { DELIVERY_STATUSES, districtName, getDeliveryConfig, orderTotal, OWNERSHIP_STATUSES, regionName } from "@/lib/delivery";
import { cancelOrder, markDelivered } from "@/app/actions/delivery-admin";
import { CompleteOrderButton, OrderForm } from "@/components/admin/OrderForms";
import { ConfirmButton } from "@/components/Forms";
import { DeliveryBadge, OrderStatusBadge, OwnershipBadge } from "@/components/OrderBadges";

export const metadata = { title: "Заказ" };
const t = dictionaries.ru;

export default async function AdminOrder(props: PageProps<"/admin/delivery/[id]">) {
  await requireAdmin();
  const { id } = await props.params;
  const [o, cfg] = await Promise.all([
    db.order.findUnique({
      where: { id },
      include: { user: true, listing: { select: { id: true, ref: true, status: true } }, events: { orderBy: { createdAt: "desc" } } },
    }),
    getDeliveryConfig(),
  ]);
  if (!o) notFound();
  const active = o.status === "ACTIVE";
  const ready = o.deliveryStatus === "DELIVERED" && o.ownershipStatus === "VERIFIED" && (o.deliveryFee === null || o.deliveryFeeConfirmed);

  const event = (kind: string, value: string | null) => {
    const base = t.orders.events[kind] ?? kind;
    if (kind === "delivery" && value) return `${base}: ${t.deliveryStatus[value]}`;
    if (kind === "ownership" && value) return `${base}: ${t.ownershipStatus[value]}`;
    if (kind === "fee" && value) return `${base}: ${/^\d+$/.test(value) ? formatAmount(BigInt(value)) + " сум" : value}`;
    if (kind === "cancelled" && value) return `${base} (${value === "customer" ? "покупателем" : "администратором"})`;
    return value ? `${base}: ${value}` : base;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/admin/delivery" className="text-xs text-fog hover:text-cream">← Все заказы</Link>
          <h1 className="mt-3 font-display text-3xl">Заказ #{o.ref}</h1>
          <p className="mt-1 text-sm text-fog">{formatDateTime(o.createdAt)} · {o.user.name} ({o.user.email})</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <OrderStatusBadge status={o.status} t={t} />
          <DeliveryBadge status={o.deliveryStatus} t={t} />
          <OwnershipBadge status={o.ownershipStatus} t={t} />
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="lux-card grid gap-6 p-6 sm:grid-cols-2">
            <div>
              <p className="label">Номер</p>
              <p className="font-display text-2xl">{formatNumber(o.number)}</p>
              {o.listing ? (
                <Link href={`/admin/listings/${o.listing.id}`} className="text-xs text-gold-300">Объявление #{o.listing.ref} · {t.status[o.listing.status]}</Link>
              ) : (
                <p className="text-xs text-fog">объявление удалено</p>
              )}
            </div>
            <div>
              <p className="label">Получатель</p>
              <p className="text-cream">{o.fullName}</p>
              <a href={`tel:${o.phone.replace(/[^\d+]/g, "")}`} className="text-sm text-gold-200">{o.phone}</a>
            </div>
            <div className="sm:col-span-2">
              <p className="label">{o.deliveryMethod === "TASHKENT" ? "Доставка по Ташкенту" : "Доставка в регион (почта)"}</p>
              <p className="text-cream">
                {o.deliveryMethod === "TASHKENT"
                  ? `${districtName(o.district, "ru")} район, ${o.address}`
                  : `${regionName(o.region, "ru")}, ${o.district}, ${o.address}`}
              </p>
              {o.postalService && <p className="text-sm text-mist">Служба: {o.postalService}</p>}
              {o.instructions && <p className="mt-2 rounded-xl bg-white/[0.03] p-3 text-sm text-mist">Указания: {o.instructions}</p>}
            </div>
          </section>

          <section className="lux-card p-6">
            <h2 className="font-display text-lg">Управление заказом</h2>
            <div className="mt-6">
              <OrderForm
                disabled={!active}
                deliveryOptions={DELIVERY_STATUSES.map((s) => [s, t.deliveryStatus[s]])}
                ownershipOptions={OWNERSHIP_STATUSES.map((s) => [s, t.ownershipStatus[s]])}
                postalServices={cfg.postalServices}
                o={{
                  id: o.id,
                  deliveryStatus: o.deliveryStatus,
                  ownershipStatus: o.ownershipStatus,
                  deliveryFee: o.deliveryFee?.toString() ?? "",
                  deliveryFeeConfirmed: o.deliveryFeeConfirmed,
                  trackingNumber: o.trackingNumber ?? "",
                  postalService: o.postalService ?? "",
                  courierName: o.courierName ?? "",
                  courierPhone: o.courierPhone ?? "",
                  customerComment: o.customerComment ?? "",
                  internalNote: o.internalNote ?? "",
                  ownershipNote: o.ownershipNote ?? "",
                  regional: o.deliveryMethod === "REGIONAL",
                }}
              />
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="glass rounded-3xl p-6">
            <p className="label">Сумма</p>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-mist">Номер</dt><dd className="tnum">{formatAmount(o.numberPrice)} сум</dd></div>
              <div className="flex justify-between">
                <dt className="text-mist">Доставка</dt>
                <dd className="text-right tnum">
                  {o.deliveryFee !== null ? `${formatAmount(o.deliveryFee)} сум` : "уточняется"}
                  <span className={`block text-xs ${o.deliveryFeeConfirmed ? "text-emerald-300" : "text-gold-300"}`}>{o.deliveryFeeConfirmed ? "подтверждена" : "не подтверждена — не входит в итог"}</span>
                </dd>
              </div>
            </dl>
            <div className="divider-gold my-4" />
            <div className="flex items-end justify-between"><span className="text-sm text-mist">Итого</span><span className="font-display text-2xl text-gold tnum">{formatAmount(orderTotal(o))} сум</span></div>
          </section>

          {active && (
            <section className="lux-card space-y-4 p-6">
              <h2 className="font-display text-lg">Завершение</h2>
              <ul className="space-y-1.5 text-sm">
                <Check ok={o.deliveryStatus === "DELIVERED"}>SIM-карта доставлена</Check>
                <Check ok={o.ownershipStatus === "VERIFIED"}>Переоформление проверено администратором</Check>
                <Check ok={o.deliveryFee === null || o.deliveryFeeConfirmed}>Стоимость доставки подтверждена</Check>
              </ul>
              <p className="text-xs leading-relaxed text-fog">Доставка не означает юридическое переоформление: покупка завершается только после проверки переоформления номера на покупателя.</p>
              {o.deliveryStatus !== "DELIVERED" && (
                <form action={markDelivered}>
                  <input type="hidden" name="id" value={o.id} />
                  <button className="btn btn-ghost h-11 w-full text-sm">✓ Подтвердить доставку</button>
                </form>
              )}
              <CompleteOrderButton id={o.id} ready={ready} />
              <form action={cancelOrder}>
                <input type="hidden" name="id" value={o.id} />
                <ConfirmButton label="Отменить заказ" confirmLabel="Отменить и вернуть номер в продажу" className="btn btn-danger h-10 px-4 text-xs" />
              </form>
            </section>
          )}

          <section className="lux-card p-6">
            <h2 className="font-display text-lg">История</h2>
            <ol className="mt-4 space-y-3 text-sm">
              {o.events.map((e) => (
                <li key={e.id}>
                  <p className="text-cream">{event(e.kind, e.value)}</p>
                  <p className="text-xs text-fog">{formatDateTime(e.createdAt)}</p>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Check({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className={`flex items-center gap-2 ${ok ? "text-emerald-300" : "text-mist"}`}>
      <span className={`grid h-5 w-5 place-items-center rounded-full border text-[0.6rem] ${ok ? "border-emerald-400/50 bg-emerald-500/20" : "border-white/15"}`}>{ok ? "✓" : ""}</span>
      {children}
    </li>
  );
}
