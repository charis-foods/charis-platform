begin;
\ir helpers/world.psql

-- Part P (customer prices), PR 1. PRD §P10. b01 Syrup 500 ml: wholesale base 4800000; b02 Oats 1 kg: 3000050; b03 Oats 2 kg: no price.
update public.distributors set approval_status = 'approved' where email in ('approved@pgtap.test', 'other@pgtap.test');
create function pg_temp.save(changes jsonb, reason text default null) returns text language sql as $$
  select pg_temp.as_staff(format('select public.save_prices(%L, %L)', changes, reason))
$$;
create function pg_temp.own(kind text, who text, kobo bigint, v text default 'b01', ver text default 'null') returns jsonb language sql as $$
  select jsonb_build_array(jsonb_build_object('variant_id', '00000000-0000-4000-8000-000000000' || v, 'kind', kind, 'scope', 'own',
    'distributor_id', (pg_temp.dist(who)).id, 'price_kobo', kobo, 'expected_version', ver::jsonb))
$$;
create function pg_temp.used(kind text, who text, v text default 'b01') returns text language sql as $$
  select coalesce((select price_kobo || ' ' || source from private.price_used(('00000000-0000-4000-8000-000000000' || v)::uuid, kind, (pg_temp.dist(who)).id, null, null)), 'none')
$$;
create function pg_temp.record() returns text language sql as $$
  select coalesce(string_agg(concat_ws(' ', kind, scope, coalesce(old_kobo::text, '-'), coalesce(new_kobo::text, 'base'), coalesce(reason, '-')), '; ' order by id), '')
  from public.price_changes where variant_id = '00000000-0000-4000-8000-000000000b01' and at > '2000-01-01' and reason is distinct from 'Started equal to the distributor price (Part P launch)'
$$;

-- The middleman list starts equal to the wholesale list, and is edited on its own from PR 2 (Decision P-Q7).
select is((select string_agg(variant_id::text || '=' || price_kobo, ',' order by variant_id) from public.variant_mm_prices),
  (select string_agg(variant_id::text || '=' || price_kobo, ',' order by variant_id) from public.variant_prices), 'the middleman list equals the wholesale list');
update public.variant_prices set price_kobo = 4900000 where variant_id = '00000000-0000-4000-8000-000000000b01';
select is((select price_kobo from public.variant_mm_prices where variant_id = '00000000-0000-4000-8000-000000000b01'), 4800000::bigint, 'and no longer follows it (Part P PR 2)');
update public.variant_prices set price_kobo = 4800000 where variant_id = '00000000-0000-4000-8000-000000000b01';

-- Who can read what (AC-81.3).
select is(pg_temp.as_person(who, format('select count(*) from public.%I', t)), '0', who || ' reads no ' || t)
from unnest(array['approved', 'pending', 'nobody']) who cross join unnest(array['own_prices', 'variant_mm_prices', 'price_changes']) t;
select is(pg_temp.run_as(r, null, format('select count(*) from public.%I', t)), 'ERR permission denied for table ' || t, r || ' cannot read ' || t)
from unnest(array['anon', 'service_role']) r cross join unnest(array['own_prices', 'variant_mm_prices', 'price_changes']) t;
select is(pg_temp.as_person(who, 'select public.save_prices(''[{}]'', null)'), 'ERR not_allowed', who || ' cannot save prices') from unnest(array['approved', 'pending', 'nobody', 'enrolling', 'removed', 'ended']) who;
select is(pg_temp.run_as(r, null, 'select public.save_prices(''[{}]'', null)'), 'ERR permission denied for function save_prices', r || ' cannot save prices') from unnest(array['anon', 'service_role']) r;
select is(pg_temp.run_as('anon', null, 'select count(*) from public.my_prices()'), 'ERR permission denied for function my_prices', 'anon has no prices');

