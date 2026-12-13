import Link from "next/link";
import type { Lang, Winery } from "@/lib/catalog-types";
import { formatEuro, fromPriceCents, t } from "@/lib/catalog-types";
import { fill, formatWait } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n-types";

const gradients = [
  "from-[#5a1230] to-[#b2476f]",
  "from-[#0b6b8a] to-[#5aa9c2]",
  "from-[#3d5a2a] to-[#8aa865]",
  "from-[#7a1d42] to-[#e77b8e]",
];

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
  const minDuration = Math.min(...winery.experiences.map((e) => e.durationMinutes));
  const food = winery.experiences.some((e) => e.foodIncluded);
  const cover = winery.photos[0];
  const gradient = gradients[winery.slug.length % gradients.length];

  return (
    <Link
      href={`/${lang}/wineries/${winery.slug}`}
      className="flex flex-col overflow-hidden rounded-2xl border border-line bg-panel transition hover:border-wine-light"
    >
      {cover ? (
        // eslint-disable-next-line @next/next/no-img-element -- Supabase public URLs; static export has no optimizer
        <img src={cover.url} alt={cover.alt} className="h-40 w-full object-cover" loading="lazy" />
      ) : (
        <div className={`flex h-40 items-end bg-gradient-to-br p-3 ${gradient}`}>
          <span className="font-display text-sm font-semibold text-white">{t(winery.locationName, lang)}</span>
        </div>
      )}
      <div className="flex flex-1 flex-col gap-1 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-xl font-semibold leading-tight">{winery.name}</h3>
          {winery.ratingAvg !== null && (
            <span className="shrink-0 text-sm font-semibold" aria-label={`${winery.ratingAvg} / 5`}>
              ★ {winery.ratingAvg.toFixed(1)}
            </span>
          )}
        </div>
        <p className="text-sm text-muted">
          {t(winery.locationName, lang)}
          {distanceKm != null && ` · ${fill(c.km, { n: Math.round(distanceKm) })}`}
        </p>
        <p className="text-sm text-muted">
          {fill(c.minutes, { n: minDuration })}
          {food && ` · ${c.food}`}
        </p>
        {winery.avgResponseMinutes !== null && (
          <p className="text-sm text-sea">{fill(c.responds, { t: formatWait(winery.avgResponseMinutes, lang) })}</p>
        )}
        {price !== null && (
          <p className="mt-auto pt-2">
            <span className="text-sm text-muted">{c.from} </span>
            <span className="font-semibold">{formatEuro(price, lang)}</span>
            <span className="text-sm text-muted"> {c.perPerson}</span>
          </p>
        )}
      </div>
    </Link>
  );
}
