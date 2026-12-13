import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogPage } from "@/components/catalog-page";
import { t } from "@/lib/catalog-types";
import { getCatalog } from "@/lib/catalog";
import { getDictionary, hasLocale } from "@/lib/i18n";

// Catalog data changes when wineries edit their profiles: refresh every 5 minutes.
export const revalidate = 300;

// Only locations that hold at least one winery get a page (spec: empty catalog entries are hidden).
export async function generateStaticParams() {
  const { locations, wineries } = await getCatalog();
  return locations.filter((l) => wineries.some((w) => w.locationSlugs.includes(l.slug))).map((l) => ({ slug: l.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/regions/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const region = (await getCatalog()).locations.find((l) => l.slug === slug);
  if (!hasLocale(lang) || !region) return {};
  return { title: `${t(region.name, lang)} | Cellar Hop Croatia` };
}

export default async function RegionPage({ params }: PageProps<"/[lang]/regions/[slug]">) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, catalog] = await Promise.all([getDictionary(lang), getCatalog()]);
  const region = catalog.locations.find((l) => l.slug === slug);
  if (!region) notFound();
  const parent = catalog.locations.find((l) => l.slug === region.parentSlug);
  return (
    <CatalogPage
      catalog={catalog}
      lang={lang}
      dict={dict}
      title={t(region.name, lang)}
      subtitle={parent ? t(parent.name, lang) : dict.catalog.browseBy.regions}
      preset={{ region: slug }}
    />
  );
}
