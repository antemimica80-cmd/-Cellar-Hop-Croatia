# Cellar Hop Croatia

Platforma za rezervaciju i plaćanje degustacija u hrvatskim vinarijama. Specifikacija: [docs/specifikacija.md](docs/specifikacija.md).

## Pokretanje na svom računalu
1. `npm install`
2. Kopiraj `.env.example` u `.env.local` i upiši Supabase podatke.
3. `npm run dev` i otvori http://localhost:3000

Bez Supabase podataka stranica se otvara, a prijava javlja da nije postavljena.

## Postavljanje Supabasea (jednom)
1. Novi projekt u EU regiji (Frankfurt).
2. SQL Editor: pokreni redom sve datoteke iz `supabase/migrations/`, zatim `supabase/seed.sql`.
3. Authentication → URL Configuration: Site URL = adresa stranice, Redirect URLs dodaj `https://TVOJA-ADRESA/auth/confirm` i `http://localhost:3000/auth/confirm`.
4. Authentication → Users → Invite user: pozovi sebe e-mailom. Samopotpisivanje je isključeno.
5. Postavi se za administratora u SQL Editoru:
   `update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'TVOJ@EMAIL');`

## Vercel
Uvezi repozitorij u Vercel i u Environment Variables upiši vrijednosti iz `.env.example`.

## Rad s vinarijama (nakon prijave kao administrator)
1. `/hr/dashboard` → "Upiši vinariju".
2. Ispuni profil, degustacije, vina i fotografije (ili to napravi vinar sam).
3. Kartica "Pristup i provizija": pozovi vinara e-mailom i po potrebi promijeni proviziju (12–15 %).
4. Profil → "Odobri i objavi". Tek tada je vinarija vidljiva gostima.

Za pozivanje vinara u Vercelu mora biti postavljen `SUPABASE_SECRET_KEY`.
