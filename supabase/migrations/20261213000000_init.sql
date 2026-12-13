-- Cellar Hop Croatia: initial schema (phase 0).
-- Mirrors "Tehnička arhitektura i model podataka" in the spec.
-- Money is stored in euro cents (integer). Times are timestamptz, shown in Europe/Zagreb.

create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('admin', 'winery');
create type public.winery_status as enum ('draft', 'pending', 'approved', 'suspended');
create type public.booking_mode as enum ('instant', 'request', 'hybrid');
create type public.inquiry_status as enum (
  'new', 'answered', 'accepted', 'declined', 'expired', 'guest_no_reply', 'closed'
);
create type public.booking_status as enum (
  'awaiting_payment', 'paid', 'change_requested', 'completed', 'paid_out',
  'cancelled_by_guest', 'cancelled_by_winery', 'disputed'
);
create type public.payout_status as enum ('scheduled', 'held', 'sent', 'failed');
create type public.wine_color as enum ('white', 'rose', 'red', 'orange', 'sparkling', 'dessert');
create type public.photo_tag as enum ('tasting', 'winemaker', 'winery', 'vineyard', 'cellar');

-- ---------------------------------------------------------------------------
-- People
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'winery',
  full_name text,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ---------------------------------------------------------------------------
-- Catalog: locations, popular places, grape varieties
-- ---------------------------------------------------------------------------
create table public.locations (
  id bigint generated always as identity primary key,
  parent_id bigint references public.locations (id),
  slug text not null unique,
  name_hr text not null,
  name_en text not null,
  name_de text not null,
  level smallint not null check (level between 1 and 3), -- 1 regija, 2 vinogorje, 3 mjesto/otok
  lat double precision,
  lng double precision,
  map_zoom smallint
);

create table public.popular_places (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name_hr text not null,
  name_en text not null,
  name_de text not null,
  lat double precision not null,
  lng double precision not null,
  map_zoom smallint not null default 10
);

create table public.grape_varieties (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  color public.wine_color not null
);

