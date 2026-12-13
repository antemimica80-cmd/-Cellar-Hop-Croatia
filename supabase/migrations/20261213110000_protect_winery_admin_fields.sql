-- Winery members may edit their profile, but not the fields that only the
-- platform controls. Members may only move their own winery from draft to pending.
create or replace function public.protect_winery_admin_fields()
returns trigger language plpgsql as $$
begin
  if current_user in ('postgres', 'service_role', 'supabase_admin') or public.is_admin() then
    return new;
  end if;

  if new.status is distinct from old.status
     and not (old.status = 'draft' and new.status = 'pending') then
    raise exception 'Only an administrator can change the winery status';
  end if;

  if new.commission_bps is distinct from old.commission_bps
     or new.stripe_account_id is distinct from old.stripe_account_id
     or new.slug is distinct from old.slug
     or new.approved_at is distinct from old.approved_at
     or new.avg_response_minutes is distinct from old.avg_response_minutes
     or new.response_rate is distinct from old.response_rate
     or new.rating_avg is distinct from old.rating_avg
     or new.rating_count is distinct from old.rating_count
     or new.rank_score is distinct from old.rank_score then
    raise exception 'This field is managed by Cellar Hop';
  end if;

  return new;
end;
$$;

create trigger wineries_protect_admin_fields
  before update on public.wineries
  for each row execute function public.protect_winery_admin_fields();
