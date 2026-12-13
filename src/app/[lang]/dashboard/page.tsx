import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getDictionary, hasLocale } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage({ params }: PageProps<"/[lang]/dashboard">) {
  await connection(); // always per request: reads the session cookie
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) redirect(`/${lang}/login`);

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = data?.claims?.email as string | undefined;
  if (!data?.claims) redirect(`/${lang}/login`);

  const dict = await getDictionary(lang);
  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <h1 className="font-display text-3xl font-bold">{dict.dashboard.title}</h1>
      <p className="mt-2 text-muted">
        {dict.dashboard.signedInAs} {email}
      </p>
      <p className="mt-6 rounded-2xl border border-line bg-panel p-5">{dict.dashboard.comingSoon}</p>
      <form action="/auth/signout" method="post" className="mt-6">
        <input type="hidden" name="lang" value={lang} />
        <button className="rounded-xl border border-line px-4 py-2">{dict.dashboard.signOut}</button>
      </form>
    </main>
  );
}
