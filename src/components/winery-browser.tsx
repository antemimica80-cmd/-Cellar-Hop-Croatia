"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import type { Catalog, Experience, Lang, Winery } from "@/lib/catalog-types";
import { distanceKm, formatEuro } from "@/lib/catalog-types";
import { fill } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n-types";
import { SearchPill, type SearchOption } from "./search-pill";
import { TastingCard } from "./tasting-card";

// Price bands per person, in euro cents.
const PRICES = { u50: [0, 5000], u100: [0, 10000], o100: [10000, Infinity] } as const;
type PriceBand = keyof typeof PRICES;
const NEAR_KM = 50;

const isoWeekday = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay() || 7;
};

/**
 * Can the guest come on that day? Tastings without fixed hours always can: the guest
 * proposes a time and the winery confirms. Otherwise the day needs opening hours.
 */
const openOn = (e: Experience, date: string) => {
  if (e.schedule.blockedDays.includes(date)) return false;
  if (e.schedule.rules.length === 0) return true;
  return e.schedule.rules.some(
    (r) => r.weekday === isoWeekday(date) && (!r.validFrom || date >= r.validFrom) && (!r.validTo || date <= r.validTo),
  );
};

/** Search results: a sticky search bar, four simple filters and one list of tasting cards. */
export function WineryBrowser({
  catalog,
  lang,
  dict,
  places,
  regions,
}: {
  catalog: Catalog;
  lang: Lang;
  dict: Dictionary;
  places: SearchOption[];
  regions: SearchOption[];
}) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const u = dict.ui;

  const region = params.get("region") ?? "";
  const place = params.get("place") ?? "";
  const guests = Number(params.get("guests")) || 0;
  const food = params.get("food") === "1";
  const priv = params.get("private") === "1";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(params.get("date") ?? "") ? params.get("date")! : "";
  const priceKey = params.get("price") ?? "";
  const band = priceKey in PRICES ? PRICES[priceKey as PriceBand] : null;
  const filtersOn = Boolean(date || band || food || priv);

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const clear = () => {
    const next = new URLSearchParams(params.toString());
    ["date", "price", "food", "private"].forEach((k) => next.delete(k));
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const placeRow = catalog.popularPlaces.find((p) => p.slug === place);

  const tastings = useMemo(() => {
    const near = (w: Winery) => {
      if (!place) return true;
      if (w.popularPlaceSlugs.includes(place)) return true;
      return Boolean(
        placeRow && w.approxLat !== null && w.approxLng !== null && distanceKm(placeRow.lat, placeRow.lng, w.approxLat, w.approxLng) <= NEAR_KM,
      );
    };
    const fits = (e: Experience) =>
      (!guests || (e.minGuests <= guests && guests <= e.maxGuests)) &&
      (!food || e.foodIncluded) &&
      (!priv || e.privateAvailable) &&
      (!band || (e.priceCents >= band[0] && e.priceCents <= band[1])) &&
      (!date || openOn(e, date));
    return catalog.wineries
      .filter((w) => (!region || w.locationSlugs.includes(region)) && near(w))
      .flatMap((w) => w.experiences.filter(fits).map((e) => ({ w, e })))
      .sort((a, b) => b.w.rankScore - a.w.rankScore || a.e.priceCents - b.e.priceCents || a.w.name.localeCompare(b.w.name));
  }, [catalog.wineries, region, place, placeRow, guests, food, priv, band, date]);

  const where = place ? `place:${place}` : region ? `region:${region}` : "";
  const chip = (on: boolean) =>
    `h-10 shrink-0 rounded-full border px-4 text-sm font-medium ${on ? "border-foreground bg-foreground text-white" : "border-line bg-white"}`;

  return (
    <>
      <div className="sticky top-0 z-30 -mx-5 border-b border-line bg-white/95 px-5 py-3 backdrop-blur sm:mx-0 sm:px-0">
        <div className="max-w-xl">
          <SearchPill lang={lang} dict={dict} places={places} regions={regions} initial={{ where, date, guests: guests || 2 }} compact />
        </div>
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
          <label className={`${chip(Boolean(date))} relative flex items-center`}>
            <span>{date ? new Intl.DateTimeFormat(lang === "en" ? "en-US" : lang, { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`)) : u.date}</span>
            <input
              type="date"
              aria-label={u.date}
              value={date}
              onChange={(e) => set("date", e.target.value)}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
          </label>
          <label className={`${chip(Boolean(band))} relative flex items-center`}>
            <span>
              {priceKey === "u50"
                ? fill(u.priceUpTo, { p: formatEuro(5000, lang) })
                : priceKey === "u100"
                  ? fill(u.priceUpTo, { p: formatEuro(10000, lang) })
                  : priceKey === "o100"
                    ? fill(u.priceFrom, { p: formatEuro(10000, lang) })
                    : u.price}
            </span>
            <select aria-label={u.price} value={band ? priceKey : ""} onChange={(e) => set("price", e.target.value)} className="absolute inset-0 cursor-pointer opacity-0">
              <option value="">{u.anyPrice}</option>
              <option value="u50">{fill(u.priceUpTo, { p: formatEuro(5000, lang) })}</option>
              <option value="u100">{fill(u.priceUpTo, { p: formatEuro(10000, lang) })}</option>
              <option value="o100">{fill(u.priceFrom, { p: formatEuro(10000, lang) })}</option>
            </select>
          </label>
          <button type="button" className={chip(food)} aria-pressed={food} onClick={() => set("food", food ? "" : "1")}>
            {u.withFood}
          </button>
          <button type="button" className={chip(priv)} aria-pressed={priv} onClick={() => set("private", priv ? "" : "1")}>
            {u.private}
          </button>
          {filtersOn && (
            <button type="button" onClick={clear} className="h-10 shrink-0 px-2 text-sm font-semibold underline">
              {u.clear}
            </button>
          )}
        </div>
      </div>

      <p className="mt-4 mb-4 text-sm text-muted">{fill(tastings.length === 1 ? u.tastingsOne : u.tastingsN, { n: tastings.length })}</p>

      {tastings.length === 0 ? (
        <div className="rounded-2xl bg-panel p-6 text-center">
          <p>{u.empty}</p>
          <button type="button" onClick={() => router.replace(pathname)} className="mt-4 h-11 rounded-xl bg-wine px-5 font-semibold text-white">
            {u.showAll}
          </button>
        </div>
      ) : (
        <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {tastings.map(({ w, e }) => (
            <TastingCard key={`${w.slug}/${e.slug}`} experience={e} winery={w} lang={lang} dict={dict} />
          ))}
        </div>
      )}
    </>
  );
}
