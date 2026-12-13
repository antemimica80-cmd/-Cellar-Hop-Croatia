"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { capacityAt, toRule, zonedToUtc } from "@/lib/availability";
import { filterContact } from "@/lib/contact-filter";
import { slugify } from "@/lib/dashboard";
import { translateStory } from "@/lib/translate";
import { composeExperience, gettingThere, GUIDE_LANGUAGES, INCLUDES, km, TASTING_TYPES } from "@/lib/winery-options";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// Every action re-checks the session. Row Level Security decides what each user
// may change; a database trigger keeps status and commission admin-only.

const str = (fd: FormData, k: string) => {
  const v = String(fd.get(k) ?? "").trim();
  return v === "" ? null : v;
};
const num = (fd: FormData, k: string) => {
  const v = str(fd, k);
  if (v === null) return null;
  const n = Number(v.replace(",", "."));
  return Number.isFinite(n) ? n : null;
};
const bool = (fd: FormData, k: string) => fd.get(k) === "1";
const lang = (fd: FormData) => (["en", "de", "hr"].includes(String(fd.get("lang"))) ? String(fd.get("lang")) : "hr");

async function session() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) throw new Error("Not signed in");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.claims.sub).single();
  return { supabase, userId: data.claims.sub, isAdmin: profile?.role === "admin" };
}

function done(fd: FormData, path: string, msg = "saved"): never {
  revalidatePath("/[lang]", "layout"); // public catalog pages pick up the change
  redirect(`/${lang(fd)}/dashboard${path}?msg=${msg}`);
}

function fail(fd: FormData, path: string, error: { message: string } | null): void {
  if (error) redirect(`/${lang(fd)}/dashboard${path}?error=${encodeURIComponent(error.message)}`);
}

// ---------------------------------------------------------------------------
// Wineries
// ---------------------------------------------------------------------------

export async function createWinery(fd: FormData) {
  const { supabase, isAdmin } = await session();
  if (!isAdmin) throw new Error("Admin only");
  const name = str(fd, "name");
  if (!name) return fail(fd, "", { message: "Upišite naziv vinarije." });
  const id = randomUUID();
  const { error } = await supabase.from("wineries").insert({ id, name, slug: `${slugify(name)}-${id.slice(0, 4)}` });
  fail(fd, "", error);
  await supabase.from("winery_private").insert({ winery_id: id });
  done(fd, `/${id}`, "created");
}

