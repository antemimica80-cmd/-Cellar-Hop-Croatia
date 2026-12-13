import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "@/lib/i18n";

const regions = ["Istria", "Kvarner", "Dalmatia", "Pelješac", "Plešivica", "Slavonia"];

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const s = dict.home.search;

  return (
    <main>
      <section className="bg-wine pb-16 text-white">
        <div className="mx-auto max-w-6xl px-5 pt-10">
          <h1 className="max-w-2xl font-display text-4xl font-bold leading-tight sm:text-5xl">
            {dict.home.title}
          </h1>
          <p className="mt-4 max-w-xl text-lg text-pink-50">{dict.home.subtitle}</p>

          {/* Search is a visual placeholder until the catalog lands in phase 1. */}
          <form className="mt-8 grid max-w-3xl gap-2 rounded-2xl bg-white p-3 text-foreground sm:grid-cols-[1fr_1fr_1fr_auto]">
            <label className="flex flex-col px-2 text-xs font-semibold text-muted">
              {s.region}
              <select name="region" className="mt-1 bg-transparent text-base text-[#1d1418]">
                <option value="">{s.anyRegion}</option>
                {regions.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col px-2 text-xs font-semibold text-muted">
              {s.date}
              <input type="date" name="date" className="mt-1 bg-transparent text-base text-[#1d1418]" />
            </label>
            <label className="flex flex-col px-2 text-xs font-semibold text-muted">
              {s.guests}
              <select name="guests" defaultValue="2" className="mt-1 bg-transparent text-base text-[#1d1418]">
                {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <button type="button" disabled className="min-h-12 rounded-xl bg-sea px-6 font-semibold text-white opacity-80">
              {s.submit}
            </button>
          </form>
          <p className="mt-4 text-sm text-pink-100">{dict.home.comingSoon}</p>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl px-5 py-14">
        <h2 className="font-display text-3xl font-bold">{dict.home.stepsTitle}</h2>
        <ol className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {dict.home.steps.map((step, i) => (
            <li key={step.title} className="rounded-2xl border border-line bg-panel p-5">
              <span className="font-display text-2xl font-bold text-wine-light">{i + 1}</span>
              <h3 className="mt-2 font-semibold">{step.title}</h3>
              <p className="mt-1 text-sm text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="wineries" className="bg-panel">
        <div className="mx-auto max-w-6xl px-5 py-14">
          <h2 className="font-display text-3xl font-bold">{dict.forWineries.title}</h2>
          <p className="mt-3 max-w-2xl text-muted">{dict.forWineries.text}</p>
          <Link
            href={`/${lang}/login`}
            className="mt-6 inline-block rounded-xl bg-wine px-5 py-3 font-semibold text-white"
          >
            {dict.forWineries.cta}
          </Link>
        </div>
      </section>
    </main>
  );
}
