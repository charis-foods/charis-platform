begin;
\ir helpers/world.psql
select is(pg_temp.as_person(who, q), want, who || ': ' || q) from (values ('pending'), ('approved'), ('staff')) p(who) cross join lateral (values
  ('select string_agg(name, '','' order by name) from public.products', case who when 'staff' then 'Hidden,Oats,Syrup' else 'Oats,Syrup' end),
  ('select count(*) from public.product_variants', case who when 'staff' then '4' else '3' end),
  ('select count(*) from public.variant_prices', case who when 'staff' then '3' when 'approved' then '2' else '0' end),
  ('select count(*) from public.delivery_zones', case who when 'staff' then '1' else '0' end)) v(q, want);
select is(pg_temp.as_person(who, format('select count(*) from public.%I', t)), '0', who || ' sees no ' || t)
from unnest(array['nobody', 'declined', 'closed', 'gone', 'removed', 'enrolling', 'ended']) who cross join unnest(array['products', 'product_variants', 'variant_prices', 'delivery_zones', 'variant_restrictions']) t;
select is(pg_temp.run_as(r, null, format('select count(*) from public.%I', t)), 'ERR permission denied for table ' || t, r || ' cannot read ' || t)
from unnest(array['anon', 'service_role']) r cross join unnest(array['products', 'product_variants', 'variant_prices', 'delivery_zones', 'variant_restrictions']) t;

create table pg_temp.calls (f text, q text);
insert into pg_temp.calls values
  ('create_product', 'select public.create_product(''{"name": "N", "category": "C"}'')'), ('update_product', 'select public.update_product(''00000000-0000-4000-8000-000000000a01'', ''{"name": "N", "category": "C", "active": true}'', 1)'),
  ('create_variant', 'select public.create_variant(''00000000-0000-4000-8000-000000000a01'', ''{"label": "L"}'')'), ('update_variant', 'select public.update_variant(''00000000-0000-4000-8000-000000000b01'', ''{"label": "L", "available": false}'', 1)'),
  ('update_price', 'select public.update_price(''00000000-0000-4000-8000-000000000b01'', 5, 1)'), ('create_zone', 'select public.create_zone(''{"state": "Oyo", "enabled": false}'')'),
  ('update_zone', 'select public.update_zone(''00000000-0000-4000-8000-000000000c01'', ''{"enabled": false}'', 1)'), ('set_variant_restriction', 'select public.set_variant_restriction(''00000000-0000-4000-8000-000000000b01'', ''00000000-0000-4000-8000-000000000c01'', true)'),
  ('create_location', 'select public.create_location(''Lagos'', ''New Place'')'), ('set_bank_account', 'select public.set_bank_account(''B'', ''N'', ''0123456789'', 1)');
select is(pg_temp.as_person(who, q), 'ERR not_allowed', who || ' cannot ' || f) from pg_temp.calls cross join unnest(array['nobody', 'pending', 'approved', 'closed', 'gone', 'enrolling', 'removed', 'ended']) who;
select is(pg_temp.run_as(r, null, q), 'ERR permission denied for function ' || f, r || ' cannot ' || f) from pg_temp.calls cross join unnest(array['anon', 'service_role']) r;
select is((select count(*)::int from public.settings_history where table_name <> 'x'), 0 + (select count(*)::int from public.settings_history), 'history is readable here');
delete from public.settings_history where true;

select is(pg_temp.as_staff('select public.create_product(''{"name": " ", "category": "C"}'')'), 'ERR invalid_fields {"name": "invalid"}', 'a product needs a name');
select is(pg_temp.as_staff('select public.create_product(''{"name": "N"}'')'), 'ERR invalid_fields {"category": "invalid"}', 'and a category');
select is(pg_temp.as_staff('select public.create_product(''{"name": " Tea ", "category": "Teas", "description": "", "active": true}'')')::jsonb ->> 'result', 'done', 'a product is added');
select is((select row(name, category, description, image_path, active, version)::text from public.products where name = 'Tea'), '(Tea,Teas,,,f,1)', 'hidden until turned on');
select is(pg_temp.as_staff('select public.update_product(''00000000-0000-4000-8000-000000000a01'', ''{"name": "X", "category": "C", "active": true}'', 2)')::jsonb, '{"result": "stale", "version": 1}', 'a stale product screen');
select is(pg_temp.as_staff('select public.update_product(''00000000-0000-4000-8000-000000000a01'', ''{"name": "X", "category": "C", "active": "yes"}'', 1)'), 'ERR invalid_fields {"active": "invalid"}', 'active is yes or no');
select is(pg_temp.as_staff('select public.update_product(gen_random_uuid(), ''{}'', 1)'), 'ERR not_found', 'no such product');
select is(pg_temp.as_staff('select public.update_product(''00000000-0000-4000-8000-000000000a01'', ''{"name": "Syrup 2", "category": "C", "active": true, "image_path": "a.png"}'', 1)')::jsonb ->> 'version', '2', 'a product is changed');
select is((select row(actor, old_value ->> 'name', new_value ->> 'name')::text from public.settings_history where row_id = '00000000-0000-4000-8000-000000000a01'), format('(%s,Syrup,"Syrup 2")', pg_temp.person('staff')), 'with who, before and after');

