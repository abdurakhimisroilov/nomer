// Brand mark (the "N" arrow from the logo). Text-free, so it works with any
// brand name configured in Admin → Настройки.
export function Emblem({ className = "h-9 w-9" }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/brand/mark.png" alt="" aria-hidden="true" width={256} height={256} className={`${className} object-contain`} />;
}

export function Logo({ brand, compact = false }: { brand: string; compact?: boolean }) {
  return (
    <span className="group inline-flex items-center gap-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white shadow-[0_0_0_3px] shadow-sky-500/30">
        <Emblem className="h-7 w-7 transition-transform duration-500 group-hover:scale-110" />
      </span>
      {!compact && <span className="text-[0.95rem] font-extrabold text-white">{brand}</span>}
    </span>
  );
}
