import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogPage } from "@/components/catalog-page";
import { grapeGuide } from "@/data/grape-guide";
import { t } from "@/lib/catalog-types";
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
  const note = grapeGuide[slug];
  return (
    <CatalogPage
      catalog={catalog}
      lang={lang}
      dict={dict}
      title={grape.name}
      subtitle={`${dict.catalog.browseBy.grapes} · ${dict.catalog.colors[grape.color]}`}
      preset={{ grape: slug }}
      intro={
        note && (
          <div className="mt-6 grid max-w-4xl gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-line bg-panel p-5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-terracotta">{dict.grape.taste}</h2>
              <p className="mt-2 text-lg">{t(note.taste, lang)}</p>
            </div>
            {note.like && (
              <div className="rounded-2xl border border-line bg-panel p-5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-terracotta">{dict.grape.like}</h2>
                <p className="mt-2 text-lg font-medium text-wine">{t(note.like, lang)}</p>
              </div>
            )}
          </div>
        )
      }
    />
  );
}
