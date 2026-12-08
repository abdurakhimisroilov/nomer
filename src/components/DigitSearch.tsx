"use client";
import { Fragment, useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

const GROUP_END = new Set([1, 4, 6]); // visual gaps: 95 · 732 · 44 · 44

function fromQuery(q: string | null): string[] {
  const cells = Array(9).fill("");
  if (!q) return cells;
  const s = q.replace(/[^0-9*]/g, "");
  if (s.length === 9) s.split("").forEach((c, i) => (cells[i] = c === "*" ? "" : c));
  return cells;
}

/**
 * Nine boxes after +998: type known digits, leave the rest empty (= any digit).
 * Filters the list live through the ?q= mask (e.g. 95*****44 → 95*****44).
 */
export function DigitSearch({ label, clear }: { label: string; clear: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [cells, setCells] = useState(() => fromQuery(params.get("q")));
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const [pending, start] = useTransition();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const id = setTimeout(() => {
      const sp = new URLSearchParams(params.toString());
      sp.delete("page");
      if (cells.some(Boolean)) sp.set("q", cells.map((c) => c || "*").join(""));
      else sp.delete("q");
      start(() => router.replace(`${pathname}${sp.size ? `?${sp}` : ""}`, { scroll: false }));
    }, 350);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cells]);

  const set = (i: number, v: string) => setCells((c) => c.map((x, j) => (j === i ? v : x)));

  const onPaste = (e: React.ClipboardEvent) => {
    let d = e.clipboardData.getData("text").replace(/\D/g, "");
    if (d.length === 12 && d.startsWith("998")) d = d.slice(3);
    if (!d) return;
    e.preventDefault();
    setCells(Array.from({ length: 9 }, (_, i) => d[i] ?? ""));
    refs.current[Math.min(d.length, 8)]?.focus();
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <p className="label !mb-0">{label}</p>
        {cells.some(Boolean) && (
          <button type="button" onClick={() => { setCells(Array(9).fill("")); refs.current[0]?.focus(); }} className="text-xs font-semibold text-sky-300 hover:text-sky-200">
            {clear}
          </button>
        )}
      </div>
      <div className={`mt-3 flex w-full items-center gap-[3px] sm:gap-1.5 ${pending ? "opacity-80" : ""}`} onPaste={onPaste}>
        <span className="mr-0.5 shrink-0 text-[0.8rem] font-semibold text-mist sm:mr-1 sm:text-sm">+998</span>
        {cells.map((c, i) => (
          <Fragment key={i}>
            <input
              ref={(el) => { refs.current[i] = el; }}
              value={c}
              inputMode="numeric"
              autoComplete="off"
              maxLength={1}
              aria-label={`${label}: ${i + 1}`}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, "").slice(-1);
                set(i, v);
                if (v && i < 8) refs.current[i + 1]?.focus();
              }}
              onKeyDown={(e) => {
                if (e.key === "Backspace" && !c && i > 0) { refs.current[i - 1]?.focus(); set(i - 1, ""); e.preventDefault(); }
                if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
                if (e.key === "ArrowRight" && i < 8) refs.current[i + 1]?.focus();
              }}
              onFocus={(e) => e.target.select()}
              className={`h-11 w-0 min-w-0 max-w-12 flex-1 rounded-lg px-0 border text-center text-lg font-extrabold text-white transition-colors focus:outline-none sm:h-12 ${
                c ? "border-sky-400 bg-sky-500/25" : "border-sky-300/20 bg-ink-900 focus:border-sky-400"
              }`}
            />
            {GROUP_END.has(i) && <span className="shrink-0 text-xs text-fog sm:px-0.5 sm:text-base">-</span>}
          </Fragment>
        ))}
      </div>
    </div>
  );
}
