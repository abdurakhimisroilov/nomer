import { Emblem } from "./Emblem";

export function AuthShell({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="relative isolate grid min-h-[calc(100dvh-72px)] place-items-center overflow-hidden px-5 pt-[104px] pb-16">
      <div className="aurora" />
      <div className="grid-lines" />
      <div className="grain" />
      <div className="glass relative w-full max-w-md animate-rise rounded-[2rem] p-8 shadow-[0_40px_120px_-40px_rgba(0,0,0,0.95)] sm:p-10">
        <Emblem className="h-12 w-12" />
        <h1 className="mt-6 font-display text-3xl font-medium">{title}</h1>
        <p className="mt-2 text-sm text-mist">{sub}</p>
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}
