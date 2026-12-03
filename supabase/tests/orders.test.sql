begin;
\ir helpers/world.psql
select pg_temp.lock();
select pg_temp.set_account();
delete from public.notification_jobs where true;
insert into public.carts (distributor_id) select id from public.distributors where email in ('pending@pgtap.test', 'approved@pgtap.test', 'other@pgtap.test');
create function pg_temp.cart(p text) returns uuid language sql as $$ select c.id from public.carts c where c.distributor_id = (pg_temp.dist(p)).id $$;
create function pg_temp.put(p text, v text, q text default '10', who text default null) returns text language sql as $$
  select pg_temp.as_person(coalesce(who, p), format('insert into public.cart_items (cart_id, variant_id, qty) values (%L, %L, %s) returning qty', pg_temp.cart(p), '00000000-0000-4000-8000-000000000' || v, q))
$$;
create function pg_temp.quote(p text default 'approved') returns jsonb language plpgsql as $$
declare r text := pg_temp.as_person(p, 'select public.quote_cart()');
begin
  return case when r like 'ERR%' then to_jsonb(r) else r::jsonb end;
end $$;
create function pg_temp.place(p text, key uuid, hash text) returns jsonb language plpgsql as $$
declare r text := pg_temp.as_person(p, format('select public.place_order(%L, %L)', key, hash));
begin
  return case when r like 'ERR%' then to_jsonb(r) else r::jsonb end;
end $$;

select matches(pg_temp.put('approved', 'b01', q), '^ERR .*(qty_check|integer)', 'cart quantity refused: ' || q) from unnest(array['0', '-1', '100001', '''1.5''']) q;
select is(pg_temp.put('approved', 'b03'), 'ERR new row violates row-level security policy for table "cart_items"', 'an unavailable variant cannot be added');
select is(pg_temp.put('approved', 'b04'), 'ERR new row violates row-level security policy for table "cart_items"', 'nor one of a hidden product');
select is(pg_temp.put('approved', 'b01', '10', who), 'ERR new row violates row-level security policy for table "cart_items"', who || ' cannot put in another cart') from unnest(array['other', 'pending', 'declined', 'closed', 'gone', 'nobody', 'staff']) who;
select is(pg_temp.as_person(who, format('insert into public.carts (distributor_id) values (%L) returning id', (pg_temp.dist('gone')).id)), 'ERR new row violates row-level security policy for table "carts"', who || ' cannot make a cart for somebody else') from unnest(array['approved', 'nobody']) who;
select is(pg_temp.put('approved', 'b01'), '10', 'own cart');
select is(pg_temp.put('pending', 'b01'), '10', 'a pending person has a cart too');
select is(pg_temp.as_person('other', 'select count(*) from public.cart_items'), '0', 'nobody sees another cart');
select is(pg_temp.as_person('other', 'with x as (update public.cart_items set qty = 99 where true returning 1) select count(*) from x'), '0', 'or changes it');
select is(pg_temp.as_person('other', 'with x as (delete from public.cart_items where true returning 1) select count(*) from x'), '0', 'or empties it');
select is(pg_temp.as_person('staff', 'select count(*) from public.cart_items'), '0', 'staff do not see carts');

