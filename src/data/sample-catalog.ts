import type { Catalog, Experience, Location, PopularPlace, Grape, Winery } from "@/lib/catalog-types";

// Preview data, used only when Supabase is not configured (local preview, GitHub Pages).
// Locations, popular places and grapes mirror supabase/seed.sql; keep them in sync.
// Wineries marked "Demo" are fictional. Vicelić offers follow its public listings;
// durations are placeholders until the winery confirms them.

const L = (en: string, de: string, hr: string) => ({ en, de, hr });

const locations: Location[] = [
  { slug: "istra", parentSlug: null, level: 1, name: L("Istria", "Istrien", "Istra"), lat: 45.22, lng: 13.9, zoom: 9 },
  { slug: "kvarner", parentSlug: null, level: 1, name: L("Kvarner", "Kvarner", "Kvarner"), lat: 45.05, lng: 14.6, zoom: 9 },
  { slug: "sjeverna-dalmacija", parentSlug: null, level: 1, name: L("Northern Dalmatia", "Norddalmatien", "Sjeverna Dalmacija"), lat: 43.95, lng: 15.75, zoom: 9 },
  { slug: "srednja-dalmacija", parentSlug: null, level: 1, name: L("Central Dalmatia", "Mitteldalmatien", "Srednja Dalmacija"), lat: 43.35, lng: 16.6, zoom: 9 },
  { slug: "juzna-dalmacija", parentSlug: null, level: 1, name: L("Southern Dalmatia", "Süddalmatien", "Južna Dalmacija"), lat: 42.85, lng: 17.5, zoom: 9 },
  { slug: "plesivica-zagorje", parentSlug: null, level: 1, name: L("Plešivica and Zagorje", "Plešivica und Zagorje", "Plešivica i Zagorje"), lat: 45.85, lng: 15.9, zoom: 9 },
  { slug: "slavonija-podunavlje", parentSlug: null, level: 1, name: L("Slavonia and the Danube", "Slawonien und Donauraum", "Slavonija i Podunavlje"), lat: 45.35, lng: 18.3, zoom: 8 },
  { slug: "peljesac", parentSlug: "juzna-dalmacija", level: 2, name: L("Pelješac Peninsula", "Halbinsel Pelješac", "Pelješac"), lat: 42.96, lng: 17.35, zoom: 10 },
  { slug: "potomje", parentSlug: "peljesac", level: 3, name: L("Potomje", "Potomje", "Potomje"), lat: 42.93, lng: 17.33, zoom: 13 },
];

const popularPlaces: PopularPlace[] = [
  { slug: "dubrovnik", name: L("Dubrovnik", "Dubrovnik", "Dubrovnik"), lat: 42.65, lng: 18.09, zoom: 10 },
  { slug: "split", name: L("Split", "Split", "Split"), lat: 43.51, lng: 16.44, zoom: 10 },
  { slug: "hvar", name: L("Hvar", "Hvar", "Hvar"), lat: 43.17, lng: 16.44, zoom: 10 },
  { slug: "korcula", name: L("Korčula", "Korčula", "Korčula"), lat: 42.96, lng: 17.14, zoom: 10 },
  { slug: "makarska", name: L("Makarska", "Makarska", "Makarska"), lat: 43.3, lng: 17.02, zoom: 10 },
  { slug: "rovinj", name: L("Rovinj", "Rovinj", "Rovinj"), lat: 45.08, lng: 13.64, zoom: 10 },
  { slug: "porec", name: L("Poreč", "Poreč", "Poreč"), lat: 45.23, lng: 13.6, zoom: 10 },
  { slug: "zadar", name: L("Zadar", "Zadar", "Zadar"), lat: 44.12, lng: 15.23, zoom: 10 },
  { slug: "sibenik", name: L("Šibenik", "Šibenik", "Šibenik"), lat: 43.73, lng: 15.9, zoom: 10 },
  { slug: "zagreb", name: L("Zagreb", "Zagreb", "Zagreb"), lat: 45.81, lng: 15.98, zoom: 10 },
];

const grapes: Grape[] = [
  { slug: "plavac-mali", name: "Plavac mali", color: "red" },
  { slug: "teran", name: "Teran", color: "red" },
  { slug: "babic", name: "Babić", color: "red" },
  { slug: "crljenak-kastelanski", name: "Crljenak kaštelanski", color: "red" },
  { slug: "merlot", name: "Merlot", color: "red" },
  { slug: "cabernet-sauvignon", name: "Cabernet Sauvignon", color: "red" },
  { slug: "frankovka", name: "Frankovka", color: "red" },
  { slug: "malvazija-istarska", name: "Malvazija istarska", color: "white" },
  { slug: "posip", name: "Pošip", color: "white" },
  { slug: "grk", name: "Grk", color: "white" },
  { slug: "debit", name: "Debit", color: "white" },
  { slug: "zlahtina", name: "Žlahtina", color: "white" },
  { slug: "grasevina", name: "Graševina", color: "white" },
  { slug: "kujundzusa", name: "Kujundžuša", color: "white" },
  { slug: "chardonnay", name: "Chardonnay", color: "white" },
  { slug: "traminac", name: "Traminac", color: "white" },
  { slug: "muskat-momjanski", name: "Muškat momjanski", color: "white" },
];

