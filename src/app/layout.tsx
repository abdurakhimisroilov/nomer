import type { Metadata, Viewport } from "next";
import { Manrope, Unbounded } from "next/font/google";
import { getLang } from "@/lib/i18n";
import { getSettings, siteUrl } from "@/lib/settings";
import "./globals.css";

const display = Unbounded({ variable: "--font-unbounded", subsets: ["latin", "cyrillic"], weight: ["300", "400", "500", "600"] });
const sans = Manrope({ variable: "--font-manrope", subsets: ["latin", "cyrillic"] });

export async function generateMetadata(): Promise<Metadata> {
  const [s, lang] = await Promise.all([getSettings(), getLang()]);
  const tagline = lang === "uz" ? s.taglineUz : s.taglineRu;
  const description =
    lang === "uz"
      ? "O‘zbekistonning eksklyuziv mobil raqamlari bir joyda: takrorlanuvchi, ko‘zgu, VIP va oltin raqamlar."
      : "Эксклюзивные мобильные номера Узбекистана в одном месте: повторяющиеся, зеркальные, VIP и золотые номера.";
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${s.brandName} — ${tagline}`, template: `%s · ${s.brandName}` },
    description,
    applicationName: s.brandName,
    openGraph: { type: "website", siteName: s.brandName, title: `${s.brandName} — ${tagline}`, description, locale: lang === "uz" ? "uz_UZ" : "ru_RU" },
    twitter: { card: "summary_large_image" },
    alternates: { canonical: "/" },
  };
}

export const viewport: Viewport = { themeColor: "#030605", colorScheme: "dark" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const lang = await getLang();
  return (
    <html lang={lang === "uz" ? "uz-Latn" : "ru"} className={`${display.variable} ${sans.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
