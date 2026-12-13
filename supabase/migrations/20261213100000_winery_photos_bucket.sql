-- Public bucket for winery photos. Path convention: <winery_id>/<file>.
insert into storage.buckets (id, name, public)
values ('winery-photos', 'winery-photos', true)
on conflict (id) do nothing;

create policy "winery photos: members upload to their folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'winery-photos'
    and (public.is_admin() or public.is_winery_member(((storage.foldername(name))[1])::uuid))
  );

create policy "winery photos: members delete in their folder"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'winery-photos'
    and (public.is_admin() or public.is_winery_member(((storage.foldername(name))[1])::uuid))
  );
