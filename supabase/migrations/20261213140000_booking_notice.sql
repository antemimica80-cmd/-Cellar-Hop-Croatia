-- How far ahead a tasting must be booked. Cruise and short-stay guests often book the day
-- before, so the default is 12 hours; each winery can change it per tasting.
alter table public.experiences
  add column min_notice_hours smallint not null default 12 check (min_notice_hours between 0 and 168);

create index availability_rules_experience on public.availability_rules (experience_id);
create index blocked_dates_winery_day on public.blocked_dates (winery_id, day);
