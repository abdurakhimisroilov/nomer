"use client";
import { useTransition } from "react";
import { setLang } from "@/app/actions/lang";

export function LangSwitch({ lang }: { lang: "ru" | "uz" }) {
  const [pending, start] = useTransition();
  return (
    <div className={`flex items-center rounded-full border border-white/10 bg-black/30 p-0.5 text-[0.7rem] font-bold tracking-wider ${pending ? "opacity-60" : ""}`} role="group" aria-label="Язык / Til">
      {(["ru", "uz"] as const).map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={lang === l}
          onClick={() => l !== lang && start(() => setLang(l))}
          className={`rounded-full px-3 py-1.5 uppercase transition-all duration-300 ${lang === l ? "bg-gold-300 text-ink-950 shadow-[0_0_20px_-4px] shadow-gold-300/60" : "text-mist hover:text-cream"}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
