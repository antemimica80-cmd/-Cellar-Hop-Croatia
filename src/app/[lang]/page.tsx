import Form from "next/form";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LineArt, type ArtKind } from "@/components/line-art";
import { ScrollReveal } from "@/components/scroll-reveal";
import { featuredGrapes, grapeGuide } from "@/data/grape-guide";
import type { Lang, Winery } from "@/lib/catalog-types";
import { approxUsd, formatEuro, fromPriceCents, t } from "@/lib/catalog-types";
import { getCatalog } from "@/lib/catalog";
import { fill, formatDuration } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n-types";
import { getDictionary, hasLocale } from "@/lib/i18n";

// Where most short-stay and cruise guests are based.
const STAYING_IN = ["dubrovnik", "split", "hvar", "rovinj"];
// Line drawings stand in for photos until wineries upload their own.
const COVER_ART: ArtKind[] = ["cellar", "glass", "vines", "bottle", "stone"];
const GRAPE_ART: ArtKind[] = ["vines", "glass", "bottle", "stone"];

// Catalog data changes when wineries edit their profiles: refresh every 5 minutes.
export const revalidate = 300;

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function Cover({ winery, art, className }: { winery: Winery; art: ArtKind; className: string }) {
  const photo = winery.photos[0];
  if (!photo) return <LineArt kind={art} className={className} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- Supabase public URLs; static export has no optimizer
    <img
      src={photo.url}
      alt={photo.alt}
      loading="lazy"
      className={`${className} object-cover transition-transform duration-[1800ms] ease-out group-hover:scale-[1.04]`}
    />
  );
}

function Facts({ winery, lang, dict }: { winery: Winery; lang: Lang; dict: Dictionary }) {
  const price = fromPriceCents(winery);
  const minutes = Math.min(...winery.experiences.map((e) => e.durationMinutes));
  return (
    <>
      {price !== null && (
        <span>
          {dict.catalog.card.from} <b className="font-normal text-gold-light">{formatEuro(price, lang)}</b>
          {approxUsd(price, lang) && ` (${approxUsd(price, lang)})`}
        </span>
      )}
      {winery.experiences.length > 0 && <span>{formatDuration(minutes, lang)}</span>}
      {winery.ratingAvg !== null ? (
        <span aria-label={`${winery.ratingAvg} / 5`}>★ {winery.ratingAvg.toFixed(1)}</span>
      ) : (
        <span>{dict.catalog.card.newListing}</span>
      )}
    </>
  );
}

