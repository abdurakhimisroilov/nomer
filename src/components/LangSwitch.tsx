"use client";
import { useTransition } from "react";
import { setLang } from "@/app/actions/lang";

export function LangSwitch({ lang }: { lang: "ru" | "uz" }) {
  const [pending, start] = useTransition();
  return (
    <div className={`flex items-center rounded-full border border-sky-300/20 bg-ink-800 p-0.5 text-[0.7rem] font-bold tracking-wider ${pending ? "opacity-60" : ""}`} role="group" aria-label="Язык / Til">
      {(["ru", "uz"] as const).map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={lang === l}
          onClick={() => l !== lang && start(() => setLang(l))}
          className={`rounded-full px-3 py-1.5 uppercase transition-all duration-300 ${lang === l ? "bg-sky-200 text-ink-950" : "text-mist hover:text-cream"}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
