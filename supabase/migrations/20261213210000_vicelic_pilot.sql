-- Pilot winery Vicelić (Pelješac), published on Ante's request (2026-12-13).
-- Tastings, prices, wines and directions follow the winery's own website.
-- Group size, languages and opening hours are not published there: guests send a
-- request with their preferred date and the winery confirms (no weekly schedule yet).
-- Photos are files shipped with the site under public/images/vicelic/.
-- Idempotent: does nothing if the slug already exists.

do $$
declare
  w uuid;
  e1 uuid;
  e2 uuid;
  wine_ids uuid[];
  plavac bigint := (select id from public.grape_varieties where slug = 'plavac-mali');
begin
  if exists (select 1 from public.wineries where slug = 'vicelic') then
    return;
  end if;

  insert into public.wineries (
    slug, name, status, location_id, approx_lat, approx_lng,
    story_en, story_de, story_hr,
    getting_there_en, getting_there_de, getting_there_hr,
    free_parking, wine_shop, rank_score, approved_at
  ) values (
    'vicelic', 'Vinarija Vicelić', 'approved',
    (select id from public.locations where slug = 'potomje'),
    42.917, 17.377,
    'A family winery from Pijavičino on the Pelješac peninsula. Tastings are held in the family''s own vineyard on the steep Dingač slopes above the Adriatic, always private and hosted by the winemaker.',
    'Ein Familienweingut aus Pijavičino auf der Halbinsel Pelješac. Die Weinproben finden im eigenen Weinberg an den steilen Dingač-Hängen über der Adria statt, immer privat und mit dem Winzer selbst.',
    'Obiteljska vinarija iz Pijavičina na Pelješcu. Degustacije se održavaju u obiteljskom vinogradu na strmim padinama Dingača iznad Jadrana, uvijek privatno i uz samog vinara.',
    'The tasting takes place in the Grand Vineyard Dingač, not at the winery in Pijavičino. By car about 1 h 15 min from Dubrovnik and about 2 h from Split. Arrival by private helicopter can be arranged in advance.',
    'Die Weinprobe findet im Grand Vineyard Dingač statt, nicht im Weingut in Pijavičino. Mit dem Auto etwa 1 Std. 15 Min. ab Dubrovnik und etwa 2 Std. ab Split. Anreise per Privathubschrauber nach vorheriger Absprache möglich.',
    'Degustacija je u vinogradu Grand Vineyard Dingač, ne u vinariji u Pijavičinu. Automobilom oko 1 h 15 min iz Dubrovnika i oko 2 h iz Splita. Dolazak privatnim helikopterom moguće je dogovoriti unaprijed.',
    true, true, 1, now()
  ) returning id into w;

  -- Exact meeting point, shown only in the voucher.
  insert into public.winery_private (winery_id, address, lat, lng, directions_en, directions_de)
  values (
    w, 'Vicelić Grand Vineyard Dingač, Pelješac (winery: Pijavičino 33, 20243 Kuna)', 42.916959, 17.376922,
    'Meet at the Grand Vineyard Dingač, not at the winery in Pijavičino.',
    'Treffpunkt ist der Grand Vineyard Dingač, nicht das Weingut in Pijavičino.'
  );

  insert into public.winery_popular_places (winery_id, popular_place_id)
  select w, id from public.popular_places where slug in ('korcula', 'dubrovnik', 'makarska');

  insert into public.photos (winery_id, storage_path, tags, is_cover, sort_order) values
    (w, '/images/vicelic/vines-sea-evening.jpg', '{vineyard}', true, 0),
    (w, '/images/vicelic/winemaker-dingac.jpg', '{winemaker}', false, 1),
    (w, '/images/vicelic/terrace-glass.jpg', '{tasting}', false, 2),
    (w, '/images/vicelic/dingac-slopes.jpg', '{vineyard}', false, 3),
    (w, '/images/vicelic/dingac-autumn.jpg', '{vineyard}', false, 4);

  with ins as (
    insert into public.wines (winery_id, name, vintage, color) values
      (w, 'Opolo Rosé', 2024, 'rose'),
      (w, 'Plavac Mali', 2020, 'red'),
      (w, 'Dingač', 2020, 'red'),
      (w, 'Archive Dingač Selection', 2018, 'red')
    returning id
  )
  select array_agg(id) into wine_ids from ins;
  insert into public.wine_grapes (wine_id, grape_variety_id) select unnest(wine_ids), plavac;

  insert into public.experiences (
    winery_id, slug, title_en, title_de, title_hr, description_en, description_de,
    duration_minutes, price_cents, min_guests, max_guests, food_included, languages,
    booking_mode, is_active, private_available, includes_en, includes_de, includes_hr, min_notice_hours
  ) values (
    w, 'vineyard-tasting', 'The Vineyard Tasting', 'Die Weinberg-Verkostung', 'Degustacija u vinogradu',
    'Four wines and olive oil, each with a bite from Pelješac. A private tasting with the winemaker, who presents how the family makes its wine and its story through the generations.',
    'Vier Weine und Olivenöl, jeweils mit einem Happen von Pelješac. Eine private Verkostung mit dem Winzer, der erzählt, wie die Familie ihren Wein macht und wie ihre Geschichte über Generationen verlief.',
    90, 7000, 2, 10, true, '{en,hr}', 'request', true, true,
    E'Vicelić extra virgin olive oil with bread\nOpolo Rosé 2024 with anchovies and olives\nPlavac Mali 2020 with pancetta\nDingač 2020 with hard cheese\nArchive Dingač Selection 2018 with dark chocolate\nChildren free, with grape juice',
    E'Natives Olivenöl extra von Vicelić mit Brot\nOpolo Rosé 2024 mit Sardellen und Oliven\nPlavac Mali 2020 mit Pancetta\nDingač 2020 mit Hartkäse\nArchiv Dingač Selection 2018 mit dunkler Schokolade\nKinder kostenlos, mit Traubensaft',
    E'Vicelić ekstra djevičansko maslinovo ulje s kruhom\nOpolo Rosé 2024 uz inćune i masline\nPlavac Mali 2020 uz pancetu\nDingač 2020 uz tvrdi sir\nArhivska selekcija Dingač 2018 uz crnu čokoladu\nDjeca besplatno, uz sok od grožđa',
    24
  ) returning id into e1;

  insert into public.experiences (
    winery_id, slug, title_en, title_de, title_hr, description_en, description_de,
    duration_minutes, price_cents, min_guests, max_guests, food_included, languages,
    booking_mode, is_active, private_available, includes_en, includes_de, includes_hr, min_notice_hours
  ) values (
    w, 'vineyard-table', 'The Vineyard Table', 'Die Tafel im Weinberg', 'Stol u vinogradu',
    'An intimate private lunch or dinner among the vines: four wines, each paired with a dish from the Adriatic and Dalmatia.',
    'Ein privates Mittag- oder Abendessen zwischen den Reben: vier Weine, jeder mit einem Gericht von der Adria und aus Dalmatien.',
    120, 15000, 2, 10, true, '{en,hr}', 'request', true, true,
    E'Vicelić extra virgin olive oil with bread\nOpolo Rosé 2024 with wild oysters\nPlavac Mali 2020 with Dalmatian sea bass sashimi\nDingač 2020 with beef carpaccio\nArchive Dingač Selection 2018 with bottarga\nDietary needs can be accommodated',
    E'Natives Olivenöl extra von Vicelić mit Brot\nOpolo Rosé 2024 mit wilden Austern\nPlavac Mali 2020 mit dalmatinischem Wolfsbarsch-Sashimi\nDingač 2020 mit Rindercarpaccio\nArchiv Dingač Selection 2018 mit Bottarga\nRücksicht auf Ernährungswünsche möglich',
    E'Vicelić ekstra djevičansko maslinovo ulje s kruhom\nOpolo Rosé 2024 uz divlje kamenice\nPlavac Mali 2020 uz sashimi od dalmatinskog brancina\nDingač 2020 uz goveđi carpaccio\nArhivska selekcija Dingač 2018 uz butargu\nMoguće prilagoditi prehrambenim potrebama',
    24
  ) returning id into e2;

  insert into public.experience_wines (experience_id, wine_id)
  select e, unnest(wine_ids) from unnest(array[e1, e2]) as e;
end $$;
