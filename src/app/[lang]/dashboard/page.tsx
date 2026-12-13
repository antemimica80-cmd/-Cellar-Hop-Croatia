import Link from "next/link";
import { redirect } from "next/navigation";
import { Flash } from "@/components/flash";
import { Field, Submit, Text } from "@/components/form-fields";
import { requireSession } from "@/lib/dashboard";
import { createWinery } from "./actions";

const statusLabel: Record<string, string> = {
  draft: "Skica",
  pending: "Čeka odobrenje",
  approved: "Objavljena",
  suspended: "Skrivena",
};

export default async function DashboardPage({ params, searchParams }: PageProps<"/[lang]/dashboard">) {
  const { lang } = await params;
  const s = await requireSession(lang);
  const { data: wineries } = await s.supabase
    .from("wineries")
    .select("id, name, status, updated_at")
    .order("name");

  // A winemaker with exactly one winery goes straight to it.
  if (!s.isAdmin && wineries?.length === 1) redirect(`/${lang}/dashboard/${wineries[0].id}`);

  return (
    <main className="mx-auto max-w-4xl px-5 py-12">
      <Flash searchParams={searchParams} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">{s.isAdmin ? "Administracija" : "Vaše vinarije"}</h1>
          <p className="mt-1 text-muted">Prijavljeni ste kao {s.email}</p>
        </div>
        <form action="/auth/signout" method="post">
          <input type="hidden" name="lang" value={lang} />
          <button className="rounded-xl border border-line px-4 py-2">Odjava</button>
        </form>
      </div>

      <ul className="mt-8 divide-y divide-line rounded-2xl border border-line">
        {(wineries ?? []).map((w) => (
          <li key={w.id}>
            <Link href={`/${lang}/dashboard/${w.id}`} className="flex items-center justify-between gap-4 p-4 hover:bg-panel">
              <span className="font-semibold">{w.name}</span>
              <span className="text-sm text-muted">{statusLabel[w.status] ?? w.status}</span>
            </Link>
          </li>
        ))}
        {!wineries?.length && (
          <li className="p-4 text-muted">
            {s.isAdmin ? "Još nema upisanih vinarija." : "Vaš račun još nije povezan s vinarijom. Javite se na hello@cellarhop."}
          </li>
        )}
      </ul>

      {s.isAdmin && (
        <form action={createWinery} className="mt-8 flex flex-wrap items-end gap-3 rounded-2xl border border-line p-5">
          <input type="hidden" name="lang" value={lang} />
          <div className="min-w-64 flex-1">
            <Field label="Nova vinarija">
              <Text name="name" required placeholder="npr. Vinarija Vicelić" />
            </Field>
          </div>
          <Submit>Upiši vinariju</Submit>
        </form>
      )}
    </main>
  );
}
