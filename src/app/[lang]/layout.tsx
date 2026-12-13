import { BottomNav } from "@/components/bottom-nav";
import { getCatalog } from "@/lib/catalog";
import { t } from "@/lib/catalog-types";
import type { Metadata } from "next";
import { Cormorant_Garamond, Inter, Tenor_Sans } from "next/font/google";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AuthHashHandler } from "@/components/auth-hash-handler";
import { Logo } from "@/components/logo";
import { getDictionary, hasLocale, locales } from "@/lib/i18n";
import "../globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin", "latin-ext"] });
const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});
const tenor = Tenor_Sans({ variable: "--font-tenor", subsets: ["latin", "latin-ext"], weight: "400" });

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return {
    title: dict.meta.title,
    description: dict.meta.description,
    alternates: { languages: Object.fromEntries(locales.map((l) => [l, `/${l}`])) },
  };
}

const languageNames = { en: "EN", de: "DE", hr: "HR" } as const;

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, catalog] = await Promise.all([getDictionary(lang), getCatalog()]);
  // Search sheet options: regions and towns that have at least one winery.
  const searchRegions = catalog.locations
    .filter((l) => l.level === 1 && catalog.wineries.some((w) => w.locationSlugs.includes(l.slug)))
    .map((l) => ({ value: l.slug, label: t(l.name, lang) }));
  const searchPlaces = catalog.popularPlaces
    .filter((p) => catalog.wineries.some((w) => w.popularPlaceSlugs.includes(p.slug)))
    .map((p) => ({ value: p.slug, label: t(p.name, lang) }));

  const links = [
    { href: `/${lang}/tastings`, label: dict.nav.tastings },
    { href: `/${lang}/wineries`, label: dict.nav.wineries },
    { href: `/${lang}#grapes`, label: dict.nav.croatianWine },
    { href: `/${lang}#for-wineries`, label: dict.nav.forWineries },
  ];
  const languages = (
    <span className="flex gap-3" aria-label="Language">
      {locales.map((l) => (
        <Link
          key={l}
          href={`/${l}`}
          aria-current={l === lang ? "true" : undefined}
          className={l === lang ? "text-ink" : "text-ink-muted hover:text-gold-light"}
        >
          {languageNames[l]}
        </Link>
      ))}
    </span>
  );

  return (
    <html lang={lang} className={`${inter.variable} ${cormorant.variable} ${tenor.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="sticky top-0 z-[1100] border-b border-gold-line bg-cellar/95 font-body text-ink backdrop-blur">
          <div className="mx-auto flex h-[66px] max-w-[1280px] items-center justify-between gap-6 px-6 sm:h-[76px] sm:px-7">
            <Link href={`/${lang}`} aria-label="Cellar Hop Croatia">
              <Logo />
            </Link>
            <nav className="hidden items-center gap-8 text-xs tracking-[0.2em] uppercase md:flex">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="hover:text-gold-light">{l.label}</Link>
              ))}
              {languages}
            </nav>
            {/* Mobile menu without client JavaScript. */}
            <details className="group relative md:hidden">
              <summary className="flex h-11 w-11 cursor-pointer list-none items-center justify-center [&::-webkit-details-marker]:hidden">
                <span className="sr-only">{dict.nav.menu}</span>
                <svg width="26" height="12" viewBox="0 0 26 12" stroke="currentColor" aria-hidden="true" className="group-open:hidden">
                  <path d="M0 1h26M8 11h18" />
                </svg>
                <svg width="18" height="18" viewBox="0 0 18 18" stroke="currentColor" aria-hidden="true" className="hidden group-open:block">
                  <path d="M1 1l16 16M17 1L1 17" />
                </svg>
              </summary>
              <div className="fixed inset-x-0 top-[66px] border-b border-gold-line bg-cellar px-6 pt-2 pb-8">
                {links.map((l) => (
                  <Link key={l.href} href={l.href} className="block border-b border-gold-line py-4 font-display text-3xl">
                    {l.label}
                  </Link>
                ))}
                <Link href={`/${lang}/login`} className="block py-4 text-sm text-ink-muted">{dict.nav.login}</Link>
                <div className="text-xs tracking-[0.2em]">{languages}</div>
              </div>
            </details>
          </div>
        </header>
        <AuthHashHandler />
        <div className="flex-1">{children}</div>
        <footer className="border-t border-gold-line bg-cellar pt-16 pb-10 font-body text-sm text-ink-muted sm:pt-20">
          <div className="mx-auto grid max-w-[1280px] grid-cols-2 gap-8 px-6 sm:px-7 md:grid-cols-[2fr_1fr_1fr]">
            <div className="col-span-2 space-y-4 md:col-span-1">
              <Logo />
              <p className="max-w-sm">{dict.footer.tagline}</p>
            </div>
            <div className="space-y-2">
              <p className="eyebrow mb-4 text-gold">{dict.footer.visit}</p>
              {links.slice(0, 3).map((l) => (
                <Link key={l.href} href={l.href} className="block hover:text-ink">{l.label}</Link>
              ))}
            </div>
            <div className="space-y-2">
              <p className="eyebrow mb-4 text-gold">{dict.nav.forWineries}</p>
              <Link href={`/${lang}#for-wineries`} className="block hover:text-ink">{dict.nav.howItWorks}</Link>
              <Link href={`/${lang}/login`} className="block hover:text-ink">{dict.nav.login}</Link>
            </div>
          </div>
          <div className="mx-auto mt-14 max-w-[1280px] px-6 sm:px-7">
            <div className="flex flex-wrap justify-between gap-3 border-t border-gold-line pt-6 text-xs">
            <p>{dict.footer.adultsOnly}</p>
            <p>© {new Date().getFullYear()} {dict.footer.rights}</p>
            </div>
          </div>
        </footer>
        <BottomNav lang={lang} dict={dict} regions={searchRegions} places={searchPlaces} />
      </body>
    </html>
  );
}
