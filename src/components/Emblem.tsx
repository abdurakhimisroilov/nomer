// Brand-neutral emblem: a faceted gem with signal bars. Contains no letters, so it
// stays valid whatever brand name is configured in the admin settings.
export function Emblem({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="em-a" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e3f4ff" />
          <stop offset=".5" stopColor="#5b86b6" />
          <stop offset="1" stopColor="#1b3554" />
        </linearGradient>
        <linearGradient id="em-b" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#3f6593" />
          <stop offset="1" stopColor="#80aad3" />
        </linearGradient>
      </defs>
      <path d="M20 2.5 37.5 20 20 37.5 2.5 20Z" fill="#000f22" stroke="url(#em-a)" strokeWidth="1.6" />
      <path d="M20 8.5 31.5 20 20 31.5 8.5 20Z" fill="none" stroke="url(#em-a)" strokeOpacity=".35" strokeWidth=".8" />
      <rect x="13.2" y="21" width="2.6" height="4.5" rx="1" fill="url(#em-b)" />
      <rect x="17.4" y="17.5" width="2.6" height="8" rx="1" fill="url(#em-b)" />
      <rect x="21.6" y="14" width="2.6" height="11.5" rx="1" fill="url(#em-a)" />
      <rect x="25.8" y="18.5" width="1.6" height="7" rx=".8" fill="#5b86b6" fillOpacity=".5" />
    </svg>
  );
}

export function Logo({ brand, compact = false }: { brand: string; compact?: boolean }) {
  return (
    <span className="group inline-flex items-center gap-3">
      <Emblem className="h-9 w-9 shrink-0 transition-transform duration-700 ease-[var(--ease-lux)] group-hover:rotate-45" />
      {!compact && (
        <span className="text-[0.95rem] font-extrabold text-white">{brand}</span>
      )}
    </span>
  );
}
