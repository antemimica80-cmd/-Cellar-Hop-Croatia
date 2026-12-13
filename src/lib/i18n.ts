import "server-only";
import type { Dictionary } from "@/lib/i18n-types";

export const locales = ["en", "de", "hr"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

const dictionaries = {
  en: () => import("@/dictionaries/en.json").then((m) => m.default),
  de: () => import("@/dictionaries/de.json").then((m) => m.default),
  hr: () => import("@/dictionaries/hr.json").then((m) => m.default),
};

export type { Dictionary };

export const hasLocale = (value: string): value is Locale =>
  (locales as readonly string[]).includes(value);

export const getDictionary = (locale: Locale): Promise<Dictionary> =>
  dictionaries[locale]();
