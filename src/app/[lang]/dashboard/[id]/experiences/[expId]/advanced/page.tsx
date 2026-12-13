import { notFound } from "next/navigation";
import { Flash } from "@/components/flash";
import { requireSession } from "@/lib/dashboard";
import { ExperienceForm } from "../../experience-form";

/** All fields in every language: admin only. */
export default async function AdvancedExperiencePage({ params, searchParams }: PageProps<"/[lang]/dashboard/[id]/experiences/[expId]/advanced">) {
  const { lang, id, expId } = await params;
  const s = await requireSession(lang);
  if (!s.isAdmin) notFound();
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
    </>
  );
}
