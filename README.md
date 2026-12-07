# Premium mobile number marketplace

Next.js 16 · TypeScript · Tailwind 4 · PostgreSQL 16 · Prisma 7. Languages: RU / UZ (Latin). Currency: UZS.
The brand name is **not** in the code: set it in **Admin → Настройки** (default `[BRAND NAME]`).

## Production (Karavan VPS)

- Code: `/opt/premium-numbers/app` · secrets: `/opt/premium-numbers/app/.env` (600)
- Stack: `docker compose` → `db` (postgres, no published port), `migrate` (migrations + idempotent seed), `app` (127.0.0.1:3100)
- nginx: `/etc/nginx/sites-available/premium-numbers` → HTTPS on **8444** (443 belongs to the VPN — never touch it)
- Backups: `/opt/premium-numbers/backup.sh`, cron 04:15 daily → `/opt/premium-numbers/backups` (14 days)

### Deploy an update

```sh
rsync -az --delete --exclude node_modules --exclude .next --exclude .git --exclude .env --exclude src/generated ./ karavan:/opt/premium-numbers/app/
ssh karavan 'cd /opt/premium-numbers/app && docker compose up -d --build'
```

### Restore a backup

```sh
gunzip -c /opt/premium-numbers/backups/numbers-YYYY-MM-DD-HHMM.sql.gz | docker compose exec -T db psql -U numbers numbers
```

### Telegram notifications for inquiries

Create a bot with @BotFather, send it a message, then set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` in the server `.env`
and run `docker compose up -d`.

## Local development

```sh
cp .env.example .env   # point DATABASE_URL at a local Postgres
npx prisma migrate deploy && npx prisma db seed
npm run dev
```
