import Link from "next/link";
import { getDict } from "@/lib/i18n";

export default async function NotFound() {
  const { t } = await getDict();
  return (
    <div className="relative isolate grid min-h-[70vh] place-items-center overflow-hidden px-5 text-center">
      <div className="aurora opacity-60" />
      <div className="relative">
        <p className="font-display text-8xl font-light text-accent">404</p>
        <h1 className="mt-6 font-display text-2xl">{t.common.notFound}</h1>
        <p className="mt-3 text-mist">{t.common.notFoundSub}</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/" className="btn btn-ghost h-11 px-6 text-sm">{t.common.toHome}</Link>
          <Link href="/numbers" className="btn btn-primary h-11 px-6 text-sm">{t.nav.catalog}</Link>
        </div>
      </div>
    </div>
  );
}
