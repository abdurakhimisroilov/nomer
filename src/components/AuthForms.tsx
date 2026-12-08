"use client";
import { useActionState } from "react";
import Link from "next/link";
import { login, register } from "@/app/actions/auth";
import type { FormState } from "@/app/actions/types";
import type { Dict } from "@/lib/dictionary";
import { FormMessage, SubmitButton } from "./Forms";

export function LoginForm({ t, next }: { t: Dict["auth"]; next?: string }) {
  const [state, action] = useActionState<FormState, FormData>(login, undefined);
  return (
    <form action={action} className="space-y-5">
      {next && <input type="hidden" name="next" value={next} />}
      <div>
        <label className="label" htmlFor="email">{t.email}</label>
        <input id="email" name="email" type="email" required autoComplete="email" maxLength={200} defaultValue={state?.fields?.email} className="field" />
      </div>
      <div>
        <label className="label" htmlFor="password">{t.password}</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" maxLength={200} className="field" />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn btn-primary h-12 w-full text-sm">{t.submitLogin}</SubmitButton>
      <p className="text-center text-sm text-mist">
        {t.noAccount}{" "}
        <Link href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"} className="text-sky-200 hover:underline">{t.submitRegister}</Link>
      </p>
    </form>
  );
}

export function RegisterForm({ t, next }: { t: Dict["auth"]; next?: string }) {
  const [state, action] = useActionState<FormState, FormData>(register, undefined);
  return (
    <form action={action} className="space-y-5">
      {next && <input type="hidden" name="next" value={next} />}
      <div>
        <label className="label" htmlFor="name">{t.name}</label>
        <input id="name" name="name" required minLength={2} maxLength={80} autoComplete="name" defaultValue={state?.fields?.name} className="field" />
      </div>
      <div>
        <label className="label" htmlFor="email">{t.email}</label>
        <input id="email" name="email" type="email" required autoComplete="email" maxLength={200} defaultValue={state?.fields?.email} className="field" />
      </div>
      <div>
        <label className="label" htmlFor="phone">{t.phone}</label>
        <input id="phone" name="phone" type="tel" maxLength={32} autoComplete="tel" placeholder="+998 90 123 45 67" defaultValue={state?.fields?.phone} className="field" />
      </div>
      <div>
        <label className="label" htmlFor="password">{t.password}</label>
        <input id="password" name="password" type="password" required minLength={8} maxLength={200} autoComplete="new-password" className="field" />
        <p className="mt-1.5 text-xs text-fog">{t.passwordHint}</p>
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn btn-primary h-12 w-full text-sm">{t.submitRegister}</SubmitButton>
      <p className="text-center text-sm text-mist">
        {t.haveAccount}{" "}
        <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="text-sky-200 hover:underline">{t.submitLogin}</Link>
      </p>
    </form>
  );
}
