-- Simple winery setup: the clicked choices behind a tasting, so the form can reopen them.
alter table public.experiences add column setup jsonb;
