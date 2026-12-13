import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogPage } from "@/components/catalog-page";
import { getCatalog } from "@/lib/catalog";
import { getDictionary, hasLocale } from "@/lib/i18n";

// Catalog data changes when wineries edit their profiles: refresh every 5 minutes.
export const revalidate = 300;

export async function generateStaticParams() {
  const { grapes, wineries } = await getCatalog();
  return grapes.filter((g) => wineries.some((w) => w.grapeSlugs.includes(g.slug))).map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/grapes/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const grape = (await getCatalog()).grapes.find((g) => g.slug === slug);
  return grape ? { title: `${grape.name} | Cellar Hop Croatia` } : {};
}

export default async function GrapePage({ params }: PageProps<"/[lang]/grapes/[slug]">) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, catalog] = await Promise.all([getDictionary(lang), getCatalog()]);
  const grape = catalog.grapes.find((g) => g.slug === slug);
  if (!grape) notFound();
  return (
    <CatalogPage
      catalog={catalog}
      lang={lang}
      dict={dict}
      title={grape.name}
      subtitle={`${dict.catalog.browseBy.grapes} · ${dict.catalog.colors[grape.color]}`}
      preset={{ grape: slug }}
    />
  );
}
