import Link from "next/link";
import type { Experience, Lang, Winery } from "@/lib/catalog-types";
import { formatEuro, t } from "@/lib/catalog-types";
import { formatDuration } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n-types";

/** Photo for a tasting: tastings have no photos of their own yet, so rotate through the winery's. */
export const tastingPhoto = (e: Experience, w: Winery) =>
  w.photos.length ? w.photos[Math.max(0, w.experiences.indexOf(e)) % w.photos.length] : null;

/**
 * One tasting in a list: big photo, one tag, place, title, winery, length and the price per person.
 * The whole card is one link to the tasting on the winery page.
 */
export function TastingCard({
  experience: e,
  winery,
  lang,
  dict,
  small = false,
}: {
  experience: Experience;
  winery: Winery;
  lang: Lang;
  dict: Dictionary;
  small?: boolean;
}) {
  const u = dict.ui;
  const photo = tastingPhoto(e, winery);
  const tag = e.privateAvailable ? u.privateTasting : e.foodIncluded ? u.foodAndWine : u.wineTasting;
  return (
    <Link href={`/${lang}/wineries/${winery.slug}#tasting-${e.slug}`} className={`group block ${small ? "w-[220px] shrink-0 snap-start" : ""}`}>
      <div className={`relative overflow-hidden rounded-2xl bg-panel ${small ? "aspect-[4/3]" : "aspect-[4/3] sm:aspect-[3/2]"}`}>
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element -- Supabase public URLs; static export has no optimizer
          <img src={photo.url} alt={photo.alt} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        )}
        {!small && <span className="absolute top-3 left-3 rounded-full bg-white px-3 py-1 text-xs font-semibold">{tag}</span>}
      </div>
      {small ? (
        <>
          <b className="mt-2 block text-[15px] leading-snug font-semibold">{t(e.title, lang)}</b>
          <span className="text-sm text-muted">
            {winery.name} · {u.from} {formatEuro(e.priceCents, lang)}
          </span>
        </>
      ) : (
        <>
          <p className="mt-3 text-[13px] text-muted">
            {t(winery.locationName, lang)}
            {winery.ratingAvg !== null && winery.ratingCount > 0 && (
              <span className="float-right font-semibold text-foreground">★ {winery.ratingAvg.toFixed(1)} ({winery.ratingCount})</span>
            )}
          </p>
          <b className="mt-0.5 block text-[17px] leading-snug font-semibold group-hover:underline">{t(e.title, lang)}</b>
          <p className="mt-0.5 text-sm text-muted">
            {winery.name} · {formatDuration(e.durationMinutes, lang)}
            {e.foodIncluded && ` · ${u.foodIncluded}`}
          </p>
          <p className="mt-1.5 text-[15px]">
            {u.from} <b className="font-bold">{formatEuro(e.priceCents, lang)}</b> {u.perPerson}
          </p>
          <p className="mt-0.5 text-[13px] font-medium text-ok">{u.freeCancel}</p>
        </>
      )}
    </Link>
  );
}
