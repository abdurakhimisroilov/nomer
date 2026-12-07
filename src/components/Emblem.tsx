// Brand-neutral emblem: a faceted gem with signal bars. Contains no letters, so it
// stays valid whatever brand name is configured in the admin settings.
export function Emblem({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="em-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6ecd2" />
          <stop offset=".5" stopColor="#c8a967" />
          <stop offset="1" stopColor="#8a6f3d" />
        </linearGradient>
        <linearGradient id="em-green" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#0b6b4d" />
          <stop offset="1" stopColor="#2fcb8e" />
        </linearGradient>
      </defs>
      <path d="M20 2.5 37.5 20 20 37.5 2.5 20Z" fill="#06120d" stroke="url(#em-gold)" strokeWidth="1.6" />
      <path d="M20 8.5 31.5 20 20 31.5 8.5 20Z" fill="none" stroke="url(#em-gold)" strokeOpacity=".35" strokeWidth=".8" />
      <rect x="13.2" y="21" width="2.6" height="4.5" rx="1" fill="url(#em-green)" />
      <rect x="17.4" y="17.5" width="2.6" height="8" rx="1" fill="url(#em-green)" />
      <rect x="21.6" y="14" width="2.6" height="11.5" rx="1" fill="url(#em-gold)" />
      <rect x="25.8" y="18.5" width="1.6" height="7" rx=".8" fill="#c8a967" fillOpacity=".5" />
    </svg>
  );
}

export function Logo({ brand, compact = false }: { brand: string; compact?: boolean }) {
  return (
    <span className="group inline-flex items-center gap-3">
      <Emblem className="h-9 w-9 shrink-0 transition-transform duration-700 ease-[var(--ease-lux)] group-hover:rotate-90" />
      {!compact && (
        <span className="font-display text-[0.95rem] font-semibold tracking-[0.12em] text-gold uppercase">{brand}</span>
      )}
    </span>
  );
}
