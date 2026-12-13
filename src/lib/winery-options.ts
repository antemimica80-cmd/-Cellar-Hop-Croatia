// Clickable choices for the simple winery setup. Wineries pick in Croatian; the guest
// text in English and German is composed from these, so nobody has to translate.

type Text3 = { hr: string; en: string; de: string };

export const TASTING_TYPES: Record<string, Text3> = {
  classic: { hr: "Degustacija vina", en: "Wine tasting", de: "Weinverkostung" },
  food: { hr: "Degustacija vina uz domaću hranu", en: "Wine tasting with local food", de: "Weinverkostung mit regionalen Speisen" },
  tour: {
    hr: "Obilazak vinograda i podruma s degustacijom",
    en: "Vineyard and cellar tour with tasting",
    de: "Weinberg- und Kellerführung mit Verkostung",
  },
  premium: { hr: "Premium degustacija s vinarom", en: "Premium tasting with the winemaker", de: "Premium-Verkostung mit dem Winzer" },
};

export const INCLUDES: Record<string, Text3 & { food?: boolean }> = {
  cellar: { hr: "Obilazak podruma", en: "Cellar tour", de: "Kellerführung" },
  vineyard: { hr: "Šetnja vinogradom", en: "Vineyard walk", de: "Spaziergang durch den Weinberg" },
  winemaker: { hr: "Upoznajte vinara", en: "Meet the winemaker", de: "Treffen Sie den Winzer" },
  cheese: { hr: "Domaći sir i pršut", en: "Local cheese and prosciutto", de: "Hausgemachter Käse und Schinken", food: true },
  bread: { hr: "Domaći kruh i masline", en: "Homemade bread and olives", de: "Hausgemachtes Brot und Oliven", food: true },
  meal: { hr: "Topli obrok (npr. peka)", en: "A warm meal (e.g. peka)", de: "Warmes Essen (z. B. Peka)", food: true },
  oil: { hr: "Kušanje maslinovog ulja", en: "Olive oil tasting", de: "Olivenöl-Verkostung" },
  view: { hr: "Terasa s pogledom na more", en: "Terrace with a sea view", de: "Terrasse mit Meerblick" },
  water: { hr: "Voda", en: "Water", de: "Wasser" },
  discount: { hr: "Popust na kupnju vina", en: "Discount on wine to take home", de: "Rabatt auf Wein zum Mitnehmen" },
};

export const WINE_COUNTS = [3, 4, 5, 6, 8];
export const DURATIONS = [60, 90, 120, 180];
export const PRICES = [25, 30, 35, 45, 55, 70];
export const MIN_GUESTS = [1, 2, 4];
export const MAX_GUESTS = [6, 8, 10, 15, 20, 30];
export const GUIDE_LANGUAGES: Record<string, string> = { hr: "Hrvatski", en: "Engleski", de: "Njemački", it: "Talijanski", fr: "Francuski" };

const wineLine = (n: number): Text3 => ({
  hr: `Kušanje ${n} vina`,
  en: `Tasting of ${n} wines`,
  de: `Verkostung von ${n} Weinen`,
});

export type ExperienceSetup = {
  type: string;
  wines: number;
  includes: string[];
};

/** Titles and the "what's included" lists in all three languages. */
export function composeExperience(setup: ExperienceSetup) {
  const title = TASTING_TYPES[setup.type] ?? TASTING_TYPES.classic;
  const items = [wineLine(setup.wines), ...setup.includes.map((k) => INCLUDES[k]).filter(Boolean)];
  const list = (l: keyof Text3) => items.map((i) => i[l]).join("\n");
  return {
    title_hr: title.hr,
    title_en: title.en,
    title_de: title.de,
    includes_hr: list("hr"),
    includes_en: list("en"),
    includes_de: list("de"),
    food_included: setup.includes.some((k) => INCLUDES[k]?.food),
  };
}

/** Public "getting there" line made from the place name; the exact address stays private. */
export function gettingThere(place: string) {
  return {
    getting_there_hr: `${place}. Točnu adresu i upute dobivate uz potvrdu rezervacije.`,
    getting_there_en: `In ${place}. The exact address and directions come with your booking confirmation.`,
    getting_there_de: `In ${place}. Die genaue Adresse und Wegbeschreibung erhalten Sie mit der Buchungsbestätigung.`,
  };
}

/** Straight-line distance in km. */
export function km(aLat: number, aLng: number, bLat: number, bLng: number) {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(bLat - aLat) / 2) ** 2 + Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(r(bLng - aLng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
