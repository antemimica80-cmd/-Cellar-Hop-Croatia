import Link from "next/link";
import { notFound } from "next/navigation";
import { SearchPill } from "@/components/search-pill";
import { TastingCard } from "@/components/tasting-card";
import { getCatalog } from "@/lib/catalog";
import { getDictionary, hasLocale } from "@/lib/i18n";
import { searchOptions } from "@/lib/search-options";

// Catalog data changes when wineries edit their profiles: refresh every 5 minutes.
export const revalidate = 300;

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Home: one search, one big photo, popular tastings, towns, and a short note for wineries. */
export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, catalog] = await Promise.all([getDictionary(lang), getCatalog()]);
  const u = dict.ui;
  const { places, regions } = searchOptions(catalog, lang);

  const popular = catalog.wineries
    .flatMap((w) => w.experiences.map((e) => ({ w, e })))
    .sort((a, b) => b.w.rankScore - a.w.rankScore || a.e.priceCents - b.e.priceCents)
    .slice(0, 10);

  return (
    <main>
      <section className="mx-auto max-w-[1200px] px-5 pt-4">
        <div className="mx-auto max-w-xl">
          <SearchPill lang={lang} dict={dict} places={places} regions={regions} />
        </div>
        <div className="relative mt-4 h-[260px] overflow-hidden rounded-3xl sm:h-[420px]">
          {/* eslint-disable-next-line @next/next/no-img-element -- static export has no optimizer */}
          <img
            src={`${base}/images/vicelic/vines-sea-evening.jpg`}
            alt={u.heroAlt}
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover object-[50%_60%]"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-5 pt-16 text-white sm:p-10">
            <h1 className="max-w-xl text-[28px] leading-tight font-bold tracking-tight sm:text-5xl">{u.heroTitle}</h1>
            <p className="mt-2 max-w-lg text-[15px] sm:text-lg">{u.heroText}</p>
          </div>
        </div>
        {catalog.source === "sample" && <p className="mt-3 text-xs text-muted">{dict.catalog.sampleNotice}</p>}
      </section>

      {places.length > 0 && (
        <section className="mx-auto mt-8 max-w-[1200px] px-5">
          <h2 className="text-xl font-bold tracking-tight">{u.byTown}</h2>
          <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5">
            {places.map((p) => (
              <Link
                key={p.slug}
                href={`/${lang}/tastings?place=${p.slug}`}
                className="h-10 shrink-0 rounded-full border border-line px-4 text-sm leading-10 font-medium hover:border-foreground"
              >
                {p.label}
              </Link>
            ))}
          </div>
        </section>
      )}

      {popular.length > 0 && (
        <section className="mx-auto mt-8 max-w-[1200px] px-5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-xl font-bold tracking-tight">{u.popular}</h2>
            <Link href={`/${lang}/tastings`} className="text-sm font-semibold underline">
              {u.seeAll}
            </Link>
          </div>
          <div className="no-scrollbar -mx-5 mt-3 flex snap-x scroll-px-5 gap-4 overflow-x-auto px-5 pb-2">
            {popular.map(({ w, e }) => (
              <TastingCard key={`${w.slug}/${e.slug}`} experience={e} winery={w} lang={lang} dict={dict} small />
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto mt-10 max-w-[1200px] px-5">
        <h2 className="text-xl font-bold tracking-tight">{u.whyTitle}</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {u.why.map((item) => (
            <li key={item.title} className="rounded-2xl bg-panel p-5">
              <b className="block font-semibold">✓ {item.title}</b>
              <span className="mt-1 block text-sm text-muted">{item.text}</span>
            </li>
          ))}
        </ul>
      </section>

      <section id="for-wineries" className="mx-auto mt-10 max-w-[1200px] scroll-mt-4 px-5">
        <div className="rounded-3xl bg-wine-50 p-6 sm:p-10">
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{dict.forWineries.title}</h2>
          <p className="mt-2 max-w-xl text-[15px] text-muted">{dict.forWineries.text}</p>
          <Link href={`/${lang}/login`} className="mt-5 inline-block h-11 rounded-xl bg-wine px-5 leading-11 font-semibold text-white">
            {dict.forWineries.cta}
          </Link>
        </div>
      </section>
    </main>
  );
}
