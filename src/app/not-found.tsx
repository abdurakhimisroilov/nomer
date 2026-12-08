import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-5 text-center">
      <div>
        <p className="font-display text-8xl font-light text-accent">404</p>
        <Link href="/" className="btn btn-ghost mt-8 h-11 px-6 text-sm">← /</Link>
      </div>
    </div>
  );
}
