"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { Catalog, Lang, Winery } from "@/lib/catalog-types";
import { approxUsd, distanceKm, formatEuro, fromPriceCents, t } from "@/lib/catalog-types";
import { fill } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n-types";
import { WineryRow } from "./winery-row";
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

  const [panel, setPanel] = useState(false);
  const [showMap, setShowMap] = useState(false);
  useEffect(() => {
    if (!panel) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPanel(false);
    addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [panel]);

  const select =
    "mt-2 w-full appearance-none border-b border-gold-line bg-transparent py-2 font-display text-[22px] text-ink outline-none [color-scheme:dark] focus-visible:border-gold";
  const label = "block eyebrow text-[11px] text-gold";
  const check = "flex min-h-11 items-center gap-3 text-[15px]";
  const box = "size-5 accent-[#6e2331]";
  const anyFilter = [region, place, grape, guests, food, access, short, priv, transfer, tlang].some(Boolean) && !Object.keys(preset).length;
  // Region has its own tabs, so the Refine badge counts the rest.
  const panelCount = [!preset.place && place, !preset.grape && grape, guests, food, access, short, priv, transfer, tlang].filter(Boolean).length;
  const tab = (on: boolean) =>
    `-mb-px shrink-0 border-b py-4 text-[13px] tracking-[0.18em] uppercase transition-colors ${on ? "border-gold text-ink" : "border-transparent text-ink-muted hover:text-ink"}`;

  return (
    <div>
      {/* One bar: region tabs (when the page is not already a region) and the Refine button. */}
      <div className="sticky top-[66px] z-20 -mx-6 flex items-center gap-6 border-b border-gold-line bg-cellar/95 px-6 backdrop-blur sm:top-[76px] sm:-mx-7 sm:px-7">
        <nav className="flex min-w-0 flex-1 gap-6 overflow-x-auto [scrollbar-width:none] md:gap-8" aria-label={f.region}>
          {!preset.region ? (
            <>
              <button type="button" className={tab(!region)} onClick={() => set("region", "")}>{dict.catalog.all}</button>
              {regions.map((r) => (
                <button key={r.slug} type="button" className={tab(region === r.slug)} onClick={() => set("region", r.slug)}>
                  {t(r.name, lang)}
                </button>
              ))}
            </>
          ) : (
            <span className="py-4 text-[13px] tracking-[0.18em] text-ink-muted uppercase">{fill(dict.catalog.count, { n: results.length })}</span>
          )}
        </nav>
        <button
          type="button"
          onClick={() => setPanel(true)}
          aria-haspopup="dialog"
          className="flex h-11 shrink-0 items-center gap-2 border border-gold px-4 text-xs tracking-[0.2em] text-gold-light uppercase shadow-[-28px_0_18px_4px_var(--color-cellar)] hover:bg-gold/10"
        >
          {f.refine}
          {panelCount > 0 && <span>· {panelCount}</span>}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4 text-sm text-ink-muted">
        <p>{fill(dict.catalog.count, { n: results.length })}</p>
        <div className="flex items-center gap-5">
          <button type="button" onClick={() => setShowMap((v) => !v)} className="min-h-11 underline decoration-gold-line underline-offset-4 hover:text-ink">
            {showMap ? dict.catalog.hideMap : dict.catalog.showMap}
          </button>
          <label className="flex items-center gap-2">
            <span>{s.label}:</span>
            <select
              className="min-h-11 appearance-none bg-transparent text-ink outline-none [color-scheme:dark]"
              value={sort}
              onChange={(e) => set("sort", e.target.value === "recommended" ? "" : e.target.value)}
            >
              <option value="recommended">{s.recommended}</option>
              <option value="priceLow">{s.priceLow}</option>
              <option value="priceHigh">{s.priceHigh}</option>
              <option value="rating">{s.rating}</option>
            </select>
            <span aria-hidden="true">▾</span>
          </label>
        </div>
      </div>

      {showMap && (
        <WineryMap pins={pins} center={placeRow ? [placeRow.lat, placeRow.lng] : undefined} zoom={placeRow ? 9 : 7} className="mb-4 h-80" />
      )}

      <section aria-live="polite" className="border-t border-gold-line">
        {results.length === 0 ? (
          <div className="py-16 text-center">
            <p className="mx-auto max-w-md font-display text-[26px] leading-snug">{dict.catalog.empty}</p>
            {anyFilter && (
              <button type="button" onClick={() => router.replace(pathname, { scroll: false })} className="mt-6 border-b border-gold pb-1 text-xs tracking-[0.22em] text-gold-light uppercase">
                {f.reset}
              </button>
            )}
          </div>
        ) : (
          results.map(({ w, d }, i) => <WineryRow key={w.slug} winery={w} lang={lang} dict={dict} distanceKm={d} index={i} />)
        )}
      </section>

      {!Object.keys(preset).length && (
        <nav aria-label={dict.catalog.browse} className="grid gap-10 py-16 text-sm md:grid-cols-3">
          {[
            { title: dict.catalog.browseBy.regions, items: regions.map((r) => ({ href: `/${lang}/regions/${r.slug}`, name: t(r.name, lang) })) },
            { title: dict.catalog.browseBy.grapes, items: grapes.map((g) => ({ href: `/${lang}/grapes/${g.slug}`, name: g.name })) },
            { title: dict.catalog.browseBy.places, items: places.map((p) => ({ href: `/${lang}/places/${p.slug}`, name: t(p.name, lang) })) },
          ].map((col) => (
            <div key={col.title}>
              <h2 className="eyebrow border-b border-gold-line pb-3 text-gold">{col.title}</h2>
              <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                {col.items.map((it) => (
                  <li key={it.href}>
                    <Link href={it.href} className="font-display text-[20px] hover:text-gold-light">{it.name}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      )}

      {/* Refine panel: slides in from the right, full height; a bottom sheet feel on phones. */}
      <div
        className={`fixed inset-0 z-[1200] flex justify-end bg-black/60 transition-opacity duration-300 ${panel ? "opacity-100" : "pointer-events-none opacity-0"}`}
        onClick={(e) => e.target === e.currentTarget && setPanel(false)}
        aria-hidden={!panel}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={f.title}
          className={`flex h-full w-full max-w-[460px] flex-col bg-cellar-2 text-ink transition-transform duration-500 ${panel ? "translate-x-0" : "translate-x-8"}`}
        >
          <div className="flex items-center justify-between border-b border-gold-line px-6 py-4">
            <h2 className="font-display text-[34px] italic">{f.refine}</h2>
            <button type="button" onClick={() => setPanel(false)} className="flex size-11 items-center justify-center border border-gold-line" aria-label={f.close}>
              <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" aria-hidden="true"><path d="M1 1l14 14M15 1L1 15" /></svg>
            </button>
          </div>
          <div className="flex-1 space-y-7 overflow-y-auto px-6 py-6">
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
            <fieldset>
              <legend className="font-display text-[20px] text-gold-light italic">{f.shortHint}</legend>
              <label className={check}>
                <input type="checkbox" className={box} checked={short} onChange={(e) => set("short", e.target.checked ? "1" : "")} />
                {f.short}
              </label>
              <label className={check}>
                <input type="checkbox" className={box} checked={transfer} onChange={(e) => set("transfer", e.target.checked ? "1" : "")} />
                {f.transfer}
              </label>
              <label className={check}>
                <input type="checkbox" className={box} checked={priv} onChange={(e) => set("private", e.target.checked ? "1" : "")} />
                {f.private}
              </label>
            </fieldset>
            <div>
              <label className={check}>
                <input type="checkbox" className={box} checked={food} onChange={(e) => set("food", e.target.checked ? "1" : "")} />
                {f.food}
              </label>
              <label className={check}>
                <input type="checkbox" className={box} checked={access} onChange={(e) => set("access", e.target.checked ? "1" : "")} />
                {f.wheelchair}
              </label>
            </div>
          </div>
          <div className="flex items-center gap-4 border-t border-gold-line px-6 py-4">
            {anyFilter && (
              <button type="button" onClick={() => router.replace(pathname, { scroll: false })} className="min-h-11 text-sm text-ink-muted underline underline-offset-4">
                {f.reset}
              </button>
            )}
            <button type="button" onClick={() => setPanel(false)} className="ml-auto min-h-[54px] flex-1 border border-gold bg-vino-light px-6 text-xs tracking-[0.24em] uppercase">
              {f.show} · {results.length}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
