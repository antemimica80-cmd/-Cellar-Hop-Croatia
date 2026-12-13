import Form from "next/form";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WineryCard } from "@/components/winery-card";
import { featuredGrapes, grapeGuide } from "@/data/grape-guide";
import { t } from "@/lib/catalog-types";
import { getCatalog } from "@/lib/catalog";
import { fill } from "@/lib/format";
import { getDictionary, hasLocale } from "@/lib/i18n";

// Where most short-stay and cruise guests are based.
const STAYING_IN = ["dubrovnik", "split", "hvar"];

// Catalog data changes when wineries edit their profiles: refresh every 5 minutes.
export const revalidate = 300;

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, catalog] = await Promise.all([getDictionary(lang), getCatalog()]);
  const s = dict.home.search;
  const regions = catalog.locations.filter(
    (l) => l.level === 1 && catalog.wineries.some((w) => w.locationSlugs.includes(l.slug)),
  );
  const featured = [...catalog.wineries].sort((a, b) => b.rankScore - a.rankScore).slice(0, 3);

  const stayingIn = STAYING_IN.map((slug) => catalog.popularPlaces.find((p) => p.slug === slug)).filter((p) => !!p);
  const grapes = featuredGrapes.map((slug) => catalog.grapes.find((g) => g.slug === slug)).filter((g) => !!g);
  const label = "flex flex-col px-3 py-1 text-xs font-semibold text-muted";

  return (
    <main>
      <section className="relative isolate overflow-hidden text-white">
        {/* Temporary hero photo from Ante (13 Dec 2026): terraced vineyards above the sea. */}
        {/* eslint-disable-next-line @next/next/no-img-element -- static export has no image optimizer */}
        <img
          src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/images/hero-vineyards-sea.jpg`}
          alt=""
          className="absolute inset-0 -z-10 h-full w-full object-cover object-[30%_40%]"
          fetchPriority="high"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#1e1410]/75 via-[#1e1410]/40 to-[#1e1410]/10" />
        <div className="absolute inset-0 -z-10 bg-[#1e1410]/30 sm:bg-transparent" />
        <div className="mx-auto max-w-6xl px-5 pb-12 pt-14 sm:pb-20 sm:pt-24">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#fbe3b0]">{dict.home.eyebrow}</p>
          <h1 className="mt-3 max-w-2xl font-display text-4xl font-semibold leading-[1.1] sm:text-6xl">
            {dict.home.title}
          </h1>
          <p className="mt-5 max-w-xl text-white/90 sm:text-lg">{dict.home.subtitle}</p>

          <div className="mt-6 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-white/85">{dict.home.stayingIn}</span>
            {stayingIn.map((p) => (
              <Link
                key={p.slug}
                href={`/${lang}/wineries?place=${p.slug}`}
                className="rounded-full border border-white/50 bg-white/10 px-4 py-2 font-semibold backdrop-blur hover:bg-white/20"
              >
                {t(p.name, lang)}
              </Link>
            ))}
          </div>
          <Form
            action={`/${lang}/wineries`}
            className="mt-5 grid max-w-3xl gap-1 rounded-2xl bg-background p-2 text-foreground shadow-xl sm:grid-cols-[1fr_1fr_0.7fr_auto]"
          >
            <label className={label}>
              {s.region}
              <select name="region" className="mt-1 bg-transparent text-base text-foreground">
                <option value="">{s.anyRegion}</option>
                {regions.map((r) => (
                  <option key={r.slug} value={r.slug}>{t(r.name, lang)}</option>
                ))}
              </select>
            </label>
            <label className={label}>
              {s.date}
              <input type="date" name="date" className="mt-1 bg-transparent text-base text-foreground" />
            </label>
            <label className={label}>
              {s.guests}
              <select name="guests" defaultValue="2" className="mt-1 bg-transparent text-base text-foreground">
                {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <button type="submit" className="min-h-12 rounded-xl bg-wine px-6 font-semibold text-white hover:bg-wine-light">
              {s.submit}
            </button>
          </Form>

          <p className="mt-6 text-sm text-white/80">{dict.home.comingSoon}</p>
        </div>
      </section>

      <section className="border-b border-line bg-panel">
        <ul className="mx-auto grid max-w-6xl gap-6 px-5 py-8 sm:grid-cols-2 lg:grid-cols-4">
          {dict.home.trust.map((item) => (
            <li key={item.title} className="flex gap-3">
              <span aria-hidden="true" className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-olive text-xs text-white">✓</span>
              <div>
                <h2 className="font-semibold">{item.title}</h2>
                <p className="text-sm text-muted">{item.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {featured.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 pt-14">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-display text-3xl font-semibold">{dict.catalog.title}</h2>
            <Link href={`/${lang}/wineries`} className="font-semibold text-wine hover:underline">{dict.nav.wineries} →</Link>
          </div>
          {catalog.source === "sample" && <p className="mt-2 text-sm text-muted">{dict.catalog.sampleNotice}</p>}
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((w) => (
              <WineryCard key={w.slug} winery={w} lang={lang} dict={dict} />
            ))}
          </div>
        </section>
      )}

      <section id="grapes" className="mx-auto max-w-6xl scroll-mt-24 px-5 pt-16">
        <h2 className="font-display text-3xl font-semibold">{dict.home.grapesTitle}</h2>
        <p className="mt-3 max-w-2xl text-muted">{dict.home.grapesIntro}</p>
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {grapes.map((g) => {
            const note = grapeGuide[g.slug];
            return (
              <li key={g.slug} className="flex flex-col rounded-2xl border border-line bg-panel p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-terracotta">{dict.catalog.colors[g.color]}</p>
                <h3 className="mt-1 font-display text-2xl font-semibold">{g.name}</h3>
                {note && <p className="mt-2 text-sm">{t(note.taste, lang)}</p>}
                {note?.like && <p className="mt-3 rounded-xl bg-background p-3 text-sm font-medium text-wine">{t(note.like, lang)}</p>}
                <Link href={`/${lang}/grapes/${g.slug}`} className="mt-auto pt-4 text-sm font-semibold text-sea hover:underline">
                  {fill(dict.home.grapesMore, { grape: g.name })} →
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section id="how" className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="font-display text-3xl font-semibold">{dict.home.stepsTitle}</h2>
        <ol className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {dict.home.steps.map((step, i) => (
            <li key={step.title} className="rounded-2xl border border-line p-5">
              <span className="font-display text-3xl font-semibold text-terracotta">{i + 1}</span>
              <h3 className="mt-2 font-semibold">{step.title}</h3>
              <p className="mt-1 text-sm text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="for-wineries" className="bg-wine text-white">
        <div className="mx-auto max-w-6xl px-5 py-14">
          <h2 className="font-display text-3xl font-semibold">{dict.forWineries.title}</h2>
          <p className="mt-3 max-w-2xl text-white/85">{dict.forWineries.text}</p>
          <Link
            href={`/${lang}/login`}
            className="mt-6 inline-block rounded-xl bg-background px-5 py-3 font-semibold text-wine"
          >
            {dict.forWineries.cta}
          </Link>
        </div>
      </section>
    </main>
  );
}
