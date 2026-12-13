import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AuthHashHandler } from "@/components/auth-hash-handler";
import { LangSwitch } from "@/components/lang-switch";
import { Logo } from "@/components/logo";
import { getDictionary, hasLocale, locales } from "@/lib/i18n";
import "../globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin", "latin-ext"] });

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

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const u = dict.ui;

  return (
    <html lang={lang} className={`${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="border-b border-line bg-white">
          <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-5">
            <Link href={`/${lang}`} aria-label="Cellar Hop Croatia">
              <Logo />
            </Link>
            <div className="flex items-center gap-5">
              <Link href={`/${lang}/tastings`} className="hidden text-sm font-semibold hover:underline sm:block">
                {u.allTastings}
              </Link>
              <LangSwitch lang={lang} />
            </div>
          </div>
        </header>
        <AuthHashHandler />
        <div className="flex-1">{children}</div>
        <footer className="mt-10 border-t border-line bg-panel py-10 text-sm text-muted">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-5 sm:flex-row sm:justify-between">
            <div className="max-w-sm space-y-3">
              <Logo />
              <p>{dict.footer.tagline}</p>
            </div>
            <div className="flex flex-col gap-2">
              <Link href={`/${lang}/tastings`} className="font-semibold text-foreground hover:underline">{u.allTastings}</Link>
              <Link href={`/${lang}#for-wineries`} className="hover:underline">{dict.nav.forWineries}</Link>
              <Link href={`/${lang}/login`} className="hover:underline">{dict.nav.login}</Link>
            </div>
          </div>
          <div className="mx-auto mt-8 flex max-w-[1200px] flex-wrap justify-between gap-2 px-5 text-xs">
            <p>{dict.footer.adultsOnly}</p>
            <p>© {new Date().getFullYear()} {dict.footer.rights}</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
