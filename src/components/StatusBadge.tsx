import type { Dict } from "@/lib/dictionary";

export function StatusBadge({ status, t }: { status: "AVAILABLE" | "RESERVED" | "SOLD"; t: Dict }) {
  const style = {
    AVAILABLE: "text-emerald-300 bg-emerald-500/10 border-emerald-400/25",
    RESERVED: "text-gold-200 bg-gold-300/10 border-gold-300/25",
    SOLD: "text-mist bg-white/5 border-white/10",
  }[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.65rem] font-semibold tracking-wide ${style}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${status === "AVAILABLE" ? "bg-emerald-400 shadow-[0_0_8px] shadow-emerald-400" : status === "RESERVED" ? "bg-gold-300" : "bg-fog"}`} />
      {t.status[status]}
    </span>
  );
}
