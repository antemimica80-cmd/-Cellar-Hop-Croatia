import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogPage } from "@/components/catalog-page";
import { t } from "@/lib/catalog-types";
import { getCatalog } from "@/lib/catalog";
import { getDictionary, hasLocale } from "@/lib/i18n";

// Catalog data changes when wineries edit their profiles: refresh every 5 minutes.
export const revalidate = 300;

export async function generateStaticParams() {
  const { popularPlaces, wineries } = await getCatalog();
  return popularPlaces
    .filter((p) => wineries.some((w) => w.popularPlaceSlugs.includes(p.slug)))
    .map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/places/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const place = (await getCatalog()).popularPlaces.find((p) => p.slug === slug);
  if (!hasLocale(lang) || !place) return {};
  return { title: `${t(place.name, lang)} | Cellar Hop Croatia` };
}

export default async function PlacePage({ params }: PageProps<"/[lang]/places/[slug]">) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, catalog] = await Promise.all([getDictionary(lang), getCatalog()]);
  const place = catalog.popularPlaces.find((p) => p.slug === slug);
  if (!place) notFound();
  return (
    <CatalogPage
      catalog={catalog}
      lang={lang}
      dict={dict}
      title={t(place.name, lang)}
      subtitle={dict.catalog.browseBy.places}
      preset={{ place: slug }}
    />
  );
}
