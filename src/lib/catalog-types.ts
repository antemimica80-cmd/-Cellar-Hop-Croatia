// Plain data shapes shared by server pages and client components.
// They mirror the Supabase tables in supabase/migrations, flattened for the UI.

export type Lang = "en" | "de" | "hr";
export type Localized = { en: string; de?: string | null; hr?: string | null };
export type WineColor = "white" | "rose" | "red" | "orange" | "sparkling" | "dessert";
export type BookingMode = "instant" | "request" | "hybrid";

export type Location = {
  slug: string;
  parentSlug: string | null;
  level: 1 | 2 | 3;
  name: Localized;
  lat: number | null;
  lng: number | null;
  zoom: number | null;
};

export type PopularPlace = { slug: string; name: Localized; lat: number; lng: number; zoom: number };

export type Grape = { slug: string; name: string; color: WineColor };

export type Wine = { name: string; vintage: number | null; color: WineColor | null; grapeSlugs: string[] };

export type Photo = { url: string; alt: string; isCover: boolean };

export type Experience = {
  slug: string;
  title: Localized;
  description: Localized | null;
  durationMinutes: number;
  priceCents: number;
  minGuests: number;
  maxGuests: number;
  foodIncluded: boolean;
  languages: string[];
  bookingMode: BookingMode;
  instantAfterDays: number;
  wines: Wine[];
};

export type Winery = {
  slug: string;
  name: string;
  isSample: boolean;
  regionSlug: string | null; // top-level location
  locationSlugs: string[]; // the winery's location and all its parents
  locationName: Localized | null; // most specific location
  approxLat: number | null;
  approxLng: number | null;
  story: Localized | null;
  foundedYear: number | null;
  wheelchairAccess: boolean;
  freeParking: boolean;
  wineShop: boolean;
  avgResponseMinutes: number | null;
  ratingAvg: number | null;
  ratingCount: number;
  rankScore: number;
  popularPlaceSlugs: string[];
  grapeSlugs: string[];
  photos: Photo[];
  experiences: Experience[];
};

export type Catalog = {
  source: "supabase" | "sample";
  wineries: Winery[];
  locations: Location[];
  popularPlaces: PopularPlace[];
  grapes: Grape[];
};

export const t = (value: Localized | null | undefined, lang: Lang): string =>
  value ? (value[lang] ?? value.en) || value.en : "";

export const fromPriceCents = (w: Winery): number | null =>
  w.experiences.length ? Math.min(...w.experiences.map((e) => e.priceCents)) : null;

export const formatEuro = (cents: number, lang: Lang): string =>
  new Intl.NumberFormat(lang === "en" ? "en-IE" : lang, {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100);

/** Great-circle distance in km. */
export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const rad = Math.PI / 180;
  const dLat = (bLat - aLat) * rad;
  const dLng = (bLng - aLng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
