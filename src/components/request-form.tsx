"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { Lang } from "@/lib/catalog-types";
import type { Dictionary } from "@/lib/i18n-types";
import { submitInquiry, type InquiryState } from "@/lib/inquiry-actions";

const input = "mt-1 w-full rounded-xl border border-line bg-background px-3 py-2 text-base font-normal";

/**
 * The guest's request to the winery: contact details stay with Cellar Hop,
 * the winery sees only the first name, the group size and the message.
 */
export function RequestForm({
  winerySlug,
  experienceSlug,
  guests,
  startsAt,
  date,
  time,
  summary,
  lang,
  dict,
}: {
  winerySlug: string;
  experienceSlug: string;
  guests: number;
  startsAt?: string;
  date?: string;
  time?: string;
  summary: string;
  lang: Lang;
  dict: Dictionary;
}) {
  const r = dict.winery.request;
  const [state, action, pending] = useActionState<InquiryState, FormData>(submitInquiry, { status: "idle" });

  if (state.status === "sent") {
    return (
      <div role="status" className="mt-3 rounded-xl border border-olive/40 bg-background p-4">
        <p className="font-semibold">{r.sentTitle}</p>
        <p className="mt-1 text-sm">{r.sentBody}</p>
        {state.link && (
          <Link href={state.link} className="mt-3 inline-block font-semibold text-sea underline">
            {r.sentLink}
          </Link>
        )}
      </div>
    );
  }

  return (
    <form action={action} className="mt-3 flex flex-col gap-3 rounded-xl bg-background p-4">
      <p className="text-sm font-semibold">{summary}</p>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="winery" value={winerySlug} />
      <input type="hidden" name="experience" value={experienceSlug} />
      <input type="hidden" name="guests" value={guests} />
      {startsAt && <input type="hidden" name="starts_at" value={startsAt} />}
      {date && <input type="hidden" name="date" value={date} />}
      {time && <input type="hidden" name="time" value={time} />}
      {/* Honeypot: hidden from people, bots fill it in. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      <label className="text-sm font-semibold">
        {r.name}
        <input name="name" required minLength={2} maxLength={80} autoComplete="name" className={input} />
      </label>
      <label className="text-sm font-semibold">
        {r.email}
        <input name="email" type="email" required autoComplete="email" className={input} />
      </label>
      <label className="text-sm font-semibold">
        {r.phone}
        <input name="phone" type="tel" autoComplete="tel" className={input} />
        <span className="mt-1 block text-xs font-normal text-muted">{r.phoneHint}</span>
      </label>
      <label className="text-sm font-semibold">
        {r.note}
        <textarea name="note" rows={3} maxLength={2000} placeholder={r.notePlaceholder} className={input} />
      </label>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="adults" value="1" required className="mt-0.5 size-5 shrink-0" />
        {r.adults}
      </label>
      <p className="text-xs text-muted">{r.privacy}</p>
      <button
        type="submit"
        disabled={pending}
        className="min-h-12 rounded-xl bg-wine px-6 font-semibold text-white disabled:opacity-60"
      >
        {pending ? r.sending : r.submit}
      </button>
      {state.status === "error" && (
        <p role="alert" className="text-sm text-red-700">{r.errors[state.error ?? "generic"]}</p>
      )}
      {state.status === "not_configured" && <p role="alert" className="text-sm text-muted">{r.notConfigured}</p>}
    </form>
  );
}
