import Link from "next/link";
import type { Experience, Lang, Winery } from "@/lib/catalog-types";
import { approxUsd, formatEuro, t } from "@/lib/catalog-types";
import { fill, formatDuration } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n-types";
import { LineArt, type ArtKind } from "./line-art";

const ART: ArtKind[] = ["glass", "cellar", "bottle", "vines", "stone"];

/**
 * One tasting in the list: photo with badges on top, then title, winery and place,
 * duration, rating and the price per person. The whole card is one link.
 */
export function TastingCard({
  experience: e,
  winery,
  lang,
  dict,
  index,
  distanceKm,
}: {
  experience: Experience;
  winery: Winery;
  lang: Lang;
  dict: Dictionary;
  index: number;
  distanceKm?: number | null;
}) {
  const c = dict.catalog.card;
  const b = dict.catalog.badges;
  const usd = approxUsd(e.priceCents, lang);
  // Tastings have no photos of their own yet: rotate through the winery's photos.
  const photo = winery.photos.length ? winery.photos[winery.experiences.indexOf(e) % winery.photos.length] : null;
  const instant = e.bookingMode === "instant";

  return (
    <Link
      href={`/${lang}/wineries/${winery.slug}#tastings`}
      className="group flex flex-col border border-gold-line bg-cellar-2 transition-colors hover:border-gold"
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- Supabase public URLs; static export has no optimizer
          <img
            src={photo.url}
            alt={photo.alt}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-[1800ms] ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <LineArt kind={ART[index % ART.length]} className="h-full w-full" />
        )}
        <div className="absolute inset-x-3 top-3 flex flex-wrap gap-2 text-[10px] tracking-[0.18em] uppercase">
          {winery.rankScore > 0 && <span className="bg-vino-light px-2.5 py-1.5 text-ink">{b.recommended}</span>}
          <span className="bg-cellar/85 px-2.5 py-1.5 text-ink">{e.foodIncluded ? b.foodWine : b.tasting}</span>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="eyebrow text-[11px] text-gold">
          {t(winery.locationName, lang)}
          {distanceKm != null && ` · ${fill(c.km, { n: Math.round(distanceKm) })}`}
        </p>
        <h3 className="mt-2 font-display text-[28px] leading-[1.05] group-hover:text-gold-light">{t(e.title, lang)}</h3>
        <p className="mt-1.5 text-sm text-ink-muted">{winery.name}</p>
        <p className="mt-3 mb-5 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-ink-muted">
          <span>{formatDuration(e.durationMinutes, lang)}</span>
          <span aria-hidden="true">·</span>
          {winery.ratingAvg !== null ? (
            <span>
              <b className="font-normal text-gold-light">★ {winery.ratingAvg.toFixed(1)}</b> · {fill(dict.winery.reviews, { n: winery.ratingCount })}
            </span>
          ) : (
            <b className="font-normal text-gold-light">{c.newListing}</b>
          )}
          <span aria-hidden="true">·</span>
          <span>{c.freeCancel}</span>
        </p>
        <div className="mt-auto flex items-end justify-between gap-3 border-t border-gold-line pt-4">
          <p>
            <span className="text-[13px] text-ink-muted">{c.from} </span>
            <span className="font-display text-[30px] leading-none">{formatEuro(e.priceCents, lang)}</span>
            <span className="block text-[12px] text-ink-muted">
              {usd && `${usd} · `}
              {c.perPerson}
            </span>
          </p>
          <span className={`shrink-0 text-[10px] tracking-[0.18em] uppercase ${instant ? "text-gold-light" : "text-ink-muted"}`}>
            {instant ? b.instant : b.request}
          </span>
        </div>
      </div>
    </Link>
  );
}