create function pg_temp.variant(x jsonb, v int default 1, id text default 'b03') returns text language sql as $$
  select pg_temp.as_staff(format('select public.update_variant(%L, %L, %s)', '00000000-0000-4000-8000-000000000' || id, '{"label": "2 kg", "available": false}'::jsonb || x, v))
$$;
create function pg_temp.full_variant() returns jsonb language sql as $$ select '{"available": true, "ordering_unit": "carton", "units_per_ordering_unit": 4, "min_qty": 2, "qty_increment": 2}'::jsonb $$;
select is(pg_temp.variant(pg_temp.full_variant() - f), format('ERR invalid_fields {"%s": "required"}', f), 'not available without ' || f) from unnest(array['ordering_unit', 'units_per_ordering_unit', 'min_qty', 'qty_increment']) f;
select is(pg_temp.variant(pg_temp.full_variant()), 'ERR invalid_fields {"price_kobo": "required"}', 'not available without a price');
select is(pg_temp.variant(pg_temp.full_variant() || x), format('ERR invalid_fields {"%s": "invalid"}', (select k from jsonb_object_keys(x) k)), x::text) from unnest(array[
  '{"ordering_unit": "box"}', '{"min_qty": 0}', '{"min_qty": -1}', '{"min_qty": 1.5}', '{"min_qty": "2"}', '{"min_qty": 100001}', '{"qty_increment": 0}', '{"units_per_ordering_unit": 0}', '{"label": ""}']::jsonb[]) x;
select is(pg_temp.as_staff(format('select public.update_price(%L, %s, %s)', '00000000-0000-4000-8000-000000000b03', k, 'null')), 'ERR invalid_fields {"price_kobo": "invalid"}', 'price refused: ' || k) from unnest(array['0', '-1', 'null', '100000000001']) k;
select is(pg_temp.as_staff('select public.update_price(''00000000-0000-4000-8000-000000000b03'', 100, 1)')::jsonb ->> 'result', 'stale', 'a first price has no version');
select is(pg_temp.as_staff('select public.update_price(''00000000-0000-4000-8000-000000000b03'', 100, null)')::jsonb ->> 'result', 'done', 'a first price');
select is(pg_temp.as_staff('select public.update_price(''00000000-0000-4000-8000-000000000b03'', 200, null)')::jsonb ->> 'result', 'stale', 'not set twice from the same screen');
select is(pg_temp.as_staff('select public.update_price(''00000000-0000-4000-8000-000000000b03'', 200, 1)')::jsonb ->> 'version', '2', 'a price is changed');
select is(pg_temp.variant(pg_temp.full_variant())::jsonb ->> 'result', 'done', 'now it can be made available');
select is(pg_temp.variant(pg_temp.full_variant())::jsonb ->> 'result', 'stale', 'a stale variant screen');
select is(pg_temp.variant('{"label": "1 kg"}', 2), 'ERR invalid_fields {"label": "taken"}', 'two variants of one product need different labels');
select is(pg_temp.as_staff('select public.create_variant(''00000000-0000-4000-8000-000000000a02'', ''{"label": "1 kg"}'')'), 'ERR invalid_fields {"label": "taken"}', 'also when added');
select is(pg_temp.as_staff('select public.create_variant(''00000000-0000-4000-8000-000000000a01'', ''{"label": "1 kg", "available": true}'')')::jsonb ->> 'result', 'done', 'another product may use it');
select is((select available from public.product_variants where product_id = '00000000-0000-4000-8000-000000000a01' and label = '1 kg'), false, 'a new variant is never available');

