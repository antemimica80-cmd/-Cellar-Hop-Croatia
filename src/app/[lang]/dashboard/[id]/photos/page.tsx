import { Flash } from "@/components/flash";
import { requireSession } from "@/lib/dashboard";
import { deletePhoto, setCoverPhoto } from "../../actions";
import { UploadForm } from "./upload-form";


export default async function PhotosPage({ params, searchParams }: PageProps<"/[lang]/dashboard/[id]/photos">) {
  const { lang, id } = await params;
  const s = await requireSession(lang);
  const { data: photos } = await s.supabase
    .from("photos")
    .select("id, storage_path, is_cover, tags")
    .eq("winery_id", id)
    .order("is_cover", { ascending: false })
    .order("sort_order");
  // A path starting with "/" is a photo shipped with the site (public/), not an upload.
  const url = (path: string) =>
    path.startsWith("/")
      ? `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`
      : s.supabase.storage.from("winery-photos").getPublicUrl(path).data.publicUrl;
  const hidden = (
    <>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="winery_id" value={id} />
    </>
  );

  return (
    <>
      <Flash searchParams={searchParams} />
      <div className="grid gap-4 sm:grid-cols-3">
        {(photos ?? []).map((p) => (
          <figure key={p.id} className="overflow-hidden rounded-xl border border-line">
            {/* eslint-disable-next-line @next/next/no-img-element -- Supabase public URL */}
            <img src={url(p.storage_path)} alt="" className="h-40 w-full object-cover" />
            <figcaption className="flex flex-wrap items-center gap-2 p-2 text-sm">
              {p.is_cover ? (
                <span className="font-semibold text-wine-light">Naslovna</span>
              ) : (
                <form action={setCoverPhoto}>
                  {hidden}
                  <input type="hidden" name="photo_id" value={p.id} />
                  <button className="text-sea hover:underline">Postavi kao naslovnu</button>
                </form>
              )}
              <form action={deletePhoto} className="ml-auto">
                {hidden}
                <input type="hidden" name="photo_id" value={p.id} />
                <button className="text-red-700 hover:underline">Obriši</button>
              </form>
            </figcaption>
          </figure>
        ))}
      </div>
      {!photos?.length && <p className="text-muted">Još nema fotografija. Prva koju postavite kao naslovnu ide na karticu u katalogu.</p>}

      <UploadForm wineryId={id} />
    </>
  );
}
