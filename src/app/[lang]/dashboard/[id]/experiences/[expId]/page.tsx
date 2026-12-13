import Link from "next/link";
import { notFound } from "next/navigation";
import { Flash } from "@/components/flash";
import { requireSession } from "@/lib/dashboard";
import { deleteExperience } from "../../../actions";
import { SimpleExperienceForm } from "../simple-experience-form";

export default async function EditExperiencePage({ params, searchParams }: PageProps<"/[lang]/dashboard/[id]/experiences/[expId]">) {
  const { lang, id, expId } = await params;
  const s = await requireSession(lang);
  const { data: exp } = await s.supabase
    .from("experiences")
    .select("id, title_hr, title_en, setup, duration_minutes, price_cents, min_guests, max_guests, languages, private_available, transfer_available, is_active")
    .eq("id", expId)
    .eq("winery_id", id)
    .maybeSingle();
  if (!exp) notFound();
  return (
    <>
      <Flash searchParams={searchParams} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={`/${lang}/dashboard/${id}/experiences`} className="text-sm text-sea hover:underline">← Sve degustacije</Link>
        {s.isAdmin && (
          <Link href={`/${lang}/dashboard/${id}/experiences/${expId}/advanced`} className="text-sm text-muted hover:underline">
            Napredno uređivanje (admin)
          </Link>
        )}
      </div>
      <h2 className="mb-6 mt-2 font-display text-2xl font-semibold">{exp.title_hr ?? exp.title_en}</h2>
      <SimpleExperienceForm lang={lang} wineryId={id} exp={exp} />
      <form action={deleteExperience} className="mt-10 border-t border-line pt-6">
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="winery_id" value={id} />
        <input type="hidden" name="experience_id" value={expId} />
        <button className="rounded-2xl border border-red-300 px-4 py-2 text-sm text-red-700">Obriši degustaciju</button>
      </form>
    </>
  );
}