select is(pg_temp.quote(who), '"ERR not_allowed"', who || ' gets no quote') from unnest(array['nobody', 'declined', 'closed', 'gone', 'staff']) who;
select is(pg_temp.quote('pending') - 'lines', '{"approved": false, "blocks": ["not_approved"]}', 'a pending person gets no amounts');
select is(pg_temp.quote('pending') #> '{lines,0}', '{"qty": 10, "min_qty": 10, "problem": null, "image_path": null, "variant_id": "00000000-0000-4000-8000-000000000b01", "product_name": "Syrup", "ordering_unit": "carton", "qty_increment": 5, "unit_price_kobo": null, "variant_label": "500 ml", "line_total_kobo": null, "units_per_ordering_unit": 12}'::jsonb, 'and no prices');
select is(pg_temp.put('approved', 'b02', '3'), '3', 'a second line');
select is(pg_temp.quote() - 'lines' - 'quote_hash', '{"approved": true, "blocks": [], "subtotal_kobo": 57000150, "delivery_charge_kobo": 2500000, "total_kobo": 59500150, "lead_time_days": 7, "deliver_to": {"contact_name": "Ada approved", "business_name": "approved Foods", "phone": "08031234567", "delivery_address": "approved Street", "city_lga": "Ikeja", "state": "Lagos"}}', 'the quote');
select is((select string_agg(x ->> 'line_total_kobo', ',' order by n) from jsonb_array_elements(pg_temp.quote() -> 'lines') with ordinality t(x, n)), '9000150,48000000', 'each line');
select matches(pg_temp.quote() ->> 'quote_hash', '^[0-9a-f]{64}$', 'with a hash');
select is(pg_temp.quote() ->> 'quote_hash', pg_temp.quote() ->> 'quote_hash', 'the same quote has the same hash');

create function pg_temp.hash_after(q text) returns text language plpgsql as $$
declare
  h text;
begin
  begin
    execute q;
    h := coalesce(pg_temp.quote() ->> 'quote_hash', 'none');
    raise exception 'undo';
  exception when raise_exception then
    if sqlerrm <> 'undo' then raise; end if;
  end;
  return h;
end $$;
select isnt(pg_temp.hash_after(q), pg_temp.quote() ->> 'quote_hash', 'the hash changes: ' || q) from unnest(array[
  'update public.variant_prices set price_kobo = price_kobo + 1 where variant_id = ''00000000-0000-4000-8000-000000000b01''',
  'update public.variant_prices set price_kobo = case variant_id when ''00000000-0000-4000-8000-000000000b01'' then price_kobo - 300 when ''00000000-0000-4000-8000-000000000b02'' then price_kobo + 1000 else price_kobo end where true',
  'update public.cart_items set qty = 15 where variant_id = ''00000000-0000-4000-8000-000000000b01''', 'update public.delivery_zones set charge_kobo = 1 where true', 'update public.distributors set delivery_address = ''New'' where email = ''approved@pgtap.test''',
  'update public.distributors set location_id = (select id from public.locations where state = ''Lagos'' and city_lga = ''Surulere'') where email = ''approved@pgtap.test''', 'update public.products set name = ''Renamed'' where name = ''Oats''',
  'update public.product_variants set units_per_ordering_unit = 24 where label = ''500 ml''', 'select pg_temp.lock(''7777777777''), pg_temp.set_account(''7777777777'')', 'update public.settings set lead_time_days = 8 where id = 1']) q;
select is(pg_temp.hash_after('update public.settings set notification_recipients = ''{x@pgtap.test}'' where id = 1'), pg_temp.quote() ->> 'quote_hash', 'and not for anything else');

create function pg_temp.blocks(q text) returns text language plpgsql as $$
declare
  h text;
begin
  begin
    execute q;
    h := (pg_temp.quote() ->> 'blocks') || coalesce((select string_agg(x ->> 'problem', ',' order by x ->> 'product_name') from jsonb_array_elements(pg_temp.quote() -> 'lines') x), '')
      || ' ' || (pg_temp.place('approved', gen_random_uuid(), pg_temp.quote() ->> 'quote_hash') ->> 'result');
    raise exception 'undo';
  exception when raise_exception then
    if sqlerrm <> 'undo' then raise; end if;
  end;
  return h;
end $$;
select is(pg_temp.blocks(q), want, q) from (values
  ('select 1', '[] placed'), ('delete from public.cart_items where true', '["empty"] blocked'),
  ('update public.product_variants set available = false where label = ''500 ml''', '["lines"]unavailable blocked'), ('update public.products set active = false where name = ''Oats''', '["lines"]unavailable blocked'),
  ('delete from public.variant_prices where variant_id = ''00000000-0000-4000-8000-000000000b01''', '["lines"]unavailable blocked'),
  ('update public.cart_items set qty = 9 where qty = 10', '["lines"]quantity blocked'), ('update public.cart_items set qty = 11 where qty = 10', '["lines"]quantity blocked'), ('update public.cart_items set qty = 15 where qty = 10', '[] placed'),
  ('delete from public.delivery_zones where true', '["no_delivery"] blocked'), ('update public.delivery_zones set enabled = false where true', '["no_delivery"] blocked'), ('update public.delivery_zones set charge_kobo = null where true', '["no_delivery"] blocked'),
  ('update public.delivery_zones set charge_kobo = 0 where true', '[] placed'),
  ('insert into public.delivery_zones (state, location_id, charge_kobo, enabled) select ''Lagos'', location_id, 5, false from public.distributors where email = ''approved@pgtap.test''', '["no_delivery"] blocked'),
  ('insert into public.delivery_zones (state, location_id, charge_kobo, enabled) select ''Lagos'', location_id, null, true from public.distributors where email = ''approved@pgtap.test''', '["no_delivery"] blocked'),
  ('insert into public.delivery_zones (state, location_id, charge_kobo, enabled) select ''Lagos'', id, 5, false from public.locations where state = ''Lagos'' and city_lga = ''Surulere''', '[] placed'),
  ('insert into public.variant_restrictions (variant_id, zone_id) values (''00000000-0000-4000-8000-000000000b01'', ''00000000-0000-4000-8000-000000000c01'')', '["lines"]restricted blocked'),
  ('with z as (insert into public.delivery_zones (state, location_id, charge_kobo, enabled) select ''Lagos'', location_id, 5, true from public.distributors where email = ''approved@pgtap.test'' returning id) insert into public.variant_restrictions (variant_id, zone_id) select ''00000000-0000-4000-8000-000000000b02'', id from z', '["lines"]restricted blocked'),
  ('with z as (insert into public.delivery_zones (state, location_id, charge_kobo, enabled) select ''Lagos'', id, 5, true from public.locations where state = ''Lagos'' and city_lga = ''Surulere'' returning id) insert into public.variant_restrictions (variant_id, zone_id) select ''00000000-0000-4000-8000-000000000b02'', id from z', '[] placed'),
  ('with z as (insert into public.delivery_zones (state, location_id, charge_kobo, enabled) select ''Lagos'', location_id, 5, true from public.distributors where email = ''approved@pgtap.test'' returning id) insert into public.variant_restrictions (variant_id, zone_id) select ''00000000-0000-4000-8000-000000000b02'', ''00000000-0000-4000-8000-000000000c01''', '["lines"]restricted blocked'),
  ('select pg_temp.lock(''8888888888'')', '["paused"] blocked'), ('update public.settings set seller_rc_number = null where id = 1', '["paused"] blocked'), ('update public.settings set seller_legal_name = null where id = 1', '["paused"] blocked'),
  ('update public.settings set seller_address = null where id = 1', '["paused"] blocked'), ('update public.settings set contact_phone = null where id = 1', '["paused"] blocked'), ('update public.settings set contact_email = null where id = 1', '["paused"] blocked')) v(q, want);
insert into public.delivery_zones (state, location_id, charge_kobo, enabled) select 'Lagos', location_id, 5, true from public.distributors where email = 'approved@pgtap.test';
select is(pg_temp.quote() ->> 'delivery_charge_kobo', '5', 'a city row wins over its state');
delete from public.delivery_zones where charge_kobo = 5;

select is(pg_temp.place(who, gen_random_uuid(), 'x'), '"ERR not_allowed"', who || ' cannot place an order') from unnest(array['nobody', 'pending', 'declined', 'closed', 'gone', 'staff']) who;
select is(pg_temp.run_as(r, null, 'select public.place_order(gen_random_uuid(), ''x'')'), 'ERR permission denied for function place_order', r || ' cannot place an order') from unnest(array['anon', 'service_role']) r;
select is(pg_temp.place('approved', null, 'x'), '"ERR invalid_request"', 'a key is required');
select is((pg_temp.place('approved', gen_random_uuid(), repeat('0', 64))) - 'quote', '{"result": "changed"}', 'another total is refused');
select is((select count(*)::int from public.orders), 0, 'and nothing is created');
update auth.users set email_confirmed_at = null where email = 'approved@pgtap.test';
select is(pg_temp.place('approved', gen_random_uuid(), pg_temp.quote() ->> 'quote_hash'), '"ERR not_allowed"', 'an unverified email cannot order');
update auth.users set email_confirmed_at = now() where email = 'approved@pgtap.test';
create table pg_temp.mine as select '00000000-0000-4000-8000-0000000000f1'::uuid as key, pg_temp.quote() ->> 'quote_hash' as hash, pg_temp.quote() as quote;
select is(pg_temp.place('approved', (select key from pg_temp.mine), (select hash from pg_temp.mine)) ->> 'result', 'placed', 'the order is placed');
create function pg_temp.o() returns public.orders language sql as $$ select o from public.orders o join public.distributors d on d.id = o.distributor_id where o.idempotency_key = '00000000-0000-4000-8000-0000000000f1' and d.email = 'approved@pgtap.test' $$;
select matches((pg_temp.o()).order_number || ' ' || (pg_temp.o()).invoice_number, '^CHR-ORD-\d{5,} CHR-INV-\d{5,}$', 'with its numbers');
select is(row((pg_temp.o()).status, (pg_temp.o()).version, (pg_temp.o()).subtotal_kobo, (pg_temp.o()).delivery_charge_kobo, (pg_temp.o()).total_kobo, (pg_temp.o()).issued_at)::text, '(awaiting_payment,1,57000150,2500000,59500150,"2026-10-01 13:00:00+00")', 'and amounts');
select is((pg_temp.o()).buyer_snapshot, jsonb_build_object('dealer_ref', (pg_temp.dist('approved')).dealer_ref, 'contact_name', 'Ada approved', 'business_name', 'approved Foods', 'email', 'approved@pgtap.test', 'phone', '08031234567'), 'the buyer is copied');
select is((pg_temp.o()).seller_snapshot, '{"legal_name": "Test Seller Ltd", "rc_number": "RC-TEST", "address": "1 Seller Road", "phone": "08010000000", "email": "help@pgtap.test"}', 'the seller is copied, without the bank');
select is((pg_temp.o()).delivery_address_snapshot || (pg_temp.o()).lead_time_snapshot, '{"delivery_address": "approved Street", "city_lga": "Ikeja", "state": "Lagos", "days": 7, "basis": "calendar"}', 'the address and lead time are copied');
select is((select string_agg(row(product_name, variant_label, ordering_unit, units_per_ordering_unit, unit_price_kobo, qty, line_total_kobo)::text, ' ' order by id) from public.order_items), '(Oats,"1 kg",pack,6,3000050,3,9000150) (Syrup,"500 ml",carton,12,4800000,10,48000000)', 'the lines are copied');
select is((select row(version_no, total_kobo, adjustment_kobo, received_at_issue_kobo, bank_snapshot, pdf_status)::text from public.invoices), row(1, 59500150, 0, 0, '{"bank_name": "Test Bank", "account_name": "Charis Test Account", "account_number": "0123456789"}'::jsonb, 'pending')::text, 'invoice version 1 is issued');
select is((select row(type, actor_role, visibility)::text from public.order_events), '(order_placed,distributor,customer)', 'and recorded');
select is((select count(*)::int from public.cart_items where cart_id = pg_temp.cart('approved')), 0, 'the cart is empty');
select is((select count(*)::int from public.cart_items where cart_id = pg_temp.cart('pending')), 1, 'another cart is not');
select is(pg_temp.place('approved', (select key from pg_temp.mine), (select hash from pg_temp.mine)) ->> 'order_id', (pg_temp.o()).id::text, 'the same request again gives the same order');
select is(pg_temp.place('approved', (select key from pg_temp.mine), 'other') ->> 'result', 'different', 'the same key with other content is refused');
select is(pg_temp.place('approved', gen_random_uuid(), (select hash from pg_temp.mine)) ->> 'result', 'blocked', 'another key finds an empty cart');
select is((select count(*)::int from public.orders), 1, 'one order in all');
select is(pg_temp.as_person('approved', format('select public.my_attempt(''order'', null, %L)', (select key from pg_temp.mine)))::jsonb, jsonb_build_object('found', true, 'order_id', (pg_temp.o()).id), 'the attempt is found');
select is(pg_temp.as_person('other', format('select public.my_attempt(''order'', null, %L)', (select key from pg_temp.mine)))::jsonb ->> 'found', 'false', 'not by another distributor');
select is(pg_temp.as_person(who, 'select public.my_attempt(''order'', null, gen_random_uuid())'), 'ERR not_allowed', who || ' cannot ask') from unnest(array['pending', 'closed', 'gone', 'nobody']) who;
select pg_temp.put('other', 'b02', '1');
select is(pg_temp.place('other', (select key from pg_temp.mine), pg_temp.quote('other') ->> 'quote_hash') ->> 'result', 'placed', 'a key belongs to one distributor');

create table pg_temp.was as select to_jsonb(o) as o, (select jsonb_agg(to_jsonb(i) order by i.id) from public.order_items i where i.order_id = o.id) as i, (select to_jsonb(v) from public.invoices v where v.order_id = o.id) as v from public.orders o where o.id = (pg_temp.o()).id;
update public.products set name = 'Changed', active = false where true;
update public.variant_prices set price_kobo = 1 where true;
update public.distributors set contact_name = 'Changed', delivery_address = 'Changed', phone = '08099999999' where email = 'approved@pgtap.test';
update public.settings set seller_legal_name = 'Changed', lead_time_days = 30 where id = 1;
update public.delivery_zones set charge_kobo = 1 where true;
select is((select to_jsonb(o) from public.orders o where o.id = (pg_temp.o()).id), (select o from pg_temp.was), 'later changes never move the order');
select is((select jsonb_agg(to_jsonb(i) order by i.id) from public.order_items i where i.order_id = (pg_temp.o()).id), (select i from pg_temp.was), 'nor its lines');
select is((select to_jsonb(v) from public.invoices v where v.order_id = (pg_temp.o()).id), (select v from pg_temp.was), 'nor its invoice');
select is(pg_temp.try(format('update public.%I set %s where true', t, x)), 'P0001 fixed_record', t || ': ' || x || ' is refused') from (values
  ('orders', 'total_kobo = total_kobo, subtotal_kobo = subtotal_kobo + 1'), ('orders', 'buyer_snapshot = ''{}'''), ('orders', 'issued_at = now()'), ('orders', 'distributor_id = gen_random_uuid()'), ('orders', 'request_hash = ''x'''),
  ('order_items', 'qty = 99'), ('order_items', 'product_name = ''x'''), ('invoices', 'total_kobo = 1'), ('invoices', 'bank_snapshot = ''{}'''), ('invoices', 'version_no = 9'), ('order_events', 'type = ''x''')) v(t, x);
select is(pg_temp.try(format('delete from public.%I where true', t)), 'P0001 fixed_record', t || ' are never deleted') from unnest(array['order_items', 'invoices', 'order_events']) t;

select is(pg_temp.as_person('approved', format('select count(*) from public.%I', t)), want, 'the owner sees ' || want || ' in ' || t) from (values ('orders', '1'), ('order_items', '2'), ('invoices', '0'), ('order_events', '0'), ('my_orders', '1'), ('my_invoices', '1'), ('my_order_events', '1'), ('my_balances', '1'), ('my_deliveries', '1'), ('my_closures', '0'), ('my_payment_confirmations', '0')) v(t, want);
select is(pg_temp.as_person(who, format('select count(*) from public.%I', t)), '0', who || ' sees nothing in ' || t) from unnest(array['pending', 'declined', 'closed', 'gone', 'nobody']) who
cross join unnest(array['orders', 'order_items', 'invoices', 'order_events', 'payment_submissions', 'submission_files', 'payment_reviews', 'staff_notes', 'payment_confirmations', 'payment_credits', 'refunds', 'order_closures', 'delivery_schedules', 'delivery_completions',
  'my_orders', 'my_invoices', 'my_order_events', 'my_balances', 'my_deliveries', 'my_closures', 'my_payment_confirmations', 'admin_order_list', 'admin_queue_counts', 'admin_money_totals']) t;
select is(pg_temp.as_person('approved', format('select count(*) from public.%I', t)), '0', 'a distributor sees nothing in ' || t) from unnest(array['payment_reviews', 'staff_notes', 'payment_confirmations', 'payment_credits', 'refunds', 'order_closures', 'delivery_schedules', 'delivery_completions', 'admin_order_list', 'admin_queue_counts', 'admin_money_totals']) t;
select is(pg_temp.as_person(who, format('delete from public.%I where true returning 1', t)), 'ERR permission denied for table ' || t, who || ' cannot delete ' || t) from unnest(array['approved', 'staff']) who cross join unnest(array['orders', 'order_items', 'invoices', 'order_events', 'payment_submissions', 'payment_credits', 'carts']) t;
select is(pg_temp.as_person(who, format('update public.%I set version = 1 where true returning 1', t)), 'ERR permission denied for table ' || t, who || ' cannot change ' || t) from unnest(array['approved', 'staff']) who cross join unnest(array['orders']) t;
select is((select string_agg(attname, ',' order by attnum) from pg_attribute where attrelid = 'public.my_invoices'::regclass and attnum > 0), 'id,order_id,version_no,issued_at,total_kobo,adjustment_kobo,adjustment_reason,received_at_issue_kobo,pdf_status,can_download', 'my_invoices shows no account');
select ok((select bool_and('security_barrier=true' = any(reloptions)) from pg_class where relname like 'my\_%' and relkind = 'v'), 'every customer view is a security barrier');
select ok((select bool_and('security_invoker=true' = any(reloptions)) from pg_class where relname like 'admin\_%' and relkind = 'v'), 'every staff view uses the reader''s own permissions');

create function pg_temp.pay(p text default 'approved') returns jsonb language plpgsql as $$
declare r text := pg_temp.as_person(p, format('select public.my_payment_instructions(%L)', (pg_temp.o()).id));
begin
  return case when r like 'ERR%' then to_jsonb(r) else r::jsonb end;
end $$;
create function pg_temp.inv() returns public.invoices language sql as $$ select i from public.invoices i where order_id = (pg_temp.o()).id and superseded_at is null $$;
select is(pg_temp.pay(who), '"ERR not_allowed"', who || ' gets no instructions') from unnest(array['other', 'pending', 'declined', 'closed', 'gone', 'nobody', 'staff']) who;
select is(pg_temp.pay(), '{"code": "preparing", "amount_kobo": 59500150, "received_kobo": 0}', 'no account until the PDF is ready');
select is(pg_temp.as_person(who, format('select public.can_read_invoice(%L)::text || public.can_make_invoice_pdf(%L)::text', (pg_temp.inv()).id, (pg_temp.inv()).id)), want, who || ' read/make before ready') from (values ('approved', 'falsetrue'), ('other', 'falsefalse'), ('pending', 'falsefalse'), ('gone', 'falsefalse'), ('nobody', 'falsefalse'), ('staff', 'truetrue'), ('removed', 'falsefalse')) v(who, want);
select is(pg_temp.run_as(r, null, format('select public.finish_invoice_pdf(%L, %L)', (pg_temp.inv()).id, repeat('a', 64))), 'ERR permission denied for function finish_invoice_pdf', r || ' cannot finish a PDF') from unnest(array['anon', 'authenticated']) r;
select is(pg_temp.run_as('service_role', null, format('select public.invoice_for_pdf(%L)', (pg_temp.inv()).id))::jsonb - 'items' - 'id', jsonb_build_object('order_number', (pg_temp.o()).order_number, 'invoice_number', (pg_temp.o()).invoice_number, 'version_no', 1, 'issued_at', (pg_temp.o()).issued_at,
  'buyer', (pg_temp.o()).buyer_snapshot, 'seller', (pg_temp.o()).seller_snapshot, 'address', (pg_temp.o()).delivery_address_snapshot, 'lead_time_days', 7, 'subtotal_kobo', 57000150, 'delivery_charge_kobo', 2500000, 'total_kobo', 59500150, 'adjustment_kobo', 0,
  'adjustment_reason', null, 'received_kobo', 0, 'bank', (pg_temp.inv()).bank_snapshot, 'pdf_status', 'pending'), 'the PDF is made from the copy');
select is(pg_temp.run_as('service_role', null, format('select public.finish_invoice_pdf(%L, %L)', (pg_temp.inv()).id, repeat('a', 64))), 'true', 'the PDF is ready');
select is(pg_temp.run_as('service_role', null, format('select public.finish_invoice_pdf(%L, %L)', (pg_temp.inv()).id, repeat('b', 64))), 'false', 'only once');
select is((select string_agg(template || ' ' || recipient || ' ' || (payload ->> 'path'), ',') from public.notification_jobs where order_id = (pg_temp.o()).id), format('invoice_ready approved@pgtap.test /orders/%s/invoice', (pg_temp.o()).id), 'one email');
select is((select count(*)::int from public.notification_jobs where payload::text ~ '0123456789|Test Bank|Charis Test Account|595,001|59500150'), 0, 'with no account and no amount');
select is(pg_temp.pay(), '{"code": "awaiting_payment", "amount_kobo": 59500150, "received_kobo": 0, "account": {"bank_name": "Test Bank", "account_name": "Charis Test Account", "account_number": "0123456789"}}', 'now the account is shown');
select is(pg_temp.as_person(who, format('select public.can_read_invoice(%L)::text || public.can_make_invoice_pdf(%L)::text', (pg_temp.inv()).id, (pg_temp.inv()).id)), want, who || ' read/make when ready') from (values ('approved', 'truefalse'), ('other', 'falsefalse'), ('gone', 'falsefalse'), ('staff', 'truefalse')) v(who, want);
select pg_temp.lock('4444444444');
select is(pg_temp.pay() - 'amount_kobo' - 'received_kobo', '{"code": "bank_changing"}', 'when the lock moves the account disappears');
select is(pg_temp.as_person('approved', format('select public.can_read_invoice(%L)', (pg_temp.inv()).id)), 'false', 'and the PDF cannot be downloaded');
select is((select string_agg(recipient, ',' order by recipient) from public.notification_jobs where template = 'do_not_pay'), 'approved@pgtap.test,other@pgtap.test', 'people who could pay are told not to');
select pg_temp.lock('0123456789');
select is(pg_temp.pay() ->> 'code', 'awaiting_payment', 'set back, it is shown again');
select is((select count(*)::int from public.notification_jobs where template = 'do_not_pay'), 2, 'and nobody is told again');
select is(pg_temp.try(format('select private.mark_pdf_missing(%L, ''lost'')', (pg_temp.inv()).id)), 'ok', 'a lost PDF is marked');
select is(pg_temp.pay() ->> 'code', 'preparing', 'and hidden until made again');
select is(pg_temp.try(format('select private.mark_pdf_missing(%L, ''lost'')', (pg_temp.inv()).id)), 'P0001 not_ready', 'only if it was ready');
select is(pg_temp.run_as('service_role', null, format('select public.finish_invoice_pdf(%L, %L)', (pg_temp.inv()).id, repeat('c', 64))), 'true', 'made again');
select is((select count(*)::int from public.notification_jobs where template = 'invoice_ready' and order_id = (pg_temp.o()).id), 1, 'without a second email');
select is((select row(count(*), max(recipient))::text from public.notification_jobs where template = 'owner_notice' and payload ->> 'subject' like '%PDF%'), '(1,owner@example.test)', 'and the owner is told');
select * from finish();
rollback;
