import Link from "next/link";
import type { Lang, Winery } from "@/lib/catalog-types";
import { approxUsd, formatEuro, fromPriceCents, lines, t } from "@/lib/catalog-types";
import { fill, formatDuration, formatWait } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n-types";
import { LineArt, type ArtKind } from "./line-art";

const ART: ArtKind[] = ["cellar", "glass", "vines", "bottle", "stone"];

/** One winery in the catalog list: large photo, then the facts guests decide on. */
export function WineryRow({
  winery,
  lang,
  dict,
  distanceKm,
  index,
}: {
  winery: Winery;
  lang: Lang;
  dict: Dictionary;
  distanceKm?: number | null;
  index: number;
}) {
  const c = dict.catalog.card;
  const price = fromPriceCents(winery);
  const usd = price !== null ? approxUsd(price, lang) : null;
  const minutes = winery.experiences.map((e) => e.durationMinutes);
  const cheapest = [...winery.experiences].sort((a, b) => a.priceCents - b.priceCents)[0];
  const includes = cheapest ? lines(cheapest.includes, lang).slice(0, 3) : [];
  const facts = [
    ...includes,
    minutes.length ? formatDuration(Math.min(...minutes), lang) : null,
    !includes.length && winery.experiences.some((e) => e.foodIncluded) ? c.food : null,
    winery.experiences.some((e) => e.privateAvailable) ? c.private : null,
    winery.experiences.some((e) => e.transferAvailable) ? c.transfer : null,
  ].filter((x): x is string => !!x);
  const instant = winery.experiences.some((e) => e.bookingMode === "instant");
  const cover = winery.photos[0];
  const href = `/${lang}/wineries/${winery.slug}`;

  return (
    <article className="group grid gap-5 border-b border-gold-line py-7 md:grid-cols-[5fr_7fr] md:gap-12 md:py-9">
      <Link href={href} className="relative -mx-6 block aspect-[16/10] overflow-hidden sm:-mx-7 md:mx-0 md:aspect-[4/3]" tabIndex={-1}>
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element -- Supabase public URLs; static export has no optimizer
          <img
            src={cover.url}
            alt={cover.alt}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-[1800ms] ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <LineArt kind={ART[index % ART.length]} className="h-full w-full" />
        )}
        {instant && (
          <span className="absolute top-4 left-4 border border-gold-line bg-cellar/80 px-3 py-1.5 text-[10px] tracking-[0.22em] text-ink uppercase sm:left-4">
            {dict.winery.bookingMode.instant}
          </span>
        )}
      </Link>
      <div className="flex flex-col">
        <p className="eyebrow text-gold">
          {t(winery.locationName, lang)}
          {distanceKm != null && ` · ${fill(c.km, { n: Math.round(distanceKm) })}`}
        </p>
        <h2 className="mt-3 font-display text-[36px] leading-none md:text-[46px]">
          <Link href={href} className="hover:text-gold-light">{winery.name}</Link>
        </h2>
        {winery.story && <p className="mt-3 line-clamp-2 text-[#dccfbe]">{t(winery.story, lang)}</p>}
        {facts.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-ink-muted">
            {facts.map((f) => (
              <li key={f} className="flex items-center gap-2.5">
                <span aria-hidden="true" className="size-[5px] rotate-45 border border-gold" />
                {f}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-sm text-ink-muted">
          {winery.ratingAvg !== null ? (
            <>
              <b className="font-normal text-gold-light">★ {winery.ratingAvg.toFixed(1)}</b> · {fill(dict.winery.reviews, { n: winery.ratingCount })}
            </>
          ) : (
            <b className="font-normal text-gold-light">{c.newListing}</b>
          )}
          {" · "}
          {c.freeCancel}
          {winery.avgResponseMinutes !== null && ` · ${fill(c.responds, { t: formatWait(winery.avgResponseMinutes, lang) })}`}
        </p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-4 border-t border-gold-line pt-5 md:mt-6">
          {price !== null && (
            <p>
              <span className="text-sm text-ink-muted">{c.from} </span>
              <span className="font-display text-[34px] leading-none">{formatEuro(price, lang)}</span>
              <span className="ml-1.5 text-[13px] text-ink-muted">
                {usd && `${usd} `}
                {c.perPerson}
              </span>
            </p>
          )}
          <Link
            href={href}
            className="inline-flex min-h-[46px] items-center border border-gold bg-vino-light px-6 text-xs tracking-[0.24em] uppercase transition-colors hover:bg-[#7f2a3a] md:min-h-[54px] md:px-8"
          >
            {dict.catalog.seeDates}
          </Link>
        </div>
      </div>
    </article>
  );
}