const fieldRow = "flex items-baseline justify-between gap-4 border-b border-gold-line py-4";
const fieldLabel = "eyebrow shrink-0 text-[11px] text-gold";
const fieldControl =
  "min-w-0 appearance-none bg-transparent text-right font-display text-[22px] text-ink outline-none [color-scheme:dark] focus-visible:text-gold-light";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, catalog] = await Promise.all([getDictionary(lang), getCatalog()]);
  const h = dict.home;
  const s = h.search;
  const regions = catalog.locations.filter(
    (l) => l.level === 1 && catalog.wineries.some((w) => w.locationSlugs.includes(l.slug)),
  );
  const ranked = [...catalog.wineries].sort((a, b) => b.rankScore - a.rankScore);
  const [week, ...more] = ranked;
  const minis = more.slice(0, 3);

  const towns = STAYING_IN.map((slug) => catalog.popularPlaces.find((p) => p.slug === slug))
    .filter((p) => !!p)
    .map((p) => ({ ...p, count: catalog.wineries.filter((w) => w.popularPlaceSlugs.includes(p.slug)).length }));
  const grapes = featuredGrapes.map((slug) => catalog.grapes.find((g) => g.slug === slug)).filter((g) => !!g);

  return (
    <main className="bg-cellar font-body text-ink">
      <ScrollReveal />

      {/* Hero: text and search on the cellar side, Ante's vineyard photo on the other. */}
      <section className="grid min-h-[calc(100svh-76px)] md:grid-cols-[5fr_7fr]">
        <div className="relative h-[52svh] overflow-hidden md:order-2 md:h-auto">
          {/* eslint-disable-next-line @next/next/no-img-element -- static export has no image optimizer */}
          <img
            src={`${base}/images/cover-dingac-glass.jpg`}
            alt=""
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover object-[48%_56%]"
          />
          <div className="absolute inset-0 bg-[#28120e]/10" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-cellar md:hidden" />
          <div className="pointer-events-none absolute inset-[22px] hidden border border-gold-light/55 md:block" />
        </div>
        <div className="relative z-10 -mt-24 flex flex-col justify-end bg-gradient-to-b from-transparent to-cellar px-6 pb-12 md:mt-0 md:bg-[linear-gradient(180deg,var(--color-cellar),var(--color-vino)_140%)] md:px-[clamp(28px,5vw,80px)] md:pt-24 md:pb-16">
          <p className="eyebrow reveal hidden text-gold md:block">{h.eyebrow}</p>
          <h1 className="reveal font-display text-[44px] leading-[1.02] sm:text-[56px] md:mt-5 md:text-[clamp(50px,5.6vw,92px)]">
            {h.title} <em className="text-gold-light">{h.titleAccent}</em>
          </h1>
          <p className="reveal mt-5 max-w-[30em] text-[16px] leading-relaxed text-[#e2d5c4] md:text-[17px]">{h.subtitle}</p>

          <Form action={`/${lang}/tastings`} className="reveal mt-7 border-t border-gold-line">
            <label className={fieldRow}>
              <span className={fieldLabel}>{s.region}</span>
              <select name="region" className={fieldControl}>
                <option value="">{s.anyRegion}</option>
                {regions.map((r) => (
                  <option key={r.slug} value={r.slug}>{t(r.name, lang)}</option>
                ))}
              </select>
            </label>
            <label className={fieldRow}>
              <span className={fieldLabel}>{s.date}</span>
              <input type="date" name="date" className={fieldControl} />
            </label>
            <label className={fieldRow}>
              <span className={fieldLabel}>{s.guests}</span>
              <select name="guests" defaultValue="2" className={fieldControl}>
                {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              className="mt-6 min-h-[54px] w-full border border-gold bg-vino-light px-8 text-xs tracking-[0.24em] uppercase transition-colors hover:bg-[#7f2a3a] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-gold-light"
            >
              {s.submit}
            </button>
          </Form>
          <p className="reveal mt-5 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-ink-muted">
            {dict.home.trust.slice(0, 2).map((x) => (
              <span key={x.title}>{x.title}</span>
            ))}
            <span>{h.comingSoon}</span>
          </p>
        </div>
      </section>

      {/* Cellar of the week, then three more. */}
      {week && (
        <section className="px-6 py-[84px] sm:px-7 md:py-[130px]">
          <div className="mx-auto max-w-[1280px]">
            <div className="reveal mb-12 flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="eyebrow text-gold">{h.weekEyebrow}</p>
                <h2 className="mt-4 font-display text-[40px] leading-[1.02] md:text-[clamp(40px,5vw,70px)]">
                  {h.weekTitle} <em className="text-gold-light">{h.weekAccent}</em>
                </h2>
              </div>
              <Link href={`/${lang}/tastings`} className="border-b border-gold pb-1.5 text-xs tracking-[0.22em] text-gold-light uppercase">
                {h.allTastings} →
              </Link>
            </div>

            <Link href={`/${lang}/wineries/${week.slug}`} className="group reveal grid items-center md:grid-cols-[8fr_4fr]">
              <div className="-mx-6 aspect-[4/3] overflow-hidden sm:-mx-7 md:mx-0 md:aspect-[16/11]">
                <Cover winery={week} art="cellar" className="h-full w-full" />
              </div>
              <div className="relative -mt-14 border border-gold-line bg-cellar-2 px-6 py-8 md:mt-0 md:-ml-28 md:px-11 md:py-12">
                <p className="eyebrow text-gold">{t(week.locationName, lang)}</p>
                <h3 className="mt-3 font-display text-[44px] leading-none md:text-[56px]">{week.name}</h3>
                {week.story && <p className="mt-5 line-clamp-3 text-[#dccfbe]">{t(week.story, lang)}</p>}
                <div className="mt-6 flex flex-wrap gap-x-5 gap-y-1 border-y border-gold-line py-4 text-sm text-ink-muted">
                  <Facts winery={week} lang={lang} dict={dict} />
                </div>
                <span className="mt-6 inline-block border-b border-gold pb-1.5 text-xs tracking-[0.22em] text-gold-light uppercase">
                  {h.seeTasting} →
                </span>
              </div>
            </Link>

            {minis.length > 0 && (
              <div className="-mx-6 mt-14 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 sm:-mx-7 sm:scroll-px-7 sm:px-7 md:mx-0 md:mt-20 md:grid md:grid-cols-3 md:gap-7 md:overflow-visible md:px-0">
                {minis.map((w, i) => (
                  <Link key={w.slug} href={`/${lang}/wineries/${w.slug}`} className="group reveal w-[74%] shrink-0 snap-start md:w-auto">
                    <div className="aspect-[3/2] overflow-hidden">
                      <Cover winery={w} art={COVER_ART[(i + 1) % COVER_ART.length]} className="h-full w-full" />
                    </div>
                    <p className="eyebrow mt-4 text-gold">{t(w.locationName, lang)}</p>
                    <h3 className="mt-2 font-display text-[28px] leading-tight">{w.name}</h3>
                    <p className="mt-1 flex flex-wrap gap-x-3 text-sm text-ink-muted">
                      <Facts winery={w} lang={lang} dict={dict} />
                    </p>
                  </Link>
                ))}
              </div>
            )}
            {catalog.source === "sample" && <p className="mt-8 text-xs text-ink-muted">{dict.catalog.sampleNotice}</p>}
          </div>
        </section>
      )}

      {/* Croatian wine in 60 seconds, on limestone for contrast. */}
      <section id="grapes" className="scroll-mt-24 bg-limestone px-6 py-[84px] text-limestone-ink sm:px-7 md:py-[130px]">
        <div className="mx-auto max-w-[1280px]">
          <div className="reveal mb-12">
            <p className="eyebrow text-brass">{h.grapesTitle}</p>
            <h2 className="mt-4 font-display text-[40px] leading-[1.02] md:text-[clamp(40px,5vw,70px)]">
              {h.grapesHeading} <em className="text-vino-light">{h.grapesAccent}</em>
            </h2>
            <p className="mt-4 max-w-[32em] text-[17px] text-[#5d4a3d]">{h.grapesIntro}</p>
          </div>
          <div className="-mx-6 flex snap-x snap-mandatory scroll-px-6 gap-6 overflow-x-auto px-6 pb-2 sm:-mx-7 sm:scroll-px-7 sm:px-7 lg:gap-7 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
            {grapes.map((g, i) => {
              const note = grapeGuide[g.slug];
              return (
                <article key={g.slug} className="reveal w-[78vw] max-w-[360px] shrink-0 snap-start lg:w-auto lg:max-w-none">
                  <LineArt kind={GRAPE_ART[i % GRAPE_ART.length]} className="aspect-[4/3] lg:aspect-[3/4]" />
                  <h3 className="mt-5 font-display text-[40px] leading-none">{g.name}</h3>
                  <p className="eyebrow mt-2 text-[11px] text-brass">{dict.catalog.colors[g.color]}</p>
                  {note && <p className="mt-3 text-[15px] text-[#4e3e33]">{t(note.taste, lang)}</p>}
                  {note?.like && <p className="mt-3 font-display text-[19px] leading-snug text-vino-light italic">{t(note.like, lang)}</p>}
                  <Link href={`/${lang}/grapes/${g.slug}`} className="mt-4 inline-block border-b border-brass pb-0.5 font-display text-[18px] text-brass italic">
                    {fill(h.grapesMore, { grape: g.name })} →
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Short on time: start from the town you are staying in. */}
      <section id="towns" className="scroll-mt-24 px-6 py-[84px] sm:px-7 md:py-[130px]">
        <div className="mx-auto max-w-[1280px]">
          <div className="reveal mb-12">
            <p className="eyebrow text-gold">{h.townsEyebrow}</p>
            <h2 className="mt-4 font-display text-[40px] leading-[1.02] md:text-[clamp(40px,5vw,70px)]">
              {h.townsTitle} <em className="text-gold-light">{h.townsAccent}</em>
            </h2>
          </div>
          <div className="reveal border-t border-gold-line">
            {towns.map((p) => (
              <Link
                key={p.slug}
                href={`/${lang}/tastings?place=${p.slug}`}
                className="group flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-gold-line py-6"
              >
                <span className="font-display text-[42px] leading-none transition-all duration-500 group-hover:pl-3 group-hover:text-gold-light md:text-[64px]">
                  {t(p.name, lang)}
                </span>
                <span className="font-display text-[20px] text-gold-light italic md:text-[22px]">
                  {p.count === 0 ? h.townsSoon : p.count === 1 ? h.townsOne : fill(h.townsCount, { n: p.count })} →
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Promises guests care about, on wine red. */}
      <section className="bg-vino px-6 py-16 sm:px-7">
        <ul className="mx-auto grid max-w-[1280px] grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-4 md:gap-9">
          {h.trust.map((x) => (
            <li key={x.title} className="reveal">
              <h3 className="font-display text-[24px] leading-tight text-gold-light italic md:text-[26px]">{x.title}</h3>
              <p className="mt-2 text-sm text-[#e5d4c6]">{x.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* How booking works. */}
      <section id="how" className="scroll-mt-24 px-6 py-[84px] sm:px-7 md:py-[110px]">
        <div className="mx-auto max-w-[1280px]">
          <h2 className="reveal font-display text-[40px] leading-[1.02] md:text-[56px]">
            {h.stepsTitle} <em className="text-gold-light">{h.stepsAccent}</em>
          </h2>
          <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {h.steps.map((step) => (
              <li key={step.title} className="reveal border-t border-gold pt-4">
                <h3 className="font-display text-[26px] leading-tight">{step.title}</h3>
                <p className="mt-2 text-sm text-ink-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* For wineries: limestone half with a cellar drawing. */}
      <section id="for-wineries" className="grid scroll-mt-24 bg-limestone text-limestone-ink md:min-h-[520px] md:grid-cols-2">
        <LineArt kind="cellar" className="min-h-[280px]" />
        <div className="flex flex-col justify-center px-6 py-16 sm:px-7 md:px-[clamp(28px,6vw,96px)]">
          <p className="eyebrow text-brass">{dict.nav.forWineries}</p>
          <h2 className="mt-4 font-display text-[40px] leading-[1.02] md:text-[clamp(40px,4.6vw,64px)]">
            {dict.forWineries.title} <em className="text-vino-light">{dict.forWineries.titleAccent}</em>
          </h2>
          <p className="mt-5 max-w-[28em] text-[#5d4a3d]">{dict.forWineries.text}</p>
          <Link
            href={`/${lang}/login`}
            className="mt-7 inline-flex min-h-[54px] items-center self-start border border-limestone-ink px-8 text-xs tracking-[0.24em] uppercase transition-colors hover:bg-limestone-ink hover:text-limestone"
          >
            {dict.forWineries.cta}
          </Link>
        </div>
      </section>
    </main>
  );
}
