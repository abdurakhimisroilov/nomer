"use client";
import { useActionState } from "react";
import { deleteCategory, saveCategory } from "@/app/actions/admin";
import type { FormState } from "@/app/actions/types";
import { ConfirmButton, FormMessage, SubmitButton } from "../Forms";

type Cat = { id?: string; slug: string; nameRu: string; nameUz: string; descriptionRu: string; descriptionUz: string; sortOrder: number; count?: number };

export function CategoryForm({ cat }: { cat: Cat }) {
  const [state, action] = useActionState<FormState, FormData>(saveCategory, undefined);
  const [delState, delAction] = useActionState<FormState, FormData>(deleteCategory, undefined);
  const p = cat.id ?? "new";
  return (
    <div className="lux-card p-5">
      <form action={action} className="grid gap-3 md:grid-cols-[1fr_1fr_1fr_90px]">
        {cat.id && <input type="hidden" name="id" value={cat.id} />}
        <div>
          <label className="label" htmlFor={`${p}-slug`}>Slug (URL)</label>
          <input id={`${p}-slug`} name="slug" required defaultValue={cat.slug} pattern="[a-z0-9\-]{2,40}" className="field" />
        </div>
        <div>
          <label className="label" htmlFor={`${p}-ru`}>Название RU</label>
          <input id={`${p}-ru`} name="nameRu" required defaultValue={cat.nameRu} className="field" />
        </div>
        <div>
          <label className="label" htmlFor={`${p}-uz`}>Название UZ</label>
          <input id={`${p}-uz`} name="nameUz" required defaultValue={cat.nameUz} className="field" />
        </div>
        <div>
          <label className="label" htmlFor={`${p}-o`}>Порядок</label>
          <input id={`${p}-o`} name="sortOrder" type="number" min={0} max={999} defaultValue={cat.sortOrder} className="field" />
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor={`${p}-dru`}>Описание RU</label>
          <input id={`${p}-dru`} name="descriptionRu" defaultValue={cat.descriptionRu} className="field" />
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor={`${p}-duz`}>Описание UZ</label>
          <input id={`${p}-duz`} name="descriptionUz" defaultValue={cat.descriptionUz} className="field" />
        </div>
        <div className="flex flex-wrap items-center gap-3 md:col-span-4">
          <SubmitButton className="btn btn-primary h-10 px-5 text-sm">{cat.id ? "Сохранить" : "Добавить категорию"}</SubmitButton>
          {cat.id && <span className="text-xs text-fog">номеров: {cat.count ?? 0}</span>}
          <FormMessage state={state} />
        </div>
      </form>
      {cat.id && (
        <form action={delAction} className="mt-3 flex items-center gap-3">
          <input type="hidden" name="id" value={cat.id} />
          <ConfirmButton label="Удалить категорию" confirmLabel="Удалить" />
          <FormMessage state={delState} />
        </form>
      )}
    </div>
  );
}
