import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getDeliveryConfig, REGIONS } from "@/lib/delivery";
import { DeliverySettingsForm } from "@/components/admin/OrderForms";

export const metadata = { title: "Настройки доставки" };

export default async function DeliverySettings() {
  await requireAdmin();
  const cfg = await getDeliveryConfig();
  return (
    <div className="max-w-5xl">
      <Link href="/admin/delivery" className="text-xs text-fog hover:text-cream">← Управление доставкой</Link>
      <h1 className="mt-3 font-display text-3xl">Настройки доставки</h1>
      <div className="mt-8">
        <DeliverySettingsForm
          regions={Object.entries(REGIONS).map(([k, v]) => [k, v.ru])}
          cfg={{
            tashkentEnabled: cfg.tashkentEnabled,
            tashkentFee: cfg.tashkentFee.toString(),
            regionalEnabled: cfg.regionalEnabled,
            regionalDefaultFee: cfg.regionalDefaultFee?.toString() ?? "",
            regionalFees: Object.fromEntries(Object.entries(cfg.regionalFees).map(([k, v]) => [k, v?.toString() ?? ""])),
            postalServices: cfg.postalServices.join("\n"),
            instructionsRu: cfg.instructionsRu,
            instructionsUz: cfg.instructionsUz,
          }}
        />
      </div>
    </div>
  );
}
