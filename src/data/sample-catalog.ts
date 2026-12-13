import type { Catalog, Experience, Location, PopularPlace, Grape, Winery } from "@/lib/catalog-types";

// Preview data, used only when Supabase is not configured (local preview, GitHub Pages).
// Locations, popular places and grapes mirror supabase/seed.sql; keep them in sync.
// Wineries marked "Demo" are fictional and use stock vineyard photos from Ante's archive.
// Vicelić tastings, prices, wines and directions follow the winery's own website;
// group sizes, languages and hours are not published there and are placeholders.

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

/** Same opening hours on the given ISO weekdays, no closed days, nothing booked yet. */
const weekly = (days: number[], start: string, end: string, every: number, capacity: number): Experience["schedule"] => ({
  rules: days.map((weekday) => ({ weekday, start, end, every, capacity, validFrom: null, validTo: null })),
  blockedDays: [],
  booked: {},
  minNoticeHours: 12,
});

const exp = (e: Partial<Experience> & Pick<Experience, "slug" | "title" | "priceCents" | "durationMinutes">): Experience => ({
  description: null,
  minGuests: 2,
  maxGuests: 10,
  foodIncluded: false,
  languages: ["en", "hr"],
  bookingMode: "request",
  instantAfterDays: 2,
  wines: [],
  includes: null,
  privateAvailable: false,
  transferAvailable: false,
  transferNote: null,
  schedule: weekly([2, 3, 4, 5, 6], "10:00", "18:00", 120, 12),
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
  gettingThere: null,
} satisfies Partial<Winery>;

// Photos are served from /public; prefix the base path for the GitHub Pages export.
const img = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/images`;

// Vicelić wines poured in both tastings (from the winery's own website).
const vicelicWines: Experience["wines"] = [
  { name: "Opolo Rosé", vintage: 2024, color: "rose", grapeSlugs: ["plavac-mali"] },
  { name: "Plavac Mali", vintage: 2020, color: "red", grapeSlugs: ["plavac-mali"] },
  { name: "Dingač", vintage: 2020, color: "red", grapeSlugs: ["plavac-mali"] },
  { name: "Archive Dingač Selection", vintage: 2018, color: "red", grapeSlugs: ["plavac-mali"] },
];

const wineries: Winery[] = [
  {
    ...base,
    slug: "vicelic",
    rankScore: 1, // pilot winery first in the preview
    name: "Vinarija Vicelić",
    regionSlug: "juzna-dalmacija",
    locationSlugs: ["juzna-dalmacija", "peljesac", "potomje"],
    locationName: L("Dingač, Pelješac", "Dingač, Pelješac", "Dingač, Pelješac"),
    // Grand Vineyard Dingač, where tastings take place (the winery itself is in Pijavičino).
    approxLat: 42.917,
    approxLng: 17.377,
    story: L(
      "A family winery from Pijavičino on the Pelješac peninsula. Tastings are held in the family's own vineyard on the steep Dingač slopes above the Adriatic, always private and hosted by the winemaker.",
      "Ein Familienweingut aus Pijavičino auf der Halbinsel Pelješac. Die Weinproben finden im eigenen Weinberg an den steilen Dingač-Hängen über der Adria statt, immer privat und mit dem Winzer selbst.",
      "Obiteljska vinarija iz Pijavičina na Pelješcu. Degustacije se održavaju u obiteljskom vinogradu na strmim padinama Dingača iznad Jadrana, uvijek privatno i uz samog vinara.",
    ),
    gettingThere: L(
      "The tasting takes place in the Grand Vineyard Dingač, not at the winery in Pijavičino. By car about 1 h 15 min from Dubrovnik and about 2 h from Split. Arrival by private helicopter can be arranged in advance.",
      "Die Weinprobe findet im Grand Vineyard Dingač statt, nicht im Weingut in Pijavičino. Mit dem Auto etwa 1 Std. 15 Min. ab Dubrovnik und etwa 2 Std. ab Split. Anreise per Privathubschrauber nach vorheriger Absprache möglich.",
      "Degustacija je u vinogradu Grand Vineyard Dingač, ne u vinariji u Pijavičinu. Automobilom oko 1 h 15 min iz Dubrovnika i oko 2 h iz Splita. Dolazak privatnim helikopterom moguće je dogovoriti unaprijed.",
    ),
    photos: [
      { url: `${img}/vicelic/vines-sea-evening.jpg`, alt: "Vines on the Dingač slopes above the sea at sunset", isCover: true },
      { url: `${img}/vicelic/winemaker-dingac.jpg`, alt: "The winemaker raising a glass of Dingač in the vineyard", isCover: false },
      { url: `${img}/vicelic/terrace-glass.jpg`, alt: "A glass of red wine on the vineyard terrace above the sea", isCover: false },
      { url: `${img}/vicelic/dingac-slopes.jpg`, alt: "Dingač vineyards running down to the Adriatic", isCover: false },
      { url: `${img}/vicelic/dingac-autumn.jpg`, alt: "Dingač vines in autumn colors", isCover: false },
    ],
    popularPlaceSlugs: ["korcula", "dubrovnik", "makarska"],
    grapeSlugs: ["plavac-mali"],
    experiences: [
      exp({
        slug: "vineyard-tasting",
        title: L("The Vineyard Tasting", "Die Weinberg-Verkostung", "Degustacija u vinogradu"),
        description: L(
          "Four wines and olive oil, each with a bite from Pelješac. A private tasting with the winemaker, who presents how the family makes its wine and its story through the generations.",
          "Vier Weine und Olivenöl, jeweils mit einem Happen von Pelješac. Eine private Verkostung mit dem Winzer, der erzählt, wie die Familie ihren Wein macht und wie ihre Geschichte über Generationen verlief.",
          "Četiri vina i maslinovo ulje, svako uz zalogaj s Pelješca. Privatna degustacija uz vinara koji predstavlja kako obitelj radi vino i njezinu priču kroz generacije.",
        ),
        priceCents: 7000,
        durationMinutes: 90,
        foodIncluded: true,
        bookingMode: "request",
        privateAvailable: true,
        includes: L(
          "Vicelić extra virgin olive oil with bread\nOpolo Rosé 2024 with anchovies and olives\nPlavac Mali 2020 with pancetta\nDingač 2020 with hard cheese\nArchive Dingač Selection 2018 with dark chocolate\nChildren free, with grape juice",
          "Natives Olivenöl extra von Vicelić mit Brot\nOpolo Rosé 2024 mit Sardellen und Oliven\nPlavac Mali 2020 mit Pancetta\nDingač 2020 mit Hartkäse\nArchiv Dingač Selection 2018 mit dunkler Schokolade\nKinder kostenlos, mit Traubensaft",
          "Vicelić ekstra djevičansko maslinovo ulje s kruhom\nOpolo Rosé 2024 uz inćune i masline\nPlavac Mali 2020 uz pancetu\nDingač 2020 uz tvrdi sir\nArhivska selekcija Dingač 2018 uz crnu čokoladu\nDjeca besplatno, uz sok od grožđa",
        ),
        wines: vicelicWines,
      }),
      exp({
        slug: "vineyard-table",
        title: L("The Vineyard Table", "Die Tafel im Weinberg", "Stol u vinogradu"),
        description: L(
          "An intimate private lunch or dinner among the vines: four wines, each paired with a dish from the Adriatic and Dalmatia.",
          "Ein privates Mittag- oder Abendessen zwischen den Reben: vier Weine, jeder mit einem Gericht von der Adria und aus Dalmatien.",
          "Intimni privatni ručak ili večera među trsovima: četiri vina, svako uz jelo s Jadrana i iz Dalmacije.",
        ),
        priceCents: 15000,
        durationMinutes: 120,
        foodIncluded: true,
        bookingMode: "request",
        privateAvailable: true,
        includes: L(
          "Vicelić extra virgin olive oil with bread\nOpolo Rosé 2024 with wild oysters\nPlavac Mali 2020 with Dalmatian sea bass sashimi\nDingač 2020 with beef carpaccio\nArchive Dingač Selection 2018 with bottarga\nDietary needs can be accommodated",
          "Natives Olivenöl extra von Vicelić mit Brot\nOpolo Rosé 2024 mit wilden Austern\nPlavac Mali 2020 mit dalmatinischem Wolfsbarsch-Sashimi\nDingač 2020 mit Rindercarpaccio\nArchiv Dingač Selection 2018 mit Bottarga\nRücksicht auf Ernährungswünsche möglich",
          "Vicelić ekstra djevičansko maslinovo ulje s kruhom\nOpolo Rosé 2024 uz divlje kamenice\nPlavac Mali 2020 uz sashimi od dalmatinskog brancina\nDingač 2020 uz goveđi carpaccio\nArhivska selekcija Dingač 2018 uz butargu\nMoguće prilagoditi prehrambenim potrebama",
        ),
        wines: vicelicWines,
      }),
    ],
  },
  {
    ...base,
    slug: "demo-kamenjak-estate",
    name: "Demo: Kamenjak Estate",
    photos: [{ url: `${img}/demo/vineyard-rows.jpg`, alt: "Vineyard rows under a blue sky", isCover: true }],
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
        includes: L("5 wines\nCellar visit", "5 Weine\nKellerbesuch", "5 vina\nObilazak podruma"),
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
        privateAvailable: true,
        includes: L(
          "5 wines\nIstrian platter: prosciutto, cheese, olive oil\nVineyard walk",
          "5 Weine\nIstrische Platte: Pršut, Käse, Olivenöl\nSpaziergang durch den Weinberg",
          "5 vina\nIstarska plata: pršut, sir, maslinovo ulje\nŠetnja vinogradom",
        ),
      }),
    ],
  },
  {
    ...base,
    slug: "demo-hvar-terraces",
    name: "Demo: Hvar Terraces",
    photos: [{ url: `${img}/demo/red-grapes.jpg`, alt: "Ripe red grapes between rows of vines", isCover: true }],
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
        privateAvailable: true,
        transferAvailable: true,
        schedule: weekly([1, 2, 3, 4, 5, 6, 7], "17:30", "20:30", 60, 16),
        transferNote: L("Pickup from Hvar Town harbor, €15 per person", "Abholung am Hafen von Hvar-Stadt, 15 € pro Person", "Prijevoz iz luke grada Hvara, 15 € po osobi"),
        includes: L(
          "4 wines on a stone terrace above the sea\nLocal olive oil, cheese and bread\nSunset view",
          "4 Weine auf einer Steinterrasse über dem Meer\nOlivenöl, Käse und Brot aus der Gegend\nBlick auf den Sonnenuntergang",
          "4 vina na kamenoj terasi iznad mora\nDomaće maslinovo ulje, sir i kruh\nPogled na zalazak sunca",
        ),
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
    photos: [{ url: `${img}/demo/vintner-straw-hat.jpg`, alt: "A vintner in a straw hat looking over the vineyard", isCover: true }],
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
    photos: [{ url: `${img}/demo/white-grapes.jpg`, alt: "Golden white grapes on an old vine", isCover: true }],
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
