import { Field, Text } from "@/components/form-fields";
import { Flash } from "@/components/flash";
import { WINERY_TZ } from "@/lib/availability";
import { requireSession } from "@/lib/dashboard";
import { nowMs } from "@/lib/format";
import { respondInquiry } from "../../actions";

/* eslint-disable @typescript-eslint/no-explicit-any -- untyped Supabase rows */

const STATUS_HR: Record<string, string> = {
  new: "Novi",
  answered: "Čeka gosta",
  accepted: "Potvrđeno",
  declined: "Odbijeno",
  expired: "Isteklo",
  closed: "Zatvoreno",
  guest_no_reply: "Gost nije odgovorio",
};

export default async function InquiriesPage({ params, searchParams }: PageProps<"/[lang]/dashboard/[id]/inquiries">) {
  const { lang, id } = await params;
  const s = await requireSession(lang);
  const since = new Date(nowMs() - 30 * 86_400_000).toISOString();
  // RLS limits this to the caller's winery; guests' contact columns are not even readable.
  const { data: rows, error } = await s.supabase
    .from("inquiries")
    .select(
      `id, status, requested_start, offered_start, guests, expires_at, created_at, first_response_at,
       experiences ( title_hr, title_en, duration_minutes ),
       inquiry_groups ( guest_name, guest_locale ),
       messages ( id, sender, body, created_at )`,
    )
    .eq("winery_id", id)
    .gte("created_at", since)
    .order("created_at", { ascending: false });
  if (error) console.error(`Inquiries query failed: ${error.message}`);

  const now = nowMs();
  const list = (rows ?? []).map((q: any) => ({
    ...q,
    status: q.status === "new" && new Date(q.expires_at).getTime() < now ? "expired" : q.status,
  }));
  const open = list.filter((q) => q.status === "new");
  const rest = list.filter((q) => q.status !== "new");
  const fmt = (iso: string) =>
    new Intl.DateTimeFormat("hr", { weekday: "short", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit", timeZone: WINERY_TZ }).format(new Date(iso));
  const zonedDay = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: WINERY_TZ }).format(new Date(iso));
  const zonedTime = (iso: string) =>
    new Intl.DateTimeFormat("en-GB", { timeZone: WINERY_TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));
  const hoursLeft = (iso: string) => Math.max(0, Math.round((new Date(iso).getTime() - now) / 3_600_000));

  const card = (q: any) => {
    const firstName = String(q.inquiry_groups?.guest_name ?? "Gost").split(" ")[0];
    const lang2 = q.inquiry_groups?.guest_locale?.toUpperCase();
    const msgs = [...(q.messages ?? [])].sort((a: any, b: any) => a.created_at.localeCompare(b.created_at));
    return (
      <li key={q.id} className="rounded-2xl border border-line p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-semibold">
              {firstName}, {q.guests} {q.guests === 1 ? "gost" : "gostiju"}
              {lang2 && <span className="ml-2 rounded bg-panel px-1.5 text-xs">{lang2}</span>}
            </p>
            <p className="text-sm text-muted">{q.experiences?.title_hr ?? q.experiences?.title_en}</p>
          </div>
          <span className="rounded-full bg-panel px-3 py-1 text-sm font-semibold">{STATUS_HR[q.status] ?? q.status}</span>
        </div>
        <p className="mt-3">
          <span className="text-muted">Traženi termin: </span>
          <span className="font-semibold">{fmt(q.requested_start)}</span>
        </p>
        {q.offered_start && q.status === "answered" && (
          <p><span className="text-muted">Vi ste predložili: </span><span className="font-semibold">{fmt(q.offered_start)}</span></p>
        )}
        <p className="text-xs text-muted">
          Stiglo {fmt(q.created_at)}
          {q.status === "new" && ` · odgovorite u sljedećih ${hoursLeft(q.expires_at)} h`}
        </p>
        {msgs.length > 0 && (
          <ul className="mt-3 flex flex-col gap-2 text-sm">
            {msgs.map((m: any) => (
              <li key={m.id} className={`rounded-xl p-3 ${m.sender === "guest" ? "bg-panel" : "border border-line"}`}>
                <span className="font-semibold">{m.sender === "guest" ? firstName : "Vi"}: </span>
                {m.body}
              </li>
            ))}
          </ul>
        )}

        {q.status === "new" && (
          <form action={respondInquiry} className="mt-4 flex flex-col gap-3">
            <input type="hidden" name="lang" value={lang} />
            <input type="hidden" name="winery_id" value={id} />
            <input type="hidden" name="inquiry_id" value={q.id} />
            <Field label="Poruka gostu (neobavezno)" hint="Kontakti (telefon, e-mail, poveznice) uklanjaju se do plaćene rezervacije.">
              <Text name="message" maxLength={2000} placeholder="npr. Veselimo se, parking je ispred podruma." />
            </Field>
            <div className="flex flex-wrap gap-3">
              <button name="choice" value="accept" className="min-h-11 rounded-xl bg-wine px-5 font-semibold text-white">
                Potvrdi termin
              </button>
              <button name="choice" value="decline" className="min-h-11 rounded-xl border border-line px-5 font-semibold">
                Odbij
              </button>
            </div>
            <details className="rounded-xl border border-line p-3">
              <summary className="cursor-pointer font-semibold">Predloži drugi termin</summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <Field label="Datum"><Text name="date" type="date" defaultValue={zonedDay(q.requested_start)} /></Field>
                <Field label="Vrijeme"><Text name="time" type="time" defaultValue={zonedTime(q.requested_start)} /></Field>
                <button name="choice" value="propose" className="min-h-11 rounded-xl bg-sea px-5 font-semibold text-white">
                  Pošalji prijedlog
                </button>
              </div>
            </details>
          </form>
        )}
      </li>
    );
  };

  return (
    <div className="flex flex-col gap-8">
      <Flash searchParams={searchParams} />
      <section>
        <h2 className="font-display text-xl font-semibold">Novi upiti</h2>
        <p className="mt-1 text-sm text-muted">
          Gosti čekaju odgovor najviše 24 sata. Brz odgovor podiže vinariju u rezultatima pretrage. Kontakt gosta dobivate uz plaćenu rezervaciju.
        </p>
        {open.length ? (
          <ul className="mt-4 flex flex-col gap-4">{open.map(card)}</ul>
        ) : (
          <p className="mt-4 rounded-xl bg-panel p-4 text-sm">Trenutno nema novih upita.</p>
        )}
      </section>
      {rest.length > 0 && (
        <section>
          <h2 className="font-display text-xl font-semibold">Zadnjih 30 dana</h2>
          <ul className="mt-4 flex flex-col gap-4">{rest.map(card)}</ul>
        </section>
      )}
    </div>
  );
}
