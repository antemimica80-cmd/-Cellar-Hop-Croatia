import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AvailabilityPicker } from "@/components/availability-picker";
import { PhotoGallery } from "@/components/photo-gallery";
import { tastingPhoto } from "@/components/tasting-card";
import type { Experience, Lang, Winery } from "@/lib/catalog-types";
import { formatEuro, lines, t } from "@/lib/catalog-types";
import { getCatalog } from "@/lib/catalog";
import { fill, formatDuration } from "@/lib/format";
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

const langNames = (codes: string[], dict: Dictionary) =>
  codes.map((l) => dict.languageNames[l as keyof Dictionary["languageNames"]] ?? l).join(", ");

function Fact({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 text-[15px]">
      <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-lg bg-panel text-sm">
        {icon}
      </span>
      {children}
    </div>
  );
}

/** One tasting: photo, title, key facts, what's included, price, then dates and the request form. */
function TastingBlock({ e, winery, lang, dict }: { e: Experience; winery: Winery; lang: Lang; dict: Dictionary }) {
  const u = dict.ui;
  const included = lines(e.includes, lang);
  const photo = tastingPhoto(e, winery);
  return (
    <article id={`tasting-${e.slug}`} className="scroll-mt-4 overflow-hidden rounded-2xl border border-line">
      {photo && (
        // eslint-disable-next-line @next/next/no-img-element -- Supabase public URLs; static export has no optimizer
        <img src={photo.url} alt={photo.alt} loading="lazy" className="aspect-[16/9] w-full object-cover sm:aspect-[21/9]" />
      )}
      <div className="p-5">
        <h3 className="text-xl font-bold tracking-tight">{t(e.title, lang)}</h3>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Fact icon="◷">{formatDuration(e.durationMinutes, lang)}</Fact>
          <Fact icon="●●">
            {e.privateAvailable ? `${u.private}, ` : ""}
            {fill(dict.winery.guests, { min: e.minGuests, max: e.maxGuests })}
          </Fact>
          <Fact icon="✦">{e.foodIncluded ? u.wineAndFood : u.wineTasting}</Fact>
          <Fact icon="Aa">{langNames(e.languages, dict)}</Fact>
        </div>
        {e.description && <p className="mt-4 text-[15px] leading-relaxed text-[#333]">{t(e.description, lang)}</p>}
        {included.length > 0 && (
          <>
            <h4 className="mt-5 font-semibold">{dict.winery.included}</h4>
            <ul className="mt-2 space-y-1.5 text-[15px]">
              {included.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="font-bold text-ok">✓</span>
                  {item}
                </li>
              ))}
              {e.transferAvailable && (
                <li className="flex gap-2">
                  <span className="font-bold text-ok">✓</span>
                  {dict.winery.transfer}
                  {e.transferNote && `: ${t(e.transferNote, lang)}`}
                </li>
              )}
            </ul>
          </>
        )}
        <div className="mt-5 flex items-end justify-between gap-3 border-t border-line pt-4">
          <p>
            <b className="text-xl font-bold">{formatEuro(e.priceCents, lang)}</b> <span className="text-sm text-muted">{u.perPerson}</span>
            <span className="block text-[13px] font-medium text-ok">{u.freeCancel}</span>
          </p>
        </div>
        <details className="group mt-4">
          <summary className="flex h-12 cursor-pointer list-none items-center justify-center rounded-xl bg-wine font-semibold text-white group-open:hidden [&::-webkit-details-marker]:hidden">
            {u.checkDates}
          </summary>
          <div className="min-w-0">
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
            <p className="mt-3 text-[13px] text-muted">{dict.winery.bookingsOpen}</p>
          </div>
        </details>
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
  const u = dict.ui;

  const facilities = [
    winery.wheelchairAccess && w.facilities.wheelchair,
    winery.freeParking && w.facilities.parking,
    winery.wineShop && w.facilities.shop,
  ].filter(Boolean) as string[];
  const minPrice = winery.experiences.length ? Math.min(...winery.experiences.map((e) => e.priceCents)) : null;
  const n = winery.experiences.length;

  const bookBox = minPrice !== null && (
    <>
      <p>
        {u.from} <b className="text-xl font-bold">{formatEuro(minPrice, lang)}</b> <span className="text-sm text-muted">{u.perPerson}</span>
        <span className="block text-[13px] font-medium text-ok">{u.freeCancel}</span>
      </p>
      <a href="#tastings" className="flex h-12 shrink-0 items-center justify-center rounded-xl bg-wine px-6 font-semibold text-white">
        {u.checkDates}
      </a>
    </>
  );

  return (
    <main className="pb-24 lg:pb-0">
      {winery.photos.length > 0 && (
        <div className="mx-auto max-w-[1200px] sm:px-5 sm:pt-5">
          <PhotoGallery photos={winery.photos} className="h-[300px] overflow-hidden sm:h-[460px] sm:rounded-3xl" />
        </div>
      )}

      <div className="mx-auto grid max-w-[1200px] gap-10 px-5 pt-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">
          <h1 className="text-[28px] leading-tight font-bold tracking-tight sm:text-4xl">{winery.name}</h1>
          <p className="mt-1.5 text-[15px] text-muted">
            {t(winery.locationName, lang)}
            {" · "}
            {winery.ratingAvg !== null && winery.ratingCount > 0 ? (
              <b className="font-semibold text-foreground">
                ★ {winery.ratingAvg.toFixed(1)} ({fill(w.reviews, { n: winery.ratingCount })})
              </b>
            ) : (
              w.newOnCellarHop
            )}
          </p>
          {winery.isSample && <p className="mt-2 text-xs text-muted">{dict.catalog.sampleNotice}</p>}

          {winery.story && (
            <section className="mt-6 border-t border-line pt-6">
              <h2 className="text-lg font-bold">{w.about}</h2>
              <p className="mt-2 text-[15px] leading-relaxed whitespace-pre-line text-[#333]">{t(winery.story, lang)}</p>
            </section>
          )}

          <section id="tastings" className="mt-8 scroll-mt-4">
            <h2 className="text-lg font-bold">{n === 1 ? w.tastingOne : fill(w.tastingsAvailable, { n })}</h2>
            <div className="mt-4 grid gap-6">
              {winery.experiences.map((e) => (
                <TastingBlock key={e.slug} e={e} winery={winery} lang={lang} dict={dict} />
              ))}
            </div>
          </section>

          <section className="mt-8 border-t border-line pt-6">
            <h2 className="text-lg font-bold">{w.gettingThere}</h2>
            {winery.gettingThere && <p className="mt-2 text-[15px] leading-relaxed text-[#333]">{t(winery.gettingThere, lang)}</p>}
            <p className="mt-2 text-sm text-muted">{w.exactAddress}</p>
            {facilities.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2">
                {facilities.map((f) => (
                  <li key={f} className="rounded-full bg-panel px-3 py-1.5 text-sm">
                    {f}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="mt-8 rounded-2xl bg-panel p-5">
            <h2 className="font-bold">{w.cancellation.title}</h2>
            <p className="mt-1 text-sm text-muted">{w.cancellation.text}</p>
          </section>
        </div>

        {/* Desktop: booking box beside the content. */}
        {bookBox && (
          <aside className="hidden lg:block">
            <div className="sticky top-6 flex flex-col gap-4 rounded-2xl border border-line p-6 shadow-[0_6px_24px_rgba(0,0,0,0.08)]">{bookBox}</div>
          </aside>
        )}
      </div>

      {/* Phone: the book button always stays at the bottom of the screen. */}
      {bookBox && (
        <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-line bg-white px-5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] lg:hidden">
          {bookBox}
        </div>
      )}
    </main>
  );
}
