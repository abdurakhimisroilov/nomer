"use client";
import { useActionState } from "react";
import { changePassword, submitListing, updateProfile } from "@/app/actions/account";
import type { FormState } from "@/app/actions/types";
import type { Dict } from "@/lib/dictionary";
import { FormMessage, SubmitButton } from "./Forms";

export function ProfileForm({ t, user }: { t: Dict; user: { name: string; email: string; phone: string | null; telegram: string | null } }) {
  const [state, action] = useActionState<FormState, FormData>(updateProfile, undefined);
  return (
    <form action={action} className="space-y-5">
      <div>
        <label className="label" htmlFor="p-email">{t.auth.email}</label>
        <input id="p-email" value={user.email} disabled className="field opacity-60" />
      </div>
      <div>
        <label className="label" htmlFor="p-name">{t.auth.name}</label>
        <input id="p-name" name="name" required minLength={2} maxLength={80} defaultValue={user.name} className="field" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="p-phone">{t.auth.phone}</label>
          <input id="p-phone" name="phone" type="tel" maxLength={32} defaultValue={user.phone ?? ""} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="p-tg">{t.account.telegram}</label>
          <input id="p-tg" name="telegram" maxLength={40} placeholder="@username" defaultValue={user.telegram ? `@${user.telegram}` : ""} className="field" />
        </div>
      </div>
      <FormMessage state={state} />
      <SubmitButton>{t.account.save}</SubmitButton>
    </form>
  );
}

export function PasswordForm({ t }: { t: Dict }) {
  const [state, action] = useActionState<FormState, FormData>(changePassword, undefined);
  return (
    <form action={action} className="space-y-5">
      <div>
        <label className="label" htmlFor="pw-cur">{t.account.currentPassword}</label>
        <input id="pw-cur" name="current" type="password" required autoComplete="current-password" className="field" />
      </div>
      <div>
        <label className="label" htmlFor="pw-new">{t.account.newPassword}</label>
        <input id="pw-new" name="next" type="password" required minLength={8} autoComplete="new-password" className="field" />
        <p className="mt-1.5 text-xs text-fog">{t.auth.passwordHint}</p>
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn btn-ghost h-12 px-7 text-sm">{t.account.changePassword}</SubmitButton>
    </form>
  );
}

export function NewListingForm({ t }: { t: Dict }) {
  const [state, action] = useActionState<FormState, FormData>(submitListing, undefined);
  return (
    <form action={action} className="space-y-5">
      <div>
        <label className="label" htmlFor="n-number">{t.account.number}</label>
        <div className="flex items-center gap-2">
          <span className="font-display text-mist">+998</span>
          <input id="n-number" name="number" required inputMode="tel" maxLength={20} placeholder="95 123 45 67" defaultValue={state?.fields?.number} className="field font-display text-lg tracking-wide" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="n-price">{t.account.price}</label>
        <input id="n-price" name="price" inputMode="numeric" maxLength={20} placeholder="4 700 000" defaultValue={state?.fields?.price} className="field tnum" />
        <p className="mt-1.5 text-xs text-fog">{t.account.priceHint}</p>
      </div>
      <div>
        <label className="label" htmlFor="n-desc">{t.account.description}</label>
        <textarea id="n-desc" name="description" rows={4} maxLength={1000} defaultValue={state?.fields?.description} className="field resize-none" />
      </div>
      <FormMessage state={state} />
      <SubmitButton>{t.account.submitListing}</SubmitButton>
    </form>
  );
}
