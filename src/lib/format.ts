import type { Lang } from "@/lib/catalog-types";

/** Replaces {name} placeholders in a dictionary string. */
export const fill = (template: string, vars: Record<string, string | number>): string =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`));

/** "45 min", "3 hours", "2 days" in the guest's language. */
export function formatWait(minutes: number, lang: Lang): string {
  const [value, unit] =
    minutes < 60 ? [minutes, "minute"] : minutes < 48 * 60 ? [Math.round(minutes / 60), "hour"] : [Math.round(minutes / 1440), "day"];
  return new Intl.NumberFormat(lang === "en" ? "en-US" : lang, { style: "unit", unit, unitDisplay: "long" }).format(value);
}

/** "90 min", "1.5 hours", "3 hours": how long a tasting takes, in the guest's language. */
export function formatDuration(minutes: number, lang: Lang): string {
  const locale = lang === "en" ? "en-US" : lang;
  if (minutes < 60) return new Intl.NumberFormat(locale, { style: "unit", unit: "minute", unitDisplay: "short" }).format(minutes);
  return new Intl.NumberFormat(locale, { style: "unit", unit: "hour", unitDisplay: "long", maximumFractionDigits: 1 }).format(
    Math.round((minutes / 60) * 2) / 2,
  );
}

/** Current time in ms. Server pages that render per request call this instead of Date.now(). */
export const nowMs = () => Date.now();
