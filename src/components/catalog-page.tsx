import { Suspense } from "react";
import type { Catalog, Lang } from "@/lib/catalog-types";
import type { Dictionary } from "@/lib/i18n-types";
import { searchOptions } from "@/lib/search-options";
import { WineryBrowser } from "./winery-browser";

/** The search results page: every tasting that fits the search, as one list. */
export function CatalogPage({ catalog, lang, dict }: { catalog: Catalog; lang: Lang; dict: Dictionary }) {
  const { places, regions } = searchOptions(catalog, lang);
  return (
    <main className="mx-auto max-w-[1200px] px-5 pb-16">
      <h1 className="sr-only">{dict.ui.resultsTitle}</h1>
      {catalog.source === "sample" && <p className="pt-3 text-xs text-muted">{dict.catalog.sampleNotice}</p>}
      {/* useSearchParams in the browser needs a Suspense boundary for static rendering. */}
      <Suspense fallback={null}>
        <WineryBrowser catalog={catalog} lang={lang} dict={dict} places={places} regions={regions} />
      </Suspense>
    </main>
  );
}