-- No own price: the base price.
select is(pg_temp.used('wholesale', 'approved'), '4800000 base', 'wholesale: base');
select is(pg_temp.used('middleman', 'approved'), '4800000 base', 'middleman: base');
select is(pg_temp.used('wholesale', 'approved', 'b03'), 'none', 'no price at all: not for sale');

-- A first own price needs no reason.
select is(pg_temp.save(pg_temp.own('wholesale', 'approved', 4500000))::jsonb ->> 'result', 'done', 'a first own price');
select is(pg_temp.used('wholesale', 'approved'), '4500000 own', 'the distributor pays their own price');
select is(pg_temp.used('wholesale', 'other'), '4800000 base', 'another distributor still pays the base price');
select is(pg_temp.used('middleman', 'approved'), '4800000 base', 'their middleman price is separate');
select is(pg_temp.as_person('approved', 'select price_kobo from public.my_prices() where variant_id = ''00000000-0000-4000-8000-000000000b01'''), '4500000', 'the portal shows them their own price');
select is(pg_temp.as_person('other', 'select price_kobo from public.my_prices() where variant_id = ''00000000-0000-4000-8000-000000000b01'''), '4800000', 'and the other distributor the base price');
select is(pg_temp.as_person('approved', 'select string_agg(k, '','' order by k) from jsonb_object_keys((select to_jsonb(p) from public.my_prices() p limit 1)) k'), 'price_kobo,variant_id', 'with no word of base or own');
select is(pg_temp.as_person('pending', 'select count(*) from public.my_prices()'), '0', 'a pending distributor sees no prices');
select is(pg_temp.record(), 'wholesale own - 4500000 -', 'recorded, with no reason');

-- Changing a saved price needs a reason; without one nothing is saved (AC-80.2).
select is(pg_temp.save(pg_temp.own('wholesale', 'approved', 4600000, 'b01', '1') || jsonb_build_array(jsonb_build_object('variant_id', '00000000-0000-4000-8000-000000000b02',
  'kind', 'supermarket', 'scope', 'base', 'price_kobo', 3500000))), 'ERR invalid_fields {"reason": "required"}', 'a changed saved price needs a reason');
select is((select count(*)::int from public.variant_sm_prices where variant_id = '00000000-0000-4000-8000-000000000b02'), 0, 'and nothing in the same save was saved');
select is(pg_temp.save(pg_temp.own('wholesale', 'approved', 4600000, 'b01', '1'), '   '), 'ERR invalid_fields {"reason": "required"}', 'a blank reason is no reason');
select is(pg_temp.save(pg_temp.own('wholesale', 'approved', 4600000, 'b01', '1'), repeat('x', 301)), 'ERR invalid_fields {"reason": "too_long"}', 'up to 300 characters');
select is(pg_temp.save(pg_temp.own('wholesale', 'approved', 4600000, 'b01', '2'), 'Phone call'), '{"index": 0, "result": "stale", "version": 1, "price_kobo": 4500000}', 'a stale screen saves nothing');
select is(pg_temp.save(pg_temp.own('wholesale', 'approved', 4600000, 'b01', '1'), ' Agreed by phone ')::jsonb ->> 'result', 'done', 'with a reason it saves');
select is(pg_temp.save(pg_temp.own('wholesale', 'approved', 4600000, 'b01', '2')), '{"saved": [], "result": "done"}', 'saving the same price again changes nothing and needs no reason');
select is(pg_temp.used('wholesale', 'approved'), '4600000 own', 'the change is saved');
select is(pg_temp.record(), 'wholesale own - 4500000 -; wholesale own 4500000 4600000 Agreed by phone', 'with the reason, trimmed');

-- Removing an own price puts the customer back on the base price, and needs a reason.
select is(pg_temp.save(pg_temp.own('wholesale', 'approved', null, 'b01', '2')), 'ERR invalid_fields {"reason": "required"}', 'a removal needs a reason');
select is(pg_temp.save(pg_temp.own('wholesale', 'approved', null, 'b01', '2'), 'Deal ended')::jsonb ->> 'result', 'done', 'removed');
select is(pg_temp.used('wholesale', 'approved'), '4800000 base', 'back on the base price');
select is(split_part(pg_temp.record(), '; ', 3), 'wholesale own 4600000 base Deal ended', 'recorded as back to the base price');

