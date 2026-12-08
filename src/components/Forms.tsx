"use client";
import { useState } from "react";
import { useFormStatus } from "react-dom";

export function SubmitButton({
  children,
  pendingText,
  className = "btn btn-primary h-12 px-7 text-sm",
}: {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {pending && pendingText ? pendingText : children}
    </button>
  );
}

/** Two-step destructive button: first click arms it, second click submits. */
export function ConfirmButton({
  label,
  confirmLabel,
  className = "btn btn-danger h-8 px-3 text-xs",
}: {
  label: string;
  confirmLabel: string;
  className?: string;
}) {
  const [armed, setArmed] = useState(false);
  const { pending } = useFormStatus();
  if (!armed)
    return (
      <button type="button" className={className} onClick={() => setArmed(true)}>
        {label}
      </button>
    );
  return (
    <span className="inline-flex items-center gap-1">
      <button type="submit" disabled={pending} className={`${className} ring-1 ring-red-400/60`}>
        {confirmLabel}
      </button>
      <button type="button" className="btn btn-ghost h-8 px-2 text-xs" onClick={() => setArmed(false)} aria-label="Cancel">
        ✕
      </button>
    </span>
  );
}

export function FormMessage({ state }: { state?: { ok?: boolean; error?: string; message?: string } }) {
  if (!state?.error && !state?.message) return null;
  return (
    <p
      role={state.error ? "alert" : "status"}
      className={`rounded-xl border px-4 py-3 text-sm ${
        state.error ? "border-red-400/30 bg-red-400/10 text-red-200" : "border-emerald-400/30 bg-emerald-500/10 text-emerald-200"
      }`}
    >
      {state.error ?? state.message}
    </p>
  );
}
