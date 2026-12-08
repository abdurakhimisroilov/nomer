"use client";
import { useActionState } from "react";
import { completeOrder, saveDeliveryConfig, updateOrder } from "@/app/actions/delivery-admin";
import type { FormState } from "@/app/actions/types";
import { FormMessage, SubmitButton } from "../Forms";

type Opt = [string, string];

export function OrderForm({
  o,
  deliveryOptions,
  ownershipOptions,
  postalServices,
  disabled,
}: {
  o: {
    id: string;
    deliveryStatus: string;
    ownershipStatus: string;
    deliveryFee: string;
    deliveryFeeConfirmed: boolean;
    trackingNumber: string;
    postalService: string;
    courierName: string;
    courierPhone: string;
    customerComment: string;
    internalNote: string;
    ownershipNote: string;
    regional: boolean;
  };
  deliveryOptions: Opt[];
  ownershipOptions: Opt[];
  postalServices: string[];
  disabled: boolean;
}) {
  const [state, action] = useActionState<FormState, FormData>(updateOrder, undefined);
  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="id" value={o.id} />
      <fieldset disabled={disabled} className="grid gap-5 md:grid-cols-2 disabled:opacity-60">
        <div>
          <label className="label" htmlFor="o-ds">Статус доставки</label>
          <select id="o-ds" name="deliveryStatus" defaultValue={o.deliveryStatus} className="field">
            {deliveryOptions.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="o-os">Переоформление номера</label>
          <select id="o-os" name="ownershipStatus" defaultValue={o.ownershipStatus} className="field">
            {ownershipOptions.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="o-fee">Стоимость доставки, сум</label>
          <input id="o-fee" name="deliveryFee" inputMode="numeric" defaultValue={o.deliveryFee} placeholder="уточняется" className="field tnum" />
          <label className="mt-2 flex items-center gap-2 text-sm">
            <input type="checkbox" name="deliveryFeeConfirmed" defaultChecked={o.deliveryFeeConfirmed} className="h-4 w-4 accent-[#5b86b6]" />
            Стоимость подтверждена (добавляется к итогу)
          </label>
        </div>
        <div>
          <label className="label" htmlFor="o-track">Трек-номер {o.regional ? "(почта)" : ""}</label>
          <input id="o-track" name="trackingNumber" defaultValue={o.trackingNumber} maxLength={80} className="field font-display tracking-wide" />
          {o.regional && postalServices.length > 0 && (
            <select name="postalService" defaultValue={o.postalService} aria-label="Почтовая служба" className="field mt-2">
              {[...new Set([o.postalService, ...postalServices].filter(Boolean))].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          )}
        </div>
        <div>
          <label className="label" htmlFor="o-cn">Курьер / ответственный</label>
          <input id="o-cn" name="courierName" defaultValue={o.courierName} maxLength={80} placeholder="Имя" className="field" />
        </div>
        <div>
          <label className="label" htmlFor="o-cp">Телефон курьера</label>
          <input id="o-cp" name="courierPhone" defaultValue={o.courierPhone} maxLength={32} placeholder="+998 …" className="field" />
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="o-cc">Комментарий для покупателя (виден в кабинете)</label>
          <textarea id="o-cc" name="customerComment" rows={2} maxLength={1000} defaultValue={o.customerComment} className="field resize-y" />
        </div>
        <div>
          <label className="label" htmlFor="o-on">Комментарий о переоформлении (виден покупателю)</label>
          <textarea id="o-on" name="ownershipNote" rows={3} maxLength={1000} defaultValue={o.ownershipNote} className="field resize-y" />
        </div>
        <div>
          <label className="label" htmlFor="o-in">Внутренняя заметка (только админы)</label>
          <textarea id="o-in" name="internalNote" rows={3} maxLength={2000} defaultValue={o.internalNote} className="field resize-y border-sky-300/30" />
        </div>
      </fieldset>
      <FormMessage state={state} />
      {!disabled && <SubmitButton>Сохранить изменения</SubmitButton>}
    </form>
  );
}

export function CompleteOrderButton({ id, ready }: { id: string; ready: boolean }) {
  const [state, action] = useActionState<FormState, FormData>(completeOrder, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <SubmitButton className={`btn h-12 w-full px-6 text-sm ${ready ? "btn-secondary" : "btn-ghost"}`}>Завершить покупку</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

type Cfg = {
  tashkentEnabled: boolean;
  tashkentFee: string;
  regionalEnabled: boolean;
  regionalDefaultFee: string;
  regionalFees: Record<string, string>;
  postalServices: string;
  instructionsRu: string;
  instructionsUz: string;
};

export function DeliverySettingsForm({ cfg, regions }: { cfg: Cfg; regions: Opt[] }) {
  const [state, action] = useActionState<FormState, FormData>(saveDeliveryConfig, undefined);
  return (
    <form action={action} className="space-y-8">
      <div className="grid gap-6 md:grid-cols-2">
        <section className="lux-card space-y-4 p-6">
          <label className="flex items-center justify-between gap-3">
            <span className="font-display">Доставка по Ташкенту</span>
            <input type="checkbox" name="tashkentEnabled" defaultChecked={cfg.tashkentEnabled} className="h-5 w-5 accent-[#5b86b6]" />
          </label>
          <div>
            <label className="label" htmlFor="d-tf">Стоимость, сум</label>
            <input id="d-tf" name="tashkentFee" required inputMode="numeric" defaultValue={cfg.tashkentFee} className="field tnum" />
            <p className="mt-1.5 text-xs text-fog">Фиксированная цена, сразу добавляется к итогу заказа.</p>
          </div>
        </section>
        <section className="lux-card space-y-4 p-6">
          <label className="flex items-center justify-between gap-3">
            <span className="font-display">Доставка в регионы (почта)</span>
            <input type="checkbox" name="regionalEnabled" defaultChecked={cfg.regionalEnabled} className="h-5 w-5 accent-[#5b86b6]" />
          </label>
          <div>
            <label className="label" htmlFor="d-rd">Базовая стоимость, сум</label>
            <input id="d-rd" name="regionalDefaultFee" inputMode="numeric" defaultValue={cfg.regionalDefaultFee} placeholder="пусто = «Цена уточняется менеджером»" className="field tnum" />
            <p className="mt-1.5 text-xs text-fog">Показывается покупателю как предварительная. В итог входит только после вашего подтверждения в заказе.</p>
          </div>
        </section>
      </div>

      <section className="lux-card p-6">
        <h2 className="font-display text-lg">Цены по регионам</h2>
        <p className="mt-1 text-xs text-fog">Пустое поле — используется базовая стоимость.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {regions.map(([k, l]) => (
            <div key={k}>
              <label className="label" htmlFor={`fee_${k}`}>{l}</label>
              <input id={`fee_${k}`} name={`fee_${k}`} inputMode="numeric" defaultValue={cfg.regionalFees[k] ?? ""} placeholder="базовая" className="field tnum" />
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="lux-card p-6">
          <label className="label" htmlFor="d-ps">Почтовые службы (по одной в строке)</label>
          <textarea id="d-ps" name="postalServices" rows={5} defaultValue={cfg.postalServices} className="field resize-y" />
        </section>
        <section className="lux-card space-y-4 p-6">
          <div>
            <label className="label" htmlFor="d-ir">Инструкции по доставке (RU)</label>
            <textarea id="d-ir" name="instructionsRu" rows={3} defaultValue={cfg.instructionsRu} className="field resize-y" />
          </div>
          <div>
            <label className="label" htmlFor="d-iu">Инструкции по доставке (UZ)</label>
            <textarea id="d-iu" name="instructionsUz" rows={3} defaultValue={cfg.instructionsUz} className="field resize-y" />
          </div>
        </section>
      </div>
      <FormMessage state={state} />
      <SubmitButton>Сохранить настройки доставки</SubmitButton>
    </form>
  );
}
