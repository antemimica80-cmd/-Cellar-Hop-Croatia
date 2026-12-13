import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { sampleCatalog } from "@/data/sample-catalog";
import type { Catalog, Experience, Grape, Localized, Location, PopularPlace, Winery } from "@/lib/catalog-types";

/* eslint-disable @typescript-eslint/no-explicit-any -- untyped Supabase rows until generated types exist */

const loc = (r: any, prefix: string): Localized | null =>
  r[`${prefix}_en`] ? { en: r[`${prefix}_en`], de: r[`${prefix}_de`], hr: r[`${prefix}_hr`] } : null;

const emptyCatalog: Catalog = { source: "supabase", wineries: [], locations: [], popularPlaces: [], grapes: [] };

/**
 * Public catalog: approved wineries with active experiences.
 * Reads Supabase with the publishable key (RLS limits it to public rows);
 * without Supabase configured it returns the sample catalog for previews.
 */
export const getCatalog = cache(async (): Promise<Catalog> => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return sampleCatalog;

  const db = createClient(url, key, { auth: { persistSession: false } });
  const [locRes, placeRes, grapeRes, wineryRes] = await Promise.all([
    db.from("locations").select("id, parent_id, slug, level, name_en, name_de, name_hr, lat, lng, map_zoom"),
    db.from("popular_places").select("slug, name_en, name_de, name_hr, lat, lng, map_zoom"),
    db.from("grape_varieties").select("id, slug, name, color"),
    db
      .from("wineries")
      .select(
        `slug, name, location_id, approx_lat, approx_lng, story_en, story_de, story_hr, getting_there_en, getting_there_de, getting_there_hr, founded_year,
         wheelchair_access, free_parking, wine_shop, avg_response_minutes, rating_avg, rating_count, rank_score,
         winery_popular_places ( popular_places ( slug ) ),
         photos ( storage_path, is_cover, sort_order ),
         wines ( id, name, vintage, color, wine_grapes ( grape_variety_id ) ),
         blocked_dates ( experience_id, day ),
         experiences ( id, slug, min_notice_hours, title_en, title_de, title_hr, description_en, description_de, duration_minutes,
           price_cents, min_guests, max_guests, food_included, languages, booking_mode, instant_after_days, is_active,
           includes_en, includes_de, includes_hr, private_available, transfer_available,
           transfer_note_en, transfer_note_de, transfer_note_hr,
           experience_wines ( wine_id ),
           availability_rules ( weekday, start_time, end_time, slot_every_minutes, capacity, valid_from, valid_to ),
           slots ( starts_at, booked ) )`,
      )
      .eq("status", "approved")
      .gte("experiences.slots.starts_at", new Date().toISOString())
      .gte("blocked_dates.day", new Date().toISOString().slice(0, 10)),
  ]);
  const failed = [locRes, placeRes, grapeRes, wineryRes].find((res) => res.error);
  if (failed?.error) {
    // An unreachable or not yet migrated database must not break the build or the whole site:
    // log it and show an empty catalog. Pages revalidate every 5 minutes and recover on their own.
    console.error(`Catalog query failed: ${failed.error.message}`);
    return emptyCatalog;
  }

  const locRows = locRes.data as any[];
  const byId = new Map(locRows.map((r) => [r.id, r]));
  const locations: Location[] = locRows.map((r) => ({
    slug: r.slug,
    parentSlug: r.parent_id ? byId.get(r.parent_id)?.slug ?? null : null,
    level: r.level,
    name: loc(r, "name")!,
    lat: r.lat,
    lng: r.lng,
    zoom: r.map_zoom,
  }));
  const chain = (id: number | null): any[] => {
    const out: any[] = [];
    for (let r = id ? byId.get(id) : null; r; r = r.parent_id ? byId.get(r.parent_id) : null) out.unshift(r);
    return out;
  };

  const popularPlaces: PopularPlace[] = (placeRes.data as any[]).map((r) => ({
    slug: r.slug, name: loc(r, "name")!, lat: r.lat, lng: r.lng, zoom: r.map_zoom,
  }));
  const grapeRows = grapeRes.data as any[];
  const grapeSlug = new Map(grapeRows.map((g) => [g.id, g.slug]));
  const grapes: Grape[] = grapeRows.map((g) => ({ slug: g.slug, name: g.name, color: g.color }));
  // Uploaded photos live in Storage; a path starting with "/" is a file shipped with the site (public/).
  const photoUrl = (path: string) =>
    path.startsWith("/")
      ? `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`
      : `${url}/storage/v1/object/public/winery-photos/${path}`;

  const wineries: Winery[] = (wineryRes.data as any[])
    .map((w): Winery => {
      const wines = new Map(
        (w.wines ?? []).map((wine: any) => [
          wine.id,
          {
            name: wine.name,
            vintage: wine.vintage,
            color: wine.color,
            grapeSlugs: (wine.wine_grapes ?? []).map((g: any) => grapeSlug.get(g.grape_variety_id)).filter(Boolean),
          },
        ]),
      );
      const experiences: Experience[] = (w.experiences ?? [])
        .filter((e: any) => e.is_active)
        .map((e: any) => ({
          slug: e.slug,
          title: loc(e, "title")!,
          description: loc(e, "description"),
          durationMinutes: e.duration_minutes,
          priceCents: e.price_cents,
          minGuests: e.min_guests,
          maxGuests: e.max_guests,
          foodIncluded: e.food_included,
          languages: e.languages,
          bookingMode: e.booking_mode,
          instantAfterDays: e.instant_after_days,
          wines: (e.experience_wines ?? []).map((x: any) => wines.get(x.wine_id)).filter(Boolean),
          includes: loc(e, "includes"),
          privateAvailable: e.private_available,
          transferAvailable: e.transfer_available,
          transferNote: loc(e, "transfer_note"),
          schedule: {
            rules: (e.availability_rules ?? []).map((r: any) => ({
              weekday: r.weekday,
              start: String(r.start_time).slice(0, 5),
              end: String(r.end_time).slice(0, 5),
              every: r.slot_every_minutes,
              capacity: r.capacity,
              validFrom: r.valid_from,
              validTo: r.valid_to,
            })),
            blockedDays: (w.blocked_dates ?? [])
              .filter((b: any) => b.experience_id === null || b.experience_id === e.id)
              .map((b: any) => b.day),
            booked: Object.fromEntries(
              (e.slots ?? []).filter((x: any) => x.booked > 0).map((x: any) => [new Date(x.starts_at).toISOString(), x.booked]),
            ),
            minNoticeHours: e.min_notice_hours,
          },
        }));
      const locs = chain(w.location_id);
      const allWines = [...wines.values()] as { grapeSlugs: string[] }[];
      return {
        slug: w.slug,
        name: w.name,
        isSample: false,
        regionSlug: locs[0]?.slug ?? null,
        locationSlugs: locs.map((r) => r.slug),
        locationName: locs.length ? loc(locs.at(-1), "name") : null,
        approxLat: w.approx_lat,
        approxLng: w.approx_lng,
        story: loc(w, "story"),
        gettingThere: loc(w, "getting_there"),
        foundedYear: w.founded_year,
        wheelchairAccess: w.wheelchair_access,
        freeParking: w.free_parking,
        wineShop: w.wine_shop,
        avgResponseMinutes: w.avg_response_minutes,
        ratingAvg: w.rating_avg === null ? null : Number(w.rating_avg),
        ratingCount: w.rating_count,
        rankScore: Number(w.rank_score),
        popularPlaceSlugs: (w.winery_popular_places ?? []).map((p: any) => p.popular_places?.slug).filter(Boolean),
        grapeSlugs: [...new Set(allWines.flatMap((x) => x.grapeSlugs))],
        photos: [...(w.photos ?? [])]
          .sort((a: any, b: any) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order)
          .map((p: any) => ({ url: photoUrl(p.storage_path), alt: w.name, isCover: p.is_cover })),
        experiences,
      };
    })
    .filter((w) => w.experiences.length > 0);

  return { source: "supabase", wineries, locations, popularPlaces, grapes };
});