-- ---------------------------------------------------------------------------
-- Wineries
-- ---------------------------------------------------------------------------
create table public.wineries (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  status public.winery_status not null default 'draft',
  location_id bigint references public.locations (id),
  -- Public, approximate position only. The exact address lives in winery_private.
  approx_lat double precision,
  approx_lng double precision,
  story_en text,
  story_de text,
  story_hr text,
  founded_year smallint,
  wheelchair_access boolean not null default false,
  free_parking boolean not null default false,
  wine_shop boolean not null default false,
  commission_bps integer not null default 1200 check (commission_bps between 1200 and 1500),
  stripe_account_id text,
  avg_response_minutes integer,
  response_rate numeric(5, 2),
  rating_avg numeric(3, 2),
  rating_count integer not null default 0,
  rank_score numeric not null default 0,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Contact details revealed to the guest only in the paid voucher.
create table public.winery_private (
  winery_id uuid primary key references public.wineries (id) on delete cascade,
  address text,
  lat double precision,
  lng double precision,
  directions_en text,
  directions_de text,
  phone text,
  email text,
  oib text,
  in_vat_system boolean
);

create table public.winery_members (
  winery_id uuid not null references public.wineries (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  primary key (winery_id, user_id)
);

create or replace function public.is_winery_member(w uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.winery_members where winery_id = w and user_id = auth.uid());
$$;

create table public.winery_popular_places (
  winery_id uuid not null references public.wineries (id) on delete cascade,
  popular_place_id bigint not null references public.popular_places (id) on delete cascade,
  primary key (winery_id, popular_place_id)
);

create table public.wines (
  id uuid primary key default gen_random_uuid(),
  winery_id uuid not null references public.wineries (id) on delete cascade,
  name text not null,
  vintage smallint,
  color public.wine_color,
  description_en text,
  description_de text,
  awards text
);

create table public.wine_grapes (
  wine_id uuid not null references public.wines (id) on delete cascade,
  grape_variety_id bigint not null references public.grape_varieties (id),
  primary key (wine_id, grape_variety_id)
);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  winery_id uuid not null references public.wineries (id) on delete cascade,
  storage_path text not null,
  tags public.photo_tag[] not null default '{}',
  is_cover boolean not null default false,
  sort_order integer not null default 0,
  width integer,
  height integer
);
create unique index photos_one_cover on public.photos (winery_id) where is_cover;

-- ---------------------------------------------------------------------------
-- Experiences (tastings) and availability
-- ---------------------------------------------------------------------------
create table public.experiences (
  id uuid primary key default gen_random_uuid(),
  winery_id uuid not null references public.wineries (id) on delete cascade,
  slug text not null,
  title_en text not null,
  title_de text,
  title_hr text,
  description_en text,
  description_de text,
  duration_minutes integer not null check (duration_minutes > 0),
  price_cents integer not null check (price_cents > 0),
  min_guests smallint not null default 1,
  max_guests smallint not null,
  food_included boolean not null default false,
  languages text[] not null default '{en}',
  booking_mode public.booking_mode not null default 'request',
  instant_after_days smallint not null default 2, -- hybrid: instant when the slot is more than N days ahead
  max_days_ahead smallint not null default 365,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  unique (winery_id, slug),
  check (max_guests >= min_guests)
);

create table public.experience_wines (
  experience_id uuid not null references public.experiences (id) on delete cascade,
  wine_id uuid not null references public.wines (id) on delete cascade,
  primary key (experience_id, wine_id)
);

-- Weekly opening hours per experience; a slot is generated every `slot_every_minutes`.
create table public.availability_rules (
  id bigint generated always as identity primary key,
  experience_id uuid not null references public.experiences (id) on delete cascade,
  weekday smallint not null check (weekday between 1 and 7), -- ISO, 1 = Monday
  start_time time not null,
  end_time time not null,
  slot_every_minutes integer not null default 120,
  capacity smallint not null,
  valid_from date,
  valid_to date,
  check (end_time > start_time)
);

create table public.blocked_dates (
  id bigint generated always as identity primary key,
  winery_id uuid not null references public.wineries (id) on delete cascade,
  experience_id uuid references public.experiences (id) on delete cascade, -- null = whole winery
  day date not null,
  reason text
);

create table public.slots (
  id uuid primary key default gen_random_uuid(),
  experience_id uuid not null references public.experiences (id) on delete cascade,
  starts_at timestamptz not null,
  capacity smallint not null,
  booked smallint not null default 0,
  unique (experience_id, starts_at),
  check (booked between 0 and capacity)
);

-- ---------------------------------------------------------------------------
-- Inquiries (request / hybrid booking, multi-winery request)
-- ---------------------------------------------------------------------------
create table public.inquiry_groups (
  id uuid primary key default gen_random_uuid(),
  guest_name text not null,
  guest_email text not null,
  guest_phone text,
  guest_locale text not null default 'en',
  created_at timestamptz not null default now()
);

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.inquiry_groups (id) on delete cascade,
  experience_id uuid not null references public.experiences (id),
  winery_id uuid not null references public.wineries (id),
  requested_start timestamptz not null,
  guests smallint not null check (guests > 0),
  status public.inquiry_status not null default 'new',
  offered_start timestamptz, -- winery may propose another time
  first_response_at timestamptz,
  expires_at timestamptz not null default (now() + interval '24 hours'),
  reminders_sent smallint not null default 0, -- 1h, 3h, 6h, 12h, 24h
  created_at timestamptz not null default now()
);
create index inquiries_winery_status on public.inquiries (winery_id, status);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.inquiries (id) on delete cascade,
  sender text not null check (sender in ('guest', 'winery', 'admin')),
  body text not null, -- stored after the contact filter (phones, emails, links removed)
  was_filtered boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Bookings, payouts, reviews
-- ---------------------------------------------------------------------------
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  code text not null unique, -- short voucher code shown to guest and winery
  experience_id uuid not null references public.experiences (id),
  winery_id uuid not null references public.wineries (id),
  slot_id uuid references public.slots (id),
  inquiry_id uuid references public.inquiries (id),
  starts_at timestamptz not null,
  guests smallint not null check (guests > 0),
  guest_name text not null,
  guest_email text not null,
  guest_phone text,
  guest_locale text not null default 'en',
  guest_user_id uuid references auth.users (id), -- optional: booking works without an account
  adults_confirmed boolean not null default false,
  amount_cents integer not null check (amount_cents > 0),
  commission_cents integer not null check (commission_cents >= 0),
  currency text not null default 'eur',
  status public.booking_status not null default 'awaiting_payment',
  free_cancel_until timestamptz not null, -- starts_at minus 48 h unless the winery sets stricter
  stripe_payment_intent_id text unique,
  stripe_charge_id text,
  cancelled_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);
