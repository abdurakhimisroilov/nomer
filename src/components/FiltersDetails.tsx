"use client";
import { useEffect, useRef } from "react";

/** Filter panel: collapsed on phones, always open on desktop (lg+). */
export function FiltersDetails({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (ref.current && window.matchMedia("(min-width: 1024px)").matches) ref.current.open = true;
  }, []);
  return (
    <details ref={ref} className={className}>
      {children}
    </details>
  );
}
