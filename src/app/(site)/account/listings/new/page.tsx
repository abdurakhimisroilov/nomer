import { getDict } from "@/lib/i18n";
import { NewListingForm } from "@/components/AccountForms";

export default async function NewListingPage() {
  const { t } = await getDict();
  return (
    <section className="lux-card max-w-2xl p-7 sm:p-9">
      <h2 className="font-display text-xl">{t.account.addListing}</h2>
      <div className="mt-6"><NewListingForm t={t} /></div>
    </section>
  );
}