select is(pg_temp.as_staff(format('select public.create_zone(%L)', x)), want, x) from (values
  ('{"state": "Atlantis", "enabled": true}', 'ERR invalid_fields {"state": "invalid"}'), ('{"enabled": true}', 'ERR invalid_fields {"state": "invalid"}'), ('{"state": "Lagos", "enabled": true, "charge_kobo": 1}', 'ERR invalid_fields {"state": "taken"}'),
  ('{"state": "Oyo", "enabled": 1}', 'ERR invalid_fields {"enabled": "invalid"}'), ('{"state": "Oyo", "enabled": true, "charge_kobo": -1}', 'ERR invalid_fields {"charge_kobo": "invalid"}')) v(x, want);
select is(pg_temp.as_staff(format('select public.create_zone(%L)', jsonb_build_object('state', 'Oyo', 'location_id', (pg_temp.dist('approved')).location_id, 'enabled', true))), 'ERR invalid_fields {"location_id": "invalid"}', 'a place must be in that state');
select is(pg_temp.as_staff(format('select public.create_zone(%L)', jsonb_build_object('state', 'Lagos', 'location_id', (pg_temp.dist('approved')).location_id, 'enabled', true, 'charge_kobo', 0)))::jsonb ->> 'result', 'done', 'a free city is allowed');
select is(pg_temp.as_staff('select public.create_zone(''{"state": "Oyo", "enabled": false}'')')::jsonb ->> 'result', 'done', 'a zone with no charge yet');
select is(pg_temp.as_staff('select public.update_zone(''00000000-0000-4000-8000-000000000c01'', ''{"enabled": true, "charge_kobo": 7}'', 9)')::jsonb ->> 'result', 'stale', 'a stale zone screen');
select is(pg_temp.as_staff('select public.update_zone(''00000000-0000-4000-8000-000000000c01'', ''{"enabled": true, "charge_kobo": null}'', 1)')::jsonb ->> 'result', 'done', 'a charge can be emptied');
select is(pg_temp.as_staff(format('select public.set_variant_restriction(''00000000-0000-4000-8000-000000000b01'', ''00000000-0000-4000-8000-000000000c01'', %s)', x))::jsonb ->> 'result', 'done', 'restriction ' || x) from unnest(array['true', 'true']) x;
select is((select count(*)::int from public.variant_restrictions), 1, 'set once');
select pg_temp.as_staff('select public.set_variant_restriction(''00000000-0000-4000-8000-000000000b01'', ''00000000-0000-4000-8000-000000000c01'', false)');
select is((select count(*)::int from public.variant_restrictions), 0, 'and removed');
select is(pg_temp.as_staff(format('select public.create_location(%L, %L)', s, c)), want, s || ' ' || c) from (values ('Lagos', 'ikeja', 'ERR invalid_fields {"city_lga": "taken"}'), ('Nowhere', 'X', 'ERR invalid_fields {"state": "invalid"}'), ('Lagos', ' ', 'ERR invalid_fields {"city_lga": "invalid"}')) v(s, c, want);
select is(pg_temp.as_staff('select public.create_location(''Lagos'', '' New Town '')')::jsonb ->> 'result', 'done', 'a missing place is added');
select is((select count(*)::int from public.settings_history where table_name = 'locations' and new_value ->> 'city_lga' = 'New Town'), 1, 'and recorded');

select is(pg_temp.try(format('select private.set_bank_account_lock(%L, %L, %L, %L, %L)', b, n, a, r, w)), 'P0001 invalid_fields ' || want, want || ' is checked') from (values
  ('', 'Charis X', '0123456789', 'Charis', 'w', '{"bank": "invalid"}'), ('B', '', '0123456789', 'Charis', 'w', '{"name": "invalid"}'), ('B', 'Somebody Else', '0123456789', 'Charis', 'w', '{"name": "invalid"}'),
  ('B', 'Charis X', '012345678', 'Charis', 'w', '{"number": "invalid"}'), ('B', 'Charis X', '01234567890', 'Charis', 'w', '{"number": "invalid"}'), ('B', 'Charis X', '012345678x', 'Charis', 'w', '{"number": "invalid"}'),
  ('B', 'Charis X', null, 'Charis', 'w', '{"number": "invalid"}'), ('B', 'Charis X', '0123456789', '', 'w', '{"required_text": "invalid"}'), ('B', 'Charis X', '0123456789', 'Charis', ' ', '{"reason": "invalid"}')) v(b, n, a, r, w, want);