-- Wrong input is refused beside the field (AC-76.4).
select is(pg_temp.save(pg_temp.own('wholesale', 'approved', p)), format('ERR invalid_fields {"changes.0.price_kobo": "invalid"}'), 'price ' || p || ' is refused')
from unnest(array[0, -1, 100000000001]) p;
select is(pg_temp.save('[{"variant_id": "00000000-0000-4000-8000-000000000b01", "kind": "wholesale", "scope": "own", "price_kobo": 100}]'),
  'ERR invalid_fields {"changes.0.distributor_id": "invalid"}', 'an own wholesale price needs a distributor');
select is(pg_temp.save('[{"variant_id": "00000000-0000-4000-8000-000000000b01", "kind": "wholesale", "scope": "base", "distributor_id": "00000000-0000-4000-8000-000000000b01", "price_kobo": 100}]'),
  'ERR invalid_fields {"changes.0.scope": "invalid"}', 'a base price belongs to nobody');
select is(pg_temp.save('[{"variant_id": "00000000-0000-4000-8000-000000000b01", "kind": "trade", "scope": "base", "price_kobo": 100}]'), 'ERR invalid_fields {"changes.0.kind": "invalid"}', 'three kinds only');
select is(pg_temp.save(pg_temp.own('wholesale', 'approved', 100) || pg_temp.own('wholesale', 'approved', 200)), 'ERR invalid_fields {"changes.1.variant_id": "twice"}', 'one change per price');

-- A size with no base price can be sold to a customer with their own price (Decision P-Q1).
select is(pg_temp.save(pg_temp.own('wholesale', 'approved', 7000, 'b03'))::jsonb ->> 'result', 'done', 'an own price on a size with no base price');
select is(pg_temp.used('wholesale', 'approved', 'b03'), '7000 own', 'they can buy it');
select is(pg_temp.used('wholesale', 'other', 'b03'), 'none', 'nobody else can');
select is(pg_temp.as_staff('select public.update_variant(''00000000-0000-4000-8000-000000000b03'', ''{"label": "2 kg", "available": true, "ordering_unit": "pack", "units_per_ordering_unit": 1, "min_qty": 1, "qty_increment": 1}'', 1)')::jsonb ->> 'result',
  'done', 'and it can be on sale');

-- Checkout charges the price used, and the order line notes where it came from (AC-80.6).
select pg_temp.lock();
select pg_temp.set_account();
insert into public.carts (distributor_id) values ((pg_temp.dist('approved')).id);
insert into public.cart_items (cart_id, variant_id, qty) select c.id, '00000000-0000-4000-8000-000000000b03', 2 from public.carts c where c.distributor_id = (pg_temp.dist('approved')).id;
select is((select x ->> 'unit_price_kobo' from jsonb_array_elements(private.compute_quote(pg_temp.dist('approved')) -> 'lines') x), '7000', 'the quote uses their own price');
select is(pg_temp.as_person('approved', format('select public.place_order(%L, %L)', gen_random_uuid(), private.compute_quote(pg_temp.dist('approved')) ->> 'quote_hash'))::jsonb ->> 'result', 'placed', 'an order at their own price');
select is((select row(i.unit_price_kobo, i.price_source)::text from public.order_items i join public.orders o on o.id = i.order_id where o.distributor_id = (pg_temp.dist('approved')).id order by o.issued_at desc limit 1), '(7000,own)', 'its line says own');
select is(pg_temp.save(pg_temp.own('wholesale', 'approved', 8000, 'b03', '1'), 'New price')::jsonb ->> 'result', 'done', 'the price changes after the order');
select is((select i.unit_price_kobo from public.order_items i join public.orders o on o.id = i.order_id where o.distributor_id = (pg_temp.dist('approved')).id order by o.issued_at desc limit 1), 7000::bigint, 'the order keeps its price');

