import { notFound } from "next/navigation";
import { Flash } from "@/components/flash";
import { requireSession } from "@/lib/dashboard";
import { deleteExperience } from "../../../actions";
import { ExperienceForm } from "../experience-form";

export default async function EditExperiencePage({ params, searchParams }: PageProps<"/[lang]/dashboard/[id]/experiences/[expId]">) {
  const { lang, id, expId } = await params;
  const s = await requireSession(lang);
  const [{ data: exp }, { data: wines }, { data: links }] = await Promise.all([
    s.supabase.from("experiences").select("*").eq("id", expId).eq("winery_id", id).maybeSingle(),
    s.supabase.from("wines").select("id, name, vintage").eq("winery_id", id).order("name"),
    s.supabase.from("experience_wines").select("wine_id").eq("experience_id", expId),
  ]);
  if (!exp) notFound();
  return (
    <>
      <Flash searchParams={searchParams} />
      <ExperienceForm lang={lang} wineryId={id} exp={exp} wines={wines ?? []} selectedWineIds={(links ?? []).map((l) => l.wine_id)} />
      <form action={deleteExperience} className="mt-10 border-t border-line pt-6">
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="winery_id" value={id} />
        <input type="hidden" name="experience_id" value={expId} />
        <button className="rounded-xl border border-red-300 px-4 py-2 text-red-700">Obriši degustaciju</button>
      </form>
    </>
  );
}
