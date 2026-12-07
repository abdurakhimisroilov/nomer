import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { CategoryForm } from "@/components/admin/CategoryForms";

export const metadata = { title: "Категории" };

export default async function Categories() {
  await requireAdmin();
  const cats = await db.category.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { listings: true } } } });
  return (
    <div>
      <p className="eyebrow">Каталог</p>
      <h1 className="mt-3 font-display text-3xl">Категории</h1>
      <div className="mt-8 space-y-4">
        {cats.map((c) => (
          <CategoryForm key={c.id} cat={{ id: c.id, slug: c.slug, nameRu: c.nameRu, nameUz: c.nameUz, descriptionRu: c.descriptionRu ?? "", descriptionUz: c.descriptionUz ?? "", sortOrder: c.sortOrder, count: c._count.listings }} />
        ))}
        <h2 className="pt-6 font-display text-xl">Новая категория</h2>
        <CategoryForm key={`new-${cats.length}`} cat={{ slug: "", nameRu: "", nameUz: "", descriptionRu: "", descriptionUz: "", sortOrder: cats.length }} />
      </div>
    </div>
  );
}
