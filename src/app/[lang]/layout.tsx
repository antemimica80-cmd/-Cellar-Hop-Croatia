import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary, hasLocale, locales } from "@/lib/i18n";
import "../globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin", "latin-ext"] });
const outfit = Outfit({ variable: "--font-outfit", subsets: ["latin", "latin-ext"] });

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
    <html lang={lang} className={`${inter.variable} ${outfit.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="bg-wine text-white">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
            <Link href={`/${lang}`} className="font-display text-2xl font-bold">
              Cellar Hop <span className="text-pink-200">Croatia</span>
            </Link>
            <nav className="flex items-center gap-5 text-sm text-pink-50">
              <Link href={`/${lang}/wineries`}>{dict.nav.wineries}</Link>
              <Link href={`/${lang}#how`} className="hidden md:inline">{dict.nav.howItWorks}</Link>
              <Link href={`/${lang}#wineries`} className="hidden md:inline">{dict.nav.forWineries}</Link>
              <Link href={`/${lang}/login`} className="hidden sm:inline">{dict.nav.login}</Link>
              <span className="flex gap-2" aria-label="Language">
                {locales.map((l) => (
                  <Link
                    key={l}
                    href={`/${l}`}
                    aria-current={l === lang ? "true" : undefined}
                    className={l === lang ? "font-semibold underline" : "opacity-80"}
                  >
                    {languageNames[l]}
                  </Link>
                ))}
              </span>
            </nav>
          </div>
        </header>
        <div className="flex-1">{children}</div>
        <footer className="border-t border-line py-8 text-sm text-muted">
          <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-5">
            <p>{dict.footer.adultsOnly}</p>
            <p>© {new Date().getFullYear()} {dict.footer.rights}</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
