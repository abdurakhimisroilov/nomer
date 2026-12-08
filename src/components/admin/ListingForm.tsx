"use client";
import { useActionState, useState } from "react";
import { saveListing } from "@/app/actions/admin";
import type { FormState } from "@/app/actions/types";
import { FormMessage, SubmitButton } from "../Forms";

type Initial = {
  id?: string;
  number: string;
  price: string;
  operator: string;
  categoryId: string;
  status: string;
  published: boolean;
  featured: boolean;
  descriptionRu: string;
  descriptionUz: string;
};

export function ListingForm({
  initial,
  categories,
  operators,
  operatorByPrefix,
}: {
  initial: Initial;
  categories: { id: string; name: string }[];
  operators: string[];
  operatorByPrefix: Record<string, string>;
}) {
  const [state, action] = useActionState<FormState, FormData>(saveListing, undefined);
  const v = (k: keyof Initial) => (state?.fields?.[k] ?? String(initial[k] ?? ""));
  const [operator, setOperator] = useState(v("operator"));
  return (
    <form action={action} className="grid gap-6 lg:grid-cols-2">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <div className="space-y-5">
        <div>
          <label className="label" htmlFor="a-number">Номер (+998)</label>
          <input
            id="a-number"
            name="number"
            required
            inputMode="tel"
            maxLength={20}
            defaultValue={v("number")}
            placeholder="95 732 44 44"
            onChange={(e) => {
              const d = e.target.value.replace(/\D/g, "").replace(/^998/, "");
              if (d.length >= 2 && operatorByPrefix[d.slice(0, 2)]) setOperator(operatorByPrefix[d.slice(0, 2)]);
            }}
            className="field font-display text-xl tracking-wide"
          />
          <p className="mt-1.5 text-xs text-fog">Хранится как строка из 9 цифр. Узор определяется автоматически.</p>
        </div>
        <div>
          <label className="label" htmlFor="a-price">Цена, сум</label>
          <input id="a-price" name="price" inputMode="numeric" maxLength={25} defaultValue={v("price")} placeholder="4 700 000" className="field tnum" />
          <p className="mt-1.5 text-xs text-fog">Пусто — на сайте будет «Цена по запросу».</p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label" htmlFor="a-op">Оператор</label>
            <select id="a-op" name="operator" value={operator} onChange={(e) => setOperator(e.target.value)} className="field">
              {operators.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="a-status">Статус</label>
            <select id="a-status" name="status" defaultValue={v("status") || "AVAILABLE"} className="field">
              <option value="AVAILABLE">В наличии</option>
              <option value="RESERVED">Забронирован</option>
              <option value="SOLD">Продан</option>
            </select>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="a-cat">Категория</label>
          <select id="a-cat" name="categoryId" required defaultValue={v("categoryId")} className="field">
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="flex flex-wrap gap-6 pt-1">
          <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" name="published" defaultChecked={v("published") === "true"} className="h-4 w-4 accent-[#5b86b6]" /> Опубликован</label>
          <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" name="featured" defaultChecked={v("featured") === "true"} className="h-4 w-4 accent-[#5b86b6]" /> В премиальной подборке</label>
        </div>
      </div>
      <div className="space-y-5">
        <div>
          <label className="label" htmlFor="a-dru">Описание (RU)</label>
          <textarea id="a-dru" name="descriptionRu" rows={5} maxLength={2000} defaultValue={v("descriptionRu")} className="field resize-y" />
        </div>
        <div>
          <label className="label" htmlFor="a-duz">Описание (UZ)</label>
          <textarea id="a-duz" name="descriptionUz" rows={5} maxLength={2000} defaultValue={v("descriptionUz")} className="field resize-y" />
        </div>
      </div>
      <div className="space-y-4 lg:col-span-2">
        <FormMessage state={state} />
        <SubmitButton>{initial.id ? "Сохранить изменения" : "Добавить номер"}</SubmitButton>
      </div>
    </form>
  );
}
