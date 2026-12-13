import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AuthHashHandler } from "@/components/auth-hash-handler";
import { getDictionary, hasLocale, locales } from "@/lib/i18n";
import "../globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin", "latin-ext"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin", "latin-ext"] });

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
  const dict = await getDictionary(lang);

  return (
    <html lang={lang} className={`${inter.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="sticky top-0 z-[1100] border-b border-line bg-background/95 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
            <Link href={`/${lang}`} className="font-display text-xl font-semibold tracking-tight text-wine sm:text-2xl">
              Cellar Hop <span className="text-terracotta">Croatia</span>
            </Link>
            <nav className="flex items-center gap-5 text-sm">
              <Link href={`/${lang}/wineries`} className="font-semibold">{dict.nav.wineries}</Link>
              <Link href={`/${lang}#how`} className="hidden md:inline">{dict.nav.howItWorks}</Link>
              <Link href={`/${lang}#for-wineries`} className="hidden md:inline">{dict.nav.forWineries}</Link>
              <Link href={`/${lang}/login`} className="hidden text-muted lg:inline">{dict.nav.login}</Link>
              <span className="flex gap-2 text-muted" aria-label="Language">
                {locales.map((l) => (
                  <Link
                    key={l}
                    href={`/${l}`}
                    aria-current={l === lang ? "true" : undefined}
                    className={l === lang ? "font-semibold text-foreground underline underline-offset-4" : ""}
                  >
                    {languageNames[l]}
                  </Link>
                ))}
              </span>
            </nav>
          </div>
        </header>
        <AuthHashHandler />
        <div className="flex-1">{children}</div>
        <footer className="border-t border-line bg-panel py-10 text-sm text-muted">
          <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-5">
            <div className="max-w-md space-y-1">
              <p className="font-display text-lg text-wine">Cellar Hop Croatia</p>
              <p>{dict.footer.tagline}</p>
              <p>{dict.footer.adultsOnly}</p>
            </div>
            <div className="space-y-1">
              <Link href={`/${lang}/login`} className="block">{dict.nav.login}</Link>
              <p>© {new Date().getFullYear()} {dict.footer.rights}</p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
