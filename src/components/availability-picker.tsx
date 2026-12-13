"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { availableSlots, WINERY_TZ, type Schedule } from "@/lib/availability";
import type { Lang } from "@/lib/catalog-types";
import { fill, nowMs } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n-types";
import { RequestForm } from "./request-form";

const noop = () => () => {};
const DAYS_SHOWN = 21;

/**
 * Lets the guest pick a group size, a date and a start time.
 * Times depend on the current moment, so they are computed only in the browser
 * (the server-rendered page shows the empty frame, then fills in).
 */
export function AvailabilityPicker({
  winerySlug,
  experienceSlug,
  schedule,
  durationMinutes,
  minGuests,
  maxGuests,
  lang,
  dict,
}: {
  winerySlug: string;
  experienceSlug: string;
  schedule: Schedule;
  durationMinutes: number;
  minGuests: number;
  maxGuests: number;
  lang: Lang;
  dict: Dictionary;
}) {
  const a = dict.winery.availability;
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const [guests, setGuests] = useState(Math.max(2, minGuests) > maxGuests ? minGuests : Math.max(2, minGuests));
  const [date, setDate] = useState<string | null>(null);
  const [startsAt, setStartsAt] = useState<string | null>(null);
  const [requesting, setRequesting] = useState(false);
  // Without a weekly schedule the guest proposes a date and time and the winery confirms.
  const [freeDate, setFreeDate] = useState("");
  const [freeTime, setFreeTime] = useState("");
  const locale = lang === "en" ? "en-US" : lang;

  const slots = useMemo(
    () => (mounted ? availableSlots(schedule, durationMinutes, { days: DAYS_SHOWN, guests }) : []),
    [mounted, schedule, durationMinutes, guests],
  );
  const dates = [...new Set(slots.map((s) => s.date))];
  const activeDate = date && dates.includes(date) ? date : dates[0] ?? null;
  const times = slots.filter((s) => s.date === activeDate);
  const chosen = slots.find((s) => s.startsAt === startsAt) ?? null;

  const fmtDay = (d: string) =>
    new Intl.DateTimeFormat(locale, { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).format(
      new Date(`${d}T12:00:00Z`),
    );
  const fmtTime = (iso: string) =>
    new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone: WINERY_TZ }).format(new Date(iso));

  const chip = (on: boolean) =>
    `shrink-0 rounded-xl border px-3 py-2 text-sm font-semibold ${on ? "border-wine bg-wine text-white" : "border-line bg-background hover:border-wine-light"}`;

  const hasSchedule = schedule.rules.length > 0;
  const r = dict.winery.request;
  const formProps = { winerySlug, experienceSlug, guests, lang, dict };
  const requestButton = (
    <button
      type="button"
      onClick={() => setRequesting(true)}
      className="mt-3 min-h-12 w-full rounded-xl bg-wine px-6 font-semibold text-white sm:w-auto"
    >
      {hasSchedule ? r.cta : r.ctaNoSchedule}
    </button>
  );
  const tomorrow = new Date(nowMs() + 86_400_000).toISOString().slice(0, 10);

  return (
    <div className="mt-4 rounded-2xl bg-panel p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="font-semibold">{hasSchedule ? a.title : r.titleNoSchedule}</h4>
        <label className="flex items-center gap-2 text-sm">
          {a.guests}
          <select
            value={guests}
            onChange={(e) => {
              setGuests(Number(e.target.value));
              setRequesting(false);
            }}
            className="rounded-lg border border-line bg-background px-2 py-1"
          >
            {Array.from({ length: maxGuests - minGuests + 1 }, (_, i) => minGuests + i).map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
      </div>

      {!hasSchedule ? (
        <>
          <p className="mt-2 text-sm text-muted">{r.noScheduleIntro}</p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="text-sm font-semibold">
              {r.date}
              <input
                type="date"
                min={tomorrow}
                value={freeDate}
                onChange={(e) => {
                  setFreeDate(e.target.value);
                  setRequesting(false);
                }}
                className="mt-1 w-full rounded-xl border border-line bg-background px-3 py-2 font-normal"
              />
            </label>
            <label className="text-sm font-semibold">
              {r.time}
              <input
                type="time"
                step={900}
                value={freeTime}
                onChange={(e) => {
                  setFreeTime(e.target.value);
                  setRequesting(false);
                }}
                className="mt-1 w-full rounded-xl border border-line bg-background px-3 py-2 font-normal"
              />
            </label>
          </div>
          <p className="mt-2 text-xs text-muted">{a.localTime}</p>
          {freeDate && freeTime && (requesting ? (
            <RequestForm
              {...formProps}
              date={freeDate}
              time={freeTime}
              summary={fill(a.selected, { when: `${fmtDay(freeDate)}, ${freeTime}`, n: guests })}
            />
          ) : (
            requestButton
          ))}
        </>
      ) : !mounted ? (
        <div className="mt-3 h-11 animate-pulse rounded-xl bg-background" />
      ) : dates.length === 0 ? (
        <p className="mt-3 text-sm text-muted">{a.noDates}</p>
      ) : (
        <>
          <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1" role="listbox" aria-label={a.title}>
            {dates.map((d) => (
              <button
                key={d}
                type="button"
                role="option"
                aria-selected={d === activeDate}
                onClick={() => {
                  setDate(d);
                  setStartsAt(null);
                  setRequesting(false);
                }}
                className={chip(d === activeDate)}
              >
                {fmtDay(d)}
              </button>
            ))}
          </div>
          <p className="mt-3 text-sm font-semibold">{a.times}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {times.map((s) => (
              <button key={s.startsAt} type="button" onClick={() => {
                setStartsAt(s.startsAt);
                setRequesting(false);
              }} className={chip(s.startsAt === startsAt)}>
                {fmtTime(s.startsAt)}
                {s.remaining <= 4 && <span className="ml-1 font-normal opacity-80">· {fill(a.left, { n: s.remaining })}</span>}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">{a.localTime}</p>
          {chosen &&
            (requesting ? (
              <RequestForm
                {...formProps}
                startsAt={chosen.startsAt}
                summary={fill(a.selected, { when: `${fmtDay(chosen.date)}, ${fmtTime(chosen.startsAt)}`, n: guests })}
              />
            ) : (
              <>
                <p className="mt-3 rounded-xl bg-background px-3 py-2 text-sm">
                  {fill(a.selected, { when: `${fmtDay(chosen.date)}, ${fmtTime(chosen.startsAt)}`, n: guests })}
                </p>
                {requestButton}
              </>
            ))}
        </>
      )}
    </div>
  );
}
