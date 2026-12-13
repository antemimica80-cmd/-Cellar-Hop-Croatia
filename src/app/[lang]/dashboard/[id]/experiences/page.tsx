import Link from "next/link";
import { Flash } from "@/components/flash";
import { requireSession } from "@/lib/dashboard";

const hours = (m: number) => (m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`);

export default async function ExperiencesPage({ params, searchParams }: PageProps<"/[lang]/dashboard/[id]/experiences">) {
  const { lang, id } = await params;
  const s = await requireSession(lang);
  const { data: exps } = await s.supabase
    .from("experiences")
    .select("id, title_en, title_hr, price_cents, duration_minutes, min_guests, max_guests, is_active")
    .eq("winery_id", id)
    .order("created_at");
  const base = `/${lang}/dashboard/${id}/experiences`;
  return (
    <>
      <Flash searchParams={searchParams} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold">Degustacije</h2>
          <p className="mt-1 text-sm text-muted">Ono što gost rezervira. Većina vinarija ima jednu do tri.</p>
        </div>
        <Link href={`${base}/new`} className="inline-flex min-h-12 items-center rounded-2xl bg-wine px-5 font-semibold text-white shadow-md shadow-wine/20 hover:bg-wine-light">
          + Dodaj degustaciju
        </Link>
      </div>

      {exps?.length ? (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {exps.map((e) => (
            <li key={e.id}>
              <Link href={`${base}/${e.id}`} className="block h-full rounded-3xl border border-line/70 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <span className="font-display text-lg font-semibold leading-snug">{e.title_hr ?? e.title_en}</span>
                  <span className="shrink-0 text-lg font-semibold text-wine">{e.price_cents / 100} €</span>
                </div>
                <p className="mt-3 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-panel px-2.5 py-1">⏱ {hours(e.duration_minutes)}</span>
                  <span className="rounded-full bg-panel px-2.5 py-1">👥 {e.min_guests}–{e.max_guests}</span>
                  <span className={`rounded-full px-2.5 py-1 ${e.is_active ? "bg-olive/15 text-olive" : "bg-line text-muted"}`}>
                    {e.is_active ? "Vidljiva gostima" : "Skrivena"}
                  </span>
                </p>
                <p className="mt-4 text-sm font-semibold text-sea">Uredi →</p>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Link href={`${base}/new`} className="mt-6 flex flex-col items-center rounded-3xl border-2 border-dashed border-line bg-white/60 p-10 text-center hover:border-wine-light">
          <span className="text-4xl" aria-hidden="true">🍷</span>
          <span className="mt-3 font-semibold">Dodajte prvu degustaciju</span>
          <span className="mt-1 text-sm text-muted">Traje oko minutu, sve se bira klikom.</span>
        </Link>
      )}
    </>
  );
}
