"use client";

import Form from "next/form";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Lang } from "@/lib/catalog-types";
import type { Dictionary } from "@/lib/i18n-types";

type Option = { value: string; label: string };

/**
 * Phone-only tab bar fixed to the bottom of the screen, with a raised search button in the middle.
 * Search opens a sheet with Where, When and Who that leads to the tasting list.
 * Hidden in the winery dashboard, on the login page and on winery pages.
 */
export function BottomNav({
  lang,
  dict,
  regions,
  places,
}: {
  lang: Lang;
  dict: Dictionary;
  regions: Option[];
  places: Option[];
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  // The winery page has its own section bar; the dashboard and login have none.
  if (/\/(dashboard|login)(\/|$)|\/wineries\/[^/]+/.test(pathname)) return null;

  const n = dict.nav;
  const f = dict.catalog.filters;
  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const item = (href: string, label: string, icon: React.ReactNode) => (
    <Link
      href={href}
      aria-current={active(href) ? "page" : undefined}
      className={`flex flex-1 flex-col items-center gap-1 pt-2.5 text-[11px] tracking-[0.08em] ${active(href) ? "text-gold-light" : "text-ink-muted"}`}
    >
      {icon}
      {label}
    </Link>
  );
  const stroke = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.4, "aria-hidden": true } as const;
  const field = "flex items-center justify-between gap-4 border-b border-gold-line py-4";
  const fieldLabel = "eyebrow text-[11px] text-gold";
  const control = "min-w-0 flex-1 appearance-none bg-transparent text-right font-display text-[22px] text-ink outline-none [color-scheme:dark]";

  return (
    <>
      {/* Keeps the last content clear of the bar. */}
      <div className="h-[76px] md:hidden" aria-hidden="true" />
      <nav
        aria-label={n.menu}
        className="fixed inset-x-0 bottom-0 z-[1150] flex h-[68px] items-stretch border-t border-gold-line bg-cellar/95 pb-[env(safe-area-inset-bottom)] font-body backdrop-blur md:hidden"
      >
        {item(`/${lang}/wineries`, n.wineries, (
          <svg {...stroke}><path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6" /></svg>
        ))}
        {item(`/${lang}/tastings`, n.tastings, (
          <svg {...stroke}><path d="M7 3h10l-.6 6.2a4.4 4.4 0 0 1-8.8 0L7 3zM12 13.6V21M8.5 21h7" /></svg>
        ))}
        <div className="relative flex flex-1 justify-center">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            className="absolute -top-6 flex flex-col items-center gap-1 text-[11px] tracking-[0.08em] text-gold-light"
          >
            <span className="flex size-[58px] items-center justify-center rounded-full border border-gold bg-vino-light shadow-[0_0_0_5px_var(--color-cellar)]">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" className="text-ink">
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path d="M15.5 15.5L21 21" />
              </svg>
            </span>
            {n.search}
          </button>
        </div>
        {item(`/${lang}#grapes`, n.wineGuide, (
          <svg {...stroke}><path d="M12 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM16 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 16a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" /></svg>
        ))}
        {item(`/${lang}#towns`, n.towns, (
          <svg {...stroke}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
        ))}
      </nav>

      {/* Search sheet: slides up from the bottom. */}
      <div
        className={`fixed inset-0 z-[1250] flex items-end bg-black/60 transition-opacity duration-300 md:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
        onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        aria-hidden={!open}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={n.search}
          className={`w-full border-t border-gold bg-cellar-2 px-6 pt-5 pb-[max(24px,env(safe-area-inset-bottom))] font-body text-ink transition-transform duration-500 ${open ? "translate-y-0" : "translate-y-8"}`}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[34px] italic">{dict.home.search.submit}</h2>
            <button type="button" onClick={() => setOpen(false)} className="flex size-11 items-center justify-center border border-gold-line" aria-label={f.close}>
              <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" aria-hidden="true"><path d="M1 1l14 14M15 1L1 15" /></svg>
            </button>
          </div>
          <Form action={`/${lang}/tastings`} className="mt-3 border-t border-gold-line" onSubmit={() => setOpen(false)}>
            <WhereField regions={regions} places={places} f={f} className={field} labelClass={fieldLabel} control={control} />
            <label className={field}>
              <span className={fieldLabel}>{f.date}</span>
              <input type="date" name="date" className={control} />
            </label>
            <label className={field}>
              <span className={fieldLabel}>{f.who}</span>
              <select name="guests" defaultValue="2" className={control}>
                {[1, 2, 3, 4, 5, 6, 8, 10].map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </label>
            <button type="submit" className="mt-6 min-h-[54px] w-full border border-gold bg-vino-light px-8 text-xs tracking-[0.24em] uppercase">
              {dict.home.search.submit}
            </button>
          </Form>
        </div>
      </div>
    </>
  );
}

/** One "Where" select for regions and towns; it sends either ?region= or ?place=. */
function WhereField({
  regions,
  places,
  f,
  className,
  labelClass,
  control,
}: {
  regions: Option[];
  places: Option[];
  f: Dictionary["catalog"]["filters"];
  className: string;
  labelClass: string;
  control: string;
}) {
  const [where, setWhere] = useState("");
  const [kind, value] = where.split(":");
  return (
    <label className={className}>
      <span className={labelClass}>{f.where}</span>
      <select className={control} value={where} onChange={(e) => setWhere(e.target.value)}>
        <option value="">{f.anywhere}</option>
        <optgroup label={f.region}>
          {regions.map((r) => (
            <option key={r.value} value={`region:${r.value}`}>{r.label}</option>
          ))}
        </optgroup>
        <optgroup label={f.place}>
          {places.map((p) => (
            <option key={p.value} value={`place:${p.value}`}>{p.label}</option>
          ))}
        </optgroup>
      </select>
      {where && <input type="hidden" name={kind} value={value} />}
    </label>
  );
}
