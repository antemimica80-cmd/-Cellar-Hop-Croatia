"use server";

// Guest-side request flow. Guests never write to the database themselves: these actions
// validate everything and write with the service key. The GitHub Pages preview replaces
// this file with a stub (scripts/prepare-pages.mjs).

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { availableSlots, capacityAt, toRule, zonedToUtc, type Schedule } from "@/lib/availability";
import { filterContact } from "@/lib/contact-filter";
import { createAdminClient } from "@/lib/supabase/admin";

/* eslint-disable @typescript-eslint/no-explicit-any -- untyped Supabase rows */

export type InquiryState = {
  status: "idle" | "sent" | "error" | "not_configured";
  error?: "invalid" | "adults" | "guests" | "slot" | "too_many" | "generic";
  link?: string;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const field = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").trim().slice(0, max);

export async function submitInquiry(_prev: InquiryState, fd: FormData): Promise<InquiryState> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) return { status: "not_configured" };
  const lang = ["en", "de", "hr"].includes(field(fd, "lang")) ? field(fd, "lang") : "en";
  if (field(fd, "website")) return { status: "sent", link: `/${lang}` }; // honeypot: bots fill every field

  const name = field(fd, "name", 80);
  const email = field(fd, "email", 200).toLowerCase();
  const phone = field(fd, "phone", 40) || null;
  const guests = Number(field(fd, "guests"));
  if (name.length < 2 || !EMAIL.test(email) || !Number.isInteger(guests)) return { status: "error", error: "invalid" };
  if (fd.get("adults") !== "1") return { status: "error", error: "adults" };

  const db = createAdminClient();
  const { data: exp } = await db
    .from("experiences")
    .select(
      `id, winery_id, min_guests, max_guests, duration_minutes, min_notice_hours, is_active,
       wineries!inner ( slug, status ),
       availability_rules ( weekday, start_time, end_time, slot_every_minutes, capacity, valid_from, valid_to ),
       slots ( starts_at, booked )`,
    )
    .eq("slug", field(fd, "experience"))
    .eq("wineries.slug", field(fd, "winery"))
    .eq("wineries.status", "approved")
    .eq("is_active", true)
    .maybeSingle();
  if (!exp) return { status: "error", error: "generic" };
  const e = exp as any;
  if (guests < e.min_guests || guests > e.max_guests) return { status: "error", error: "guests" };

  // The requested start must be one the winery offers, or (without a schedule) far enough ahead.
  let start: Date;
  if (e.availability_rules?.length) {
    const { data: blocked } = await db
      .from("blocked_dates")
      .select("day, experience_id")
      .eq("winery_id", e.winery_id)
      .gte("day", new Date().toISOString().slice(0, 10));
    const schedule: Schedule = {
      rules: e.availability_rules.map(toRule),
      blockedDays: (blocked ?? []).filter((b) => !b.experience_id || b.experience_id === e.id).map((b) => b.day),
      booked: Object.fromEntries((e.slots ?? []).map((s: any) => [new Date(s.starts_at).toISOString(), s.booked])),
      minNoticeHours: e.min_notice_hours,
    };
    const parsed = Date.parse(field(fd, "starts_at"));
    if (Number.isNaN(parsed)) return { status: "error", error: "slot" };
    const wanted = new Date(parsed).toISOString();
    const ok = availableSlots(schedule, e.duration_minutes, { guests, days: 180 }).some((s) => s.startsAt === wanted);
    if (!ok) return { status: "error", error: "slot" };
    start = new Date(wanted);
  } else {
    const date = field(fd, "date");
    const time = field(fd, "time");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return { status: "error", error: "invalid" };
    start = zonedToUtc(date, time);
    if (start.getTime() < Date.now() + e.min_notice_hours * 3600_000) return { status: "error", error: "slot" };
  }

  // Simple abuse limit: a handful of requests per email address per hour.
  const { count } = await db
    .from("inquiry_groups")
    .select("id", { count: "exact", head: true })
    .eq("guest_email", email)
    .gte("created_at", new Date(Date.now() - 3600_000).toISOString());
  if ((count ?? 0) >= 5) return { status: "error", error: "too_many" };

  const token = randomBytes(24).toString("base64url");
  const { data: group, error: gErr } = await db
    .from("inquiry_groups")
    .insert({ guest_name: name, guest_email: email, guest_phone: phone, guest_locale: lang, access_token: token })
    .select("id")
    .single();
  if (gErr || !group) return { status: "error", error: "generic" };
  const { data: inquiry, error: iErr } = await db
    .from("inquiries")
    .insert({ group_id: group.id, experience_id: e.id, winery_id: e.winery_id, requested_start: start.toISOString(), guests })
    .select("id")
    .single();
  if (iErr || !inquiry) return { status: "error", error: "generic" };

  const note = field(fd, "note", 2000);
  if (note) {
    const clean = filterContact(note);
    await db.from("messages").insert({ inquiry_id: inquiry.id, sender: "guest", body: clean.text, was_filtered: clean.filtered });
  }
  return { status: "sent", link: `/${lang}/requests/${token}` };
}

/** The guest accepts a time the winery suggested, or withdraws the request. */
export async function guestRespond(fd: FormData): Promise<void> {
  const token = field(fd, "token", 100);
  const inquiryId = field(fd, "inquiry_id", 40);
  const choice = field(fd, "choice", 20);
  const db = createAdminClient();
  const { data: group } = await db.from("inquiry_groups").select("id, guest_locale").eq("access_token", token).maybeSingle();
  if (!group) return;
  const { data: inq } = await db
    .from("inquiries")
    .select(
      "id, status, requested_start, offered_start, experience_id, guests, experiences ( max_guests, availability_rules ( weekday, start_time, end_time, slot_every_minutes, capacity, valid_from, valid_to ) )",
    )
    .eq("id", inquiryId)
    .eq("group_id", group.id)
    .maybeSingle();
  if (!inq) return;

  if (choice === "accept_offer" && inq.status === "answered" && inq.offered_start) {
    // Claim first so a double click can't take places twice; undo if the time is full.
    const { data: claimed } = await db
      .from("inquiries")
      .update({ status: "accepted", requested_start: inq.offered_start })
      .eq("id", inq.id)
      .eq("status", "answered")
      .select("id");
    if (claimed?.length) {
      const x = (inq as any).experiences;
      const capacity = capacityAt((x?.availability_rules ?? []).map(toRule), inq.offered_start, Math.max(x?.max_guests ?? 0, inq.guests));
      const { data: ok } = await db.rpc("reserve_places", {
        p_experience: inq.experience_id,
        p_starts: inq.offered_start,
        p_capacity: capacity,
        p_guests: inq.guests,
      });
      if (ok) {
        await db.from("inquiries").update({ status: "closed" }).eq("group_id", group.id).neq("id", inq.id).in("status", ["new", "answered"]);
      } else {
        // Someone else took the last places: the winery has to suggest another time.
        await db.from("inquiries").update({ status: "new", requested_start: inq.requested_start, offered_start: null, expires_at: new Date(Date.now() + 86_400_000).toISOString() }).eq("id", inq.id);
      }
    }
  } else if (choice === "withdraw" && ["new", "answered"].includes(inq.status)) {
    await db.from("inquiries").update({ status: "closed" }).eq("id", inq.id);
  }
  revalidatePath(`/${group.guest_locale}/requests/${token}`);
}
