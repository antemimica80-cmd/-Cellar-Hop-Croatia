import type { Catalog, Lang } from "./catalog-types";
import { t } from "./catalog-types";

/** Towns and regions that have at least one winery, for the search sheet ("place:korcula", "region:istra"). */
export function searchOptions(catalog: Catalog, lang: Lang) {
  const places = catalog.popularPlaces
    .filter((p) => catalog.wineries.some((w) => w.popularPlaceSlugs.includes(p.slug)))
    .map((p) => ({ value: `place:${p.slug}`, label: t(p.name, lang), slug: p.slug }));
  const regions = catalog.locations
    .filter((l) => l.level === 1 && catalog.wineries.some((w) => w.locationSlugs.includes(l.slug)))
    .map((l) => ({ value: `region:${l.slug}`, label: t(l.name, lang), slug: l.slug }));
  return { places, regions };
}
