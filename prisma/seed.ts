// Idempotent seed: categories, the initial listings and the first admin user.
// Existing rows are never overwritten, so it is safe to run on every deploy.
import "dotenv/config";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { detectPatterns, operatorFor } from "../src/lib/phone";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const categories = [
  ["repeating", "Повторяющиеся цифры", "Takrorlanuvchi raqamlar", "Одинаковые цифры подряд — 4444, 7777, 88888.", "Ketma-ket bir xil raqamlar — 4444, 7777, 88888."],
  ["mirror", "Зеркальные номера", "Ko‘zgu raqamlar", "Номера-палиндромы: 1221, 345 543.", "Palindrom raqamlar: 1221, 345 543."],
  ["combination", "Красивые комбинации", "Chiroyli kombinatsiyalar", "Пары, чередования и последовательности.", "Juftliklar, almashinuvlar va ketma-ketliklar."],
  ["vip", "VIP номера", "VIP raqamlar", "Редчайшие номера для особого статуса.", "Alohida maqom uchun eng noyob raqamlar."],
  ["bronze", "Бронзовые", "Bronza", "Красивые номера по доступной цене.", "Hamyonbop narxdagi chiroyli raqamlar."],
  ["silver", "Серебряные", "Kumush", "Запоминающиеся номера среднего класса.", "Esda qoladigan o‘rta toifadagi raqamlar."],
  ["gold", "Золотые", "Oltin", "Яркие сочетания, которые выделяют вас.", "Sizni ajratib turadigan yorqin birikmalar."],
  ["platinum", "Платиновые", "Platina", "Номера высшей категории.", "Eng yuqori toifadagi raqamlar."],
] as const;

// Prices in UZS. 994074444 has no published price → null ("Цена по запросу").
const listings: { number: string; price: bigint | null }[] = [
  { number: "957324444", price: 4_700_000n },
  { number: "957821111", price: 4_700_000n },
  { number: "959285555", price: 4_700_000n },
  { number: "959247777", price: 12_500_000n },
  { number: "957328888", price: 4_700_000n },
  { number: "994074444", price: null },
];

async function main() {
  for (const [i, [slug, nameRu, nameUz, descriptionRu, descriptionUz]] of categories.entries()) {
    await db.category.upsert({
      where: { slug },
      update: {},
      create: { slug, nameRu, nameUz, descriptionRu, descriptionUz, sortOrder: i },
    });
  }
  const repeating = await db.category.findUniqueOrThrow({ where: { slug: "repeating" } });

  for (const l of listings) {
    await db.listing.upsert({
      where: { number: l.number },
      update: {},
      create: {
        number: l.number,
        prefix: l.number.slice(0, 2),
        operator: operatorFor(l.number),
        price: l.price,
        patterns: detectPatterns(l.number),
        categoryId: repeating.id,
        featured: true,
      },
    });
  }

  const adminCount = await db.user.count({ where: { role: "ADMIN" } });
  if (adminCount === 0) {
    const email = (process.env.ADMIN_EMAIL ?? "admin@example.com").toLowerCase();
    const generated = !process.env.ADMIN_PASSWORD;
    const password = process.env.ADMIN_PASSWORD ?? randomBytes(12).toString("base64url");
    await db.user.upsert({
      where: { email },
      update: { role: "ADMIN" },
      create: { email, name: "Admin", role: "ADMIN", passwordHash: await bcrypt.hash(password, 12) },
    });
    console.log(`Admin user: ${email}`);
    if (generated) console.log(`Generated admin password (shown once, change it after login): ${password}`);
  }
  console.log(`Seed done: ${await db.category.count()} categories, ${await db.listing.count()} listings.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
