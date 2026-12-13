"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import type { Catalog, Lang, Winery } from "@/lib/catalog-types";
import { approxUsd, distanceKm, formatEuro, fromPriceCents, t } from "@/lib/catalog-types";
import { fill } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n-types";
import { WineryCard } from "./winery-card";
import { WineryMap } from "./winery-map";

export type Preset = { region?: string; grape?: string; place?: string };

const RADII = [10, 25, 50, 100];
const GUESTS = [1, 2, 3, 4, 5, 6, 8, 10, 12];
const TASTING_LANGS = ["en", "de", "it", "fr", "hr"] as const;

export function WineryBrowser({
  catalog,
  lang,
  dict,
  preset = {},
}: {
  catalog: Catalog;
  lang: Lang;
  dict: Dictionary;
  preset?: Preset;
}) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const f = dict.catalog.filters;
  const s = dict.catalog.sort;

  const region = preset.region ?? params.get("region") ?? "";
  const place = preset.place ?? params.get("place") ?? "";
  const grape = preset.grape ?? params.get("grape") ?? "";
  const radius = Number(params.get("radius")) || 50;
  const guests = Number(params.get("guests")) || 0;
  const food = params.get("food") === "1";
  const access = params.get("access") === "1";
  const short = params.get("short") === "1";
  const priv = params.get("private") === "1";
  const transfer = params.get("transfer") === "1";
  const tlang = params.get("tlang") ?? "";
  const sort = params.get("sort") ?? "recommended";

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const placeRow = catalog.popularPlaces.find((p) => p.slug === place);
  const regions = catalog.locations.filter(
    (l) => l.level === 1 && catalog.wineries.some((w) => w.locationSlugs.includes(l.slug)),
  );
  const grapes = catalog.grapes.filter((g) => catalog.wineries.some((w) => w.grapeSlugs.includes(g.slug)));
  const places = catalog.popularPlaces.filter((p) =>
    catalog.wineries.some((w) => w.popularPlaceSlugs.includes(p.slug)),
  );

  const results = useMemo(() => {
    const dist = (w: Winery) =>
      placeRow && w.approxLat !== null && w.approxLng !== null
        ? distanceKm(placeRow.lat, placeRow.lng, w.approxLat, w.approxLng)
        : null;
    const rows = catalog.wineries
      .map((w) => ({ w, d: dist(w) }))
      .filter(({ w, d }) => {
        if (region && !w.locationSlugs.includes(region)) return false;
        if (grape && !w.grapeSlugs.includes(grape)) return false;
        if (place && !w.popularPlaceSlugs.includes(place) && (d === null || d > radius)) return false;
        if (guests && !w.experiences.some((e) => e.minGuests <= guests && guests <= e.maxGuests)) return false;
        if (food && !w.experiences.some((e) => e.foodIncluded)) return false;
        if (access && !w.wheelchairAccess) return false;
        if (short && !w.experiences.some((e) => e.durationMinutes <= 120)) return false;
        if (priv && !w.experiences.some((e) => e.privateAvailable)) return false;
        if (transfer && !w.experiences.some((e) => e.transferAvailable)) return false;
        if (tlang && !w.experiences.some((e) => e.languages.includes(tlang))) return false;
        return true;
      });
    const price = (w: Winery) => fromPriceCents(w) ?? 0;
    rows.sort((a, b) => {
      if (sort === "priceLow") return price(a.w) - price(b.w);
      if (sort === "priceHigh") return price(b.w) - price(a.w);
      if (sort === "rating") return (b.w.ratingAvg ?? 0) - (a.w.ratingAvg ?? 0);
      // Recommended: ranking score from the database; near a chosen place, distance breaks ties.
      return b.w.rankScore - a.w.rankScore || (a.d ?? 0) - (b.d ?? 0) || a.w.name.localeCompare(b.w.name);
    });
    return rows;
  }, [catalog.wineries, region, grape, place, placeRow, radius, guests, food, access, short, priv, transfer, tlang, sort]);

  const pins = results
    .filter(({ w }) => w.approxLat !== null && w.approxLng !== null)
    .map(({ w }) => {
      const price = fromPriceCents(w);
      return {
        key: w.slug,
        lat: w.approxLat!,
        lng: w.approxLng!,
        label: w.name,
        sub: price !== null ? `${dict.catalog.card.from} ${formatEuro(price, lang)}${approxUsd(price, lang) ? ` (${approxUsd(price, lang)})` : ""}` : undefined,
        href: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/${lang}/wineries/${w.slug}`,
      };
    });

  const select = "mt-1 w-full rounded-xl border border-line bg-background px-3 py-2 text-base";
  const label = "block text-sm font-semibold";
  const anyFilter = [region, place, grape, guests, food, access, short, priv, transfer, tlang].some(Boolean) && !Object.keys(preset).length;

  return (
    <div className="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside aria-label={f.title} className="flex flex-col gap-4">
        {!preset.region && (
          <label className={label}>
            {f.region}
            <select className={select} value={region} onChange={(e) => set("region", e.target.value)}>
              <option value="">{f.anyRegion}</option>
              {regions.map((r) => (
                <option key={r.slug} value={r.slug}>{t(r.name, lang)}</option>
              ))}
            </select>
          </label>
        )}
        {!preset.place && (
          <label className={label}>
            {f.place}
            <select className={select} value={place} onChange={(e) => set("place", e.target.value)}>
              <option value="">{f.anyPlace}</option>
              {catalog.popularPlaces.map((p) => (
                <option key={p.slug} value={p.slug}>{t(p.name, lang)}</option>
              ))}
            </select>
          </label>
        )}
        {place && (
          <label className={label}>
            {f.radius}
            <select className={select} value={radius} onChange={(e) => set("radius", e.target.value)}>
              {RADII.map((r) => (
                <option key={r} value={r}>{r} km</option>
              ))}
            </select>
          </label>
        )}
        {!preset.grape && (
          <label className={label}>
            {f.grape}
            <select className={select} value={grape} onChange={(e) => set("grape", e.target.value)}>
              <option value="">{f.anyGrape}</option>
              {grapes.map((g) => (
                <option key={g.slug} value={g.slug}>{g.name}</option>
              ))}
            </select>
          </label>
        )}
        <label className={label}>
          {f.guests}
          <select className={select} value={guests || ""} onChange={(e) => set("guests", e.target.value)}>
            <option value="">–</option>
            {GUESTS.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </label>
        <label className={label}>
          {f.language}
          <select className={select} value={tlang} onChange={(e) => set("tlang", e.target.value)}>
            <option value="">{f.anyLanguage}</option>
            {TASTING_LANGS.map((l) => (
              <option key={l} value={l}>{dict.languageNames[l]}</option>
            ))}
          </select>
        </label>
        <fieldset className="flex flex-col gap-3 rounded-xl bg-panel p-3">
          <legend className="sr-only">{f.shortHint}</legend>
          <p className="text-sm font-semibold text-terracotta">{f.shortHint}</p>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-5 accent-wine" checked={short} onChange={(e) => set("short", e.target.checked ? "1" : "")} />
            {f.short}
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-5 accent-wine" checked={transfer} onChange={(e) => set("transfer", e.target.checked ? "1" : "")} />
            {f.transfer}
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-5 accent-wine" checked={priv} onChange={(e) => set("private", e.target.checked ? "1" : "")} />
            {f.private}
          </label>
        </fieldset>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-5 accent-wine" checked={food} onChange={(e) => set("food", e.target.checked ? "1" : "")} />
          {f.food}
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-5 accent-wine" checked={access} onChange={(e) => set("access", e.target.checked ? "1" : "")} />
          {f.wheelchair}
        </label>
        {anyFilter && (
          <button type="button" onClick={() => router.replace(pathname, { scroll: false })} className="self-start text-sm text-sea underline">
            {f.reset}
          </button>
        )}

        {!Object.keys(preset).length && (
          <nav className="mt-4 flex flex-col gap-4 border-t border-line pt-4 text-sm">
            <div>
              <h2 className="font-semibold">{dict.catalog.browseBy.regions}</h2>
              <ul className="mt-1 space-y-1">
                {regions.map((r) => (
                  <li key={r.slug}>
                    <Link className="text-wine hover:underline" href={`/${lang}/regions/${r.slug}`}>
                      {t(r.name, lang)}
                    </Link>{" "}
                    <span className="text-muted">({catalog.wineries.filter((w) => w.locationSlugs.includes(r.slug)).length})</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="font-semibold">{dict.catalog.browseBy.grapes}</h2>
              <ul className="mt-1 space-y-1">
                {grapes.map((g) => (
                  <li key={g.slug}>
                    <Link className="text-wine hover:underline" href={`/${lang}/grapes/${g.slug}`}>{g.name}</Link>{" "}
                    <span className="text-muted">({dict.catalog.colors[g.color]})</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="font-semibold">{dict.catalog.browseBy.places}</h2>
              <ul className="mt-1 space-y-1">
                {places.map((p) => (
                  <li key={p.slug}>
                    <Link className="text-wine hover:underline" href={`/${lang}/places/${p.slug}`}>{t(p.name, lang)}</Link>
                  </li>
                ))}
              </ul>
            </div>
          </nav>
        )}
      </aside>

      <section aria-live="polite">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <p className="text-muted">{fill(dict.catalog.count, { n: results.length })}</p>
          <label className="text-sm">
            <span className="mr-2 font-semibold">{s.label}</span>
            <select className="rounded-xl border border-line bg-background px-3 py-2" value={sort} onChange={(e) => set("sort", e.target.value === "recommended" ? "" : e.target.value)}>
              <option value="recommended">{s.recommended}</option>
              <option value="priceLow">{s.priceLow}</option>
              <option value="priceHigh">{s.priceHigh}</option>
              <option value="rating">{s.rating}</option>
            </select>
          </label>
        </div>
        <WineryMap
          pins={pins}
          center={placeRow ? [placeRow.lat, placeRow.lng] : undefined}
          zoom={placeRow ? 9 : 7}
          className="h-72"
        />
        {results.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-dashed border-line p-8 text-muted">{dict.catalog.empty}</p>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {results.map(({ w, d }) => (
              <WineryCard key={w.slug} winery={w} lang={lang} dict={dict} distanceKm={d} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
