import Link from "next/link";
import { Flash } from "@/components/flash";
import { requireSession } from "@/lib/dashboard";
import { SimpleExperienceForm } from "../simple-experience-form";

export default async function NewExperiencePage({ params, searchParams }: PageProps<"/[lang]/dashboard/[id]/experiences/new">) {
  const { lang, id } = await params;
  await requireSession(lang);
  return (
    <>
      <Flash searchParams={searchParams} />
      <Link href={`/${lang}/dashboard/${id}/experiences`} className="text-sm text-sea hover:underline">← Sve degustacije</Link>
      <h2 className="mb-6 mt-2 font-display text-2xl font-semibold">Nova degustacija</h2>
      <SimpleExperienceForm lang={lang} wineryId={id} />
    </>
  );
}
