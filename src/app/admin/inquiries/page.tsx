import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { formatNumber } from "@/lib/phone";
import { deleteInquiry, setInquiryStatus } from "@/app/actions/admin";
import { ConfirmButton } from "@/components/Forms";

export const metadata = { title: "Заявки" };

const LABEL = { NEW: "Новая", IN_PROGRESS: "В работе", CLOSED: "Закрыта" } as const;

function contactHref(c: string): string | null {
  const v = c.trim();
  if (/^@?[A-Za-z][A-Za-z0-9_]{3,31}$/.test(v)) return `https://t.me/${v.replace(/^@/, "")}`;
  const d = v.replace(/[^\d+]/g, "");
  if (d.replace(/\D/g, "").length >= 9) return `tel:${d}`;
  return null;
}

export default async function Inquiries(props: PageProps<"/admin/inquiries">) {
  await requireAdmin();
  const sp = await props.searchParams;
  const status = sp.status === "NEW" || sp.status === "IN_PROGRESS" || sp.status === "CLOSED" ? sp.status : undefined;
  const items = await db.inquiry.findMany({
    where: status ? { status } : {},
    orderBy: { createdAt: "desc" },
    include: { listing: { select: { id: true, ref: true, number: true } }, user: { select: { email: true } } },
    take: 300,
  });
  return (
    <div>
      <p className="eyebrow">Покупатели</p>
      <h1 className="mt-3 font-display text-3xl">Заявки</h1>
      <nav className="mt-6 flex flex-wrap gap-2">
        {[["", "Все"], ["NEW", "Новые"], ["IN_PROGRESS", "В работе"], ["CLOSED", "Закрытые"]].map(([v, l]) => (
          <Link key={v} href={v ? `/admin/inquiries?status=${v}` : "/admin/inquiries"} className={`btn h-9 px-4 text-xs ${(status ?? "") === v ? "btn-primary" : "btn-ghost"}`}>{l}</Link>
        ))}
      </nav>
      <div className="mt-6 space-y-3">
        {items.length === 0 && <p className="lux-card px-6 py-12 text-center text-fog">Заявок нет.</p>}
        {items.map((q) => {
          const href = contactHref(q.contact);
          return (
            <article key={q.id} className={`lux-card p-5 ${q.status === "NEW" ? "ring-1 ring-sky-300/30" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-display text-lg">
                    {q.listing ? <Link href={`/admin/listings/${q.listing.id}`} className="hover:text-sky-200">{formatNumber(q.number)}</Link> : formatNumber(q.number)}
                    {q.listing && <span className="ml-2 text-sm text-fog">ID #{q.listing.ref}</span>}
                  </p>
                  <p className="mt-1 text-sm">
                    <span className="text-cream">{q.name}</span> ·{" "}
                    {href ? <a href={href} target="_blank" rel="noopener noreferrer" className="text-sky-200 hover:underline">{q.contact}</a> : <span>{q.contact}</span>}
                    {q.user && <span className="text-fog"> · {q.user.email}</span>}
                  </p>
                  {q.message && <p className="mt-2 max-w-2xl whitespace-pre-line text-sm text-mist">{q.message}</p>}
                  <p className="mt-2 text-xs text-fog">{formatDateTime(q.createdAt)} · Telegram: {q.telegramSent ? "отправлено" : "не отправлено"}</p>
                </div>
                <div className="flex items-center gap-1">
                  {(["NEW", "IN_PROGRESS", "CLOSED"] as const).map((s) => (
                    <form key={s} action={setInquiryStatus}>
                      <input type="hidden" name="id" value={q.id} />
                      <input type="hidden" name="status" value={s} />
                      <button className={`btn h-8 px-3 text-xs ${q.status === s ? "btn-primary" : "btn-ghost"}`}>{LABEL[s]}</button>
                    </form>
                  ))}
                  <form action={deleteInquiry}>
                    <input type="hidden" name="id" value={q.id} />
                    <ConfirmButton label="✕" confirmLabel="Удалить" />
                  </form>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
