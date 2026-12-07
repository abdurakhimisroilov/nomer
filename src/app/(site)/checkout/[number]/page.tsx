import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getDict } from "@/lib/i18n";
import { getDeliveryConfig, REGIONS, TASHKENT_DISTRICTS } from "@/lib/delivery";
import { formatNumber } from "@/lib/phone";
import { CheckoutForm } from "@/components/CheckoutForm";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDict();
  return { title: t.checkout.title, robots: { index: false } };
}

export default async function CheckoutPage(props: PageProps<"/checkout/[number]">) {
  const { number } = await props.params;
  if (!/^\d{9}$/.test(number)) notFound();
  const user = await requireUser(`/checkout/${number}`);
  const [{ t, lang }, cfg, listing] = await Promise.all([
    getDict(),
    getDeliveryConfig(),
    db.listing.findFirst({ where: { number, published: true } }),
  ]);
  if (!listing) notFound();

  const blocked =
    listing.status !== "AVAILABLE" ? t.checkout.errUnavailable : listing.price === null ? t.checkout.errPrice : !cfg.tashkentEnabled && !cfg.regionalEnabled ? t.checkout.errMethod : null;

  return (
    <div className="relative pt-[72px]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] overflow-hidden"><div className="aurora opacity-60" /><div className="grid-lines" /></div>
      <div className="relative mx-auto max-w-6xl px-5 pt-12 lg:px-8">
        <Link href={`/numbers/${number}`} className="text-xs text-fog hover:text-cream">← {formatNumber(number)}</Link>
        <h1 className="mt-4 font-display text-4xl font-medium tracking-tight">{t.checkout.title}</h1>
        <div className="mt-10">
          {blocked ? (
            <div className="lux-card grid place-items-center px-6 py-16 text-center">
              <p className="font-display text-lg">{blocked}</p>
              <Link href={`/numbers/${number}`} className="btn btn-ghost mt-6 h-11 px-6 text-sm">{t.common.back}</Link>
            </div>
          ) : (
            <CheckoutForm
              t={t.checkout}
              sum={t.common.sum}
              listing={{ id: listing.id, ref: listing.ref, number: listing.number, formatted: formatNumber(listing.number), price: Number(listing.price) }}
              tashkent={{ enabled: cfg.tashkentEnabled, fee: Number(cfg.tashkentFee) }}
              regional={{
                enabled: cfg.regionalEnabled,
                defaultFee: cfg.regionalDefaultFee === null ? null : Number(cfg.regionalDefaultFee),
                fees: Object.fromEntries(Object.entries(cfg.regionalFees).map(([k, v]) => [k, v === null ? null : Number(v)])),
              }}
              districts={Object.entries(TASHKENT_DISTRICTS).map(([k, v]) => [k, v[lang]])}
              regions={Object.entries(REGIONS).map(([k, v]) => [k, v[lang]])}
              postalServices={cfg.postalServices}
              instructions={lang === "uz" ? cfg.instructionsUz : cfg.instructionsRu}
              defaults={{ fullName: user.name, phone: user.phone ?? "" }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
