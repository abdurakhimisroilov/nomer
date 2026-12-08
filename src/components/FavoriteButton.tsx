"use client";
import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleFavorite } from "@/app/actions/favorites";

export function FavoriteButton({
  listingId,
  initial,
  labels,
  variant = "icon",
  small = false,
}: {
  listingId: string;
  initial: boolean;
  labels: { add: string; remove: string };
  variant?: "icon" | "wide";
  small?: boolean;
}) {
  const [pending, start] = useTransition();
  const [fav, setFav] = useOptimistic(initial);
  const router = useRouter();

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    start(async () => {
      setFav(!fav);
      const res = await toggleFavorite(listingId);
      if (res === "login") router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
    });
  };

  const label = fav ? labels.remove : labels.add;
  const heart = (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden="true">
      <path
        d="M12 20.5s-7.5-4.4-9.3-9.2C1.4 7.6 3.9 4 7.4 4c2 0 3.6 1.1 4.6 2.7C13 5.1 14.6 4 16.6 4c3.5 0 6 3.6 4.7 7.3-1.8 4.8-9.3 9.2-9.3 9.2Z"
        fill={fav ? "url(#fav-g)" : "none"}
        stroke={fav ? "#80aad3" : "currentColor"}
        strokeWidth="1.6"
      />
      <defs>
        <linearGradient id="fav-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e3f4ff" />
          <stop offset="1" stopColor="#3f6593" />
        </linearGradient>
      </defs>
    </svg>
  );

  if (variant === "wide")
    return (
      <button type="button" onClick={onClick} disabled={pending} aria-pressed={fav} className="btn btn-ghost h-12 px-5 text-sm">
        {heart}
        {label}
      </button>
    );

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={fav}
      aria-label={label}
      title={label}
      className={`relative z-10 grid ${small ? "h-9 w-9" : "h-10 w-10"} place-items-center rounded-full border transition-all duration-300 hover:scale-110 ${
        fav ? "border-sky-300/60 bg-sky-400/20 text-sky-200" : "border-sky-300/20 bg-ink-900 text-mist hover:text-sky-200"
      }`}
    >
      {heart}
    </button>
  );
}