const exp = (e: Partial<Experience> & Pick<Experience, "slug" | "title" | "priceCents" | "durationMinutes">): Experience => ({
  description: null,
  minGuests: 2,
  maxGuests: 10,
  foodIncluded: false,
  languages: ["en", "hr"],
  bookingMode: "request",
  instantAfterDays: 2,
  wines: [],
  ...e,
});

const base = {
  isSample: true,
  foundedYear: null,
  wheelchairAccess: false,
  freeParking: true,
  wineShop: true,
  avgResponseMinutes: null,
  ratingAvg: null,
  ratingCount: 0,
  rankScore: 0,
  photos: [],
} satisfies Partial<Winery>;

const wineries: Winery[] = [
  {
    ...base,
    slug: "vicelic",
    rankScore: 1, // pilot winery first in the preview
    name: "Vinarija Vicelić",
    regionSlug: "juzna-dalmacija",
    locationSlugs: ["juzna-dalmacija", "peljesac", "potomje"],
    locationName: L("Potomje, Pelješac", "Potomje, Pelješac", "Potomje, Pelješac"),
    approxLat: 42.93,
    approxLng: 17.33,
    story: L(
      "A family winery in Potomje on the Pelješac peninsula, working the steep Dingač slopes above the sea where Plavac mali ripens in full sun.",
      "Ein Familienweingut in Potomje auf der Halbinsel Pelješac. Es bewirtschaftet die steilen Dingač-Hänge über dem Meer, wo der Plavac mali in voller Sonne reift.",
      "Obiteljska vinarija u Potomju na Pelješcu, s vinogradima na strmim padinama Dingača iznad mora, gdje Plavac mali dozrijeva na punom suncu.",
    ),
    popularPlaceSlugs: ["korcula", "dubrovnik", "makarska"],
    grapeSlugs: ["plavac-mali"],
    experiences: [
      exp({
        slug: "grand-vineyard-dingac-tasting",
        title: L("Grand Vineyard Dingač Tasting", "Grand Vineyard Dingač Weinprobe", "Degustacija Grand Vineyard Dingač"),
        priceCents: 8000,
        durationMinutes: 90,
        bookingMode: "request",
        wines: [{ name: "Dingač", vintage: null, color: "red", grapeSlugs: ["plavac-mali"] }],
      }),
      exp({
        slug: "dingac-wine-and-lunch",
        title: L("Dingač Wine & Lunch", "Dingač Wein & Mittagessen", "Dingač vino i ručak"),
        priceCents: 15000,
        durationMinutes: 180,
        foodIncluded: true,
        bookingMode: "request",
        wines: [{ name: "Dingač", vintage: null, color: "red", grapeSlugs: ["plavac-mali"] }],
      }),
    ],
  },
  {
    ...base,
    slug: "demo-kamenjak-estate",
    name: "Demo: Kamenjak Estate",
    regionSlug: "istra",
    locationSlugs: ["istra"],
    locationName: L("Inland Istria", "Inneristrien", "Unutrašnja Istra"),
    approxLat: 45.2,
    approxLng: 13.85,
    story: L(
      "Fictional sample winery for the preview: Malvazija and Teran from red Istrian soil.",
      "Fiktives Beispielweingut für die Vorschau: Malvazija und Teran von roter istrischer Erde.",
      "Izmišljena probna vinarija: Malvazija i Teran s istarske crvenice.",
    ),
    wheelchairAccess: true,
    popularPlaceSlugs: ["rovinj", "porec"],
    grapeSlugs: ["malvazija-istarska", "teran"],
    experiences: [
      exp({
        slug: "classic-tasting",
        title: L("Classic tasting, 5 wines", "Klassische Weinprobe, 5 Weine", "Klasična degustacija, 5 vina"),
        priceCents: 3500,
        durationMinutes: 75,
        bookingMode: "instant",
        languages: ["en", "de", "hr", "it"],
        wines: [
          { name: "Malvazija", vintage: 2025, color: "white", grapeSlugs: ["malvazija-istarska"] },
          { name: "Teran", vintage: 2023, color: "red", grapeSlugs: ["teran"] },
        ],
      }),
      exp({
        slug: "tasting-with-istrian-platter",
        title: L("Tasting with Istrian platter", "Weinprobe mit istrischer Platte", "Degustacija uz istarsku platu"),
        priceCents: 5500,
        durationMinutes: 120,
        foodIncluded: true,
        bookingMode: "instant",
        languages: ["en", "de", "hr", "it"],
      }),
    ],
  },
  {
    ...base,
    slug: "demo-hvar-terraces",
    name: "Demo: Hvar Terraces",
    regionSlug: "srednja-dalmacija",
    locationSlugs: ["srednja-dalmacija"],
    locationName: L("Hvar island", "Insel Hvar", "Otok Hvar"),
    approxLat: 43.16,
    approxLng: 16.6,
    story: L(
      "Fictional sample winery for the preview: stone terraces above the sea and a small cellar in the village.",
      "Fiktives Beispielweingut für die Vorschau: Steinterrassen über dem Meer und ein kleiner Keller im Dorf.",
      "Izmišljena probna vinarija: kamene terase iznad mora i mali podrum u selu.",
    ),
    popularPlaceSlugs: ["hvar", "split"],
    grapeSlugs: ["plavac-mali", "posip"],
    experiences: [
      exp({
        slug: "sunset-terrace-tasting",
        title: L("Sunset terrace tasting", "Weinprobe bei Sonnenuntergang", "Degustacija na terasi u zalazak sunca"),
        priceCents: 4500,
        durationMinutes: 90,
        bookingMode: "hybrid",
        instantAfterDays: 3,
        wines: [
          { name: "Pošip", vintage: 2025, color: "white", grapeSlugs: ["posip"] },
          { name: "Plavac mali", vintage: 2022, color: "red", grapeSlugs: ["plavac-mali"] },
        ],
      }),
    ],
  },
  {
    ...base,
    slug: "demo-plesivica-hills",
    name: "Demo: Plešivica Hills",
    regionSlug: "plesivica-zagorje",
    locationSlugs: ["plesivica-zagorje"],
    locationName: L("Plešivica, near Zagreb", "Plešivica, bei Zagreb", "Plešivica, kraj Zagreba"),
    approxLat: 45.75,
    approxLng: 15.65,
    story: L(
      "Fictional sample winery for the preview: traditional-method sparkling wine 40 minutes from Zagreb.",
      "Fiktives Beispielweingut für die Vorschau: Schaumwein nach traditioneller Methode, 40 Minuten von Zagreb.",
      "Izmišljena probna vinarija: pjenušac klasičnom metodom, 40 minuta od Zagreba.",
    ),
    wheelchairAccess: true,
    popularPlaceSlugs: ["zagreb"],
    grapeSlugs: ["chardonnay"],
    experiences: [
      exp({
        slug: "sparkling-cellar-tour",
        title: L("Sparkling wine cellar tour", "Sektkellerführung", "Obilazak podruma pjenušaca"),
        priceCents: 3000,
        durationMinutes: 60,
        minGuests: 1,
        bookingMode: "instant",
        languages: ["en", "de", "hr"],
        wines: [{ name: "Brut", vintage: null, color: "sparkling", grapeSlugs: ["chardonnay"] }],
      }),
    ],
  },
  {
    ...base,
    slug: "demo-danube-cellars",
    name: "Demo: Danube Cellars",
    regionSlug: "slavonija-podunavlje",
    locationSlugs: ["slavonija-podunavlje"],
    locationName: L("Ilok area", "Gegend um Ilok", "Okolica Iloka"),
    approxLat: 45.22,
    approxLng: 19.37,
    story: L(
      "Fictional sample winery for the preview: old cellars and Graševina above the Danube.",
      "Fiktives Beispielweingut für die Vorschau: alte Keller und Graševina über der Donau.",
      "Izmišljena probna vinarija: stari podrumi i Graševina iznad Dunava.",
    ),
    popularPlaceSlugs: [],
    grapeSlugs: ["grasevina", "traminac"],
    experiences: [
      exp({
        slug: "old-cellar-tasting",
        title: L("Old cellar tasting", "Weinprobe im alten Keller", "Degustacija u starom podrumu"),
        priceCents: 2500,
        durationMinutes: 60,
        minGuests: 1,
        maxGuests: 20,
        bookingMode: "instant",
        wines: [
          { name: "Graševina", vintage: 2025, color: "white", grapeSlugs: ["grasevina"] },
          { name: "Traminac", vintage: 2024, color: "white", grapeSlugs: ["traminac"] },
        ],
      }),
    ],
  },
];

export const sampleCatalog: Catalog = { source: "sample", wineries, locations, popularPlaces, grapes };
