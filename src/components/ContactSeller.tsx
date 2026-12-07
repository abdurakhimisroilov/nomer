"use client";
import { useActionState, useEffect, useRef } from "react";
import { createInquiry } from "@/app/actions/inquiry";
import type { FormState } from "@/app/actions/types";
import type { Dict } from "@/lib/dictionary";
import { FormMessage, SubmitButton } from "./Forms";

export type Channels = { telegram?: string; whatsapp?: string; phone?: string };

/**
 * "Связаться с продавцом": saves an inquiry (number + listing ID) to the
 * database, notifies the seller through the Telegram bot when configured, and
 * offers direct Telegram / WhatsApp / phone links with a pre-filled message.
 */
export function ContactSeller({
  listingId,
  listingRef,
  formatted,
  channels,
  t,
  defaults,
  disabled,
}: {
  listingId: string;
  listingRef: number;
  formatted: string;
  channels: Channels;
  t: Dict["contact"] & { button: string };
  defaults: { name: string; contact: string };
  disabled?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, action] = useActionState<FormState, FormData>(createInquiry, undefined);
  const text = `${t.prefill} ${formatted} (ID #${listingRef})`;

  const links = [
    channels.telegram && {
      label: t.telegram,
      href: `https://t.me/${channels.telegram}?text=${encodeURIComponent(text)}`,
      icon: "M21.9 4.3 18.7 19.4c-.2 1.1-.9 1.4-1.8.9l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.3-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.2 13.2 1.4 11.7c-1-.3-1.1-1 .2-1.5L20.5 2.9c.9-.3 1.7.2 1.4 1.4Z",
    },
    channels.whatsapp && {
      label: t.whatsapp,
      href: `https://wa.me/${channels.whatsapp}?text=${encodeURIComponent(text)}`,
      icon: "M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.3 0 .5l-.3.5-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.1.1.7-.1 1.3Z",
    },
    channels.phone && {
      label: `${t.call} · ${channels.phone}`,
      href: `tel:${channels.phone.replace(/[^\d+]/g, "")}`,
      icon: "M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2Z",
    },
  ].filter(Boolean) as { label: string; href: string; icon: string }[];

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    const close = (e: MouseEvent) => {
      if (e.target === d) d.close();
    };
    d.addEventListener("click", close);
    return () => d.removeEventListener("click", close);
  }, []);

  return (
    <>
      <button type="button" disabled={disabled} onClick={() => dialog.current?.showModal()} className="btn btn-gold h-14 w-full px-8 text-base sm:w-auto">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
          <path d="M21.9 4.3 18.7 19.4c-.2 1.1-.9 1.4-1.8.9l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.3-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.2 13.2 1.4 11.7c-1-.3-1.1-1 .2-1.5L20.5 2.9c.9-.3 1.7.2 1.4 1.4Z" />
        </svg>
        {t.button}
      </button>

      <dialog
        ref={dialog}
        className="m-auto w-[min(92vw,30rem)] rounded-3xl border border-gold-300/15 bg-ink-850 p-0 text-cream shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm open:animate-rise"
        aria-labelledby="contact-title"
      >
        <div className="relative p-7">
          <button type="button" onClick={() => dialog.current?.close()} aria-label={t.close} className="absolute top-5 right-5 grid h-9 w-9 place-items-center rounded-full border border-white/10 text-mist hover:text-cream">
            ✕
          </button>
          <p className="eyebrow">ID #{listingRef}</p>
          <h2 id="contact-title" className="mt-3 font-display text-xl">{t.title}</h2>
          <p className="mt-1 font-display text-2xl text-gold">{formatted}</p>

          {state?.ok ? (
            <div className="mt-6 space-y-5">
              <FormMessage state={state} />
            </div>
          ) : (
            <form action={action} className="mt-6 space-y-4">
              <p className="text-sm text-mist">{t.intro}</p>
              <input type="hidden" name="listingId" value={listingId} />
              <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
              <div>
                <label className="label" htmlFor="ci-name">{t.name}</label>
                <input id="ci-name" name="name" required minLength={2} maxLength={80} defaultValue={state?.fields?.name ?? defaults.name} className="field" autoComplete="name" />
              </div>
              <div>
                <label className="label" htmlFor="ci-contact">{t.contact}</label>
                <input id="ci-contact" name="contact" required minLength={3} maxLength={100} defaultValue={state?.fields?.contact ?? defaults.contact} className="field" placeholder="+998 90 123 45 67 / @username" />
              </div>
              <div>
                <label className="label" htmlFor="ci-msg">{t.message}</label>
                <textarea id="ci-msg" name="message" rows={3} maxLength={1000} defaultValue={state?.fields?.message} className="field resize-none" />
              </div>
              <FormMessage state={state} />
              <SubmitButton pendingText={t.sending} className="btn btn-gold h-12 w-full text-sm">{t.send}</SubmitButton>
            </form>
          )}

          {links.length > 0 && (
            <div className="mt-6">
              <p className="label">{t.orWrite}</p>
              <div className="mt-3 flex flex-col gap-2">
                {links.map((l) => (
                  <a key={l.href} href={l.href} target={l.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="btn btn-ghost h-11 justify-start px-5 text-sm">
                    <svg viewBox="0 0 24 24" className="h-4 w-4 text-gold-300" fill="currentColor" aria-hidden="true"><path d={l.icon} /></svg>
                    {l.label}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