-- Supermarkets: the shop's own, then the head office's own, then the base price; the share uses the middleman price used.
insert into public.outlet_towns (id, state, name, slug, created_at, updated_at) values ('00000000-0000-4000-8000-0000000000e1', 'Rivers', 'Pricetown', 'pricetown', now(), now());
insert into public.outlets (id, name, branch_label, town_id, address, status, created_at, updated_at) values
  ('00000000-0000-4000-8000-0000000000f1', 'Wide Choice', 'GRA', '00000000-0000-4000-8000-0000000000e1', '1 GRA Road', 'draft', now(), now()),
  ('00000000-0000-4000-8000-0000000000f2', 'Wide Choice', 'Trans Amadi', '00000000-0000-4000-8000-0000000000e1', '2 Trans Amadi Road', 'draft', now(), now()),
  ('00000000-0000-4000-8000-0000000000f3', 'Corner Shop', null, '00000000-0000-4000-8000-0000000000e1', '3 Aba Road', 'draft', now(), now());
insert into public.sm_accounts (id, name, billing_mode, contact_name, phone_e164, billing_address, state, created_at, updated_at) values
  ('00000000-0000-4000-8000-0000000000d1', 'Wide Choice', 'head_office', 'Mr A', '+2348010000001', '1 GRA Road', 'Rivers', now(), now()),
  ('00000000-0000-4000-8000-0000000000d2', 'Corner Shop', 'branch', 'Mr B', '+2348010000002', '3 Aba Road', 'Rivers', now(), now());
insert into public.sm_branches (outlet_id, account_id, distributor_id, created_at, updated_at) values
  ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-0000000000d1', (pg_temp.dist('approved')).id, now(), now()),
  ('00000000-0000-4000-8000-0000000000f2', '00000000-0000-4000-8000-0000000000d1', (pg_temp.dist('approved')).id, now(), now()),
  ('00000000-0000-4000-8000-0000000000f3', '00000000-0000-4000-8000-0000000000d2', null, now(), now());
insert into public.variant_sm_prices (variant_id, price_kobo) values ('00000000-0000-4000-8000-000000000b01', 6000000);
create function pg_temp.line(acct text, shop text, who text default 'approved') returns text language sql as $$
  select row(p.sm_kobo, p.sm_source, p.dist_kobo)::text from private.sm_line_prices(('00000000-0000-4000-8000-0000000000' || acct)::uuid, ('00000000-0000-4000-8000-0000000000' || shop)::uuid,
    (pg_temp.dist(who)).id, '00000000-0000-4000-8000-000000000b01') p
$$;
select is(pg_temp.line('d1', 'f2'), '(6000000,base,4800000)', 'base supermarket and middleman prices');
select is(pg_temp.save('[{"variant_id": "00000000-0000-4000-8000-000000000b01", "kind": "supermarket", "scope": "own", "sm_account_id": "00000000-0000-4000-8000-0000000000d1", "price_kobo": 5800000}]')::jsonb ->> 'result', 'done', 'a head office price');
select is(pg_temp.line('d1', 'f1'), '(5800000,own,4800000)', 'its shops pay it');
select is(pg_temp.line('d1', 'f2'), '(5800000,own,4800000)', 'every shop');
select is(pg_temp.save('[{"variant_id": "00000000-0000-4000-8000-000000000b01", "kind": "supermarket", "scope": "own", "outlet_id": "00000000-0000-4000-8000-0000000000f2", "price_kobo": 5600000}]')::jsonb ->> 'result', 'done', 'one shop gets its own price (Decision P-Q4)');
select is(pg_temp.line('d1', 'f2'), '(5600000,own,4800000)', 'that shop pays its own');
select is(pg_temp.line('d1', 'f1'), '(5800000,own,4800000)', 'the other still pays the head office price');
select is(pg_temp.save('[{"variant_id": "00000000-0000-4000-8000-000000000b01", "kind": "supermarket", "scope": "own", "outlet_id": "00000000-0000-4000-8000-0000000000f3", "price_kobo": 1}]'),
  'ERR invalid_fields {"changes.0.outlet_id": "invalid"}', 'a shop that pays for itself is priced as its account');
