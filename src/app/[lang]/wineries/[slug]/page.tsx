import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WineryMap } from "@/components/winery-map";
import type { Experience, Lang } from "@/lib/catalog-types";
import { formatEuro, t } from "@/lib/catalog-types";
import { getCatalog } from "@/lib/catalog";
import { fill, formatWait } from "@/lib/format";
import { getDictionary, hasLocale, type Dictionary } from "@/lib/i18n";

// Catalog data changes when wineries edit their profiles: refresh every 5 minutes.
export const revalidate = 300;

export async function generateStaticParams() {
  const { wineries } = await getCatalog();
  return wineries.map((w) => ({ slug: w.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/wineries/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const winery = (await getCatalog()).wineries.find((w) => w.slug === slug);
  if (!hasLocale(lang) || !winery) return {};
  return {
    title: `${winery.name}, ${t(winery.locationName, lang)} | Cellar Hop Croatia`,
    description: t(winery.story, lang).slice(0, 160),
  };
}

function bookingModeLabel(e: Experience, dict: Dictionary) {
  const m = dict.winery.bookingMode;
  return e.bookingMode === "hybrid" ? fill(m.hybrid, { n: e.instantAfterDays }) : m[e.bookingMode];
}

function ExperienceCard({ e, lang, dict }: { e: Experience; lang: Lang; dict: Dictionary }) {
  const w = dict.winery;
  return (
    <article className="rounded-2xl border border-line bg-panel p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h3 className="font-display text-xl font-semibold">{t(e.title, lang)}</h3>
        <p className="text-right">
          <span className="text-lg font-semibold">{formatEuro(e.priceCents, lang)}</span>
          <span className="block text-sm text-muted">{dict.catalog.card.perPerson}</span>
        </p>
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        <li>{fill(w.duration, { n: e.durationMinutes })}</li>
        <li>{fill(w.guests, { min: e.minGuests, max: e.maxGuests })}</li>
        {e.foodIncluded && <li>{w.foodIncluded}</li>}
        <li className="text-sea">{bookingModeLabel(e, dict)}</li>
      </ul>
      {e.description && <p className="mt-3">{t(e.description, lang)}</p>}
      {e.wines.length > 0 && (
        <p className="mt-3 text-sm">
          <span className="font-semibold">{w.wines}: </span>
          {e.wines.map((x) => [x.name, x.vintage].filter(Boolean).join(" ")).join(", ")}
        </p>
      )}
      <p className="mt-1 text-sm">
        <span className="font-semibold">{w.languages}: </span>
        {e.languages.map((l) => dict.languageNames[l as keyof Dictionary["languageNames"]] ?? l).join(", ")}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" disabled className="min-h-11 rounded-xl bg-wine px-5 font-semibold text-white opacity-60">
          {w.book}
        </button>
        <span className="text-sm text-muted">{w.bookingsOpen}</span>
      </div>
    </article>
  );
}

export default async function WineryPage({ params }: PageProps<"/[lang]/wineries/[slug]">) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, catalog] = await Promise.all([getDictionary(lang), getCatalog()]);
  const winery = catalog.wineries.find((w) => w.slug === slug);
  if (!winery) notFound();
  const w = dict.winery;
  const grapes = catalog.grapes.filter((g) => winery.grapeSlugs.includes(g.slug));
  const facilities = [
    winery.wheelchairAccess && w.facilities.wheelchair,
    winery.freeParking && w.facilities.parking,
    winery.wineShop && w.facilities.shop,
  ].filter(Boolean) as string[];

  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <Link href={`/${lang}/wineries`} className="text-sm text-sea hover:underline">← {w.backToList}</Link>
      {winery.isSample && (
        <p className="mt-4 rounded-xl bg-panel px-4 py-2 text-sm text-muted">{dict.catalog.sampleNotice}</p>
      )}
      <header className="mt-4">
        <h1 className="font-display text-4xl font-bold">{winery.name}</h1>
        <p className="mt-2 text-muted">
          {t(winery.locationName, lang)}
          {" · "}
          {winery.ratingAvg !== null
            ? `★ ${winery.ratingAvg.toFixed(1)} (${fill(w.reviews, { n: winery.ratingCount })})`
            : w.noReviews}
          {winery.foundedYear && ` · ${fill(w.founded, { y: winery.foundedYear })}`}
        </p>
        {winery.avgResponseMinutes !== null && (
          <p className="mt-1 text-sea">{fill(w.responseTime, { t: formatWait(winery.avgResponseMinutes, lang) })}</p>
        )}
      </header>

      {winery.photos.length > 0 && (
        <div className="mt-6 grid gap-2 sm:grid-cols-3">
          {winery.photos.slice(0, 6).map((p, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- Supabase public URLs; static export has no optimizer
            <img key={p.url} src={p.url} alt={p.alt} className={`w-full rounded-xl object-cover ${i === 0 ? "h-72 sm:col-span-2 sm:row-span-2" : "h-36"}`} />
          ))}
        </div>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <section>
            <h2 className="font-display text-2xl font-bold">{w.experiences}</h2>
            <div className="mt-4 flex flex-col gap-4">
              {winery.experiences.map((e) => (
                <ExperienceCard key={e.slug} e={e} lang={lang} dict={dict} />
              ))}
            </div>
          </section>
          {winery.story && (
            <section className="mt-10">
              <h2 className="font-display text-2xl font-bold">{w.about}</h2>
              <p className="mt-3 whitespace-pre-line leading-relaxed">{t(winery.story, lang)}</p>
            </section>
          )}
        </div>

        <aside className="flex flex-col gap-6">
          {grapes.length > 0 && (
            <div>
              <h2 className="font-semibold">{dict.catalog.browseBy.grapes}</h2>
              <ul className="mt-2 flex flex-wrap gap-2">
                {grapes.map((g) => (
                  <li key={g.slug}>
                    <Link href={`/${lang}/grapes/${g.slug}`} className="inline-block rounded-full border border-line px-3 py-1 text-sm hover:border-wine-light">
                      {g.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {facilities.length > 0 && (
            <div>
              <h2 className="font-semibold">{w.facilities.title}</h2>
              <ul className="mt-2 list-inside list-disc text-sm">
                {facilities.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
          )}
          {winery.approxLat !== null && winery.approxLng !== null && (
            <div>
              <WineryMap
                pins={[{ key: winery.slug, lat: winery.approxLat, lng: winery.approxLng, label: winery.name }]}
                circleKm={2}
                className="h-56"
              />
              <p className="mt-2 text-sm text-muted">{w.exactAddress}</p>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
