// Turns a winery's weekly schedule into bookable start times.
// Pure functions, used on the server and in the browser. All wall-clock times are Croatian
// (Europe/Zagreb); start times are returned as UTC ISO strings so they can be stored as timestamptz.

export const WINERY_TZ = "Europe/Zagreb";

export type ScheduleRule = {
  weekday: number; // ISO weekday, 1 = Monday … 7 = Sunday
  start: string; // "10:00"
  end: string; // "18:00": the last tasting must finish by then
  every: number; // minutes between start times
  capacity: number; // guests per start time, all groups together
  validFrom: string | null; // "2027-04-01"
  validTo: string | null;
};

export type Schedule = {
  rules: ScheduleRule[];
  blockedDays: string[]; // "2027-05-01", winery-wide or for this tasting
  booked: Record<string, number>; // UTC ISO start → guests already booked
  minNoticeHours: number;
};

export type Slot = { date: string; time: string; startsAt: string; remaining: number };

const pad = (n: number) => String(n).padStart(2, "0");
const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
const fromMinutes = (min: number) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;

/** Minutes the zone is ahead of UTC at the given instant (Zagreb: 60 in winter, 120 in summer). */
function zoneOffsetMinutes(at: Date, tz: string): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(at)
      .map((p) => [p.type, p.value]),
  );
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return Math.round((asUtc - at.getTime()) / 60000);
}

/** The UTC instant of a wall-clock time in the given zone. */
export function zonedToUtc(date: string, time: string, tz = WINERY_TZ): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  let utc = guess - zoneOffsetMinutes(new Date(guess), tz) * 60000;
  const second = guess - zoneOffsetMinutes(new Date(utc), tz) * 60000; // corrects around DST changes
  if (second !== utc) utc = second;
  return new Date(utc);
}

/** "2027-05-14" for an instant, as seen in the zone. */
export function zonedDate(at: Date, tz = WINERY_TZ): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(at);
}

function addDays(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

const isoWeekday = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay() || 7;
};

/**
 * Start times a group of `guests` can book in the next `days` days.
 * A start time is offered when the tasting fits inside the rule's hours, the day is not blocked,
 * it is at least `minNoticeHours` away and enough places are left.
 */
export function availableSlots(
  schedule: Schedule,
  durationMinutes: number,
  { now = new Date(), days = 60, guests = 1 }: { now?: Date; days?: number; guests?: number } = {},
): Slot[] {
  const out: Slot[] = [];
  const earliest = now.getTime() + schedule.minNoticeHours * 3600_000;
  const blocked = new Set(schedule.blockedDays);
  const today = zonedDate(now);
  for (let i = 0; i <= days; i++) {
    const date = addDays(today, i);
    if (blocked.has(date)) continue;
    const weekday = isoWeekday(date);
    const seen = new Set<string>();
    for (const r of schedule.rules) {
      if (r.weekday !== weekday) continue;
      if ((r.validFrom && date < r.validFrom) || (r.validTo && date > r.validTo)) continue;
      const step = Math.max(15, r.every);
      for (let t = toMinutes(r.start); t + durationMinutes <= toMinutes(r.end); t += step) {
        const time = fromMinutes(t);
        if (seen.has(time)) continue;
        const startsAt = zonedToUtc(date, time).toISOString();
        if (Date.parse(startsAt) < earliest) continue;
        const remaining = r.capacity - (schedule.booked[startsAt] ?? 0);
        if (remaining < guests) continue;
        seen.add(time);
        out.push({ date, time, startsAt, remaining });
      }
    }
  }
  return out.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

export const WEEKDAYS_HR = ["ponedjeljak", "utorak", "srijeda", "četvrtak", "petak", "subota", "nedjelja"];

/** Places per start time at that moment: the largest capacity of the rules that cover it. */
export function capacityAt(rules: ScheduleRule[], startsAt: string, fallback: number): number {
  const at = new Date(startsAt);
  const date = zonedDate(at);
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: WINERY_TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(at);
  const fitting = rules.filter(
    (r) =>
      r.weekday === isoWeekday(date) &&
      r.start <= time &&
      time < r.end &&
      (!r.validFrom || date >= r.validFrom) &&
      (!r.validTo || date <= r.validTo),
  );
  return fitting.length ? Math.max(...fitting.map((r) => r.capacity)) : fallback;
}

/** Rule rows as Supabase returns them → ScheduleRule. */
export const toRule = (r: {
  weekday: number;
  start_time: string;
  end_time: string;
  slot_every_minutes: number;
  capacity: number;
  valid_from: string | null;
  valid_to: string | null;
}): ScheduleRule => ({
  weekday: r.weekday,
  start: String(r.start_time).slice(0, 5),
  end: String(r.end_time).slice(0, 5),
  every: r.slot_every_minutes,
  capacity: r.capacity,
  validFrom: r.valid_from,
  validTo: r.valid_to,
});