export async function updateProfile(fd: FormData) {
  const { supabase } = await session();
  const id = String(fd.get("winery_id"));
  const { error } = await supabase
    .from("wineries")
    .update({
      name: str(fd, "name") ?? undefined,
      location_id: num(fd, "location_id"),
      approx_lat: num(fd, "approx_lat"),
      approx_lng: num(fd, "approx_lng"),
      story_hr: str(fd, "story_hr"),
      story_en: str(fd, "story_en"),
      story_de: str(fd, "story_de"),
      getting_there_en: str(fd, "getting_there_en"),
      getting_there_de: str(fd, "getting_there_de"),
      getting_there_hr: str(fd, "getting_there_hr"),
      founded_year: num(fd, "founded_year"),
      wheelchair_access: bool(fd, "wheelchair_access"),
      free_parking: bool(fd, "free_parking"),
      wine_shop: bool(fd, "wine_shop"),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  fail(fd, `/${id}/advanced`, error);

  const priv = await supabase.from("winery_private").upsert({
    winery_id: id,
    address: str(fd, "address"),
    lat: num(fd, "lat"),
    lng: num(fd, "lng"),
    directions_en: str(fd, "directions_en"),
    directions_de: str(fd, "directions_de"),
    phone: str(fd, "phone"),
    email: str(fd, "email"),
    oib: str(fd, "oib"),
    in_vat_system: fd.get("in_vat_system") === "" ? null : bool(fd, "in_vat_system"),
  });
  fail(fd, `/${id}/advanced`, priv.error);

  const places = fd.getAll("popular_place_id").map(Number).filter(Boolean);
  await supabase.from("winery_popular_places").delete().eq("winery_id", id);
  if (places.length) {
    const ins = await supabase
      .from("winery_popular_places")
      .insert(places.map((popular_place_id) => ({ winery_id: id, popular_place_id })));
    fail(fd, `/${id}/advanced`, ins.error);
  }
  done(fd, `/${id}/advanced`);
}

/**
 * Step 1 of the simple setup: name, address (found on the map while typing),
 * contacts, a few tick boxes and an optional short story in Croatian.
 */
export async function saveWineryBasics(fd: FormData) {
  const { supabase } = await session();
  const id = String(fd.get("winery_id"));
  const back = `/${id}/winery`;
  const name = str(fd, "name");
  if (!name) return fail(fd, back, { message: "Upišite naziv vinarije." });
  const lat = num(fd, "lat");
  const lng = num(fd, "lng");
  const place = str(fd, "place");
  const hasPoint = lat !== null && lng !== null && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

  const storyHr = str(fd, "story_hr");
  const update: Record<string, unknown> = {
    name,
    story_hr: storyHr,
    founded_year: num(fd, "founded_year"),
    wheelchair_access: bool(fd, "wheelchair_access"),
    free_parking: bool(fd, "free_parking"),
    wine_shop: bool(fd, "wine_shop"),
    updated_at: new Date().toISOString(),
  };
  let nearPlaces: number[] = [];
  if (hasPoint) {
    // Public map shows the area only (about 1 km), never the house.
    update.approx_lat = Math.round(lat * 100) / 100;
    update.approx_lng = Math.round(lng * 100) / 100;
    const [{ data: locs }, { data: popular }] = await Promise.all([
      supabase.from("locations").select("id, level, lat, lng"),
      supabase.from("popular_places").select("id, lat, lng"),
    ]);
    // The most specific catalog location nearby, otherwise the nearest region.
    const scored = (locs ?? [])
      .filter((l) => l.lat != null && l.lng != null)
      .map((l) => ({ ...l, d: km(lat, lng, l.lat!, l.lng!) }));
    const close = scored.filter((l) => l.level > 1 && l.d < 20).sort((a, b) => b.level - a.level || a.d - b.d)[0];
    const region = scored.filter((l) => l.level === 1).sort((a, b) => a.d - b.d)[0];
    update.location_id = (close ?? region)?.id ?? null;
    nearPlaces = (popular ?? []).filter((p) => km(lat, lng, p.lat, p.lng) <= 60).map((p) => p.id);
    if (place) Object.assign(update, gettingThere(place));
  }
  // Guests read the story in English or German: translate it when it changed.
  const { data: before } = await supabase.from("wineries").select("story_hr").eq("id", id).maybeSingle();
  if (storyHr !== (before?.story_hr ?? null)) {
    const t = storyHr ? await translateStory(storyHr) : null;
    update.story_en = t?.en ?? null;
    update.story_de = t?.de ?? null;
  }
  const { error } = await supabase.from("wineries").update(update).eq("id", id);
  fail(fd, back, error);

  const priv = await supabase.from("winery_private").upsert({
    winery_id: id,
    address: str(fd, "address"),
    ...(hasPoint ? { lat, lng } : {}),
    phone: str(fd, "phone"),
    email: str(fd, "email"),
  });
  fail(fd, back, priv.error);

  // Popular places: what the winemaker ticked, or else everything within an hour or so.
  const ticked = fd.getAll("popular_place_id").map(Number).filter(Boolean);
  const places = ticked.length ? ticked : nearPlaces;
  if (places.length) {
    await supabase.from("winery_popular_places").delete().eq("winery_id", id);
    const ins = await supabase.from("winery_popular_places").insert(places.map((popular_place_id) => ({ winery_id: id, popular_place_id })));
    fail(fd, back, ins.error);
  }
  done(fd, `/${id}`, "saved");
}

/** Winery asks for review (draft → pending); admin approves or suspends. */
export async function setStatus(fd: FormData) {
  const { supabase, isAdmin } = await session();
  const id = String(fd.get("winery_id"));
  const status = String(fd.get("status"));
  if (!isAdmin && status !== "pending") throw new Error("Admin only");
  if (!["draft", "pending", "approved", "suspended"].includes(status)) throw new Error("Bad status");
  const { error } = await supabase
    .from("wineries")
    .update({ status, ...(status === "approved" ? { approved_at: new Date().toISOString() } : {}) })
    .eq("id", id);
  fail(fd, `/${id}`, error);
  done(fd, `/${id}`, status);
}

export async function setCommission(fd: FormData) {
  const { supabase, isAdmin } = await session();
  if (!isAdmin) throw new Error("Admin only");
  const id = String(fd.get("winery_id"));
  const pct = num(fd, "commission_pct");
  if (pct === null || pct < 12 || pct > 15) return fail(fd, `/${id}/access`, { message: "Provizija mora biti između 12 i 15 %." });
  const { error } = await supabase.from("wineries").update({ commission_bps: Math.round(pct * 100) }).eq("id", id);
  fail(fd, `/${id}/access`, error);
  done(fd, `/${id}/access`);
}

// ---------------------------------------------------------------------------
// Experiences
// ---------------------------------------------------------------------------

export async function saveExperience(fd: FormData) {
  const { supabase } = await session();
  const wineryId = String(fd.get("winery_id"));
  const expId = str(fd, "experience_id");
  const back = expId ? `/${wineryId}/experiences/${expId}/advanced` : `/${wineryId}/experiences`;
  const titleEn = str(fd, "title_en");
  const price = num(fd, "price_eur");
  const duration = num(fd, "duration_minutes");
  const minG = num(fd, "min_guests") ?? 1;
  const maxG = num(fd, "max_guests");
  if (!titleEn || price === null || price <= 0 || !duration || !maxG || maxG < minG) {
    return fail(fd, back, { message: "Provjerite naziv na engleskom, cijenu, trajanje i broj gostiju." });
  }
  const languages = fd.getAll("languages").map(String);
  const row = {
    winery_id: wineryId,
    title_en: titleEn,
    title_de: str(fd, "title_de"),
    title_hr: str(fd, "title_hr"),
    description_en: str(fd, "description_en"),
    description_de: str(fd, "description_de"),
    duration_minutes: duration,
    price_cents: Math.round(price * 100),
    min_guests: minG,
    max_guests: maxG,
    food_included: bool(fd, "food_included"),
    languages: languages.length ? languages : ["en"],
    booking_mode: String(fd.get("booking_mode") ?? "request"),
    instant_after_days: num(fd, "instant_after_days") ?? 2,
    min_notice_hours: Math.min(168, Math.max(0, num(fd, "min_notice_hours") ?? 12)),
    is_active: bool(fd, "is_active"),
    includes_en: str(fd, "includes_en"),
    includes_de: str(fd, "includes_de"),
    includes_hr: str(fd, "includes_hr"),
    private_available: bool(fd, "private_available"),
    transfer_available: bool(fd, "transfer_available"),
    transfer_note_en: str(fd, "transfer_note_en"),
    transfer_note_de: str(fd, "transfer_note_de"),
    transfer_note_hr: str(fd, "transfer_note_hr"),
  };
  const id = expId ?? randomUUID();
  const { error } = expId
    ? await supabase.from("experiences").update(row).eq("id", expId)
    : await supabase.from("experiences").insert({ ...row, id, slug: `${slugify(titleEn)}-${id.slice(0, 4)}` });
  fail(fd, back, error);

  const wineIds = fd.getAll("wine_id").map(String);
  await supabase.from("experience_wines").delete().eq("experience_id", id);
  if (wineIds.length) {
    const ins = await supabase.from("experience_wines").insert(wineIds.map((wine_id) => ({ experience_id: id, wine_id })));
    fail(fd, back, ins.error);
  }
  done(fd, `/${wineryId}/experiences/${id}/advanced`);
}

/**
 * Step 2 of the simple setup: a tasting made of clicks. The guest-facing title and
 * "what's included" list are composed in English, German and Croatian.
 */
export async function saveSimpleExperience(fd: FormData) {
  const { supabase } = await session();
  const wineryId = String(fd.get("winery_id"));
  const expId = str(fd, "experience_id");
  const back = expId ? `/${wineryId}/experiences/${expId}` : `/${wineryId}/experiences/new`;
  const type = String(fd.get("type") ?? "");
  const wines = num(fd, "wines");
  const duration = num(fd, "duration_minutes");
  const price = num(fd, "price_other") ?? num(fd, "price_eur");
  const minG = num(fd, "min_guests") ?? 1;
  const maxG = num(fd, "max_guests");
  if (!TASTING_TYPES[type] || !wines || !duration || !price || price <= 0 || !maxG) {
    return fail(fd, back, { message: "Odaberite vrstu, broj vina, trajanje, cijenu i najveći broj gostiju." });
  }
  if (maxG < minG) return fail(fd, back, { message: "Najveći broj gostiju mora biti veći od najmanjeg." });
  const includes = fd.getAll("includes").map(String).filter((k) => INCLUDES[k]);
  const languages = fd.getAll("languages").map(String).filter((l) => GUIDE_LANGUAGES[l]);
  const setup = { type, wines, includes };
  const row = {
    winery_id: wineryId,
    ...composeExperience(setup),
    description_en: null,
    description_de: null,
    setup,
    duration_minutes: duration,
    price_cents: Math.round(price * 100),
    min_guests: minG,
    max_guests: maxG,
    languages: languages.length ? languages : ["en"],
    private_available: bool(fd, "private_available"),
    transfer_available: bool(fd, "transfer_available"),
    is_active: bool(fd, "is_active"),
  };
  const id = expId ?? randomUUID();
  const { error } = expId
    ? await supabase.from("experiences").update(row).eq("id", expId)
    : await supabase.from("experiences").insert({ ...row, id, slug: `${slugify(row.title_en)}-${id.slice(0, 4)}` });
  fail(fd, back, error);
  done(fd, `/${wineryId}/experiences`, "saved");
}

export async function deleteExperience(fd: FormData) {
  const { supabase } = await session();
  const wineryId = String(fd.get("winery_id"));
  const { error } = await supabase.from("experiences").delete().eq("id", String(fd.get("experience_id")));
  // Experiences with bookings cannot be deleted (foreign key): deactivate them instead.
  fail(fd, `/${wineryId}/experiences`, error && { message: "Degustacija ima rezervacije. Isključite je umjesto brisanja." });
  done(fd, `/${wineryId}/experiences`, "deleted");
}

// ---------------------------------------------------------------------------
// Wines
// ---------------------------------------------------------------------------

export async function saveWine(fd: FormData) {
  const { supabase } = await session();
  const wineryId = String(fd.get("winery_id"));
  const name = str(fd, "name");
  if (!name) return fail(fd, `/${wineryId}/wines`, { message: "Upišite naziv vina." });
  const id = randomUUID();
  const { error } = await supabase.from("wines").insert({
    id,
    winery_id: wineryId,
    name,
    vintage: num(fd, "vintage"),
    color: str(fd, "color"),
    description_en: str(fd, "description_en"),
    description_de: str(fd, "description_de"),
    awards: str(fd, "awards"),
  });
  fail(fd, `/${wineryId}/wines`, error);
  const grapes = fd.getAll("grape_id").map(Number).filter(Boolean);
  if (grapes.length) {
    const ins = await supabase.from("wine_grapes").insert(grapes.map((g) => ({ wine_id: id, grape_variety_id: g })));
    fail(fd, `/${wineryId}/wines`, ins.error);
  }
  done(fd, `/${wineryId}/wines`);
}

export async function deleteWine(fd: FormData) {
  const { supabase } = await session();
  const wineryId = String(fd.get("winery_id"));
  const { error } = await supabase.from("wines").delete().eq("id", String(fd.get("wine_id")));
  fail(fd, `/${wineryId}/wines`, error);
  done(fd, `/${wineryId}/wines`, "deleted");
}

// ---------------------------------------------------------------------------
// Photos
// ---------------------------------------------------------------------------

/**
 * Photos are uploaded from the browser straight to Supabase Storage (Vercel caps
 * request bodies at 4.5 MB); this action only records the uploaded paths.
 */
export async function registerPhotos(wineryId: string, paths: string[], tags: string[]) {
  const { supabase } = await session();
  const clean = paths.filter((p) => p.startsWith(`${wineryId}/`) && !p.includes(".."));
  if (!clean.length) return { error: "Nema fotografija." };
  const allowedTags = ["tasting", "winemaker", "winery", "vineyard", "cellar"];
  const { error } = await supabase.from("photos").insert(
    clean.map((storage_path) => ({ winery_id: wineryId, storage_path, tags: tags.filter((t) => allowedTags.includes(t)) })),
  );
  if (error) return { error: error.message };
  revalidatePath("/[lang]", "layout");
  return { error: null };
}

export async function setCoverPhoto(fd: FormData) {
  const { supabase } = await session();
  const wineryId = String(fd.get("winery_id"));
  await supabase.from("photos").update({ is_cover: false }).eq("winery_id", wineryId).eq("is_cover", true);
  const { error } = await supabase.from("photos").update({ is_cover: true }).eq("id", String(fd.get("photo_id")));
  fail(fd, `/${wineryId}/photos`, error);
  done(fd, `/${wineryId}/photos`);
}

export async function deletePhoto(fd: FormData) {
  const { supabase } = await session();
  const wineryId = String(fd.get("winery_id"));
  const { data: photo } = await supabase.from("photos").select("storage_path").eq("id", String(fd.get("photo_id"))).single();
  if (photo) await supabase.storage.from("winery-photos").remove([photo.storage_path]);
  const { error } = await supabase.from("photos").delete().eq("id", String(fd.get("photo_id")));
  fail(fd, `/${wineryId}/photos`, error);
  done(fd, `/${wineryId}/photos`, "deleted");
}

// ---------------------------------------------------------------------------
// Access (admin): invite a winemaker by email and link them to the winery
// ---------------------------------------------------------------------------

export async function inviteMember(fd: FormData) {
  const { isAdmin } = await session();
  if (!isAdmin) throw new Error("Admin only");
  const wineryId = String(fd.get("winery_id"));
  const back = `/${wineryId}/access`;
  const email = str(fd, "email")?.toLowerCase();
  if (!email?.includes("@")) return fail(fd, back, { message: "Upišite ispravan e-mail." });

  const admin = createAdminClient();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  let userId: string | undefined;
  const invited = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${site}/auth/confirm?next=/hr/dashboard`,
  });
  if (invited.data.user) {
    userId = invited.data.user.id;
  } else {
    // Already registered: find the existing account.
    for (let page = 1; !userId && page <= 20; page++) {
      const { data } = await admin.auth.admin.listUsers({ page, perPage: 200 });
      userId = data.users.find((u) => u.email?.toLowerCase() === email)?.id;
      if (data.users.length < 200) break;
    }
  }
  if (!userId) return fail(fd, back, invited.error ?? { message: "Korisnik nije pronađen." });
  const { error } = await admin.from("winery_members").upsert({ winery_id: wineryId, user_id: userId });
  fail(fd, back, error);
  done(fd, back, "invited");
}

export async function removeMember(fd: FormData) {
  const { supabase, isAdmin } = await session();
  if (!isAdmin) throw new Error("Admin only");
  const wineryId = String(fd.get("winery_id"));
  const { error } = await supabase
    .from("winery_members")
    .delete()
    .eq("winery_id", wineryId)
    .eq("user_id", String(fd.get("user_id")));
  fail(fd, `/${wineryId}/access`, error);
  done(fd, `/${wineryId}/access`, "deleted");
}

// ---------------------------------------------------------------------------
// Opening hours and closed days
// ---------------------------------------------------------------------------

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function addAvailability(fd: FormData) {
  const { supabase } = await session();
  const wineryId = String(fd.get("winery_id"));
  const back = `/${wineryId}/availability`;
  const experienceIds = fd.getAll("experience_id").map(String);
  const weekdays = fd.getAll("weekday").map(Number).filter((d) => d >= 1 && d <= 7);
  const start = str(fd, "start_time");
  const end = str(fd, "end_time");
  const every = num(fd, "slot_every_minutes");
  const capacity = num(fd, "capacity");
  if (!experienceIds.length || !weekdays.length || !start || !end || !TIME.test(start) || !TIME.test(end) || start >= end) {
    return fail(fd, back, { message: "Odaberite degustaciju, dane i ispravno vrijeme (početak prije kraja)." });
  }
  if (!every || every < 15 || !capacity || capacity < 1) {
    return fail(fd, back, { message: "Razmak između termina mora biti barem 15 minuta, a broj mjesta barem 1." });
  }
  const validFrom = str(fd, "valid_from");
  const validTo = str(fd, "valid_to");
  if (validFrom && validTo && validFrom > validTo) return fail(fd, back, { message: "Datum \"od\" mora biti prije datuma \"do\"." });
  const rows = experienceIds.flatMap((experience_id) =>
    weekdays.map((weekday) => ({
      experience_id,
      weekday,
      start_time: start,
      end_time: end,
      slot_every_minutes: Math.round(every),
      capacity: Math.round(capacity),
      valid_from: validFrom,
      valid_to: validTo,
    })),
  );
  const { error } = await supabase.from("availability_rules").insert(rows);
  fail(fd, back, error);
  done(fd, back);
}

export async function deleteAvailability(fd: FormData) {
  const { supabase } = await session();
  const wineryId = String(fd.get("winery_id"));
  const { error } = await supabase.from("availability_rules").delete().eq("id", Number(fd.get("rule_id")));
  fail(fd, `/${wineryId}/availability`, error);
  done(fd, `/${wineryId}/availability`, "deleted");
}

export async function addBlockedDates(fd: FormData) {
  const { supabase } = await session();
  const wineryId = String(fd.get("winery_id"));
  const back = `/${wineryId}/availability`;
  const from = str(fd, "from");
  const to = str(fd, "to") ?? from;
  if (!from || !to || from > to) return fail(fd, back, { message: "Upišite datum (ili raspon od–do)." });
  const days: string[] = [];
  for (let d = new Date(`${from}T00:00:00Z`); d <= new Date(`${to}T00:00:00Z`) && days.length < 120; d.setUTCDate(d.getUTCDate() + 1)) {
    days.push(d.toISOString().slice(0, 10));
  }
  const experienceId = str(fd, "experience_id");
  const { error } = await supabase
    .from("blocked_dates")
    .insert(days.map((day) => ({ winery_id: wineryId, experience_id: experienceId, day, reason: str(fd, "reason") })));
  fail(fd, back, error);
  done(fd, back);
}

export async function deleteBlockedDate(fd: FormData) {
  const { supabase } = await session();
  const wineryId = String(fd.get("winery_id"));
  const { error } = await supabase.from("blocked_dates").delete().eq("id", Number(fd.get("blocked_id")));
  fail(fd, `/${wineryId}/availability`, error);
  done(fd, `/${wineryId}/availability`, "deleted");
}

// ---------------------------------------------------------------------------
// Guest requests (inquiries)
// ---------------------------------------------------------------------------

/**
 * The winery confirms, declines or suggests another time. The select runs with the
 * user's session, so RLS proves the caller belongs to the winery; writes then use the
 * service key because guests' rows are not writable from the browser.
 */
export async function respondInquiry(fd: FormData) {
  const { supabase } = await session();
  const wineryId = String(fd.get("winery_id"));
  const back = `/${wineryId}/inquiries`;
  const choice = str(fd, "choice");
  const { data: q } = await supabase
    .from("inquiries")
    .select(
      "id, group_id, status, requested_start, guests, expires_at, first_response_at, experience_id, experiences ( max_guests, availability_rules ( weekday, start_time, end_time, slot_every_minutes, capacity, valid_from, valid_to ) )",
    )
    .eq("id", String(fd.get("inquiry_id")))
    .eq("winery_id", wineryId)
    .maybeSingle();
  if (!q) return fail(fd, back, { message: "Upit nije pronađen." });
  if (q.status !== "new" && q.status !== "answered") return fail(fd, back, { message: "Ovaj upit je već zatvoren." });
  if (q.status === "new" && new Date(q.expires_at).getTime() < Date.now()) {
    return fail(fd, back, { message: "Rok za odgovor je istekao. Gost je obaviješten da termin nije potvrđen." });
  }

  const db = createAdminClient();
  const now = new Date().toISOString();
  const update: Record<string, unknown> = { first_response_at: q.first_response_at ?? now };

  if (choice === "accept") {
    if (q.status !== "new") return fail(fd, back, { message: "Predložili ste drugi termin, čeka se odgovor gosta." });
    // Claim the request first, so a double click can't take places twice.
    const { data: claimed } = await db.from("inquiries").update({ ...update, status: "accepted" }).eq("id", q.id).eq("status", "new").select("id");
    if (!claimed?.length) return fail(fd, back, { message: "Ovaj upit je već obrađen." });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- untyped embed
    const x = (q as any).experiences;
    const capacity = capacityAt((x?.availability_rules ?? []).map(toRule), q.requested_start, Math.max(x?.max_guests ?? 0, q.guests));
    const { data: ok } = await db.rpc("reserve_places", {
      p_experience: q.experience_id,
      p_starts: q.requested_start,
      p_capacity: capacity,
      p_guests: q.guests,
    });
    if (!ok) {
      await db.from("inquiries").update({ status: "new" }).eq("id", q.id);
      return fail(fd, back, { message: "Termin je popunjen. Predložite gostu drugi termin." });
    }
    update.status = "accepted";
  } else if (choice === "decline") {
    update.status = "declined";
  } else if (choice === "propose") {
    const date = str(fd, "date");
    const time = str(fd, "time");
    if (!date || !time || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !TIME.test(time)) {
      return fail(fd, back, { message: "Upišite datum i vrijeme novog termina." });
    }
    const offered = zonedToUtc(date, time);
    if (offered.getTime() < Date.now() + 3600_000) return fail(fd, back, { message: "Novi termin mora biti u budućnosti." });
    update.status = "answered";
    update.offered_start = offered.toISOString();
  } else {
    return fail(fd, back, { message: "Odaberite odgovor." });
  }

  if (update.status !== "accepted") {
    const { error } = await db.from("inquiries").update(update).eq("id", q.id);
    fail(fd, back, error);
  } else {
    // A request sent to several wineries: the first confirmation wins, the others close.
    await db.from("inquiries").update({ status: "closed" }).eq("group_id", q.group_id).neq("id", q.id).in("status", ["new", "answered"]);
  }
  const note = str(fd, "message");
  if (note) {
    const clean = filterContact(note.slice(0, 2000));
    await db.from("messages").insert({ inquiry_id: q.id, sender: "winery", body: clean.text, was_filtered: clean.filtered });
  }
  done(fd, back, choice === "accept" ? "accepted" : "sent");
}
