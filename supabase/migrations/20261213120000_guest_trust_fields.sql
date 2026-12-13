-- Fields that answer the questions guests (mostly from the US) ask before they book:
-- what exactly is included, can it be private, is transport possible, how do I get there.

alter table public.experiences
  add column includes_en text,
  add column includes_de text,
  add column includes_hr text,
  add column private_available boolean not null default false,
  add column transfer_available boolean not null default false,
  add column transfer_note_en text,
  add column transfer_note_de text,
  add column transfer_note_hr text;

comment on column public.experiences.includes_en is 'One included item per line, shown as a checklist to guests.';
comment on column public.experiences.transfer_note_en is 'Pickup point and price, e.g. "Pickup from Hvar Town harbor, EUR 15 per person".';

-- General directions only (village, drive time, ferry). The exact address stays in winery_private.
alter table public.wineries
  add column getting_there_en text,
  add column getting_there_de text,
  add column getting_there_hr text;
