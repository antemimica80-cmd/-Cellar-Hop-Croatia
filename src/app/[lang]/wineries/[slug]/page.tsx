import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AvailabilityPicker } from "@/components/availability-picker";
import { LineArt } from "@/components/line-art";
import { PhotoGallery } from "@/components/photo-gallery";
import { WineryMap } from "@/components/winery-map";
import { grapeGuide } from "@/data/grape-guide";
import type { Experience, Lang, Winery } from "@/lib/catalog-types";
import { approxUsd, distanceKm, formatEuro, lines, t } from "@/lib/catalog-types";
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

const langNames = (codes: string[], dict: Dictionary) =>
  codes.map((l) => dict.languageNames[l as keyof Dictionary["languageNames"]] ?? l).join(", ");

function Diamond() {
  return <span aria-hidden="true" className="mt-[9px] size-[5px] shrink-0 rotate-45 border border-gold" />;
}

/** One tasting on the winery page: photo, tags, facts, what's included, then dates and the request form. */
function TastingBlock({ e, winery, index, lang, dict }: { e: Experience; winery: Winery; index: number; lang: Lang; dict: Dictionary }) {
  const w = dict.winery;
  const b = dict.catalog.badges;
  const included = lines(e.includes, lang);
  const photo = winery.photos.length ? winery.photos[index % winery.photos.length] : null;
  const usd = approxUsd(e.priceCents, lang);
  return (
    <article id={`tasting-${e.slug}`} className="scroll-mt-24 border border-gold-line bg-cellar-2">
      <div className="grid md:grid-cols-[2fr_3fr]">
        <div className="relative aspect-[16/10] md:aspect-auto">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- Supabase public URLs; static export has no optimizer
            <img src={photo.url} alt={photo.alt} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <LineArt kind="glass" className="absolute inset-0 h-full w-full" />
          )}
        </div>
        <div className="p-5 md:p-7">
          <p className="flex flex-wrap gap-2 text-[10px] tracking-[0.18em] uppercase">
            <span className="border border-gold-line px-2.5 py-1.5">{e.foodIncluded ? b.foodWine : b.tasting}</span>
            <span className="border border-gold-line px-2.5 py-1.5 text-gold-light">{bookingModeLabel(e, dict)}</span>
          </p>
          <h3 className="mt-4 font-display text-[32px] leading-[1.05] md:text-[38px]">{t(e.title, lang)}</h3>
          <p className="mt-2 text-sm text-ink-muted">
            {formatDuration(e.durationMinutes, lang)} · {fill(w.guests, { min: e.minGuests, max: e.maxGuests })} · {langNames(e.languages, dict)}
          </p>
          {e.description && <p className="mt-4 leading-relaxed text-[#dccfbe]">{t(e.description, lang)}</p>}
          <p className="mt-5 flex items-end justify-between gap-4 border-t border-gold-line pt-4">
            <span>
              <span className="text-sm text-ink-muted">{dict.catalog.card.from} </span>
              <span className="font-display text-[34px] leading-none">{formatEuro(e.priceCents, lang)}</span>
              <span className="block text-[12px] text-ink-muted">
                {usd && `${usd} · `}
                {dict.catalog.card.perPerson}
              </span>
            </span>
            <span className="text-right text-[13px] text-gold-light">✓ {dict.catalog.card.freeCancel}</span>
          </p>
        </div>
      </div>
      <div className="grid gap-8 border-t border-gold-line p-5 md:grid-cols-2 md:p-7">
        {included.length > 0 && (
          <div>
            <h4 className="eyebrow text-[11px] text-gold">{w.included}</h4>
            <ul className="mt-3 space-y-2 text-[15px]">
              {included.map((item) => (
                <li key={item} className="flex gap-3">
                  <Diamond />
                  {item}
                </li>
              ))}
            </ul>
            {(e.privateAvailable || e.transferAvailable) && (
              <ul className="mt-3 space-y-2 text-[15px] text-gold-light">
                {e.privateAvailable && <li>✓ {w.privateTour}</li>}
                {e.transferAvailable && (
                  <li>
                    ✓ {w.transfer}
                    {e.transferNote && <span className="text-ink-muted">: {t(e.transferNote, lang)}</span>}
                  </li>
                )}
              </ul>
            )}
          </div>
        )}
        <div className="theme-dark min-w-0 text-ink">
          <AvailabilityPicker
            winerySlug={winery.slug}
            experienceSlug={e.slug}
            schedule={e.schedule}
            durationMinutes={e.durationMinutes}
            minGuests={e.minGuests}
            maxGuests={e.maxGuests}
            lang={lang}
            dict={dict}
          />
          <p className="mt-3 text-[13px] text-ink-muted">{w.bookingsOpen}</p>
        </div>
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
  const region = catalog.locations.find((l) => l.slug === winery.regionSlug);
  const facilities = [
    winery.wheelchairAccess && w.facilities.wheelchair,
    winery.freeParking && w.facilities.parking,
    winery.wineShop && w.facilities.shop,
  ].filter(Boolean) as string[];
  const prices = winery.experiences.map((e) => e.priceCents);
  const [minP, maxP] = [Math.min(...prices), Math.max(...prices)];
  const languages = [...new Set(winery.experiences.flatMap((e) => e.languages))];
  const wineColors = [...new Set(winery.experiences.flatMap((e) => e.wines.map((x) => x.color)).filter((c): c is NonNullable<typeof c> => !!c))];
  // Straight-line distance from the places short-stay guests are based in, nearest first.
  const nearby =
    winery.approxLat !== null && winery.approxLng !== null
      ? catalog.popularPlaces
          .map((p) => ({ p, km: distanceKm(p.lat, p.lng, winery.approxLat!, winery.approxLng!) }))
          .filter(({ km }) => km <= 120)
          .sort((a, b) => a.km - b.km)
          .slice(0, 3)
      : [];
  const h2 = "font-display text-[36px] leading-[1.05] md:text-[46px]";
  const n = winery.experiences.length;

  return (
    <main className="bg-cellar font-body text-ink">
      {winery.photos.length ? (
        <PhotoGallery photos={winery.photos} className="h-[48svh] min-h-[300px] md:h-[68vh]" />
      ) : (
        <LineArt kind="vines" className="h-[40svh] min-h-[260px] w-full" />
      )}

      {/* Title block: breadcrumbs, name, place. */}
      <header className="border-b border-gold-line px-6 pt-8 pb-8 text-center sm:px-7 md:pt-12">
        <nav aria-label="Breadcrumb" className="flex flex-wrap justify-center gap-x-2 text-[13px] text-ink-muted">
          <Link href={`/${lang}/wineries`} className="hover:text-ink">{dict.nav.wineries}</Link>
          {region && (
            <>
              <span aria-hidden="true">›</span>
              <Link href={`/${lang}/regions/${region.slug}`} className="hover:text-ink">{t(region.name, lang)}</Link>
            </>
          )}
        </nav>
        <h1 className="mt-4 font-display text-[46px] leading-none md:text-[72px]">{winery.name}</h1>
        <p className="mt-3 text-ink-muted">
          {t(winery.locationName, lang)}
          {winery.foundedYear && ` · ${fill(w.founded, { y: winery.foundedYear })}`}
        </p>
        {winery.isSample && <p className="mt-3 text-xs text-ink-muted">{dict.catalog.sampleNotice}</p>}
      </header>

      {/* Rating strip in three columns. */}
      <div className="mx-auto grid max-w-[760px] grid-cols-3 items-center divide-x divide-gold-line px-4 py-7 text-center">
        <p className="font-display text-[19px] leading-tight text-gold-light italic">
          {winery.ratingCount >= 5 ? w.wellReviewed : w.newOnCellarHop}
        </p>
        <p>
          <span className="block font-display text-[30px] leading-none">{winery.ratingAvg !== null ? winery.ratingAvg.toFixed(2) : "–"}</span>
          <span className="mt-1 block text-[11px] tracking-[0.2em] text-gold uppercase">{w.ratingLabel}</span>
        </p>
        <p>
          <span className="block font-display text-[30px] leading-none">{winery.ratingCount}</span>
          <span className="mt-1 block text-[11px] tracking-[0.2em] text-gold uppercase">{w.reviewsLabel}</span>
        </p>
      </div>

      <div className="mx-auto grid max-w-[1280px] gap-14 border-t border-gold-line px-6 py-14 sm:px-7 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-16">
        <div className="flex min-w-0 flex-col gap-20">
          <section id="about" className="scroll-mt-24">
            <p className="eyebrow text-gold">{w.tabs.about}</p>
            <h2 className={`mt-3 ${h2}`}>{w.about}</h2>
            {winery.story && <p className="mt-5 max-w-[62ch] text-[17px] leading-relaxed whitespace-pre-line text-[#dccfbe]">{t(winery.story, lang)}</p>}
            <dl className="mt-8 grid gap-5 border-t border-gold-line pt-6 text-[15px] sm:grid-cols-3">
              <div>
                <dt className="eyebrow text-[11px] text-gold">{w.languages}</dt>
                <dd className="mt-2">{langNames(languages, dict)}</dd>
              </div>
              {wineColors.length > 0 && (
                <div>
                  <dt className="eyebrow text-[11px] text-gold">{w.wineTypes}</dt>
                  <dd className="mt-2">{wineColors.map((c) => dict.catalog.colors[c]).join(", ")}</dd>
                </div>
              )}
              {grapes.length > 0 && (
                <div>
                  <dt className="eyebrow text-[11px] text-gold">{w.grapeVarieties}</dt>
                  <dd className="mt-2">
                    {grapes.map((g, i) => (
                      <span key={g.slug}>
                        {i > 0 && ", "}
                        <Link href={`/${lang}/grapes/${g.slug}`} className="underline decoration-gold-line underline-offset-4 hover:text-gold-light">{g.name}</Link>
                      </span>
                    ))}
                  </dd>
                </div>
              )}
            </dl>
          </section>

          <section id="tastings" className="scroll-mt-24">
            <p className="eyebrow text-gold">{w.tabs.tastings}</p>
            <h2 className={`mt-3 ${h2}`}>{n === 1 ? w.tastingOne : fill(w.tastingsAvailable, { n })}</h2>
            <div className="mt-8 flex flex-col gap-8">
              {winery.experiences.map((e, i) => (
                <TastingBlock key={e.slug} e={e} winery={winery} index={i} lang={lang} dict={dict} />
              ))}
            </div>
            {lang === "en" && <p className="mt-4 text-sm text-ink-muted">{w.payNote}</p>}
          </section>

          {grapes.some((g) => grapeGuide[g.slug]) && (
            <section className="-mx-6 bg-limestone px-6 py-14 text-limestone-ink sm:-mx-7 sm:px-7 md:mx-0 md:px-10">
              <h2 className={h2}>{w.aboutGrapes}</h2>
              <div className="mt-6 grid gap-6 sm:grid-cols-2">
                {grapes.filter((g) => grapeGuide[g.slug]).map((g) => {
                  const note = grapeGuide[g.slug];
                  return (
                    <Link key={g.slug} href={`/${lang}/grapes/${g.slug}`} className="block border-t border-[#2b1a16]/25 pt-4 hover:text-vino">
                      <p className="eyebrow text-[11px] text-brass">{dict.catalog.colors[g.color]}</p>
                      <h3 className="mt-1 font-display text-[30px]">{g.name}</h3>
                      <p className="mt-2 text-[15px]">{t(note.taste, lang)}</p>
                      {note.like && <p className="mt-2 font-display text-[19px] text-vino italic">{t(note.like, lang)}</p>}
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          <section id="location" className="scroll-mt-24">
            <p className="eyebrow text-gold">{w.tabs.location}</p>
            <h2 className={`mt-3 ${h2}`}>{w.gettingThere}</h2>
            {winery.gettingThere && <p className="mt-5 max-w-[62ch] text-[17px] leading-relaxed text-[#dccfbe]">{t(winery.gettingThere, lang)}</p>}
            {nearby.length > 0 && (
              <ul className="mt-4 space-y-1.5 text-[15px] text-ink-muted">
                {nearby.map(({ p, km }) => (
                  <li key={p.slug} className="flex gap-3">
                    <Diamond />
                    {fill(w.distanceFrom, { n: Math.round(km / 5) * 5 || 5, place: t(p.name, lang) })}
                  </li>
                ))}
              </ul>
            )}
            {winery.approxLat !== null && winery.approxLng !== null && (
              <WineryMap
                pins={[{ key: winery.slug, lat: winery.approxLat, lng: winery.approxLng, label: winery.name }]}
                circleKm={2}
                className="mt-6 h-72"
              />
            )}
            <p className="mt-3 text-sm text-ink-muted">{w.exactAddress}</p>
            {facilities.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-gold-line pt-5 text-[15px]">
                {facilities.map((f) => (
                  <li key={f} className="flex gap-3">
                    <Diamond />
                    {f}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section id="reviews" className="scroll-mt-24">
            <p className="eyebrow text-gold">{w.tabs.reviews}</p>
            <h2 className={`mt-3 ${h2}`}>{w.reviewsTitle}</h2>
            {winery.ratingCount === 0 ? (
              <div className="mt-6 border border-gold-line p-6">
                <p className="text-[#dccfbe]">{w.reviewsEmpty}</p>
                <ul className="mt-4 grid grid-cols-2 gap-3 text-[15px]">
                  {w.reviewCategories.map((c) => (
                    <li key={c} className="flex gap-3">
                      <span className="text-gold">★</span>
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="mt-4 text-lg">★ {winery.ratingAvg?.toFixed(1)} · {fill(w.reviews, { n: winery.ratingCount })}</p>
            )}
          </section>
        </div>

        {/* Side panel on wide screens: price range, trust, jump to dates. */}
        <aside className="hidden lg:block">
          <div className="sticky top-[104px] border border-gold-line bg-cellar-2 p-7">
            <p className="text-sm text-ink-muted">{dict.catalog.card.from}</p>
            <p className="font-display text-[44px] leading-none">{formatEuro(minP, lang)}</p>
            <p className="mt-1 text-[13px] text-ink-muted">
              {approxUsd(minP, lang) && `${approxUsd(minP, lang)} · `}
              {dict.catalog.card.perPerson}
            </p>
            {minP !== maxP && <p className="mt-3 text-sm text-ink-muted">{fill(w.priceRange, { a: formatEuro(minP, lang), b: formatEuro(maxP, lang) })}</p>}
            <ul className="mt-5 space-y-2 border-t border-gold-line pt-5 text-[14px]">
              <li className="flex gap-3"><Diamond />{w.cancellation.title}</li>
              <li className="flex gap-3"><Diamond />{w.verifiedHost}</li>
              {winery.avgResponseMinutes !== null && (
                <li className="flex gap-3"><Diamond />{fill(w.responseTime, { t: formatWait(winery.avgResponseMinutes, lang) })}</li>
              )}
            </ul>
            <a href="#tastings" className="mt-6 flex min-h-[54px] items-center justify-center border border-gold bg-vino-light text-xs tracking-[0.24em] uppercase hover:bg-[#7f2a3a]">
              {w.checkAvailability}
            </a>
          </div>
          <div className="mt-6 border border-gold-line p-6 text-[14px]">
            <p className="font-display text-[22px] text-gold-light italic">{w.cancellation.title}</p>
            <p className="mt-2 text-ink-muted">{w.cancellation.text}</p>
          </div>
        </aside>
      </div>

      {/* Phone section bar, like an app: jumps within this page. */}
      <div className="h-[76px] lg:hidden" aria-hidden="true" />
      <nav aria-label={dict.nav.menu} className="fixed inset-x-0 bottom-0 z-[1150] flex h-[68px] border-t border-gold-line bg-cellar/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {[
          { href: "#about", label: w.tabs.about, d: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.5v.5" },
          { href: "#tastings", label: w.tabs.tastings, d: "M7 3h10l-.6 6.2a4.4 4.4 0 0 1-8.8 0L7 3zM12 13.6V21M8.5 21h7" },
        ].map((x) => (
          <a key={x.href} href={x.href} className="flex flex-1 flex-col items-center gap-1 pt-2.5 text-[11px] tracking-[0.08em] text-ink-muted">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d={x.d} /></svg>
            {x.label}
          </a>
        ))}
        <div className="relative flex flex-1 justify-center">
          <a href="#tastings" className="absolute -top-6 flex flex-col items-center gap-1 text-[11px] tracking-[0.08em] text-gold-light">
            <span className="flex size-[58px] items-center justify-center rounded-full border border-gold bg-vino-light font-display text-[15px] text-ink shadow-[0_0_0_5px_var(--color-cellar)]">
              {formatEuro(minP, lang)}
            </span>
            {w.tabs.book}
          </a>
        </div>
        {[
          { href: "#location", label: w.tabs.location, d: "M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" },
          { href: "#reviews", label: w.tabs.reviews, d: "M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9L12 3z" },
        ].map((x) => (
          <a key={x.href} href={x.href} className="flex flex-1 flex-col items-center gap-1 pt-2.5 text-[11px] tracking-[0.08em] text-ink-muted">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d={x.d} /></svg>
            {x.label}
          </a>
        ))}
      </nav>
    </main>
  );
}
