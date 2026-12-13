import Link from "next/link";
import { Flash } from "@/components/flash";
import { requireSession, requireWinery } from "@/lib/dashboard";
import { setStatus } from "../actions";

const statusText: Record<string, [string, string]> = {
  draft: ["Skica", "Gosti vas još ne vide. Prođite četiri koraka i pošaljite na odobrenje."],
  pending: ["Čeka odobrenje", "Pregledavamo podatke i javljamo se u jedan do dva dana."],
  approved: ["Objavljena", "Gosti vas vide u katalogu i mogu slati upite."],
  suspended: ["Skrivena", "Vinarija trenutno nije vidljiva gostima."],
};

/** Overview: where the winery stands and the one next thing to do. */
export default async function WineryOverviewPage({ params, searchParams }: PageProps<"/[lang]/dashboard/[id]">) {
  const { lang, id } = await params;
  const s = await requireSession(lang);
  const w = await requireWinery(s, id);
  const [{ data: priv }, { data: exps }, { count: photoCount }, { count: newInquiries }] = await Promise.all([
    s.supabase.from("winery_private").select("address, phone").eq("winery_id", id).maybeSingle(),
    s.supabase.from("experiences").select("id, is_active, availability_rules ( id )").eq("winery_id", id),
    s.supabase.from("photos").select("id", { count: "exact", head: true }).eq("winery_id", id),
    s.supabase.from("inquiries").select("id", { count: "exact", head: true }).eq("winery_id", id).eq("status", "new"),
  ]);
  const base = `/${lang}/dashboard/${id}`;
  const steps = [
    { n: 1, title: "Vinarija", text: "Naziv, adresa i kontakt", href: `${base}/winery`, done: Boolean(priv?.address && priv?.phone && w.approx_lat) },
    { n: 2, title: "Degustacije", text: "Što gost rezervira", href: `${base}/experiences`, done: (exps ?? []).some((e) => e.is_active) },
    { n: 3, title: "Termini", text: "Dani i sati kad primate goste", href: `${base}/availability`, done: (exps ?? []).some((e) => e.availability_rules?.length) },
    { n: 4, title: "Fotografije", text: "Barem tri, vodoravne", href: `${base}/photos`, done: (photoCount ?? 0) >= 3 },
  ];
  const doneCount = steps.filter((x) => x.done).length;
  const next = steps.find((x) => !x.done);
  const [label, explain] = statusText[w.status] ?? [w.status, ""];
  const hidden = (
    <>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="winery_id" value={id} />
    </>
  );

  return (
    <div className="flex flex-col gap-6">
      <Flash searchParams={searchParams} />

      {(newInquiries ?? 0) > 0 && (
        <Link href={`${base}/inquiries`} className="flex items-center justify-between gap-4 rounded-3xl bg-sea p-5 text-white shadow-md">
          <span>
            <span className="block text-lg font-semibold">
              {newInquiries === 1 ? "1 novi upit čeka odgovor" : `${newInquiries} nova upita čekaju odgovor`}
            </span>
            <span className="text-sm opacity-90">Gost čeka najviše 24 sata.</span>
          </span>
          <span className="text-2xl" aria-hidden="true">→</span>
        </Link>
      )}

      <section className="rounded-3xl border border-line/70 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="rounded-full bg-panel px-3 py-1 text-xs font-semibold uppercase tracking-wide">{label}</span>
            <p className="mt-2 text-muted">{explain}</p>
          </div>
          <p className="text-sm font-semibold">{doneCount} od 4 koraka</p>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-panel">
          <div className="h-full rounded-full bg-olive transition-all" style={{ width: `${doneCount * 25}%` }} />
        </div>

        <ol className="mt-6 grid gap-3 sm:grid-cols-2">
          {steps.map((x) => (
            <li key={x.n}>
              <Link
                href={x.href}
                className={`flex h-full items-center gap-4 rounded-2xl border p-4 transition hover:shadow-md ${x === next ? "border-wine ring-4 ring-wine/10" : "border-line"}`}
              >
                <span
                  className={`grid size-10 shrink-0 place-items-center rounded-full text-sm font-bold ${x.done ? "bg-olive text-white" : "bg-panel"}`}
                >
                  {x.done ? "✓" : x.n}
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold">{x.title}</span>
                  <span className="block text-sm text-muted">{x.text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {next && (
            <Link href={next.href} className="inline-flex min-h-12 items-center rounded-2xl bg-wine px-6 font-semibold text-white shadow-md shadow-wine/20 hover:bg-wine-light">
              Nastavi: {next.title} →
            </Link>
          )}
          {w.status === "draft" && !next && (
            <form action={setStatus}>
              {hidden}
              <input type="hidden" name="status" value="pending" />
              <button className="min-h-12 rounded-2xl bg-wine px-6 font-semibold text-white shadow-md shadow-wine/20">Pošalji na odobrenje</button>
            </form>
          )}
          {s.isAdmin && w.status !== "approved" && (
            <form action={setStatus}>
              {hidden}
              <input type="hidden" name="status" value="approved" />
              <button className="min-h-12 rounded-2xl border border-olive px-5 font-semibold text-olive">Odobri i objavi (admin)</button>
            </form>
          )}
          {s.isAdmin && w.status === "approved" && (
            <form action={setStatus}>
              {hidden}
              <input type="hidden" name="status" value="suspended" />
              <button className="min-h-12 rounded-2xl border border-line px-5">Sakrij s javne stranice (admin)</button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
