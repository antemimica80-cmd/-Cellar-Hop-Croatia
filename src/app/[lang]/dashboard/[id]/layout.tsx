import Link from "next/link";
import { requireSession, requireWinery } from "@/lib/dashboard";
import { DashboardNav } from "./dashboard-nav";

export default async function WineryDashboardLayout({ children, params }: LayoutProps<"/[lang]/dashboard/[id]">) {
  const { lang, id } = await params;
  const s = await requireSession(lang);
  const winery = await requireWinery(s, id);
  const base = `/${lang}/dashboard/${id}`;
  const tabs: [string, string][] = [
    [base, "Pregled"],
    [`${base}/winery`, "1 · Vinarija"],
    [`${base}/experiences`, "2 · Degustacije"],
    [`${base}/availability`, "3 · Termini"],
    [`${base}/photos`, "4 · Fotografije"],
    [`${base}/inquiries`, "Upiti"],
    [`${base}/wines`, "Vina"],
    ...(s.isAdmin
      ? ([
          [`${base}/advanced`, "Napredno"],
          [`${base}/access`, "Pristup i provizija"],
        ] as [string, string][])
      : []),
  ];
  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--color-stone)_0%,_transparent_60%)]">
      <div className="mx-auto max-w-4xl px-4 pb-24 pt-6 sm:px-6">
        <div className="flex items-center justify-between gap-3 text-sm">
          {s.isAdmin ? (
            <Link href={`/${lang}/dashboard`} className="text-sea hover:underline">← Sve vinarije</Link>
          ) : (
            <span className="text-muted">Cellar Hop za vinare</span>
          )}
          {winery.status === "approved" && (
            <Link href={`/en/wineries/${winery.slug}`} className="text-sea hover:underline">Kako vas gosti vide ↗</Link>
          )}
        </div>
        <h1 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">{winery.name}</h1>
        <DashboardNav tabs={tabs} />
        <div className="mt-6">{children}</div>
      </div>
    </main>
  );
}
