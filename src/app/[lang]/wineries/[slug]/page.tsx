import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AvailabilityPicker } from "@/components/availability-picker";
import { Landscape } from "@/components/landscape";
import { WineryMap } from "@/components/winery-map";
import { grapeGuide } from "@/data/grape-guide";
import type { Experience, Lang } from "@/lib/catalog-types";
import { approxUsd, distanceKm, formatEuro, fromPriceCents, lines, t } from "@/lib/catalog-types";
import { getCatalog } from "@/lib/catalog";
import { fill, formatDuration, formatWait } from "@/lib/format";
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

function Price({ cents, lang, dict, size = "text-xl" }: { cents: number; lang: Lang; dict: Dictionary; size?: string }) {
  const usd = approxUsd(cents, lang);
  return (
    <span>
      <span className={`${size} font-semibold`}>{formatEuro(cents, lang)}</span>
      {usd && <span className="text-sm text-muted"> ({usd})</span>}
      <span className="block text-sm text-muted">{dict.catalog.card.perPerson}</span>
    </span>
  );
}

function ExperienceCard({ e, lang, dict }: { e: Experience; lang: Lang; dict: Dictionary }) {
  const w = dict.winery;
  const included = lines(e.includes, lang);
  return (
    <article className="rounded-2xl border border-line bg-background p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h3 className="font-display text-2xl font-semibold leading-tight">{t(e.title, lang)}</h3>
        <p className="text-right"><Price cents={e.priceCents} lang={lang} dict={dict} /></p>
      </div>
      <ul className="mt-3 flex flex-wrap gap-2 text-sm">
        <li className="rounded-full bg-panel px-3 py-1">⏱ {formatDuration(e.durationMinutes, lang)}</li>
        <li className="rounded-full bg-panel px-3 py-1">{fill(w.guests, { min: e.minGuests, max: e.maxGuests })}</li>
        {e.foodIncluded && <li className="rounded-full bg-panel px-3 py-1">{w.foodIncluded}</li>}
        <li className="rounded-full bg-panel px-3 py-1 text-sea">{bookingModeLabel(e, dict)}</li>
      </ul>
      {e.description && <p className="mt-3">{t(e.description, lang)}</p>}
      {included.length > 0 && (
        <div className="mt-4">
          <h4 className="font-semibold">{w.included}</h4>
          <ul className="mt-2 space-y-1">
            {included.map((item) => (
              <li key={item} className="flex gap-2">
                <span aria-hidden="true" className="text-olive">✓</span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}
      {(e.privateAvailable || e.transferAvailable) && (
        <ul className="mt-3 space-y-1 text-sm text-olive">
          {e.privateAvailable && <li>✓ {w.privateTour}</li>}
          {e.transferAvailable && (
            <li>
              ✓ {w.transfer}
              {e.transferNote && <span className="text-muted">: {t(e.transferNote, lang)}</span>}
            </li>
          )}
        </ul>
      )}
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
      <AvailabilityPicker
        schedule={e.schedule}
        durationMinutes={e.durationMinutes}
        minGuests={e.minGuests}
        maxGuests={e.maxGuests}
        lang={lang}
        dict={dict}
      />
      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
        <button type="button" disabled className="min-h-12 rounded-xl bg-wine px-6 font-semibold text-white opacity-60">
          {w.book}
        </button>
        <span className="text-sm">
          <span className="font-semibold text-olive">✓ {dict.catalog.card.freeCancel}</span>
          <span className="block text-muted">{w.bookingsOpen}</span>
        </span>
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
  const fromPrice = fromPriceCents(winery);
  const durations = winery.experiences.map((e) => e.durationMinutes);
  const [minD, maxD] = [Math.min(...durations), Math.max(...durations)];
  const languages = [...new Set(winery.experiences.flatMap((e) => e.languages))];
  // Straight-line distance from the places short-stay guests are based in, nearest first.
  const nearby =
    winery.approxLat !== null && winery.approxLng !== null
      ? catalog.popularPlaces
          .map((p) => ({ p, km: distanceKm(p.lat, p.lng, winery.approxLat!, winery.approxLng!) }))
          .filter(({ km }) => km <= 120)
          .sort((a, b) => a.km - b.km)
          .slice(0, 3)
      : [];
  const facts = [
    fromPrice !== null && { k: dict.catalog.card.from, v: `${formatEuro(fromPrice, lang)}${approxUsd(fromPrice, lang) ? ` (${approxUsd(fromPrice, lang)})` : ""}` },
    { k: "⏱", v: minD === maxD ? formatDuration(minD, lang) : `${formatDuration(minD, lang)} – ${formatDuration(maxD, lang)}` },
    { k: w.languages, v: languages.map((l) => dict.languageNames[l as keyof Dictionary["languageNames"]] ?? l).join(", ") },
    { k: "✓", v: dict.catalog.card.freeCancel },
  ].filter(Boolean) as { k: string; v: string }[];

  return (
    <main className="pb-24 lg:pb-0">
      <div className="relative isolate overflow-hidden">
        {winery.photos[0] ? (
          // eslint-disable-next-line @next/next/no-img-element -- Supabase public URLs; static export has no optimizer
          <img src={winery.photos[0].url} alt={winery.photos[0].alt} className="absolute inset-0 -z-10 h-full w-full object-cover" />
        ) : (
          <Landscape variant={winery.slug.length} className="absolute inset-0 -z-10 h-full w-full" />
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#2b1a14]/80 via-[#2b1a14]/30 to-transparent" />
        <div className="mx-auto flex min-h-72 max-w-6xl flex-col justify-end px-5 pb-8 pt-6 text-white sm:min-h-96">
          <Link href={`/${lang}/wineries`} className="mb-auto self-start rounded-full bg-black/30 px-3 py-1 text-sm backdrop-blur hover:bg-black/40">
            ← {w.backToList}
          </Link>
          <h1 className="mt-10 font-display text-4xl font-semibold sm:text-5xl">{winery.name}</h1>
          <p className="mt-2 text-white/90">
            {t(winery.locationName, lang)}
            {" · "}
            {winery.ratingAvg !== null
              ? `★ ${winery.ratingAvg.toFixed(1)} (${fill(w.reviews, { n: winery.ratingCount })})`
              : w.noReviews}
            {winery.foundedYear && ` · ${fill(w.founded, { y: winery.foundedYear })}`}
          </p>
        </div>
      </div>

      <div className="border-b border-line bg-panel">
        <dl className="mx-auto flex max-w-6xl flex-wrap gap-x-8 gap-y-2 px-5 py-4 text-sm">
          {facts.map((f) => (
            <div key={f.k} className="flex gap-2">
              <dt className="text-muted">{f.k}</dt>
              <dd className="font-semibold">{f.v}</dd>
            </div>
          ))}
          {winery.avgResponseMinutes !== null && (
            <div className="text-sea">{fill(w.responseTime, { t: formatWait(winery.avgResponseMinutes, lang) })}</div>
          )}
        </dl>
      </div>

      <div className="mx-auto max-w-6xl px-5 py-10">
        {winery.isSample && (
          <p className="mb-6 rounded-xl bg-panel px-4 py-2 text-sm text-muted">{dict.catalog.sampleNotice}</p>
        )}

        {winery.photos.length > 1 && (
          <div className="mb-8 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {winery.photos.slice(1, 5).map((p) => (
              // eslint-disable-next-line @next/next/no-img-element -- Supabase public URLs; static export has no optimizer
              <img key={p.url} src={p.url} alt={p.alt} className="h-36 w-full rounded-xl object-cover" loading="lazy" />
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex min-w-0 flex-col gap-12">
            <section id="tastings" className="scroll-mt-20">
              <h2 className="font-display text-3xl font-semibold">{w.experiences}</h2>
              <div className="mt-4 flex flex-col gap-5">
                {winery.experiences.map((e) => (
                  <ExperienceCard key={e.slug} e={e} lang={lang} dict={dict} />
                ))}
              </div>
              {lang === "en" && <p className="mt-3 text-sm text-muted">{w.payNote}</p>}
            </section>

            {winery.story && (
              <section>
                <h2 className="font-display text-3xl font-semibold">{w.about}</h2>
                <p className="mt-3 whitespace-pre-line text-lg leading-relaxed">{t(winery.story, lang)}</p>
              </section>
            )}

            {grapes.some((g) => grapeGuide[g.slug]) && (
              <section>
                <h2 className="font-display text-3xl font-semibold">{w.aboutGrapes}</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {grapes.filter((g) => grapeGuide[g.slug]).map((g) => {
                    const note = grapeGuide[g.slug];
                    return (
                      <Link key={g.slug} href={`/${lang}/grapes/${g.slug}`} className="rounded-2xl border border-line bg-panel p-5 hover:border-wine-light">
                        <p className="text-xs font-semibold uppercase tracking-wider text-terracotta">{dict.catalog.colors[g.color]}</p>
                        <h3 className="font-display text-xl font-semibold">{g.name}</h3>
                        <p className="mt-2 text-sm">{t(note.taste, lang)}</p>
                        {note.like && <p className="mt-2 text-sm font-medium text-wine">{t(note.like, lang)}</p>}
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}

            <section>
              <h2 className="font-display text-3xl font-semibold">{w.reviewsTitle}</h2>
              {winery.ratingCount === 0 ? (
                <div className="mt-4 rounded-2xl border border-dashed border-line p-5">
                  <p>{w.reviewsEmpty}</p>
                  <ul className="mt-3 flex flex-wrap gap-2 text-sm">
                    {w.reviewCategories.map((c) => (
                      <li key={c} className="rounded-full bg-panel px-3 py-1">★ {c}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="mt-3">★ {winery.ratingAvg?.toFixed(1)} · {fill(w.reviews, { n: winery.ratingCount })}</p>
              )}
            </section>
          </div>

          <aside className="flex flex-col gap-6">
            <div className="rounded-2xl border border-olive/40 bg-[#eef0e4] p-5">
              <h2 className="font-semibold text-olive">✓ {w.cancellation.title}</h2>
              <p className="mt-2 text-sm">{w.cancellation.text}</p>
            </div>

            <div>
              <h2 className="font-display text-2xl font-semibold">{w.gettingThere}</h2>
              {winery.gettingThere && <p className="mt-2 text-sm">{t(winery.gettingThere, lang)}</p>}
              {nearby.length > 0 && (
                <ul className="mt-2 space-y-1 text-sm text-muted">
                  {nearby.map(({ p, km }) => (
                    <li key={p.slug}>{fill(w.distanceFrom, { n: Math.round(km / 5) * 5 || 5, place: t(p.name, lang) })}</li>
                  ))}
                </ul>
              )}
              {winery.approxLat !== null && winery.approxLng !== null && (
                <WineryMap
                  pins={[{ key: winery.slug, lat: winery.approxLat, lng: winery.approxLng, label: winery.name }]}
                  circleKm={2}
                  className="mt-3 h-56"
                />
              )}
              <p className="mt-2 text-sm text-muted">{w.exactAddress}</p>
            </div>

            {facilities.length > 0 && (
              <div>
                <h2 className="font-semibold">{w.facilities.title}</h2>
                <ul className="mt-2 space-y-1 text-sm">
                  {facilities.map((f) => (
                    <li key={f}>✓ {f}</li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </div>

      {fromPrice !== null && (
        <div className="fixed inset-x-0 bottom-0 z-[1100] border-t border-line bg-background/95 px-5 py-3 backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <p className="text-sm leading-tight">
              <span className="text-muted">{dict.catalog.card.from} </span>
              <span className="text-base font-semibold">{formatEuro(fromPrice, lang)}</span>
              {approxUsd(fromPrice, lang) && <span className="text-muted"> ({approxUsd(fromPrice, lang)})</span>}
              <span className="block text-xs font-semibold text-olive">✓ {dict.catalog.card.freeCancel}</span>
            </p>
            <a href="#tastings" className="min-h-12 rounded-xl bg-wine px-5 py-3 font-semibold text-white">
              {w.checkAvailability}
            </a>
          </div>
        </div>
      )}
    </main>
  );
}
