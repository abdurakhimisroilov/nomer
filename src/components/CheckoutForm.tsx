"use client";
import { useActionState, useState } from "react";
import { placeOrder } from "@/app/actions/orders";
import type { FormState } from "@/app/actions/types";
import type { Dict } from "@/lib/dictionary";
import { formatAmount } from "@/lib/format";
import { FormMessage, SubmitButton } from "./Forms";
import { NumberDisplay } from "./NumberDisplay";

type Option = [key: string, label: string];

export type CheckoutProps = {
  t: Dict["checkout"];
  sum: string;
  listing: { id: string; ref: number; number: string; formatted: string; price: number };
  tashkent: { enabled: boolean; fee: number };
  regional: { enabled: boolean; defaultFee: number | null; fees: Record<string, number | null> };
  districts: Option[];
  regions: Option[];
  postalServices: string[];
  instructions: string;
  defaults: { fullName: string; phone: string };
};

export function CheckoutForm(p: CheckoutProps) {
  const { t } = p;
  const [state, action] = useActionState<FormState, FormData>(placeOrder, undefined);
  const f = state?.fields ?? {};
  const firstEnabled = p.tashkent.enabled ? "TASHKENT" : "REGIONAL";
  const [method, setMethod] = useState<"TASHKENT" | "REGIONAL">((f.method as "TASHKENT" | "REGIONAL") || firstEnabled);
  const [region, setRegion] = useState(f.region ?? "");

  const regionalFee = region && region in p.regional.fees ? p.regional.fees[region] : p.regional.defaultFee;
  const fee = method === "TASHKENT" ? p.tashkent.fee : regionalFee;
  const feeConfirmed = method === "TASHKENT";
  const total = p.listing.price + (feeConfirmed && fee !== null ? fee : 0);
  const money = (n: number) => `${formatAmount(n)} ${p.sum}`;

  const methodCard = (m: "TASHKENT" | "REGIONAL", title: string, sub: string, enabled: boolean, price: string, icon: React.ReactNode) => (
    <label
      className={`lux-card relative flex cursor-pointer flex-col gap-3 p-5 transition-all duration-300 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold-300 ${
        !enabled ? "cursor-not-allowed opacity-45" : method === m ? "ring-1 ring-gold-300/70 shadow-[0_20px_60px_-30px_rgba(220,196,139,0.6)]" : "hover:-translate-y-0.5"
      }`}
    >
      <input type="radio" name="method" value={m} checked={method === m} disabled={!enabled} onChange={() => setMethod(m)} className="sr-only" />
      <span className="flex items-start justify-between gap-3">
        <span className={`grid h-11 w-11 place-items-center rounded-2xl border ${method === m ? "border-gold-300/50 bg-gold-300/10 text-gold-200" : "border-white/10 text-mist"}`}>{icon}</span>
        <span className={`grid h-5 w-5 place-items-center rounded-full border ${method === m ? "border-gold-300" : "border-white/20"}`}>
          {method === m && <span className="h-2.5 w-2.5 rounded-full bg-gold-300" />}
        </span>
      </span>
      <span className="font-display text-base text-cream">{title}</span>
      <span className="text-xs leading-relaxed text-mist">{enabled ? sub : t.disabled}</span>
      <span className="mt-auto font-display text-sm text-gold-200 tnum">{enabled ? price : "—"}</span>
    </label>
  );

  const regionalPriceLabel =
    p.regional.defaultFee !== null || Object.values(p.regional.fees).some((v) => v !== null)
      ? `${t.feeEstimate}: ${regionalFee !== null && regionalFee !== undefined ? money(regionalFee) : t.feeConfirm}`
      : t.feeConfirm;

  return (
    <form action={action} className="grid gap-8 lg:grid-cols-[1fr_400px]">
      <input type="hidden" name="listingId" value={p.listing.id} />
      <div className="space-y-8">
        {/* Step 1 — method */}
        <section>
          <h2 className="flex items-center gap-3 font-display text-lg">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-gold-300 text-xs text-ink-950">1</span>
            {t.step1}
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {methodCard(
              "TASHKENT",
              t.tashkent,
              t.tashkentSub,
              p.tashkent.enabled,
              money(p.tashkent.fee),
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></svg>,
            )}
            {methodCard(
              "REGIONAL",
              t.regional,
              t.regionalSub,
              p.regional.enabled,
              regionalPriceLabel,
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 7l9-4 9 4v10l-9 4-9-4z" /><path d="M3 7l9 4 9-4M12 11v10" /></svg>,
            )}
          </div>
        </section>

        {/* Step 2 — recipient & address */}
        <section className="lux-card p-6 sm:p-8">
          <h2 className="flex items-center gap-3 font-display text-lg">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-gold-300 text-xs text-ink-950">2</span>
            {t.step2}
          </h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Field id="c-name" label={t.fullName}>
              <input id="c-name" name="fullName" required minLength={3} maxLength={120} autoComplete="name" defaultValue={f.fullName ?? p.defaults.fullName} className="field" />
            </Field>
            <Field id="c-phone" label={t.phone}>
              <input id="c-phone" name="phone" type="tel" required maxLength={32} autoComplete="tel" placeholder="+998 90 123 45 67" defaultValue={f.phone ?? p.defaults.phone} className="field" />
            </Field>

            {method === "TASHKENT" ? (
              <>
                <Field id="c-district" label={t.district} wide>
                  <select id="c-district" name="district" required defaultValue={f.district ?? ""} className="field">
                    <option value="" disabled>{t.chooseDistrict}</option>
                    {p.districts.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                  </select>
                </Field>
                <Field id="c-address" label={t.address} wide>
                  <input id="c-address" name="address" required minLength={5} maxLength={300} autoComplete="street-address" placeholder={t.addressHint} defaultValue={f.address} className="field" />
                </Field>
              </>
            ) : (
              <>
                <Field id="c-region" label={t.region}>
                  <select id="c-region" name="region" required value={region} onChange={(e) => setRegion(e.target.value)} className="field">
                    <option value="" disabled>{t.chooseRegion}</option>
                    {p.regions.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                  </select>
                </Field>
                <Field id="c-city" label={t.city}>
                  <input id="c-city" name="city" required minLength={2} maxLength={120} defaultValue={f.city} className="field" />
                </Field>
                <Field id="c-postal" label={t.postalAddress} wide>
                  <input id="c-postal" name="address" required minLength={5} maxLength={300} placeholder={t.postalHint} defaultValue={f.address} className="field" />
                </Field>
                {p.postalServices.length > 0 && (
                  <Field id="c-service" label={t.postalService} wide>
                    <select id="c-service" name="postalService" defaultValue={f.postalService || p.postalServices[0]} className="field">
                      {p.postalServices.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </Field>
                )}
              </>
            )}
            <Field id="c-instr" label={t.instructions} wide>
              <textarea id="c-instr" name="instructions" rows={3} maxLength={500} defaultValue={f.instructions} className="field resize-none" />
            </Field>
          </div>
        </section>

        {/* Ownership vs delivery */}
        <section className="rounded-3xl border border-gold-300/25 bg-gold-300/[0.06] p-6">
          <h3 className="flex items-center gap-2 font-display text-sm text-gold-100">
            <svg viewBox="0 0 24 24" className="h-5 w-5 text-gold-300" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /></svg>
            {t.ownershipTitle}
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-mist">{t.ownershipText}</p>
          {p.instructions && (
            <>
              <h3 className="mt-5 font-display text-sm text-cream">{t.instructionsTitle}</h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-mist">{p.instructions}</p>
            </>
          )}
        </section>
      </div>

      {/* Summary */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="glass rounded-[2rem] p-6 sm:p-8">
          <p className="label">{t.summary}</p>
          <div className="mt-4"><NumberDisplay number={p.listing.number} /></div>
          <p className="mt-1 text-xs text-fog">ID #{p.listing.ref}</p>
          <div className="divider-gold my-6" />
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-mist">{t.numberPrice}</dt><dd className="whitespace-nowrap tnum">{money(p.listing.price)}</dd></div>
            <div className="flex justify-between gap-4">
              <dt className="text-mist">{t.delivery} · {method === "TASHKENT" ? t.tashkent : t.regional}</dt>
              <dd className="shrink-0 text-right whitespace-nowrap tnum">
                {fee !== null && fee !== undefined ? money(fee) : <span className="text-gold-200">{t.feeConfirm}</span>}
                {!feeConfirmed && fee !== null && fee !== undefined && <span className="block text-xs text-gold-300">{t.feeEstimate}</span>}
              </dd>
            </div>
          </dl>
          <div className="divider-gold my-6" />
          <div className="flex items-end justify-between gap-4">
            <span className="font-display text-sm text-mist">{t.total}</span>
            <span className="font-display text-2xl whitespace-nowrap text-gold tnum sm:text-3xl">{money(total)}</span>
          </div>
          {!feeConfirmed && <p className="mt-3 text-xs leading-relaxed text-gold-200/90">{t.totalNote}</p>}
          <p className="mt-3 text-xs leading-relaxed text-fog">{t.payNote}</p>
          <div className="mt-6 space-y-3">
            <FormMessage state={state} />
            <SubmitButton pendingText={t.placing} className="btn btn-gold h-14 w-full text-base">{t.place}</SubmitButton>
          </div>
        </div>
      </aside>
    </form>
  );
}

function Field({ id, label, wide, children }: { id: string; label: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <label className="label" htmlFor={id}>{label}</label>
      {children}
    </div>
  );
}
