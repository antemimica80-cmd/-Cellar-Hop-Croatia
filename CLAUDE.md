@AGENTS.md

# Cellar Hop Croatia

Marketplace for booking and paying wine tastings at Croatian wineries, aimed at foreign guests.
The approved spec is the source of truth: https://claude.ai/artifact/JojApY6ux4RhwFB9SqXU2q (summary in `docs/specifikacija.md`).

## Stack
- Next.js 16 App Router, TypeScript, Tailwind CSS 4. Read `node_modules/next/dist/docs/` before using an API: `middleware` is now `src/proxy.ts`, `PageProps`/`LayoutProps` are global helpers generated at build.
- Supabase (Postgres, Auth, Storage, RLS) via `@supabase/ssr`. Server client in `src/lib/supabase/server.ts`, browser client in `client.ts`, session refresh in `proxy.ts`.
- Stripe Connect (Express accounts) from phase 3. Default model: separate charges and transfers; keep it switchable to destination charges.
- Hosting: Vercel. DB: Supabase project `woqqschvwssunlzzdmzn`, region West EU (Ireland, eu-west-1). Migrations deploy from main via `.github/workflows/supabase-migrations.yml`.

## Conventions
- Every page lives under `src/app/[lang]/`; locales `en` and `hr` only (default `en`; German was dropped on 13 Dec 2026, `/de` redirects to `/en`). UI strings live in `src/dictionaries/*.json`, both files must keep the same keys. Guest copy is English first; winery and admin UI is Croatian. Guest design is light and simple (white, one wine accent, Inter): home with one search, results with four filters, winery page with a sticky book button.
- Money is integer euro cents. Commission is basis points on the winery (`commission_bps`, 1200 to 1500). Guests never pay a service fee.
- Decided rules: payout 24 h after the tasting, free guest cancellation up to 48 h before, booking possible without a guest account, everyone 18+.
- The exact winery address and contacts live in `winery_private` and are shown only in a paid voucher.
- Guests never write to the DB directly. Inquiries, bookings and payments go through server code using `SUPABASE_SECRET_KEY`.
- Schema changes: add a new file in `supabase/migrations/` (timestamp prefix), never edit an applied migration.
- Commit messages and code comments in English; replies to Ante in Croatian.

## Commands
- `npm run dev`, `npm run build`, `npm run lint`
