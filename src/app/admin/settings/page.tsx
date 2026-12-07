import { requireAdmin } from "@/lib/auth";
import { getSettings, siteUrl } from "@/lib/settings";
import { telegramConfigured } from "@/lib/telegram";
import { SettingsForm } from "@/components/admin/SettingsForm";

export const metadata = { title: "Настройки" };

export default async function Settings() {
  await requireAdmin();
  const s = await getSettings();
  return (
    <div className="max-w-4xl">
      <p className="eyebrow">Сайт</p>
      <h1 className="mt-3 font-display text-3xl">Настройки</h1>
      <div className="lux-card mt-8 p-6 sm:p-8">
        <SettingsForm values={s} />
      </div>
      <div className="lux-card mt-6 p-6 sm:p-8 text-sm">
        <h2 className="font-display text-lg">Telegram-бот для заявок</h2>
        <p className="mt-3 text-mist">
          Статус: {telegramConfigured() ? <span className="text-emerald-300">подключён</span> : <span className="text-gold-200">не настроен</span>}
        </p>
        <p className="mt-3 text-fog">
          Токен бота хранится только в переменных окружения сервера (TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID), не в базе и не в коде сайта.
        </p>
        <p className="mt-3 text-fog">Адрес сайта: {siteUrl()}</p>
      </div>
    </div>
  );
}
