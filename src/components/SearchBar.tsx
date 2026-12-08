"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function SearchBar({ placeholder, cta, hint, initial = "" }: { placeholder: string; cta: string; hint: string; initial?: string }) {
  const [q, setQ] = useState(initial);
  const router = useRouter();
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const v = q.trim();
        router.push(v ? `/numbers?q=${encodeURIComponent(v)}` : "/numbers");
      }}
      className="w-full"
    >
      <div className="glass group relative flex items-center gap-2 rounded-full p-2 pl-6 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)] transition-all duration-500 focus-within:border-sky-300/40 focus-within:shadow-[0_0_0_6px_rgba(128,170,211,0.07),0_30px_80px_-30px_rgba(0,0,0,0.9)]">
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-sky-300" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          inputMode="tel"
          maxLength={20}
          placeholder={placeholder}
          aria-label={placeholder}
          className="min-w-0 flex-1 bg-transparent py-3 font-display text-base tracking-wide text-cream placeholder:font-sans placeholder:text-sm placeholder:tracking-normal placeholder:text-fog focus:outline-none sm:text-lg"
        />
        <button type="submit" className="btn btn-primary h-12 px-5 text-sm sm:px-7">
          <span className="hidden sm:inline">{cta}</span>
          <svg viewBox="0 0 24 24" className="h-4 w-4 sm:hidden" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </button>
      </div>
      <p className="mt-3 pl-6 text-xs text-fog">{hint}</p>
    </form>
  );
}
