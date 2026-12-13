"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Lang } from "@/lib/catalog-types";
import { fill } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n-types";

export type SearchOption = { value: string; label: string };
export type SearchValues = { where?: string; date?: string; guests?: number };

/**
 * One rounded search button, like the big booking sites. Tapping it opens a simple
 * sheet with three questions (where, when, how many) and sends the guest to the results.
 */
export function SearchPill({
  lang,
  dict,
  places,
  regions,
  initial = {},
  compact = false,
}: {
  lang: Lang;
  dict: Dictionary;
  places: SearchOption[];
  regions: SearchOption[];
  initial?: SearchValues;
  compact?: boolean;
}) {
  const u = dict.ui;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [where, setWhere] = useState(initial.where ?? "");
  const [date, setDate] = useState(initial.date ?? "");
  const [guests, setGuests] = useState(initial.guests ?? 2);

  const all = [...places, ...regions];
  const whereLabel = all.find((o) => o.value === (initial.where ?? ""))?.label ?? u.anywhere;
  const dateLabel = initial.date
    ? new Intl.DateTimeFormat(lang === "en" ? "en-US" : lang, { month: "short", day: "numeric", timeZone: "UTC" }).format(
        new Date(`${initial.date}T12:00:00Z`),
      )
    : u.anyDate;
  const guestsLabel = (n: number) => (n === 1 ? u.guestOne : fill(u.guestsN, { n }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = new URLSearchParams();
    const [kind, slug] = where.split(":");
    if (kind && slug) q.set(kind, slug);
    if (date) q.set("date", date);
    if (guests) q.set("guests", String(guests));
    setOpen(false);
    router.push(`/${lang}/tastings${q.size ? `?${q}` : ""}`);
  };

  const today = new Date().toISOString().slice(0, 10);
  const field = "mt-1 block h-12 w-full rounded-xl border border-line bg-white px-3 text-base";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`flex w-full items-center gap-3 rounded-full border border-line bg-white text-left shadow-[0_4px_16px_rgba(0,0,0,0.08)] ${compact ? "px-4 py-2" : "px-5 py-3"}`}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true" className="shrink-0">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-4-4" strokeLinecap="round" />
        </svg>
        <span className="min-w-0">
          <b className={`block truncate font-semibold ${compact ? "text-sm" : "text-[15px]"}`}>
            {compact ? whereLabel : u.searchTitle}
          </b>
          <span className="block truncate text-[13px] text-muted">
            {compact ? `${dateLabel} · ${guestsLabel(initial.guests ?? 2)}` : `${u.where} · ${u.anyDate} · ${guestsLabel(2)}`}
          </span>
        </span>
      </button>

      {open && (
        <div className="fixed inset-0 z-[2000] flex items-end bg-black/40 sm:items-center sm:justify-center" onClick={() => setOpen(false)}>
          <form
            onSubmit={submit}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label={u.searchTitle}
            className="w-full rounded-t-3xl bg-white p-6 pb-8 sm:max-w-md sm:rounded-3xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">{u.searchTitle}</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label={u.close} className="grid size-10 place-items-center rounded-full border border-line text-lg">
                ×
              </button>
            </div>
            <label className="mt-5 block text-sm font-semibold">
              {u.where}
              <select className={field} value={where} onChange={(e) => setWhere(e.target.value)}>
                <option value="">{u.anywhere}</option>
                {places.length > 0 && (
                  <optgroup label={u.nearTown}>
                    {places.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </optgroup>
                )}
                {regions.length > 0 && (
                  <optgroup label={u.region}>
                    {regions.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </optgroup>
                )}
              </select>
            </label>
            <label className="mt-4 block text-sm font-semibold">
              {u.date}
              <input type="date" min={today} className={field} value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
            <label className="mt-4 block text-sm font-semibold">
              {u.guests}
              <select className={field} value={guests} onChange={(e) => setGuests(Number(e.target.value))}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20].map((n) => (
                  <option key={n} value={n}>{guestsLabel(n)}</option>
                ))}
              </select>
            </label>
            <button type="submit" className="mt-6 h-12 w-full rounded-xl bg-wine font-semibold text-white">
              {u.search}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
