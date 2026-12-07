"use client";
import { useActionState } from "react";
import { saveSettings } from "@/app/actions/admin";
import type { FormState } from "@/app/actions/types";
import { FormMessage, SubmitButton } from "../Forms";

const FIELDS: { key: string; label: string; hint?: string; placeholder?: string }[] = [
  { key: "brandName", label: "Название бренда", hint: "Меняется везде: шапка, подвал, заголовки страниц, SEO, админ-панель, уведомления в Telegram." },
  { key: "taglineRu", label: "Слоган (RU)" },
  { key: "taglineUz", label: "Слоган (UZ)" },
  { key: "contactTelegram", label: "Telegram продавца (username)", hint: "Кнопка «Связаться с продавцом» откроет чат с этим аккаунтом и готовым сообщением с номером и ID.", placeholder: "@username" },
  { key: "contactPhone", label: "Телефон для звонков", placeholder: "+998 90 123 45 67" },
  { key: "contactWhatsApp", label: "WhatsApp (номер)", placeholder: "998901234567" },
  { key: "contactEmail", label: "Email для связи" },
  { key: "instagram", label: "Instagram (username)" },
  { key: "address", label: "Адрес / город" },
];

export function SettingsForm({ values }: { values: Record<string, string> }) {
  const [state, action] = useActionState<FormState, FormData>(saveSettings, undefined);
  return (
    <form action={action} className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        {FIELDS.map((f) => (
          <div key={f.key} className={f.key === "brandName" ? "md:col-span-2" : ""}>
            <label className="label" htmlFor={`s-${f.key}`}>{f.label}</label>
            <input id={`s-${f.key}`} name={f.key} defaultValue={values[f.key] ?? ""} placeholder={f.placeholder} maxLength={200} required={f.key === "brandName"} className={`field ${f.key === "brandName" ? "font-display text-lg" : ""}`} />
            {f.hint && <p className="mt-1.5 text-xs text-fog">{f.hint}</p>}
          </div>
        ))}
      </div>
      <FormMessage state={state} />
      <SubmitButton>Сохранить настройки</SubmitButton>
    </form>
  );
}
