import type { Dict } from "@/lib/dictionary";

const deliveryTone: Record<string, string> = {
  AWAITING_CONFIRMATION: "border-gold-300/30 text-gold-200 bg-gold-300/10",
  DELIVERED: "border-emerald-400/30 text-emerald-300 bg-emerald-500/10",
  ISSUE: "border-red-400/40 text-red-300 bg-red-400/10",
};
const ownershipTone: Record<string, string> = {
  VERIFIED: "border-emerald-400/30 text-emerald-300 bg-emerald-500/10",
  FAILED: "border-red-400/40 text-red-300 bg-red-400/10",
};

export function DeliveryBadge({ status, t }: { status: string; t: Dict }) {
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-[0.68rem] font-semibold ${deliveryTone[status] ?? "border-white/15 text-cream bg-white/5"}`}>{t.deliveryStatus[status]}</span>;
}
export function OwnershipBadge({ status, t }: { status: string; t: Dict }) {
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-[0.68rem] font-semibold ${ownershipTone[status] ?? "border-white/15 text-mist bg-white/5"}`}>{t.ownershipStatus[status]}</span>;
}
export function OrderStatusBadge({ status, t }: { status: string; t: Dict }) {
  const label = status === "COMPLETED" ? t.orders.statusCompleted : status === "CANCELLED" ? t.orders.statusCancelled : t.orders.statusActive;
  const tone = status === "COMPLETED" ? "bg-emerald-500 text-ink-950" : status === "CANCELLED" ? "bg-white/10 text-mist" : "bg-gold-300 text-ink-950";
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[0.68rem] font-bold ${tone}`}>{label}</span>;
}
