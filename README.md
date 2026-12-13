# Cellar Hop Croatia

Platforma za rezervaciju i plaćanje degustacija u hrvatskim vinarijama. Specifikacija: [docs/specifikacija.md](docs/specifikacija.md).

## Pokretanje na svom računalu
1. `npm install`
2. Kopiraj `.env.example` u `.env.local` i upiši Supabase podatke.
3. `npm run dev` i otvori http://localhost:3000

Bez Supabase podataka stranica se otvara, a prijava javlja da nije postavljena.

## Postavljanje Supabasea (jednom)
1. Novi projekt u EU regiji (Frankfurt).
2. SQL Editor: pokreni `supabase/migrations/20261213000000_init.sql`, zatim `supabase/seed.sql`.
3. Authentication → URL Configuration: Site URL = adresa stranice, Redirect URLs dodaj `https://TVOJA-ADRESA/auth/confirm` i `http://localhost:3000/auth/confirm`.
4. Authentication → Users → Invite user: pozovi sebe e-mailom. Samopotpisivanje je isključeno, vinare poziva administrator.
5. Postavi se za administratora u SQL Editoru:
   `update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'TVOJ@EMAIL');`

## Vercel
Uvezi repozitorij u Vercel i u Environment Variables upiši vrijednosti iz `.env.example`.
