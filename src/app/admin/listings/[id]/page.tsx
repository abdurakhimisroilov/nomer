import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { formatNumber, OPERATOR_NAMES, OPERATORS } from "@/lib/phone";
import { deleteListing } from "@/app/actions/admin";
import { ListingForm } from "@/components/admin/ListingForm";
import { ConfirmButton } from "@/components/Forms";

export const metadata = { title: "Редактировать номер" };

export default async function EditListing(props: PageProps<"/admin/listings/[id]">) {
  await requireAdmin();
  const { id } = await props.params;
  const [l, categories] = await Promise.all([
    db.listing.findUnique({ where: { id }, include: { seller: true, _count: { select: { favorites: true, inquiries: true } } } }),
    db.category.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  if (!l) notFound();
  return (
    <div>
      <p className="eyebrow">ID #{l.ref}</p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl">{formatNumber(l.number)}</h1>
        <div className="flex items-center gap-2">
          <Link href={`/numbers/${l.number}`} className="btn btn-ghost h-10 px-4 text-sm" target="_blank">Открыть на сайте ↗</Link>
          <form action={deleteListing}>
            <input type="hidden" name="id" value={l.id} />
            <input type="hidden" name="redirect" value="1" />
            <ConfirmButton label="Удалить" confirmLabel="Удалить навсегда" className="btn btn-danger h-10 px-4 text-sm" />
          </form>
        </div>
      </div>
      <p className="mt-2 text-sm text-fog">
        Продавец: {l.seller ? `${l.seller.name} (${l.seller.email}${l.seller.phone ? `, ${l.seller.phone}` : ""}${l.seller.telegram ? `, @${l.seller.telegram}` : ""})` : "площадка"} · просмотров {l.views} · в избранном {l._count.favorites} · заявок {l._count.inquiries} · добавлен {formatDateTime(l.createdAt)}
      </p>
      <div className="lux-card mt-8 p-6 sm:p-8">
        <ListingForm
          initial={{
            id: l.id,
            number: l.number,
            price: l.price?.toString() ?? "",
            operator: l.operator,
            categoryId: l.categoryId,
            status: l.status,
            published: l.published,
            featured: l.featured,
            descriptionRu: l.descriptionRu ?? "",
            descriptionUz: l.descriptionUz ?? "",
          }}
          categories={categories.map((c) => ({ id: c.id, name: c.nameRu }))}
          operators={OPERATOR_NAMES}
          operatorByPrefix={OPERATORS}
        />
      </div>
    </div>
  );
}
