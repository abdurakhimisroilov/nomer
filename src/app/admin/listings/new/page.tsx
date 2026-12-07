import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { OPERATOR_NAMES, OPERATORS } from "@/lib/phone";
import { ListingForm } from "@/components/admin/ListingForm";

export const metadata = { title: "Добавить номер" };

export default async function NewListing() {
  await requireAdmin();
  const categories = await db.category.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div>
      <p className="eyebrow">Номера</p>
      <h1 className="mt-3 font-display text-3xl">Добавить номер</h1>
      <div className="lux-card mt-8 p-6 sm:p-8">
        <ListingForm
          initial={{ number: "", price: "", operator: OPERATOR_NAMES[0], categoryId: categories[0]?.id ?? "", status: "AVAILABLE", published: true, featured: false, descriptionRu: "", descriptionUz: "" }}
          categories={categories.map((c) => ({ id: c.id, name: c.nameRu }))}
          operators={OPERATOR_NAMES}
          operatorByPrefix={OPERATORS}
        />
      </div>
    </div>
  );
}
