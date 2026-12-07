import Link from "next/link";
import { getDict } from "@/lib/i18n";
import { getSettings } from "@/lib/settings";
import { Logo } from "./Emblem";

export async function Footer() {
  const [{ t, lang }, s] = await Promise.all([getDict(), getSettings()]);
  const tagline = lang === "uz" ? s.taglineUz : s.taglineRu;
  const contacts = [
    s.contactPhone && { label: s.contactPhone, href: `tel:${s.contactPhone.replace(/[^\d+]/g, "")}` },
    s.contactTelegram && { label: `Telegram · @${s.contactTelegram}`, href: `https://t.me/${s.contactTelegram}` },
    s.contactWhatsApp && { label: "WhatsApp", href: `https://wa.me/${s.contactWhatsApp}` },
    s.instagram && { label: `Instagram · @${s.instagram}`, href: `https://instagram.com/${s.instagram}` },
    s.contactEmail && { label: s.contactEmail, href: `mailto:${s.contactEmail}` },
  ].filter(Boolean) as { label: string; href: string }[];

  return (
    <footer className="relative mt-32 border-t border-white/5 bg-ink-900">
      <div className="divider-gold absolute inset-x-0 top-0" />
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div>
          <Logo brand={s.brandName} />
          <p className="mt-5 font-display text-lg text-gold">{tagline}</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-fog">{t.footer.about}</p>
        </div>
        <div>
          <h3 className="label">{t.footer.navigation}</h3>
          <ul className="mt-4 space-y-3 text-sm">
            <li><Link className="text-mist hover:text-gold-200" href="/numbers">{t.nav.catalog}</Link></li>
            <li><Link className="text-mist hover:text-gold-200" href="/#how">{t.nav.how}</Link></li>
            <li><Link className="text-mist hover:text-gold-200" href="/#faq">{t.nav.faq}</Link></li>
            <li><Link className="text-mist hover:text-gold-200" href="/account">{t.nav.account}</Link></li>
          </ul>
        </div>
        {(contacts.length > 0 || s.address) && <div>
          <h3 className="label">{t.footer.contacts}</h3>
          <ul className="mt-4 space-y-3 text-sm">
            {contacts.map((c) => (
              <li key={c.href}>
                <a className="text-mist hover:text-gold-200" href={c.href} target={c.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">
                  {c.label}
                </a>
              </li>
            ))}
            {s.address && <li className="text-fog">{s.address}</li>}
          </ul>
        </div>}
      </div>
      <div className="border-t border-white/5">
        <p className="mx-auto max-w-7xl px-5 py-6 text-xs text-fog lg:px-8">
          © {new Date().getFullYear()} {s.brandName}. {t.footer.rights}
        </p>
      </div>
    </footer>
  );
}
