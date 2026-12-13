-- Reference data the catalog needs (regions, popular places, grapes). Was seed.sql;
-- moved into a migration so the production deploy applies it exactly once.
-- Coordinates are approximate centres for the map.
insert into public.locations (slug, name_hr, name_en, name_de, level, lat, lng, map_zoom) values
  ('istra', 'Istra', 'Istria', 'Istrien', 1, 45.22, 13.90, 9),
  ('kvarner', 'Kvarner', 'Kvarner', 'Kvarner', 1, 45.05, 14.60, 9),
  ('sjeverna-dalmacija', 'Sjeverna Dalmacija', 'Northern Dalmatia', 'Norddalmatien', 1, 43.95, 15.75, 9),
  ('srednja-dalmacija', 'Srednja Dalmacija', 'Central Dalmatia', 'Mitteldalmatien', 1, 43.35, 16.60, 9),
  ('juzna-dalmacija', 'Južna Dalmacija', 'Southern Dalmatia', 'Süddalmatien', 1, 42.85, 17.50, 9),
  ('plesivica-zagorje', 'Plešivica i Zagorje', 'Plešivica and Zagorje', 'Plešivica und Zagorje', 1, 45.85, 15.90, 9),
  ('slavonija-podunavlje', 'Slavonija i Podunavlje', 'Slavonia and the Danube', 'Slawonien und Donauraum', 1, 45.35, 18.30, 8);

insert into public.locations (parent_id, slug, name_hr, name_en, name_de, level, lat, lng, map_zoom)
select id, 'peljesac', 'Pelješac', 'Pelješac Peninsula', 'Halbinsel Pelješac', 2, 42.96, 17.35, 10
from public.locations where slug = 'juzna-dalmacija';

insert into public.locations (parent_id, slug, name_hr, name_en, name_de, level, lat, lng, map_zoom)
select id, 'potomje', 'Potomje', 'Potomje', 'Potomje', 3, 42.93, 17.33, 13
from public.locations where slug = 'peljesac';

insert into public.popular_places (slug, name_hr, name_en, name_de, lat, lng, map_zoom) values
  ('dubrovnik', 'Dubrovnik', 'Dubrovnik', 'Dubrovnik', 42.65, 18.09, 10),
  ('split', 'Split', 'Split', 'Split', 43.51, 16.44, 10),
  ('hvar', 'Hvar', 'Hvar', 'Hvar', 43.17, 16.44, 10),
  ('korcula', 'Korčula', 'Korčula', 'Korčula', 42.96, 17.14, 10),
  ('makarska', 'Makarska', 'Makarska', 'Makarska', 43.30, 17.02, 10),
  ('rovinj', 'Rovinj', 'Rovinj', 'Rovinj', 45.08, 13.64, 10),
  ('porec', 'Poreč', 'Poreč', 'Poreč', 45.23, 13.60, 10),
  ('zadar', 'Zadar', 'Zadar', 'Zadar', 44.12, 15.23, 10),
  ('sibenik', 'Šibenik', 'Šibenik', 'Šibenik', 43.73, 15.90, 10),
  ('zagreb', 'Zagreb', 'Zagreb', 'Zagreb', 45.81, 15.98, 10);

insert into public.grape_varieties (slug, name, color) values
  ('plavac-mali', 'Plavac mali', 'red'),
  ('teran', 'Teran', 'red'),
  ('babic', 'Babić', 'red'),
  ('crljenak-kastelanski', 'Crljenak kaštelanski', 'red'),
  ('merlot', 'Merlot', 'red'),
  ('cabernet-sauvignon', 'Cabernet Sauvignon', 'red'),
  ('frankovka', 'Frankovka', 'red'),
  ('malvazija-istarska', 'Malvazija istarska', 'white'),
  ('posip', 'Pošip', 'white'),
  ('grk', 'Grk', 'white'),
  ('debit', 'Debit', 'white'),
  ('zlahtina', 'Žlahtina', 'white'),
  ('grasevina', 'Graševina', 'white'),
  ('kujundzusa', 'Kujundžuša', 'white'),
  ('chardonnay', 'Chardonnay', 'white'),
  ('traminac', 'Traminac', 'white'),
  ('muskat-momjanski', 'Muškat momjanski', 'white');
