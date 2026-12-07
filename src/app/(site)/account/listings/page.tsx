import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getDict } from "@/lib/i18n";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { formatNumber } from "@/lib/phone";
import { deleteOwnListing } from "@/app/actions/account";
import { ConfirmButton } from "@/components/Forms";
import { StatusBadge } from "@/components/StatusBadge";

export default async function MyListings(props: PageProps<"/account/listings">) {
  const user = await requireUser("/account/listings");
  const { t, lang } = await getDict();
  const sp = await props.searchParams;
  const listings = await db.listing.findMany({ where: { sellerId: user.id }, orderBy: { createdAt: "desc" } });
  return (
    <div className="space-y-4">
      {sp.sent && <p role="status" className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">{t.account.listingSent}</p>}
      {listings.length === 0 ? (
        <div className="lux-card grid place-items-center px-6 py-20 text-center">
          <p className="text-mist">{t.account.noListings}</p>
          <Link href="/account/listings/new" className="btn btn-emerald mt-6 h-11 px-6 text-sm">+ {t.account.addListing}</Link>
        </div>
      ) : (
        listings.map((l) => (
          <div key={l.id} className="lux-card flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <Link href={`/numbers/${l.number}`} className="font-display text-xl hover:text-gold-200">{formatNumber(l.number)}</Link>
              <p className="mt-1 text-sm text-mist tnum">{formatPrice(l.price, lang) ?? t.listing.onRequest} · ID #{l.ref}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full border px-2.5 py-1 text-[0.65rem] font-semibold ${l.published ? "border-emerald-400/25 text-emerald-300" : "border-gold-300/25 text-gold-200"}`}>
                {l.published ? t.account.published : t.account.moderation}
              </span>
              <StatusBadge status={l.status} t={t} />
              <form action={deleteOwnListing}>
                <input type="hidden" name="id" value={l.id} />
                <ConfirmButton label={t.account.delete} confirmLabel={t.account.confirm} />
              </form>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
