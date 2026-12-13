import type { Lang } from "@/lib/catalog-types";

/** Replaces {name} placeholders in a dictionary string. */
export const fill = (template: string, vars: Record<string, string | number>): string =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`));

/** "45 min", "3 hours", "2 days" in the guest's language. */
export function formatWait(minutes: number, lang: Lang): string {
  const [value, unit] =
    minutes < 60 ? [minutes, "minute"] : minutes < 48 * 60 ? [Math.round(minutes / 60), "hour"] : [Math.round(minutes / 1440), "day"];
  return new Intl.NumberFormat(lang, { style: "unit", unit, unitDisplay: "long" }).format(value);
}
