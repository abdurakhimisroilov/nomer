import { requireUser } from "@/lib/auth";
import { getDict } from "@/lib/i18n";
import { PasswordForm, ProfileForm } from "@/components/AccountForms";

export default async function AccountPage() {
  const user = await requireUser();
  const { t } = await getDict();
  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <section className="lux-card p-7 sm:p-9">
        <h2 className="font-display text-xl">{t.account.profile}</h2>
        <div className="mt-6"><ProfileForm t={t} user={user} /></div>
      </section>
      <section className="lux-card p-7 sm:p-9">
        <h2 className="font-display text-xl">{t.account.changePassword}</h2>
        <div className="mt-6"><PasswordForm t={t} /></div>
      </section>
    </div>
  );
}