select is(pg_temp.run_as(r, null, q), 'ERR permission denied for schema private', r || ': ' || q) from unnest(array['anon', 'authenticated', 'service_role']) r cross join unnest(array[
  'select count(*) from private.bank_account_lock', 'select count(*) from private.bank_account_lock_history', 'select private.set_bank_account_lock(''B'', ''Charis'', ''0123456789'', ''Charis'', ''x'')', 'select private.bank_ready()', 'select private.ready_account()']) q;
select is(pg_temp.as_staff('select public.bank_account_ready()'), 'false', 'with nothing set it is not ready');
select is(pg_temp.set_account()::jsonb ->> 'result', 'no_match', 'no lock, no account');
delete from public.settings_history where true; delete from public.admin_notifications where true; delete from public.notification_jobs where true;
select pg_temp.lock();
select is((select row(new_value ->> 'account_number', reason, by like 'lead developer%')::text from private.bank_account_lock_history order by id desc limit 1), '(0123456789,test,t)', 'the lock is recorded');
select is((select count(*)::int from public.notification_jobs where template = 'owner_notice'), 1, 'the owner is told');
select is((select count(*)::int from public.notification_jobs where payload::text like '%0123456789%' or payload::text like '%Test Bank%'), 0, 'with no account details');
select is(pg_temp.as_staff('select public.bank_account_ready()'), 'false', 'the lock alone is not ready');
select is(pg_temp.set_account(n, a, b)::jsonb ->> 'result', 'no_match', format('refused: %s %s %s', n, a, b)) from (values ('0123456780', 'Charis Test Account', 'Test Bank'), ('0123456789', 'Charis Test Accounts', 'Test Bank'), ('0123456789', 'Charis Test Account', 'Other Bank')) v(n, a, b);
select is((select row(bank_name, bank_account_number, version)::text from public.settings), '(,,1)', 'a refusal changes nothing');
select is((select count(*)::int from public.settings_history where table_name = 'bank_account_refused' and actor = pg_temp.person('staff')::text), 3, 'each attempt is recorded');
select is((select count(*)::int from public.admin_notifications where type = 'bank_change_refused' and title = 'Bank account change refused: Person staff'), 3, 'and raises an alert');
select is(pg_temp.as_staff('select public.set_bank_account(''Test Bank'', ''Charis Test Account'', ''12345'', 1)'), 'ERR invalid_fields {"number": "invalid"}', 'a number of the wrong length');
select is(pg_temp.as_staff('select public.set_bank_account(''Test Bank'', ''Charis Test Account'', ''0123456789'', 5)')::jsonb ->> 'result', 'stale', 'a stale bank screen');
select is(pg_temp.set_account(' 0123456789 ', '  charis   TEST account ', 'test  bank')::jsonb ->> 'result', 'done', 'spaces and case do not matter');
select is(pg_temp.as_staff('select public.bank_account_ready()'), 'true', 'now it is ready');
select is(pg_temp.as_person(who, 'select public.bank_account_ready()'), null, who || ' is not told') from unnest(array['nobody', 'approved', 'removed']) who;
select is(pg_temp.as_person(who, 'select bank_account_number from public.settings'), null, who || ' cannot read the account in settings') from unnest(array['approved', 'pending', 'nobody']) who;
select pg_temp.lock('9999999999');
select is(pg_temp.as_staff('select public.bank_account_ready()'), 'false', 'when the lock moves it is not ready');
select pg_temp.lock('0123456789');
select is(pg_temp.as_staff('select public.bank_account_ready()'), 'true', 'and setting it back makes it ready');
delete from private.owner_contact where true;
select is(pg_temp.try('select pg_temp.lock(''5555555555'')'), 'P0001 owner_contact_missing', 'with nobody to tell, the lock does not move');
select is((select account_number from private.bank_account_lock), '0123456789', 'it did not move');

select is((select string_agg(policyname || ':' || cmd, ' ' order by policyname) from pg_policies where schemaname = 'storage' and tablename = 'objects'), 'blog_images_admin_insert:INSERT blog_images_admin_select:SELECT product_images_admin_insert:INSERT product_images_admin_select:SELECT receipts_insert:INSERT records_insert:INSERT', 'these are the only storage rules');
select is((select string_agg(id || ':' || public || ':' || file_size_limit || ':' || array_to_string(allowed_mime_types, ','), ' ' order by id) from storage.buckets), 'blog-images:true:5242880:image/jpeg,image/png invoices:false:10485760:application/pdf product-images:true:10485760:image/jpeg,image/png receipts:false:10485760:application/pdf,image/jpeg,image/png records:false:10485760:application/pdf,image/jpeg,image/png', 'and these the buckets');
select * from finish();
rollback;
