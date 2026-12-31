begin;
\ir helpers/world.psql

-- Part P, PR 2: the Products section's one Save (PRD FR-75, FR-80; ARCHITECTURE §P5).
create function pg_temp.save_product(id text, fields jsonb, version text, sizes jsonb, reason text default null) returns text language sql as $$
  select pg_temp.as_staff(format('select public.save_product(%L, %L, %s, %L, %L)', id, fields, version, sizes, reason))
$$;
create function pg_temp.size(amount numeric, measure text, container text, pack text, units int, min int, on_sale boolean, prices jsonb default '{}', extra jsonb default '{}') returns jsonb language sql as $$
  select jsonb_strip_nulls(jsonb_build_object('amount', amount, 'measure', measure, 'container', container, 'pack', pack, 'units', units, 'min_qty', min, 'on_sale', on_sale, 'prices', prices)) || extra
$$;
create function pg_temp.price(kobo bigint, version int default null) returns jsonb language sql as $$ select jsonb_build_object('price_kobo', kobo, 'expected_version', version) $$;
create table pg_temp.made (r jsonb);
grant all on pg_temp.made to public;
create function pg_temp.pid() returns text language sql as $$ select r ->> 'id' from pg_temp.made $$;
create function pg_temp.sid(n int default 0) returns text language sql as $$ select r -> 'sizes' -> n ->> 'id' from pg_temp.made $$;
create function pg_temp.pver() returns text language sql as $$ select version::text from public.products where id = pg_temp.pid()::uuid $$;
create function pg_temp.sver(n int default 0) returns int language sql as $$ select version from public.product_variants where id = pg_temp.sid(n)::uuid $$;
create function pg_temp.record() returns text language sql as $$
  select coalesce(string_agg(concat_ws(' ', c.kind, coalesce(c.old_kobo::text, '-'), c.new_kobo, coalesce(c.reason, '-')), '; ' order by c.id), '')
  from public.price_changes c join public.product_variants v on v.id = c.variant_id where v.product_id = pg_temp.pid()::uuid
$$;
create function pg_temp.fields(name text default 'Date Syrup') returns jsonb language sql as $$ select jsonb_build_object('name', name, 'category', 'Syrups', 'description', 'Sweet') $$;

-- Only staff.
select is(pg_temp.as_person(who, format('select public.save_product(null, %L, null, ''[]'', null)', pg_temp.fields())), 'ERR not_allowed', who || ' cannot save a product')
from unnest(array['approved', 'pending', 'nobody', 'enrolling', 'removed', 'ended']) who;
select is(pg_temp.run_as(r, null, 'select public.save_product(null, ''{}'', null, ''[]'', null)'), 'ERR permission denied for function save_product', r || ' cannot save a product') from unnest(array['anon', 'service_role']) r;

-- A new size needs its size picked.
select is(pg_temp.save_product(null, pg_temp.fields(), 'null', jsonb_build_array(pg_temp.size(null, null, null, 'carton', 12, 1, false))), 'ERR invalid_fields {"sizes.0.amount": "required"}', 'a new size needs its amount');
select is(pg_temp.save_product(null, pg_temp.fields(), 'null', jsonb_build_array(pg_temp.size(1, 'litre', null, 'carton', 12, 1, false))), 'ERR invalid_fields {"sizes.0.container": "required"}', 'and its container');
select is(pg_temp.save_product(null, pg_temp.fields(), 'null', jsonb_build_array(pg_temp.size(1, 'gallon', 'bottle', 'carton', 12, 1, false))), 'ERR invalid_fields {"sizes.0.measure": "invalid"}', 'measures come from the list');
select is(pg_temp.save_product(null, pg_temp.fields(), 'null', jsonb_build_array(pg_temp.size(1, 'litre', 'bottle', 'tray', 12, 1, false))), 'ERR invalid_fields {"sizes.0.pack": "invalid"}', 'packs come from the list');
select is(pg_temp.save_product(null, pg_temp.fields(''), 'null', '[]'), 'ERR invalid_fields {"name": "required"}', 'a product needs its name');
select is((select count(*)::int from public.products where name = 'Date Syrup'), 0, 'a refused save leaves nothing');

-- A product, a size, its pack and its first price in one Save, with no reason (AC-75.3, AC-80.2).
insert into pg_temp.made select pg_temp.save_product(null, pg_temp.fields(), 'null', jsonb_build_array(
  pg_temp.size(1, 'litre', 'bottle', 'carton', 12, 5, true, jsonb_build_object('wholesale', pg_temp.price(500000), 'supermarket', pg_temp.price(650000))),
  pg_temp.size(0.5, 'kg', 'pouch', 'unit', 99, 1, true)))::jsonb;
select is((select r ->> 'result' from pg_temp.made), 'done', 'a new product saves');
select is((select string_agg(concat_ws(' ', label, ordering_unit, units_per_ordering_unit, min_qty, available), '; ' order by label) from public.product_variants where product_id = pg_temp.pid()::uuid),
  '0.5 kg pouch unit 1 1 false; 1 litre bottle carton 12 5 true', 'the size names are written, Unit is one inside, and a size with no price stays off sale');
