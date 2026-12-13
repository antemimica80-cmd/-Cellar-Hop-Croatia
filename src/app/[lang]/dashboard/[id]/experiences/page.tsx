import Link from "next/link";
import { Flash } from "@/components/flash";
import { requireSession } from "@/lib/dashboard";
import { ExperienceForm } from "./experience-form";

export default async function ExperiencesPage({ params, searchParams }: PageProps<"/[lang]/dashboard/[id]/experiences">) {
  const { lang, id } = await params;
  const s = await requireSession(lang);
  const [{ data: exps }, { data: wines }] = await Promise.all([
    s.supabase.from("experiences").select("id, title_en, title_hr, price_cents, duration_minutes, is_active").eq("winery_id", id).order("created_at"),
    s.supabase.from("wines").select("id, name, vintage").eq("winery_id", id).order("name"),
  ]);
  return (
    <>
      <Flash searchParams={searchParams} />
      <ul className="divide-y divide-line rounded-2xl border border-line">
        {(exps ?? []).map((e) => (
          <li key={e.id}>
            <Link href={`/${lang}/dashboard/${id}/experiences/${e.id}`} className="flex justify-between gap-4 p-4 hover:bg-panel">
              <span className="font-semibold">{e.title_hr ?? e.title_en}</span>
              <span className="text-sm text-muted">
                {e.price_cents / 100} € · {e.duration_minutes} min{e.is_active ? "" : " · isključena"}
              </span>
            </Link>
          </li>
        ))}
        {!exps?.length && <li className="p-4 text-muted">Još nema degustacija. Dodajte prvu ispod.</li>}
      </ul>
      <h2 className="mb-4 mt-10 font-display text-2xl font-bold">Nova degustacija</h2>
      <ExperienceForm lang={lang} wineryId={id} wines={wines ?? []} />
    </>
  );
}
