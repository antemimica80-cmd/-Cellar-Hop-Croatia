import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogPage } from "@/components/catalog-page";
import { getCatalog } from "@/lib/catalog";
import { getDictionary, hasLocale } from "@/lib/i18n";

// Catalog data changes when wineries edit their profiles: refresh every 5 minutes.
export const revalidate = 300;

export async function generateMetadata({ params }: PageProps<"/[lang]/wineries">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: `${dict.catalog.title} | Cellar Hop Croatia` };
}

export default async function WineriesPage({ params }: PageProps<"/[lang]/wineries">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, catalog] = await Promise.all([getDictionary(lang), getCatalog()]);
  return <CatalogPage catalog={catalog} lang={lang} dict={dict} title={dict.catalog.title} mode="wineries" />;
}