select is((select r -> 'off_sale' from pg_temp.made), '[{"index": 1, "missing": ["price"]}]'::jsonb, 'and the reply says what it needs');
select is((select active from public.products where id = pg_temp.pid()::uuid), true, 'the product is shown when a size is on sale (AC-75.6)');
select is((select price_kobo from public.variant_mm_prices where variant_id = pg_temp.sid()::uuid), 500000::bigint, 'the first middleman price starts equal to the wholesale price (P-Q7)');
select is(pg_temp.record(), 'wholesale - 500000 -; supermarket - 650000 -; middleman - 500000 -', 'every first price is recorded, with no reason');

-- A changed saved price needs the one reason (AC-80.1, AC-80.2).
select is(pg_temp.save_product(pg_temp.pid(), pg_temp.fields(), pg_temp.pver(), jsonb_build_array(
  pg_temp.size(1, 'litre', 'bottle', 'carton', 12, 5, true, jsonb_build_object('wholesale', pg_temp.price(520000, 1), 'middleman', pg_temp.price(480000, 1)), jsonb_build_object('id', pg_temp.sid(), 'expected_version', pg_temp.sver())))),
  'ERR invalid_fields {"reason": "required"}', 'changing saved prices needs a reason');
select is((select price_kobo from public.variant_prices where variant_id = pg_temp.sid()::uuid), 500000::bigint, 'and nothing is saved without it');
select is(pg_temp.save_product(pg_temp.pid(), pg_temp.fields(), pg_temp.pver(), jsonb_build_array(
  pg_temp.size(1, 'litre', 'bottle', 'carton', 12, 5, true, jsonb_build_object('wholesale', pg_temp.price(520000, 1), 'middleman', pg_temp.price(480000, 1)), jsonb_build_object('id', pg_temp.sid(), 'expected_version', pg_temp.sver()))),
  'New price list')::jsonb ->> 'result', 'done', 'with a reason both change together');
select is(pg_temp.record(), 'wholesale - 500000 -; supermarket - 650000 -; middleman - 500000 -; wholesale 500000 520000 New price list; middleman 500000 480000 New price list', 'and each change keeps the reason');
select is((select available from public.product_variants where id = pg_temp.sid()::uuid), true, 'and the size stays on sale');

-- Seen by another screen first: nothing is saved (ARCHITECTURE §7.2).
select is(pg_temp.save_product(pg_temp.pid(), pg_temp.fields('Renamed'), '1', '[]')::jsonb ->> 'result', 'stale', 'an old product version is refused');
select is(pg_temp.save_product(pg_temp.pid(), pg_temp.fields('Renamed'), pg_temp.pver(), jsonb_build_array(pg_temp.size(1, 'litre', 'bottle', 'carton', 12, 5, true, '{}', jsonb_build_object('id', pg_temp.sid(), 'expected_version', 1))))::jsonb ->> 'result', 'stale', 'an old size version is refused');
select is(pg_temp.save_product(pg_temp.pid(), pg_temp.fields('Renamed'), pg_temp.pver(), jsonb_build_array(
  pg_temp.size(1, 'litre', 'bottle', 'carton', 12, 5, true, jsonb_build_object('wholesale', pg_temp.price(530000, 1)), jsonb_build_object('id', pg_temp.sid(), 'expected_version', pg_temp.sver()))), 'x')::jsonb ->> 'result',
  'stale', 'an old price version is refused');
select is((select name from public.products where id = pg_temp.pid()::uuid), 'Date Syrup', 'and none of them changed anything');

-- Ticking On sale without what it needs saves it off sale (AC-75.5).
select is(pg_temp.save_product(pg_temp.pid(), pg_temp.fields(), pg_temp.pver(), jsonb_build_array(
  pg_temp.size(1, 'litre', 'bottle', null, null, null, true, '{}', jsonb_build_object('id', pg_temp.sid(), 'expected_version', pg_temp.sver()))))::jsonb -> 'off_sale',
  '[{"index": 0, "missing": ["pack", "units", "min_qty"]}]'::jsonb, 'a size with no pack or smallest order goes off sale, saying why');
select is((select active from public.products where id = pg_temp.pid()::uuid), false, 'and with no size on sale the product is hidden');

-- Two sizes the same are refused.
select is(pg_temp.save_product(pg_temp.pid(), pg_temp.fields(), pg_temp.pver(), jsonb_build_array(pg_temp.size(0.5, 'kg', 'pouch', 'unit', 1, 1, false))), 'ERR invalid_fields {"sizes": "taken"}', 'a size the product already has is refused');

-- Price history: staff only (AC-80.4).
select is(pg_temp.as_staff(format('select count(*) from public.admin_price_history where product_id = %L', pg_temp.pid())), '5', 'staff read the price record');
select is(pg_temp.as_staff(format('select by_name || '' '' || whose from public.admin_price_history where product_id = %L order by id limit 1', pg_temp.pid())), (select display_name from public.admins where user_id = pg_temp.person('staff')) || ' Base', 'with who changed it and whose price');
select is(pg_temp.as_person(who, 'select count(*) from public.admin_price_history'), '0', who || ' reads no price record') from unnest(array['approved', 'pending', 'nobody']) who;
select is(pg_temp.run_as('anon', null, 'select count(*) from public.admin_price_history'), 'ERR permission denied for view admin_price_history', 'anon cannot read the price record');

-- A changed wholesale price no longer moves the middleman price.
update public.variant_prices set price_kobo = 999900 where variant_id = '00000000-0000-4000-8000-000000000b01';
select is((select price_kobo from public.variant_mm_prices where variant_id = '00000000-0000-4000-8000-000000000b01'), 4800000::bigint, 'the middleman list keeps its own prices');

select * from finish();
rollback;
