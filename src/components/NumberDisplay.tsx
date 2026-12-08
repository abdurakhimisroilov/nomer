import { highlightLength, numberGroups } from "@/lib/phone";

/**
 * Renders "+998 95 732 44 44" with the pattern digits (e.g. the trailing 4444)
 * set in champagne gold.
 */
export function NumberDisplay({ number, size = "md" }: { number: string; size?: "sm" | "md" | "lg" | "xl" }) {
  const hl = highlightLength(number);
  const groups = numberGroups(number);
  let idx = 0;
  const sizes = {
    sm: "text-lg gap-x-1.5",
    md: "text-[1.55rem] gap-x-2",
    lg: "text-4xl gap-x-3",
    xl: "text-[clamp(1.6rem,7.2vw,3.6rem)] lg:text-[clamp(2rem,3.2vw,3.5rem)] gap-x-[0.28em]",
  } as const;
  return (
    <span className={`tnum inline-flex flex-wrap items-baseline font-extrabold tracking-tight ${sizes[size]}`} aria-label={`+998 ${number}`}>
      <span className="text-[0.55em] font-semibold text-sky-300/80">+998</span>
      {groups.map((g, gi) => (
        <span key={gi}>
          {g.split("").map((d) => {
            const i = idx++;
            const gold = hl > 0 && i >= 9 - hl;
            return (
              <span key={i} className={gold ? "text-sky-200" : "text-white"}>
                {d}
              </span>
            );
          })}
        </span>
      ))}
    </span>
  );
}
