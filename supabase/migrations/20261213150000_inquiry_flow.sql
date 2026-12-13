-- Phase 2b: guest requests without an account.

-- The guest follows their request with a private link instead of logging in.
alter table public.inquiry_groups add column access_token text unique;

-- Wineries see the guest's first name and group, never the contact details, until a paid booking.
revoke select on public.inquiry_groups from anon, authenticated;
grant select (id, guest_name, guest_locale, created_at) on public.inquiry_groups to authenticated;

-- Places held per start time. Taken atomically when a winery accepts a request, so two
-- acceptances can never overbook a start time.
create or replace function public.reserve_places(p_experience uuid, p_starts timestamptz, p_capacity smallint, p_guests smallint)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  ok boolean;
begin
  insert into public.slots (experience_id, starts_at, capacity, booked)
  values (p_experience, p_starts, p_capacity, 0)
  on conflict (experience_id, starts_at) do nothing;

  update public.slots
     set booked = booked + p_guests
   where experience_id = p_experience and starts_at = p_starts and booked + p_guests <= capacity
  returning true into ok;
  return coalesce(ok, false);
end;
$$;

revoke execute on function public.reserve_places(uuid, timestamptz, smallint, smallint) from public, anon, authenticated;

create index inquiries_group on public.inquiries (group_id);
