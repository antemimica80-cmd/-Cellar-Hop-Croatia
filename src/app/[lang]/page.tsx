import Form from "next/form";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WineryCard } from "@/components/winery-card";
import { t } from "@/lib/catalog-types";
import { getCatalog } from "@/lib/catalog";
import { getDictionary, hasLocale } from "@/lib/i18n";

// Catalog data changes when wineries edit their profiles: refresh every 5 minutes.
export const revalidate = 300;

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, catalog] = await Promise.all([getDictionary(lang), getCatalog()]);
  const s = dict.home.search;
  const regions = catalog.locations.filter(
    (l) => l.level === 1 && catalog.wineries.some((w) => w.locationSlugs.includes(l.slug)),
  );
  const featured = [...catalog.wineries].sort((a, b) => b.rankScore - a.rankScore).slice(0, 3);

  return (
    <main>
      <section className="bg-wine pb-16 text-white">
        <div className="mx-auto max-w-6xl px-5 pt-10">
          <h1 className="max-w-2xl font-display text-4xl font-bold leading-tight sm:text-5xl">
            {dict.home.title}
          </h1>
          <p className="mt-4 max-w-xl text-lg text-pink-50">{dict.home.subtitle}</p>

          <Form
            action={`/${lang}/wineries`}
            className="mt-8 grid max-w-3xl gap-2 rounded-2xl bg-white p-3 text-[#1d1418] sm:grid-cols-[1fr_1fr_1fr_auto]"
          >
            <label className="flex flex-col px-2 text-xs font-semibold text-[#6b5a61]">
              {s.region}
              <select name="region" className="mt-1 bg-transparent text-base">
                <option value="">{s.anyRegion}</option>
                {regions.map((r) => (
                  <option key={r.slug} value={r.slug}>{t(r.name, lang)}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col px-2 text-xs font-semibold text-[#6b5a61]">
              {s.date}
              <input type="date" name="date" className="mt-1 bg-transparent text-base" />
            </label>
            <label className="flex flex-col px-2 text-xs font-semibold text-[#6b5a61]">
              {s.guests}
              <select name="guests" defaultValue="2" className="mt-1 bg-transparent text-base">
                {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <button type="submit" className="min-h-12 rounded-xl bg-sea px-6 font-semibold text-white">
              {s.submit}
            </button>
          </Form>
          <p className="mt-4 text-sm text-pink-100">{dict.home.comingSoon}</p>
        </div>
      </section>

      {featured.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 pt-14">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-display text-3xl font-bold">{dict.catalog.title}</h2>
            <Link href={`/${lang}/wineries`} className="text-sea hover:underline">{dict.nav.wineries} →</Link>
          </div>
          {catalog.source === "sample" && <p className="mt-2 text-sm text-muted">{dict.catalog.sampleNotice}</p>}
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((w) => (
              <WineryCard key={w.slug} winery={w} lang={lang} dict={dict} />
            ))}
          </div>
        </section>
      )}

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