create index bookings_winery_starts on public.bookings (winery_id, starts_at);

create table public.payouts (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings (id),
  winery_id uuid not null references public.wineries (id),
  amount_cents integer not null check (amount_cents >= 0),
  due_at timestamptz not null, -- starts_at + duration + 24 h
  status public.payout_status not null default 'scheduled',
  stripe_transfer_id text,
  sent_at timestamptz
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings (id),
  winery_id uuid not null references public.wineries (id),
  experience_id uuid not null references public.experiences (id),
  guest_display_name text not null,
  host_score smallint not null check (host_score between 1 and 5),
  venue_score smallint not null check (venue_score between 1 and 5),
  atmosphere_score smallint not null check (atmosphere_score between 1 and 5),
  wine_score smallint not null check (wine_score between 1 and 5),
  overall numeric(3, 2) generated always as
    ((host_score + venue_score + atmosphere_score + wine_score) / 4.0) stored,
  body text,
  winery_reply text,
  winery_replied_at timestamptz,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.complaints (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id),
  body text not null,
  resolution text,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Settings and event log
-- ---------------------------------------------------------------------------
create table public.platform_settings (
  key text primary key,
  value jsonb not null
);

create table public.events (
  id bigint generated always as identity primary key,
  kind text not null, -- e.g. experience_view, winery_login, inquiry_answered
  winery_id uuid references public.wineries (id) on delete set null,
  experience_id uuid references public.experiences (id) on delete set null,
  user_id uuid,
  data jsonb,
  created_at timestamptz not null default now()
);
create index events_kind_created on public.events (kind, created_at);

insert into public.platform_settings (key, value) values
  ('default_commission_bps', '1200'),
  ('free_cancellation_hours', '48'),
  ('payout_delay_hours', '24'),
  ('inquiry_expiry_hours', '24'),
  ('inquiry_reminder_hours', '[1, 3, 6, 12, 24]'),
  ('response_time_cap_hours', '72'),
  ('new_winery_boost_days', '60'),
  ('review_window_days', '14'),
  ('ranking_weights', '{"rating": 3, "response": 3, "completeness": 2, "bookings": 2, "distance": 3, "new_boost": 1, "cancel_penalty": 4}');

-- ---------------------------------------------------------------------------
-- Row Level Security
-- Guests never write directly: bookings, inquiries and payments go through
-- server code with the service role key. Public reads see approved content only.
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.locations enable row level security;
alter table public.popular_places enable row level security;
alter table public.grape_varieties enable row level security;
alter table public.wineries enable row level security;
alter table public.winery_private enable row level security;
alter table public.winery_members enable row level security;
alter table public.winery_popular_places enable row level security;
alter table public.wines enable row level security;
alter table public.wine_grapes enable row level security;
alter table public.photos enable row level security;
alter table public.experiences enable row level security;
alter table public.experience_wines enable row level security;
alter table public.availability_rules enable row level security;
alter table public.blocked_dates enable row level security;
alter table public.slots enable row level security;
alter table public.inquiry_groups enable row level security;
alter table public.inquiries enable row level security;
alter table public.messages enable row level security;
alter table public.bookings enable row level security;
alter table public.payouts enable row level security;
alter table public.reviews enable row level security;
alter table public.complaints enable row level security;
alter table public.platform_settings enable row level security;
alter table public.events enable row level security;

-- profiles
create policy "own profile" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "admin manages profiles" on public.profiles for all using (public.is_admin()) with check (public.is_admin());

-- catalog: readable by everyone, edited by admin
create policy "public read" on public.locations for select using (true);
create policy "admin write" on public.locations for all using (public.is_admin()) with check (public.is_admin());
create policy "public read" on public.popular_places for select using (true);
create policy "admin write" on public.popular_places for all using (public.is_admin()) with check (public.is_admin());
create policy "public read" on public.grape_varieties for select using (true);
create policy "admin write" on public.grape_varieties for all using (public.is_admin()) with check (public.is_admin());

-- wineries
create policy "public reads approved" on public.wineries for select
  using (status = 'approved' or public.is_winery_member(id) or public.is_admin());
create policy "member updates own" on public.wineries for update
  using (public.is_winery_member(id)) with check (public.is_winery_member(id));
create policy "admin manages" on public.wineries for all using (public.is_admin()) with check (public.is_admin());

create policy "member or admin" on public.winery_private for all
  using (public.is_winery_member(winery_id) or public.is_admin())
  with check (public.is_winery_member(winery_id) or public.is_admin());

create policy "see own membership" on public.winery_members for select using (user_id = auth.uid() or public.is_admin());
create policy "admin manages" on public.winery_members for all using (public.is_admin()) with check (public.is_admin());

-- winery-owned child tables: public read when the winery is approved, members and admin write
create policy "public read" on public.winery_popular_places for select using (true);
create policy "member or admin" on public.winery_popular_places for all
  using (public.is_winery_member(winery_id) or public.is_admin())
  with check (public.is_winery_member(winery_id) or public.is_admin());

create policy "public read" on public.wines for select using (true);
create policy "member or admin" on public.wines for all
  using (public.is_winery_member(winery_id) or public.is_admin())
  with check (public.is_winery_member(winery_id) or public.is_admin());

create policy "public read" on public.wine_grapes for select using (true);
create policy "member or admin" on public.wine_grapes for all
  using (exists (select 1 from public.wines w where w.id = wine_id and (public.is_winery_member(w.winery_id) or public.is_admin())))
  with check (exists (select 1 from public.wines w where w.id = wine_id and (public.is_winery_member(w.winery_id) or public.is_admin())));

create policy "public read" on public.photos for select using (true);
create policy "member or admin" on public.photos for all
  using (public.is_winery_member(winery_id) or public.is_admin())
  with check (public.is_winery_member(winery_id) or public.is_admin());

create policy "public reads active" on public.experiences for select
  using (is_active or public.is_winery_member(winery_id) or public.is_admin());
create policy "member or admin" on public.experiences for all
  using (public.is_winery_member(winery_id) or public.is_admin())
  with check (public.is_winery_member(winery_id) or public.is_admin());

create policy "public read" on public.experience_wines for select using (true);
create policy "member or admin" on public.experience_wines for all
  using (exists (select 1 from public.experiences e where e.id = experience_id and (public.is_winery_member(e.winery_id) or public.is_admin())))
  with check (exists (select 1 from public.experiences e where e.id = experience_id and (public.is_winery_member(e.winery_id) or public.is_admin())));

create policy "public read" on public.availability_rules for select using (true);
create policy "member or admin" on public.availability_rules for all
  using (exists (select 1 from public.experiences e where e.id = experience_id and (public.is_winery_member(e.winery_id) or public.is_admin())))
  with check (exists (select 1 from public.experiences e where e.id = experience_id and (public.is_winery_member(e.winery_id) or public.is_admin())));

create policy "public read" on public.blocked_dates for select using (true);
create policy "member or admin" on public.blocked_dates for all
  using (public.is_winery_member(winery_id) or public.is_admin())
  with check (public.is_winery_member(winery_id) or public.is_admin());

create policy "public read" on public.slots for select using (true);
create policy "admin write" on public.slots for all using (public.is_admin()) with check (public.is_admin());

-- inquiries, messages, bookings: winery sees its own, admin sees all; writes go through the server
create policy "winery or admin" on public.inquiry_groups for select
  using (public.is_admin() or exists (select 1 from public.inquiries i where i.group_id = inquiry_groups.id and public.is_winery_member(i.winery_id)));
create policy "winery or admin" on public.inquiries for select using (public.is_winery_member(winery_id) or public.is_admin());
create policy "winery or admin" on public.messages for select
  using (exists (select 1 from public.inquiries i where i.id = inquiry_id and (public.is_winery_member(i.winery_id) or public.is_admin())));
create policy "winery or admin" on public.bookings for select using (public.is_winery_member(winery_id) or public.is_admin());
create policy "winery or admin" on public.payouts for select using (public.is_winery_member(winery_id) or public.is_admin());
create policy "winery or admin" on public.complaints for select
  using (public.is_admin() or exists (select 1 from public.bookings b where b.id = booking_id and public.is_winery_member(b.winery_id)));

create policy "public reads published" on public.reviews for select
  using (is_published or public.is_winery_member(winery_id) or public.is_admin());

create policy "admin only" on public.platform_settings for all using (public.is_admin()) with check (public.is_admin());
create policy "admin only" on public.events for select using (public.is_admin());

-- ---------------------------------------------------------------------------
-- New auth users get a profile row (role winery; promote Ante to admin by hand).
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
