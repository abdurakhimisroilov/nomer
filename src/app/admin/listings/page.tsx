import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatAmount } from "@/lib/format";
import { formatNumber, parseSearch } from "@/lib/phone";
import { deleteListing, setListingStatus, toggleListingFlag, updateListingPrice } from "@/app/actions/admin";
import { ConfirmButton } from "@/components/Forms";
import { AutoSubmit } from "@/components/AutoSubmit";
import type { Prisma } from "@/generated/prisma/client";

export const metadata = { title: "Номера" };

export default async function AdminListings(props: PageProps<"/admin/listings">) {
  await requireAdmin();
  const sp = await props.searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const status = typeof sp.status === "string" ? sp.status : "";
  const published = typeof sp.published === "string" ? sp.published : "";

  const where: Prisma.ListingWhereInput = {};
  const s = parseSearch(q);
  if (s?.kind === "digits") where.number = { contains: s.value };
  if (s?.kind === "regex") {
    const rows = await db.$queryRaw<{ id: string }[]>`SELECT id FROM "Listing" WHERE number ~ ${s.value}`;
    where.id = { in: rows.map((r) => r.id) };
  }
  if (status === "AVAILABLE" || status === "RESERVED" || status === "SOLD") where.status = status;
  if (published === "yes") where.published = true;
  if (published === "no") where.published = false;

  const listings = await db.listing.findMany({
    where,
    orderBy: [{ published: "asc" }, { createdAt: "desc" }],
    include: { category: true, seller: { select: { name: true } }, _count: { select: { inquiries: true } } },
    take: 500,
  });

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Каталог</p>
          <h1 className="mt-3 font-display text-3xl">Номера <span className="text-fog tnum">{listings.length}</span></h1>
        </div>
        <Link href="/admin/listings/new" className="btn btn-primary h-11 px-6 text-sm">+ Добавить номер</Link>
      </div>
      {sp.saved && <p role="status" className="mt-6 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">Сохранено.</p>}

      <form method="get" className="mt-6 flex flex-wrap gap-3">
        <AutoSubmit />
        <input name="q" defaultValue={q} placeholder="Поиск: 4444 или 95***7777" className="field max-w-xs" />
        <select name="status" defaultValue={status} className="field w-auto">
          <option value="">Любой статус</option>
          <option value="AVAILABLE">В наличии</option>
          <option value="RESERVED">Забронирован</option>
          <option value="SOLD">Продан</option>
        </select>
        <select name="published" defaultValue={published} className="field w-auto">
          <option value="">Все</option>
          <option value="yes">Опубликованные</option>
          <option value="no">Скрытые / на модерации</option>
        </select>
        <button className="btn btn-ghost h-[46px] px-5 text-sm">Найти</button>
      </form>

      <div className="lux-card mt-6 overflow-x-auto">
        <table className="w-full min-w-[980px] text-sm">
          <thead className="text-left text-xs text-fog">
            <tr className="border-b border-white/5">
              <th className="px-4 py-3 font-normal">ID</th>
              <th className="px-4 font-normal">Номер</th>
              <th className="px-4 font-normal">Цена, сум</th>
              <th className="px-4 font-normal">Статус</th>
              <th className="px-4 font-normal">Публикация</th>
              <th className="px-4 font-normal">Категория</th>
              <th className="px-4 font-normal">Продавец</th>
              <th className="px-4 font-normal"></th>
            </tr>
          </thead>
          <tbody>
            {listings.map((l) => (
              <tr key={l.id} className={`border-b border-white/5 last:border-0 ${l.published ? "" : "bg-sky-300/[0.03]"}`}>
                <td className="px-4 py-3 text-fog tnum">#{l.ref}</td>
                <td className="px-4">
                  <Link href={`/admin/listings/${l.id}`} className="font-display whitespace-nowrap hover:text-sky-200">{formatNumber(l.number)}</Link>
                  <div className="text-xs text-fog">{l.operator} · просм. {l.views} · заявок {l._count.inquiries}</div>
                </td>
                <td className="px-4">
                  <form action={updateListingPrice} className="flex items-center gap-1">
                    <input type="hidden" name="id" value={l.id} />
                    <input name="price" defaultValue={l.price !== null ? formatAmount(l.price) : ""} placeholder="по запросу" aria-label="Цена" className="field h-9 w-32 px-3 py-1 text-sm tnum" />
                    <button className="btn btn-ghost h-9 w-9 text-xs" aria-label="Сохранить цену">✓</button>
                  </form>
                </td>
                <td className="px-4">
                  <form action={setListingStatus} className="flex items-center gap-1">
                    <input type="hidden" name="id" value={l.id} />
                    <select name="status" defaultValue={l.status} aria-label="Статус" className="field h-9 w-36 py-1 text-sm">
                      <option value="AVAILABLE">В наличии</option>
                      <option value="RESERVED">Забронирован</option>
                      <option value="SOLD">Продан</option>
                    </select>
                    <button className="btn btn-ghost h-9 w-9 text-xs" aria-label="Сохранить статус">✓</button>
                  </form>
                </td>
                <td className="px-4">
                  <div className="flex gap-1">
                    <form action={toggleListingFlag}>
                      <input type="hidden" name="id" value={l.id} />
                      <input type="hidden" name="flag" value="published" />
                      <button className={`btn h-8 px-3 text-xs ${l.published ? "btn-secondary" : "btn-ghost"}`}>{l.published ? "Опубликован" : "Скрыт"}</button>
                    </form>
                    <form action={toggleListingFlag}>
                      <input type="hidden" name="id" value={l.id} />
                      <input type="hidden" name="flag" value="featured" />
                      <button title="Премиальная подборка" className={`btn h-8 px-3 text-xs ${l.featured ? "btn-primary" : "btn-ghost"}`}>★</button>
                    </form>
                  </div>
                </td>
                <td className="px-4 text-mist">{l.category.nameRu}</td>
                <td className="px-4 text-mist">{l.seller?.name ?? "—"}</td>
                <td className="px-4">
                  <div className="flex items-center justify-end gap-1">
                    <Link href={`/admin/listings/${l.id}`} className="btn btn-ghost h-8 px-3 text-xs">Изменить</Link>
                    <form action={deleteListing}>
                      <input type="hidden" name="id" value={l.id} />
                      <ConfirmButton label="Удалить" confirmLabel="Да" />
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {listings.length === 0 && (
              <tr><td colSpan={8} className="px-4 py-12 text-center text-fog">Ничего не найдено.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
