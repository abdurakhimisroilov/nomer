import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { deleteUser, setUserRole, toggleUserBlocked } from "@/app/actions/admin";
import { ConfirmButton } from "@/components/Forms";

export const metadata = { title: "Пользователи" };

export default async function Users(props: PageProps<"/admin/users">) {
  const me = await requireAdmin();
  const sp = await props.searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const users = await db.user.findMany({
    where: q ? { OR: [{ email: { contains: q, mode: "insensitive" } }, { name: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }] } : {},
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { listings: true, favorites: true, inquiries: true, orders: true } } },
    take: 500,
  });
  return (
    <div>
      <p className="eyebrow">Аккаунты</p>
      <h1 className="mt-3 font-display text-3xl">Пользователи <span className="text-fog tnum">{users.length}</span></h1>
      <form method="get" className="mt-6 flex gap-3">
        <input name="q" defaultValue={q} placeholder="Email, имя или телефон" className="field max-w-sm" />
        <button className="btn btn-ghost h-[46px] px-5 text-sm">Найти</button>
      </form>
      <div className="lux-card mt-6 overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="text-left text-xs text-fog">
            <tr className="border-b border-white/5">
              <th className="px-4 py-3 font-normal">Пользователь</th>
              <th className="px-4 font-normal">Контакты</th>
              <th className="px-4 font-normal">Активность</th>
              <th className="px-4 font-normal">Регистрация</th>
              <th className="px-4 font-normal">Роль</th>
              <th className="px-4 font-normal"></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const self = u.id === me.id;
              return (
                <tr key={u.id} className="border-b border-white/5 last:border-0">
                  <td className="px-4 py-3">
                    <div className="text-cream">{u.name} {self && <span className="text-xs text-gold-300">(вы)</span>}</div>
                    <div className="text-xs text-fog">{u.email}</div>
                  </td>
                  <td className="px-4 text-mist">{[u.phone, u.telegram && `@${u.telegram}`].filter(Boolean).join(" · ") || "—"}</td>
                  <td className="px-4 text-xs text-fog">заказов {u._count.orders} · объявл. {u._count.listings} · ♥ {u._count.favorites} · заявок {u._count.inquiries}</td>
                  <td className="px-4 text-xs text-fog">{formatDateTime(u.createdAt)}</td>
                  <td className="px-4">
                    <span className={`rounded-full border px-2.5 py-1 text-[0.65rem] font-semibold ${u.role === "ADMIN" ? "border-gold-300/40 text-gold-200" : "border-white/10 text-mist"}`}>{u.role === "ADMIN" ? "Админ" : "Пользователь"}</span>
                    {u.blocked && <span className="ml-1 rounded-full border border-red-400/40 px-2.5 py-1 text-[0.65rem] font-semibold text-red-300">Заблокирован</span>}
                  </td>
                  <td className="px-4">
                    {!self && (
                      <div className="flex justify-end gap-1">
                        <form action={setUserRole}>
                          <input type="hidden" name="id" value={u.id} />
                          <input type="hidden" name="role" value={u.role === "ADMIN" ? "USER" : "ADMIN"} />
                          <button className="btn btn-ghost h-8 px-3 text-xs">{u.role === "ADMIN" ? "Снять админа" : "Сделать админом"}</button>
                        </form>
                        <form action={toggleUserBlocked}>
                          <input type="hidden" name="id" value={u.id} />
                          <button className="btn btn-ghost h-8 px-3 text-xs">{u.blocked ? "Разблокировать" : "Заблокировать"}</button>
                        </form>
                        {u._count.orders === 0 && (
                          <form action={deleteUser}>
                            <input type="hidden" name="id" value={u.id} />
                            <ConfirmButton label="Удалить" confirmLabel="Да" />
                          </form>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
