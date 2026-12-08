"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

/** Slim top bar with a drop-down menu (all screen sizes). */
export function HeaderShell({ children, menu, menuLabel }: { children: React.ReactNode; menu: React.ReactNode; menuLabel: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sticky top-0 z-50 border-b border-sky-300/10 bg-ink-950/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-3 px-4">
        {children}
        <button
          type="button"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-sky-300/20 bg-ink-800 hover:border-sky-300/50"
          aria-expanded={open}
          aria-label={menuLabel}
          onClick={() => setOpen((o) => !o)}
        >
          <span className="relative block h-3 w-4">
            <span className={`absolute left-0 h-[2px] w-4 rounded bg-cream transition-all duration-300 ${open ? "top-[5px] rotate-45" : "top-0"}`} />
            <span className={`absolute left-0 top-[5px] h-[2px] w-4 rounded bg-cream transition-opacity ${open ? "opacity-0" : ""}`} />
            <span className={`absolute left-0 h-[2px] w-4 rounded bg-cream transition-all duration-300 ${open ? "top-[5px] -rotate-45" : "top-[10px]"}`} />
          </span>
        </button>
      </div>
      {open && (
        <>
          <button aria-label={menuLabel} className="fixed inset-0 top-16 z-40 cursor-default bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-0 top-16 z-50 animate-rise">
            <div className="mx-auto max-w-3xl px-4 pt-2">{menu}</div>
          </div>
        </>
      )}
    </header>
  );
}
