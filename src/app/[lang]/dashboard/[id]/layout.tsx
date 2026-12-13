import Link from "next/link";
import { requireSession, requireWinery } from "@/lib/dashboard";

export default async function WineryDashboardLayout({ children, params }: LayoutProps<"/[lang]/dashboard/[id]">) {
  const { lang, id } = await params;
  const s = await requireSession(lang);
  const winery = await requireWinery(s, id);
  const base = `/${lang}/dashboard/${id}`;
  const tabs = [
    [base, "Profil"],
    [`${base}/experiences`, "Degustacije"],
    [`${base}/inquiries`, "Upiti"],
    [`${base}/availability`, "Termini"],
    [`${base}/wines`, "Vina"],
    [`${base}/photos`, "Fotografije"],
    ...(s.isAdmin ? [[`${base}/access`, "Pristup i provizija"]] : []),
  ];
  return (
    <main className="mx-auto max-w-4xl px-5 py-10">
      <Link href={`/${lang}/dashboard`} className="text-sm text-sea hover:underline">← Sve vinarije</Link>
      <h1 className="mt-2 font-display text-3xl font-bold">{winery.name}</h1>
      <nav className="mt-4 flex flex-wrap gap-2 border-b border-line pb-3 text-sm">
        {tabs.map(([href, label]) => (
          <Link key={href} href={href} className="rounded-full border border-line px-3 py-1 hover:border-wine-light">
            {label}
          </Link>
        ))}
        {winery.status === "approved" && (
          <Link href={`/en/wineries/${winery.slug}`} className="ml-auto px-3 py-1 text-sea hover:underline">
            Javna stranica ↗
          </Link>
        )}
      </nav>
      <div className="mt-6">{children}</div>
    </main>
  );
}
