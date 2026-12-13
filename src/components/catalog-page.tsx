import { Suspense, type ReactNode } from "react";
import type { Catalog, Lang } from "@/lib/catalog-types";
import type { Dictionary } from "@/lib/i18n-types";
import { WineryBrowser, type BrowseMode, type Preset } from "./winery-browser";

/** Shared shell for the tasting and winery lists and the region, grape and place catalog pages. */
export function CatalogPage({
  catalog,
  lang,
  dict,
  title,
  subtitle,
  preset,
  intro,
  mode,
}: {
  catalog: Catalog;
  lang: Lang;
  dict: Dictionary;
  title: string;
  subtitle?: string;
  preset?: Preset;
  intro?: ReactNode;
  mode?: BrowseMode;
}) {
  return (
    <main className="bg-cellar font-body text-ink">
      <div className="mx-auto max-w-[1280px] px-6 pt-12 sm:px-7 md:pt-20">
        {subtitle && <p className="eyebrow text-gold">{subtitle}</p>}
        <h1 className="mt-3 font-display text-[44px] leading-[1.02] md:text-[clamp(44px,5.4vw,76px)]">{title}</h1>
        {intro && <div className="mt-6 max-w-3xl text-[#dccfbe]">{intro}</div>}
        {catalog.source === "sample" && <p className="mt-4 text-xs text-ink-muted">{dict.catalog.sampleNotice}</p>}
        <div className="mt-8">
          {/* useSearchParams in the browser needs a Suspense boundary for static rendering. */}
          <Suspense fallback={null}>
            <WineryBrowser catalog={catalog} lang={lang} dict={dict} preset={preset} mode={mode} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
