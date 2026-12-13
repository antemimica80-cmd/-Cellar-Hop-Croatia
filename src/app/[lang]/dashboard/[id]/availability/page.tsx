import { Check, Field, Section, Select, Submit, Text } from "@/components/form-fields";
import { Flash } from "@/components/flash";
import { availableSlots, WEEKDAYS_HR, WINERY_TZ } from "@/lib/availability";
import { requireSession } from "@/lib/dashboard";
import { addAvailability, addBlockedDates, deleteAvailability, deleteBlockedDate } from "../../actions";

export default async function AvailabilityPage({ params, searchParams }: PageProps<"/[lang]/dashboard/[id]/availability">) {
  const { lang, id } = await params;
  const s = await requireSession(lang);
  const today = new Date().toISOString().slice(0, 10);
  const [{ data: exps }, { data: blocked }] = await Promise.all([
    s.supabase
      .from("experiences")
      .select(
        "id, title_hr, title_en, duration_minutes, min_notice_hours, is_active, availability_rules ( id, weekday, start_time, end_time, slot_every_minutes, capacity, valid_from, valid_to )",
      )
      .eq("winery_id", id)
      .order("created_at"),
    s.supabase.from("blocked_dates").select("id, day, reason, experience_id").eq("winery_id", id).gte("day", today).order("day"),
  ]);
  const title = (e: { title_hr: string | null; title_en: string }) => e.title_hr ?? e.title_en;
  const hm = (t: string) => String(t).slice(0, 5);
  const fmtSlot = (iso: string) =>
    new Intl.DateTimeFormat("hr", { weekday: "short", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit", timeZone: WINERY_TZ }).format(new Date(iso));

  if (!exps?.length) {
    return (
      <>
        <Flash searchParams={searchParams} />
        <p className="text-muted">Prvo dodajte degustaciju na kartici Degustacije, pa ovdje postavite termine.</p>
      </>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <Flash searchParams={searchParams} />

      {exps.map((e) => {
        const rules = [...(e.availability_rules ?? [])].sort((a, b) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time));
        const preview = availableSlots(
          {
            rules: rules.map((r) => ({ weekday: r.weekday, start: hm(r.start_time), end: hm(r.end_time), every: r.slot_every_minutes, capacity: r.capacity, validFrom: r.valid_from, validTo: r.valid_to })),
            blockedDays: (blocked ?? []).filter((b) => !b.experience_id || b.experience_id === e.id).map((b) => b.day),
            booked: {},
            minNoticeHours: e.min_notice_hours,
          },
          e.duration_minutes,
          { days: 14 },
        ).slice(0, 8);
        return (
          <Section key={e.id} title={`${title(e)}${e.is_active ? "" : " (isključena)"}`}>
            {rules.length ? (
              <ul className="divide-y divide-line rounded-xl border border-line text-sm">
                {rules.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                    <span>
                      <span className="font-semibold capitalize">{WEEKDAYS_HR[r.weekday - 1]}</span> {hm(r.start_time)}–{hm(r.end_time)}, svakih {r.slot_every_minutes} min, {r.capacity} mjesta
                      {(r.valid_from || r.valid_to) && <span className="text-muted"> · vrijedi {r.valid_from ?? "…"} do {r.valid_to ?? "…"}</span>}
                    </span>
                    <form action={deleteAvailability}>
                      <input type="hidden" name="lang" value={lang} />
                      <input type="hidden" name="winery_id" value={id} />
                      <input type="hidden" name="rule_id" value={r.id} />
                      <button className="text-red-700 hover:underline">Obriši</button>
                    </form>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">Još nema termina. Gosti zasad mogu samo poslati upit.</p>
            )}
            {preview.length > 0 && (
              <p className="text-sm text-muted">
                Gosti sada vide npr.: {preview.map((p) => fmtSlot(p.startsAt)).join(" · ")}
              </p>
            )}
          </Section>
        );
      })}

      <Section title="Dodaj tjedni raspored">
        <form action={addAvailability} className="flex flex-col gap-4">
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="winery_id" value={id} />
          <div>
            <p className="text-sm font-semibold">Za degustacije</p>
            <div className="mt-2 flex flex-col gap-2">
              {exps.map((e) => (
                <Check key={e.id} name="experience_id" value={e.id} label={`${title(e)} (${e.duration_minutes} min)`} defaultChecked={exps.length === 1} />
              ))}
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold">Dani</p>
            <div className="mt-2 flex flex-wrap gap-4">
              {WEEKDAYS_HR.map((d, i) => (
                <Check key={d} name="weekday" value={String(i + 1)} label={d} defaultChecked={i < 6} />
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Prvi termin od"><Text name="start_time" type="time" required defaultValue="10:00" /></Field>
            <Field label="Zadnja degustacija završava do"><Text name="end_time" type="time" required defaultValue="18:00" /></Field>
            <Field label="Novi termin svakih (minuta)" hint="Npr. 120 znači 10:00, 12:00, 14:00…">
              <Select name="slot_every_minutes" defaultValue="120">
                {[30, 60, 90, 120, 180, 240].map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </Select>
            </Field>
            <Field label="Mjesta po terminu" hint="Ukupno gostiju u jednom terminu, svih grupa zajedno.">
              <Text name="capacity" type="number" min={1} max={200} required defaultValue={12} />
            </Field>
            <Field label="Vrijedi od (neobavezno)" hint="Npr. samo za sezonu."><Text name="valid_from" type="date" /></Field>
            <Field label="Vrijedi do (neobavezno)"><Text name="valid_to" type="date" /></Field>
          </div>
          <div><Submit>Dodaj raspored</Submit></div>
        </form>
      </Section>

      <Section title="Zatvoreni dani">
        {(blocked ?? []).length > 0 && (
          <ul className="divide-y divide-line rounded-xl border border-line text-sm">
            {(blocked ?? []).map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-2 p-3">
                <span>
                  {b.day}
                  {b.experience_id ? ` · samo ${title(exps.find((e) => e.id === b.experience_id) ?? { title_hr: "degustacija", title_en: "" })}` : " · cijela vinarija"}
                  {b.reason && <span className="text-muted"> · {b.reason}</span>}
                </span>
                <form action={deleteBlockedDate}>
                  <input type="hidden" name="lang" value={lang} />
                  <input type="hidden" name="winery_id" value={id} />
                  <input type="hidden" name="blocked_id" value={b.id} />
                  <button className="text-red-700 hover:underline">Obriši</button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <form action={addBlockedDates} className="flex flex-col gap-4">
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="winery_id" value={id} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Od"><Text name="from" type="date" required /></Field>
            <Field label="Do (za jedan dan ostavite prazno)"><Text name="to" type="date" /></Field>
            <Field label="Što je zatvoreno">
              <Select name="experience_id" defaultValue="">
                <option value="">Cijela vinarija</option>
                {exps.map((e) => (
                  <option key={e.id} value={e.id}>{title(e)}</option>
                ))}
              </Select>
            </Field>
            <Field label="Razlog (vidite samo vi)"><Text name="reason" placeholder="npr. berba, privatni događaj" /></Field>
          </div>
          <div><Submit>Zatvori dane</Submit></div>
        </form>
      </Section>
    </div>
  );
}