select is(pg_temp.line('d2', 'f3'), '(6000000,base,4800000)', 'a shop paying for itself, on base prices');
select is(pg_temp.save(pg_temp.own('middleman', 'approved', 4000000))::jsonb ->> 'result', 'done', 'a distributor''s own middleman price');
select is(pg_temp.line('d1', 'f2'), '(5600000,own,4000000)', 'the share uses it (Decision P-Q3)');
select is(pg_temp.used('wholesale', 'approved'), '4800000 base', 'and their wholesale price is unchanged');

-- A supermarket order: the screen's prices are checked against the prices used, and the line keeps them.
select is(pg_temp.as_staff(format('select public.create_sm_order(%L, %L, %L, %L, 0, null, %L, %L, %s)', gen_random_uuid(), '00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-0000000000f2',
  '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', '{"00000000-0000-4000-8000-000000000b01": {"sm": 6000000, "dist": 4800000}}', (pg_temp.dist('approved')).id,
  (select version from public.sm_branches where outlet_id = '00000000-0000-4000-8000-0000000000f2')))::jsonb ->> 'what', 'price', 'base prices on screen are refused when own prices apply');

-- The record is kept for good: nobody can change or delete it (AC-80.3).
select is(pg_temp.try('update public.price_changes set reason = ''x'' where true'), 'P0001 fixed_record', 'not even the database owner can change it');
select is(pg_temp.try('delete from public.price_changes where true'), 'P0001 fixed_record', 'or delete it');
select is(pg_temp.run_as('authenticated', null, 'delete from public.price_changes where true'), 'ERR permission denied for table price_changes', 'nobody else can try');
select is((select count(*)::int from public.price_changes where scope = 'own' and by_admin = pg_temp.person('staff')), 8, 'one row per change, with who made it');

-- The old Prices screen records its changes too.
select is(pg_temp.as_staff('select public.update_price(''00000000-0000-4000-8000-000000000b01'', 4700000, 1)')::jsonb ->> 'result', 'done', 'the old screen saves');
select is((select concat_ws(' ', kind, scope, old_kobo, new_kobo, reason) from public.price_changes where variant_id = '00000000-0000-4000-8000-000000000b01' order by id desc limit 1),
  'wholesale base 4800000 4700000 Changed on the old Prices screen', 'and is recorded');

-- PR 5: the supermarket order screen reads the prices this shop and its linked distributor use (DESIGN §P8).
select is(pg_temp.as_staff(format('select public.admin_sm_prices_used(%L, %L) -> %L', '00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-0000000000f2', '00000000-0000-4000-8000-000000000b01'))::jsonb,
  '{"sm": 5600000, "dist": 4000000, "source": "own"}'::jsonb,
  'the order screen gets the same prices the order is checked against');
select is(pg_temp.as_staff(format('select public.admin_sm_prices_used(%L, %L) -> %L ->> %L', '00000000-0000-4000-8000-0000000000d2', '00000000-0000-4000-8000-0000000000f3', '00000000-0000-4000-8000-000000000b01', 'source')), 'base', 'a shop on base prices');
select is(pg_temp.as_staff(format('select public.admin_sm_prices_used(%L, %L)', '00000000-0000-4000-8000-0000000000d2', '00000000-0000-4000-8000-0000000000f1')), 'ERR invalid_fields {"outlet_id": "invalid"}', 'a shop of another account is refused');
select is(pg_temp.as_person('approved', format('select public.admin_sm_prices_used(%L, %L)', '00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-0000000000f1')), 'ERR not_allowed', 'a distributor cannot read them');

select * from finish();
rollback;
