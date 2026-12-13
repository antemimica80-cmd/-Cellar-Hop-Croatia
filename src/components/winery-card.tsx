import Link from "next/link";
import type { Lang, Winery } from "@/lib/catalog-types";
import { approxUsd, formatEuro, fromPriceCents, t } from "@/lib/catalog-types";
import { fill, formatDuration, formatWait } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n-types";
import { Landscape } from "./landscape";

export function WineryCard({
  winery,
  lang,
  dict,
  distanceKm,
}: {
  winery: Winery;
  lang: Lang;
  dict: Dictionary;
  distanceKm?: number | null;
}) {
  const c = dict.catalog.card;
  const price = fromPriceCents(winery);
  const usd = price !== null ? approxUsd(price, lang) : null;
  const durations = winery.experiences.map((e) => e.durationMinutes);
  const minDuration = Math.min(...durations);
  const maxDuration = Math.max(...durations);
  const food = winery.experiences.some((e) => e.foodIncluded);
  const privateTour = winery.experiences.some((e) => e.privateAvailable);
  const transfer = winery.experiences.some((e) => e.transferAvailable);
  const cover = winery.photos[0];

  return (
    <Link
      href={`/${lang}/wineries/${winery.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-background shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative h-44 overflow-hidden">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element -- Supabase public URLs; static export has no optimizer
          <img src={cover.url} alt={cover.alt} className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <Landscape variant={winery.slug.length} className="h-full w-full" withHouse={winery.slug.length % 2 === 0} />
        )}
        <span className="absolute left-3 top-3 rounded-full bg-background/95 px-3 py-1 text-xs font-semibold text-olive">
          ✓ {c.freeCancel}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-xl font-semibold leading-tight">{winery.name}</h3>
          {winery.ratingAvg !== null ? (
            <span className="shrink-0 text-sm font-semibold" aria-label={`${winery.ratingAvg} / 5`}>
              ★ {winery.ratingAvg.toFixed(1)} <span className="font-normal text-muted">({winery.ratingCount})</span>
            </span>
          ) : (
            <span className="shrink-0 rounded-full bg-panel px-2 py-0.5 text-xs font-semibold text-terracotta">{c.newListing}</span>
          )}
        </div>
        <p className="text-sm text-muted">
          {t(winery.locationName, lang)}
          {distanceKm != null && ` · ${fill(c.km, { n: Math.round(distanceKm) })}`}
        </p>
        <p className="text-sm">
          {minDuration === maxDuration
            ? formatDuration(minDuration, lang)
            : `${formatDuration(minDuration, lang)} – ${formatDuration(maxDuration, lang)}`}
          {food && ` · ${c.food}`}
        </p>
        {(privateTour || transfer) && (
          <p className="text-sm text-olive">{[privateTour && c.private, transfer && c.transfer].filter(Boolean).join(" · ")}</p>
        )}
        {winery.avgResponseMinutes !== null && (
          <p className="text-sm text-sea">{fill(c.responds, { t: formatWait(winery.avgResponseMinutes, lang) })}</p>
        )}
        {price !== null && (
          <p className="mt-auto pt-3">
            <span className="text-sm text-muted">{c.from} </span>
            <span className="text-lg font-semibold">{formatEuro(price, lang)}</span>
            {usd && <span className="text-sm text-muted"> ({usd})</span>}
            <span className="text-sm text-muted"> {c.perPerson}</span>
          </p>
        )}
      </div>
    </Link>
  );
}
