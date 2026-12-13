import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { WINERY_TZ } from "@/lib/availability";
import { guestRespond } from "@/lib/inquiry-actions";
import { fill, nowMs } from "@/lib/format";
import { getDictionary, hasLocale } from "@/lib/i18n";
import { createAdminClient } from "@/lib/supabase/admin";

/* eslint-disable @typescript-eslint/no-explicit-any -- untyped Supabase rows */

export async function generateMetadata({ params }: PageProps<"/[lang]/requests/[token]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  // A private link: keep it out of search engines and don't leak it to other sites.
  return { title: `${dict.requestPage.metaTitle} | Cellar Hop Croatia`, robots: { index: false, follow: false }, referrer: "no-referrer" };
}

/** The guest's private page for a request: no account, the long random link is the key. */
export default async function RequestPage({ params }: PageProps<"/[lang]/requests/[token]">) {
  const { lang, token } = await params;
  if (!hasLocale(lang)) notFound();
  await connection();
  const dict = await getDictionary(lang);
  const p = dict.requestPage;
  const locale = lang === "en" ? "en-US" : lang;
  const when = (iso: string) =>
    new Intl.DateTimeFormat(locale, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: WINERY_TZ }).format(new Date(iso));

  const db = createAdminClient();
  const { data: group } = token.length >= 20
    ? await db
        .from("inquiry_groups")
        .select(
          `id, guest_name,
           inquiries ( id, status, requested_start, offered_start, guests, expires_at, created_at,
             experiences ( title_en, title_de, title_hr ),
             wineries ( name, slug ),
             messages ( id, sender, body, created_at ) )`,
        )
        .eq("access_token", token)
        .maybeSingle()
    : { data: null };

  if (!group) {
    return (
      <main className="mx-auto max-w-xl px-5 py-16">
        <h1 className="font-display text-3xl font-semibold">{p.title}</h1>
        <p className="mt-4 text-muted">{p.notFound}</p>
      </main>
    );
  }

  const inquiries = [...((group as any).inquiries ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const firstName = String(group.guest_name).split(" ")[0];

  return (
    <main className="mx-auto max-w-xl px-5 py-12">
      <h1 className="font-display text-3xl font-semibold">{p.title}</h1>
      <p className="mt-2">{fill(p.hello, { name: firstName })}</p>
      <p className="mt-1 text-sm text-muted">{p.saveLink}</p>

      <div className="mt-8 flex flex-col gap-5">
        {inquiries.map((q: any) => {
          // An unanswered request past its deadline is shown as expired even before the cleanup job runs.
          const status: keyof typeof p.status =
            q.status === "new" && new Date(q.expires_at).getTime() < nowMs() ? "expired" : q.status;
          const title = q.experiences?.[`title_${lang}`] ?? q.experiences?.title_en ?? "";
          const msgs = [...(q.messages ?? [])].sort((a: any, b: any) => a.created_at.localeCompare(b.created_at));
          const tone =
            status === "accepted" ? "bg-olive text-white" : status === "answered" ? "bg-sea text-white" : status === "new" ? "bg-panel" : "bg-line";
          return (
            <article key={q.id} className="rounded-2xl border border-line bg-background p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-semibold">{q.wineries?.name}</h2>
                  <p className="text-sm text-muted">{title}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-sm font-semibold ${tone}`}>{p.status[status]}</span>
              </div>
              <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                <dt className="text-muted">{p.requested}</dt>
                <dd className={q.offered_start && status === "answered" ? "line-through opacity-70" : ""}>
                  {when(q.requested_start)} · {fill(p.guests, { n: q.guests })}
                </dd>
                {q.offered_start && status === "answered" && (
                  <>
                    <dt className="font-semibold">{p.offered}</dt>
                    <dd className="font-semibold">{when(q.offered_start)}</dd>
                  </>
                )}
              </dl>
              <p className="mt-1 text-xs text-muted">{dict.winery.availability.localTime}</p>

              {status === "accepted" && <p className="mt-4 rounded-xl bg-panel p-3 text-sm">{p.acceptedNext}</p>}
              {(status === "declined" || status === "expired") && (
                <p className="mt-4 rounded-xl bg-panel p-3 text-sm">
                  {p.declinedNext}{" "}
                  <Link href={`/${lang}/wineries/${q.wineries?.slug}`} className="font-semibold text-sea underline">
                    {q.wineries?.name}
                  </Link>
                </p>
              )}

              {msgs.length > 0 && (
                <div className="mt-4">
                  <h3 className="text-sm font-semibold">{p.messages}</h3>
                  <ul className="mt-2 flex flex-col gap-2 text-sm">
                    {msgs.map((m: any) => (
                      <li key={m.id} className={`rounded-xl p-3 ${m.sender === "guest" ? "bg-panel" : "border border-line"}`}>
                        <span className="font-semibold">{m.sender === "guest" ? p.fromYou : p.fromWinery}: </span>
                        {m.body}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {(status === "new" || status === "answered") && (
                <div className="mt-4 flex flex-wrap gap-3">
                  {status === "answered" && q.offered_start && (
                    <form action={guestRespond}>
                      <input type="hidden" name="token" value={token} />
                      <input type="hidden" name="inquiry_id" value={q.id} />
                      <input type="hidden" name="choice" value="accept_offer" />
                      <button className="min-h-12 rounded-xl bg-wine px-5 font-semibold text-white">{p.acceptOffer}</button>
                    </form>
                  )}
                  <form action={guestRespond}>
                    <input type="hidden" name="token" value={token} />
                    <input type="hidden" name="inquiry_id" value={q.id} />
                    <input type="hidden" name="choice" value="withdraw" />
                    <button className="min-h-12 rounded-xl border border-line px-5 font-semibold">{p.withdraw}</button>
                  </form>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <Link href={`/${lang}/wineries`} className="mt-8 inline-block font-semibold text-sea underline">
        {p.browse}
      </Link>
    </main>
  );
}
