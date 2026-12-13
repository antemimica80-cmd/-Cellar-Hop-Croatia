import { Suspense, type ReactNode } from "react";
import type { Catalog, Lang } from "@/lib/catalog-types";
import type { Dictionary } from "@/lib/i18n-types";
import { WineryBrowser, type Preset } from "./winery-browser";

/** Shared shell for the winery list and the region, grape and place catalog pages. */
export function CatalogPage({
  catalog,
  lang,
  dict,
  title,
  subtitle,
  preset,
  intro,
}: {
  catalog: Catalog;
  lang: Lang;
  dict: Dictionary;
  title: string;
  subtitle?: string;
  preset?: Preset;
  intro?: ReactNode;
}) {
  return (
    <main className="mx-auto max-w-7xl px-5 py-10">
      <h1 className="font-display text-4xl font-semibold">{title}</h1>
      {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
      {intro}
      {catalog.source === "sample" && (
        <p className="mt-4 rounded-xl bg-panel px-4 py-2 text-sm text-muted">{dict.catalog.sampleNotice}</p>
      )}
      <div className="mt-8">
        {/* useSearchParams in the browser needs a Suspense boundary for static rendering. */}
        <Suspense fallback={null}>
          <WineryBrowser catalog={catalog} lang={lang} dict={dict} preset={preset} />
        </Suspense>
      </div>
    </main>
  );
}
