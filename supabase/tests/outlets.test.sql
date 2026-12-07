begin;
\ir helpers/world.psql

select is((select count(*)::int from public.outlets where status = 'draft'), 11, 'the old page loads as 11 drafts');
select is((select count(*)::int from public.outlets o where cardinality(public.outlet_problems(o)) = 0), 9, 'nine imported shops pass the publish rules');
select is((select count(*)::int from public.outlets o where concat_ws(' ', o.name, o.branch_label, o.description, o.area, o.address) ~ ('[' || chr(8211) || chr(8212) || ']')), 0, 'no shop text has a long dash');
select is((select address from public.outlets where name = 'Chanrais Supermarket'), '13 Port Harcourt-Aba Expressway', 'the Chanrais address uses a short hyphen');
select is((select e.changes::text from public.outlet_events e join public.outlets o on o.id = e.outlet_id where o.name = 'Chanrais Supermarket' and e.reason like 'Long dashes replaced%'),
  jsonb_build_object('address', jsonb_build_object('old', '13 Port Harcourt' || chr(8211) || 'Aba Expressway', 'new', '13 Port Harcourt-Aba Expressway'))::text, 'the history records the old and new address');
select is((select string_agg(concat_ws(' ', o.name, o.branch_label), ',' order by o.name) from public.outlets o where public.outlet_problems(o) = '{address_map_code}'),
  'Maryland Supermarket,Wide Choice Supermarket Rumuepirikom', 'the two map-code shops are refused for their map codes'::text);
select is((select string_agg(name, ',' order by sort_order) from public.outlet_types), 'Supermarket,Grocery store,Charis distributor,Pharmacy,Open market,Other', 'the starting outlet types');
select is((select aliases::text from public.outlet_towns where slug = 'port-harcourt' and state = 'Rivers'), '{PH,PHC,Port-Harcourt}', 'Port Harcourt has its other names');
select is((select count(*)::int from public.outlets where town_id <> (select id from public.outlet_towns where slug = 'port-harcourt')), 0, 'every imported shop is in Port Harcourt');
select is((select count(*)::int from public.outlets where phone_e164 is null), 2, 'the "-" and missing phones are stored as nothing');
select is((select count(*)::int from public.outlets where description ilike '%little description%' or email is not null), 0, 'the placeholder text and Charis''s own email are left out');
select is((select address from public.outlets where name = 'Nextime Supermarket'), 'Lenu Plaza, Sani Abacha Road, GRA Phase 111', 'Nextime keeps today''s address');
select is((select count(*)::int from public.outlet_events where type = 'created' and actor_id is null), 11, 'each import has a created event');

create function pg_temp.call(who text, q text) returns jsonb language sql as $$
  select case when r like 'ERR %' then jsonb_build_object('error', r) else r::jsonb end from (select pg_temp.as_person(who, q) r) x
$$;
create function pg_temp.staff(q text) returns jsonb language sql as $$ select pg_temp.call('staff', q) $$;
create function pg_temp.anon(q text) returns jsonb language sql as $$
  select case when r like 'ERR %' then jsonb_build_object('error', r) else r::jsonb end from (select pg_temp.run_as('anon', null, q) r) x
$$;
create function pg_temp.save(id uuid, fields jsonb, products uuid[] default '{}', confirm boolean default false, v int default null, who text default 'staff') returns jsonb language sql as $$
  select pg_temp.call(who, format('select public.save_outlet(%L, %L, %L, %L, %L)::text', id, fields, products, confirm, v))
$$;
create function pg_temp.v(o uuid) returns int language sql as $$ select version from public.outlets where id = o $$;
create function pg_temp.publish(o uuid) returns jsonb language sql as $$ select pg_temp.staff(format('select public.publish_outlet(%L, %s)::text', o, pg_temp.v(o))) $$;
create function pg_temp.hide(o uuid, reason text) returns jsonb language sql as $$ select pg_temp.staff(format('select public.hide_outlet(%L, %s, %L)::text', o, pg_temp.v(o), reason)) $$;
create function pg_temp.town(id uuid, state text, name text, aliases text[] default '{}', active boolean default true, v int default null) returns jsonb language sql as $$
  select pg_temp.staff(format('select public.save_outlet_town(%L, %L, %L, %L, %L, %L)::text', id, state, name, aliases, active, v))
$$;
create function pg_temp.kind(slug text) returns uuid language sql as $$ select id from public.outlet_types where outlet_types.slug = kind.slug $$;
create function pg_temp.search(args text) returns jsonb language sql as $$ select pg_temp.anon(format('select public.search_outlets(%s)::text', args)) $$;

select is(pg_temp.run_as('anon', null, format('select count(*) from public.%I', t)), 'ERR permission denied for ' || k || ' ' || t, 'anon cannot read ' || t)
from (values ('outlets', 'table'), ('outlet_towns', 'table'), ('outlet_types', 'table'), ('outlet_products', 'table'), ('outlet_events', 'table'),
  ('admin_outlet_list', 'view'), ('admin_outlet_events', 'view'), ('admin_outlet_towns', 'view'), ('admin_outlet_types', 'view')) x(t, k);
select is(pg_temp.as_person(who, format('select count(*) from public.%I', t)), '0', who || ' sees no ' || t)
from unnest(array['approved', 'pending', 'nobody', 'enrolling', 'removed', 'ended']) who
cross join unnest(array['outlets', 'outlet_towns', 'outlet_types', 'outlet_products', 'outlet_events', 'admin_outlet_list', 'admin_outlet_events', 'admin_outlet_towns', 'admin_outlet_types']) t;
select is(pg_temp.as_staff('select count(*) from public.admin_outlet_list'), '11', 'staff see every outlet');
select is(
  (select string_agg(proname, ',' order by proname) from pg_proc p where pronamespace = 'public'::regnamespace and has_function_privilege('anon', p.oid, 'execute')),
  'blog_author,blog_post,blog_post_slugs,blog_posts,outlet_places,record_unanswered,search_outlets,website_answers', 'a signed-out visitor can call only the two search functions, the two Ask Charis functions and the four blog functions');
select is((select count(*)::int from pg_proc where proname = 'close_distributor' and pronamespace = 'public'::regnamespace), 1, 'there is exactly one close_distributor');
select ok(not has_function_privilege(r, 'public.close_distributor(uuid, int, text, text, boolean, uuid[], bigint)', 'execute'), r || ' cannot close accounts')
from unnest(array['anon', 'service_role']) r;
select is(pg_temp.call(who, q) ->> 'error' like 'ERR not_allowed%', true, who || ' is refused: ' || q)
from unnest(array['approved', 'nobody', 'enrolling', 'removed', 'ended']) who
cross join unnest(array[
  'select public.save_outlet(gen_random_uuid(), ''{}'', ''{}'', false, null)::text',
  'select public.publish_outlet(gen_random_uuid(), 1)::text',
  'select public.hide_outlet(gen_random_uuid(), 1, ''x'')::text',
  'select public.delete_draft_outlet(gen_random_uuid(), 1)::text',
  'select public.save_outlet_town(gen_random_uuid(), ''Lagos'', ''X'', ''{}'', true, null)::text',
  'select public.save_outlet_type(gen_random_uuid(), ''X'', 1, false, null)::text',
  'select public.admin_outlets_linked_to(gen_random_uuid())::text',
  'select public.move_outlet_type(gen_random_uuid(), 1, gen_random_uuid(), 1)::text']) q;

select is(pg_temp.town('00000000-0000-4000-8000-0000000f0001', 'Lagos', 'Ikeja', '{Ikj}') ->> 'result', 'done', 'add the town Ikeja');
select is(pg_temp.town('00000000-0000-4000-8000-0000000f0001', 'Lagos', 'Ikeja', '{Ikj}'), '{"id": "00000000-0000-4000-8000-0000000f0001", "result": "done", "version": 1}', 'repeating the town create gives the same town');
select is(pg_temp.town('00000000-0000-4000-8000-0000000f0002', 'Lagos', 'Surulere') ->> 'result', 'done', 'add Surulere in Lagos');
select is(pg_temp.town('00000000-0000-4000-8000-0000000f0003', 'Oyo', 'Surulere') ->> 'result', 'done', 'add Surulere in Oyo too');
select is(pg_temp.town('00000000-0000-4000-8000-0000000f0004', 'Lagos', ' ikeja ') ->> 'error', 'ERR invalid_fields {"name": "taken"}', 'a town is unique within its state');
select is(pg_temp.town('00000000-0000-4000-8000-0000000f0004', 'Lagoss', 'Yaba') ->> 'error', 'ERR invalid_fields {"state": "invalid"}', 'the state must be a real state');
select is((select string_agg(state || ':' || slug, ',' order by state) from public.outlet_towns where name = 'Surulere'), 'Lagos:surulere,Oyo:surulere', 'same-named towns keep the same slug in different states');
select is(pg_temp.town('00000000-0000-4000-8000-0000000f0002', 'Lagos', 'Surulere Central', '{}', true, 1) ->> 'result', 'done', 'rename a town');
select is((select slug from public.outlet_towns where id = '00000000-0000-4000-8000-0000000f0002'), 'surulere-central', 'before any shop has gone live, a rename also changes the web address');
select is(pg_temp.town('00000000-0000-4000-8000-0000000f0002', 'Lagos', 'Surulere', '{}', true, 1) ->> 'result', 'stale', 'a stale town save changes nothing');
select is(pg_temp.town('00000000-0000-4000-8000-0000000f0002', 'Lagos', 'Surulere', '{}', true, 1) ->> 'by', 'Person staff', 'and says who changed it');
select is(pg_temp.town('00000000-0000-4000-8000-0000000f0002', 'Lagos', 'Surulere', '{}', true, 2) ->> 'result', 'done', 'rename it back');
select is(pg_temp.town('00000000-0000-4000-8000-0000000f0002', 'Lagos', n, '{}', true, 3) ->> 'error', 'ERR invalid_fields {"name": "taken"}', 'a rename cannot copy another town''s name: ' || n) from unnest(array['IKEJA', 'Ikeja.', 'ikeja-']) n;
select ok((select count(*) from public.settings_history where table_name = 'outlet_towns' and actor = pg_temp.person('staff')::text) >= 4, 'town changes are recorded with who made them');
select is(pg_temp.town('00000000-0000-4000-8000-0000000f0009', 'Lagos', 'Wrongplace') ->> 'result', 'done', 'add a town in the wrong state by mistake');
select is(pg_temp.town('00000000-0000-4000-8000-0000000f0009', 'Oyo', 'Rightplace', '{}', true, 1) ->> 'result', 'done', 'before any shop has gone live, its state can be corrected');
select is((select state || ':' || slug || ':' || exists (select 1 from public.outlet_town_live where town_id = '00000000-0000-4000-8000-0000000f0009') from public.outlet_towns where id = '00000000-0000-4000-8000-0000000f0009'), 'Oyo:rightplace:false', 'and its web address follows the new name');
create temp table town_history_before as select count(*) as n from public.settings_history where table_name = 'outlet_towns' and row_id = '00000000-0000-4000-8000-0000000f0009'::text;
insert into public.outlets (id, name, type_id, town_id, address, status, ever_published, created_at, updated_at)
values ('00000000-0000-4000-8000-00000000d0c2', 'Live Test Shop', pg_temp.kind('other'), '00000000-0000-4000-8000-0000000f0009', '1 Test Road', 'published', true, now(), now());
select is(exists (select 1 from public.outlet_town_live where town_id = '00000000-0000-4000-8000-0000000f0009'), true, 'a published shop marks its town as live');
select is((select count(*) from public.settings_history where table_name = 'outlet_towns' and row_id = '00000000-0000-4000-8000-0000000f0009'::text), (select n from town_history_before), 'without writing a town change into the change history');
update public.outlets set status = 'hidden', hidden_reason = 'Shop has closed' where id = '00000000-0000-4000-8000-00000000d0c2';
select is(exists (select 1 from public.outlet_town_live where town_id = '00000000-0000-4000-8000-0000000f0009'), true, 'and hiding the shop does not undo that');
select is(pg_temp.town('00000000-0000-4000-8000-0000000f0009', 'Oyo', 'Rightplace Central', '{}', true, 2) ->> 'result', 'done', 'a live town can still be renamed');
select is((select slug from public.outlet_towns where id = '00000000-0000-4000-8000-0000000f0009'), 'rightplace', 'but a rename keeps the web address once a shop has gone live');
select is(pg_temp.town('00000000-0000-4000-8000-0000000f0009', 'Lagos', 'Rightplace Central', '{}', true, 3) ->> 'error', 'ERR invalid_fields {"state": "fixed"}', 'and its state is fixed');
delete from public.outlets where id = '00000000-0000-4000-8000-00000000d0c2';
select is(pg_temp.town('00000000-0000-4000-8000-0000000f000a', 'Lagos', 'Movedtown') ->> 'result', 'done', 'add a town that will only ever hold a hidden shop');
insert into public.outlets (id, name, type_id, town_id, address, status, hidden_reason, ever_published, created_at, updated_at)
values ('00000000-0000-4000-8000-00000000d0c3', 'Once Live Shop', pg_temp.kind('other'), '00000000-0000-4000-8000-0000000f000a', '1 Test Road', 'hidden', 'Shop has closed', true, now(), now());
select is(pg_temp.town('00000000-0000-4000-8000-0000000f000a', 'Oyo', 'Movedtown Fixed', '{}', true, 1) ->> 'result', 'done', 'a hidden shop that was live elsewhere does not make its new town live');
select is((select state || ':' || slug from public.outlet_towns where id = '00000000-0000-4000-8000-0000000f000a'), 'Oyo:movedtown-fixed', 'so its state and web address can still be corrected');
select is(pg_temp.town('00000000-0000-4000-8000-0000000f000a', 'Oyo', 'Αθήνα', '{}', true, 2) ->> 'error', 'ERR invalid_fields {"name": "invalid"}', 'a rename to a name with no letters or digits is refused beside the name');
delete from public.outlets where id = '00000000-0000-4000-8000-00000000d0c3';
select is(pg_temp.staff('select public.save_outlet_type(''00000000-0000-4000-8000-0000000e0001'', ''Kiosk'', 70, false, null)::text') ->> 'result', 'done', 'add an outlet type');
select is(pg_temp.staff('select public.save_outlet_type(''00000000-0000-4000-8000-0000000e0001'', ''Kiosk'', 70, false, null)::text') ->> 'version', '1', 'repeating the type create gives the same type');
select is(pg_temp.staff('select public.save_outlet_type(''00000000-0000-4000-8000-0000000e0002'', ''kiosk'', 80, false, null)::text') ->> 'error', 'ERR invalid_fields {"name": "taken"}', 'type names are unique');
select ok(exists (select 1 from public.settings_history where table_name = 'outlet_types' and actor = pg_temp.person('staff')::text), 'type changes are recorded');
select is(pg_temp.staff('select public.save_outlet_type(''00000000-0000-4000-8000-0000000e0003'', ''Stall'', 75, false, null)::text') ->> 'result', 'done', 'add a type to move');
select is(pg_temp.staff('select public.save_outlet_type(''00000000-0000-4000-8000-0000000e0004'', ''Booth'', 85, false, null)::text') ->> 'result', 'done', 'add a second type to move');
select is(pg_temp.staff('select public.move_outlet_type(''00000000-0000-4000-8000-0000000e0004'', 1, ''00000000-0000-4000-8000-0000000e0003'', 1)::text') ->> 'result', 'done', 'two types swap places in one call');
select is((select string_agg(name || '=' || sort_order || '/v' || version, ',' order by name) from public.outlet_types where id in ('00000000-0000-4000-8000-0000000e0004', '00000000-0000-4000-8000-0000000e0003')), 'Booth=75/v2,Stall=85/v2', 'both orders and versions changed together');
select is(pg_temp.staff('select public.move_outlet_type(''00000000-0000-4000-8000-0000000e0004'', 2, ''00000000-0000-4000-8000-0000000e0003'', 1)::text') ->> 'result', 'stale', 'a stale second type refuses the whole move');
select is((select string_agg(name || '=' || sort_order, ',' order by name) from public.outlet_types where id in ('00000000-0000-4000-8000-0000000e0004', '00000000-0000-4000-8000-0000000e0003')), 'Booth=75,Stall=85', 'a refused move changes neither type');
select is(pg_temp.staff('select public.move_outlet_type(''00000000-0000-4000-8000-0000000e0004'', 2, ''00000000-0000-4000-8000-0000000e0004'', 2)::text') ->> 'error', 'ERR invalid_fields {"other_id": "invalid"}', 'a type cannot swap with itself');

select is(pg_temp.save('00000000-0000-4000-8000-00000000d001', jsonb_build_object('name', 'Mama Put Store', 'type_id', pg_temp.kind('supermarket'),
  'town_id', '00000000-0000-4000-8000-0000000f0001', 'area', 'Allen', 'address', '5 Allen Avenue', 'phone', '0803 123 4567', 'whatsapp', '+234 803 123 4567',
  'email', 'shop@example.test', 'web_url', 'https://mamaput.example.test/menu', 'internal_note', 'Staff only', 'description', 'Groceries'),
  '{00000000-0000-4000-8000-000000000a01,00000000-0000-4000-8000-000000000a03}') ->> 'version', '1', 'create an outlet as a draft');
select is((select phone_e164 || ' ' || whatsapp_e164 || ' ' || status from public.outlets where id = '00000000-0000-4000-8000-00000000d001'),
  '+2348031234567 +2348031234567 draft', 'phones are stored as +234 and new outlets are drafts');
select is(pg_temp.save('00000000-0000-4000-8000-00000000d001', jsonb_build_object('name', 'Mama Put Store', 'type_id', pg_temp.kind('supermarket'),
  'town_id', '00000000-0000-4000-8000-0000000f0001', 'area', 'Allen', 'address', '5 Allen Avenue', 'phone', '0803 123 4567', 'whatsapp', '+234 803 123 4567',
  'email', 'shop@example.test', 'web_url', 'https://mamaput.example.test/menu', 'internal_note', 'Staff only', 'description', 'Groceries'),
  '{00000000-0000-4000-8000-000000000a03,00000000-0000-4000-8000-000000000a01}'), '{"id": "00000000-0000-4000-8000-00000000d001", "result": "done", "version": 1}', 'repeating the create gives the same draft');
select is((select count(*)::int from public.outlets where id = '00000000-0000-4000-8000-00000000d001'), 1, 'and only one');
select is(pg_temp.save('00000000-0000-4000-8000-00000000d001', jsonb_build_object('name', 'Other Name')) ->> 'result', 'stale', 'a repeat with different details is stale, not saved');
select is(pg_temp.save('00000000-0000-4000-8000-00000000d001', jsonb_build_object('name', 'Mama Put Store'), '{}', false, 0, 'staff2') ->> 'by', 'Person staff', 'a stale save says who changed it last');

select is(pg_temp.save(gen_random_uuid(), jsonb_build_object(k, v)) ->> 'error', 'ERR invalid_fields {"' || f || '": "' || c || '"}', 'refused: ' || k || ' = ' || v)
from (values ('phone', '12345', 'phone', 'invalid'), ('whatsapp', '0803', 'whatsapp', 'invalid'), ('web_url', 'http://shop.example.test', 'web_url', 'invalid'),
  ('web_url', 'javascript:alert(1)', 'web_url', 'invalid'), ('web_url', 'https://', 'web_url', 'invalid'), ('email', 'not an email', 'email', 'invalid'),
  ('description', repeat('x', 121), 'description', 'too_long'), ('type_id', 'nope', 'type_id', 'invalid'),
  ('town_id', '00000000-0000-4000-8000-000000000000', 'town_id', 'invalid')) x(k, v, f, c);
select is(pg_temp.save(gen_random_uuid(), jsonb_build_object('description', repeat('x', 120))) ->> 'result', 'done', 'a 120-character description is fine');
select is(pg_temp.save(gen_random_uuid(), '{}', '{00000000-0000-4000-8000-000000000000}') ->> 'error', 'ERR invalid_fields {"product_ids": "invalid"}', 'unknown products are refused');
select is(pg_temp.save(gen_random_uuid(), '{}', null) ->> 'error', 'ERR invalid_fields {"product_ids": "required"}', 'a missing product list is refused, not taken as none');
select is(pg_temp.save(gen_random_uuid(), jsonb_build_object('name', 'X', 'type_id', '00000000-0000-4000-8000-0000000e0001')) ->> 'result', 'done', 'any type can be chosen while it is not retired');

select is(pg_temp.save('00000000-0000-4000-8000-00000000d002', jsonb_build_object('name', ' mama put store', 'town_id', '00000000-0000-4000-8000-0000000f0001')) ->> 'error',
  'ERR duplicate {"other_id": "00000000-0000-4000-8000-00000000d001", "other_name": "Mama Put Store"}', 'the same name in the same town needs a branch label or a confirmation');
select is(pg_temp.save('00000000-0000-4000-8000-00000000d002', jsonb_build_object('name', 'Mama Put Store', 'town_id', '00000000-0000-4000-8000-0000000f0002')) ->> 'result', 'done', 'another town is fine');
select is(pg_temp.save('00000000-0000-4000-8000-00000000d003', jsonb_build_object('name', 'Mama Put Store', 'town_id', '00000000-0000-4000-8000-0000000f0001'), '{}', true) ->> 'result', 'done', 'a confirmed different business is saved');
select is((select confirmed_not_duplicate from public.outlet_events where outlet_id = '00000000-0000-4000-8000-00000000d003'), true, 'and the confirmation is recorded');
select is(pg_temp.save('00000000-0000-4000-8000-00000000d0c1', jsonb_build_object('name', 'Unique Corner Shop', 'town_id', '00000000-0000-4000-8000-0000000f0001'), '{}', true) ->> 'result', 'done', 'a confirmation sent when there is no duplicate still saves');
select is((select confirmed_not_duplicate from public.outlet_events where outlet_id = '00000000-0000-4000-8000-00000000d0c1' order by id desc limit 1), false, 'but is not recorded as a confirmed different business');
select is(pg_temp.save('00000000-0000-4000-8000-00000000d004', jsonb_build_object('name', 'Mama Put Store', 'branch_label', 'Opebi', 'town_id', '00000000-0000-4000-8000-0000000f0001')) ->> 'result', 'done', 'a branch label is fine');

select is(pg_temp.save(gen_random_uuid(), jsonb_build_object('distributor_id', (pg_temp.dist(who)).id)) ->> 'error', 'ERR invalid_fields {"distributor_id": "not_approved"}', 'cannot link a ' || who || ' account')
from unnest(array['pending', 'declined', 'closed']) who;
select is(pg_temp.save('00000000-0000-4000-8000-00000000d005', jsonb_build_object('distributor_id', (pg_temp.dist('approved')).id, 'town_id', '00000000-0000-4000-8000-0000000f0001')) ->> 'result', 'done', 'link an approved distributor');
select is((select name from public.outlets where id = '00000000-0000-4000-8000-00000000d005'), 'approved Foods', 'linking fills in only the business name');
select is((select phone_e164 is null and email is null and address is null from public.outlets where id = '00000000-0000-4000-8000-00000000d005'), true, 'nothing else is copied');
select is((select string_agg(type, ',' order by id) from public.outlet_events where outlet_id = '00000000-0000-4000-8000-00000000d005'), 'created,linked', 'the link is in the history');
select is(pg_temp.save('00000000-0000-4000-8000-00000000d005', jsonb_build_object('distributor_id', (pg_temp.dist('approved')).id, 'town_id', '00000000-0000-4000-8000-0000000f0001')) ->> 'result', 'done', 'repeating the linking save with the name left blank shows as saved');
select is(pg_temp.save('00000000-0000-4000-8000-00000000d005', jsonb_build_object('name', 'approved Foods', 'town_id', '00000000-0000-4000-8000-0000000f0001'), '{}', false, 1) ->> 'result', 'done', 'unlink at any time');
select is((select string_agg(type, ',' order by id) from public.outlet_events where outlet_id = '00000000-0000-4000-8000-00000000d005'), 'created,linked,unlinked', 'the unlink is in the history');
select is(pg_temp.call('approved', 'select count(*) from public.outlets'), '0'::jsonb, 'a linked distributor gains no access');

select is(pg_temp.publish('00000000-0000-4000-8000-00000000d004') ->> 'error', 'ERR publish_blocked {"problems": ["type_missing", "address_missing"]}', 'publish lists every missing item');
select is(pg_temp.save('00000000-0000-4000-8000-00000000d004', jsonb_build_object('name', 'Mama Put Store', 'branch_label', 'Opebi', 'type_id', pg_temp.kind('supermarket'),
  'town_id', '00000000-0000-4000-8000-0000000f0001', 'address', 'Shop 2, rxf5+fvr, Opebi'), '{}', false, 1) ->> 'result', 'done', 'a draft may hold a map code');
select is(pg_temp.publish('00000000-0000-4000-8000-00000000d004') ->> 'error', 'ERR publish_blocked {"problems": ["address_map_code"]}', 'a map code anywhere in the address is refused');
select is(pg_temp.save('00000000-0000-4000-8000-00000000d004', jsonb_build_object('name', 'Mama Put Store', 'branch_label', 'Opebi', 'type_id', pg_temp.kind('supermarket'),
  'town_id', '00000000-0000-4000-8000-0000000f0001', 'address', 'Km 4+200, Opebi Road'), '{}', false, 2) ->> 'result', 'done', 'fix the address');
select is(pg_temp.publish('00000000-0000-4000-8000-00000000d004') ->> 'result', 'done', 'an ordinary "+" is not a map code');
select is(pg_temp.publish('00000000-0000-4000-8000-00000000d001') ->> 'result', 'done', 'publish the first outlet');
select is(pg_temp.staff(format('select public.publish_outlet(%L, %s)::text', '00000000-0000-4000-8000-00000000d001', pg_temp.v('00000000-0000-4000-8000-00000000d001'))) ->> 'version',
  pg_temp.v('00000000-0000-4000-8000-00000000d001')::text, 'publishing a published outlet changes nothing');
select is(pg_temp.save('00000000-0000-4000-8000-00000000d004', jsonb_build_object('name', 'Mama Put Store', 'branch_label', 'Opebi', 'type_id', pg_temp.kind('supermarket'),
  'town_id', '00000000-0000-4000-8000-0000000f0001', 'address', a), '{}', false, pg_temp.v('00000000-0000-4000-8000-00000000d004')) ->> 'error', 'ERR publish_blocked {"problems": ' || p || '}', 'an edit cannot take a live shop below the rules: ' || coalesce(a, 'no address'))
from (values (null, '["address_missing"]'), ('V2R6+2PJ', '["address_map_code"]')) x(a, p);
select is((select status from public.outlets where id = '00000000-0000-4000-8000-00000000d004'), 'published', 'and it stays published as it was');
select is(pg_temp.town('00000000-0000-4000-8000-0000000f0001', 'Lagos', 'Ikeja', '{Ikj}', false, 1) ->> 'error', 'ERR in_use {"published": 2}', 'a town with published outlets cannot be made inactive');
select is(pg_temp.staff('select public.save_outlet_type(''' || pg_temp.kind('supermarket') || ''', ''Supermarket'', 10, true, 1)::text') ->> 'error', 'ERR in_use {"published": 2}', 'a type in use cannot be retired');
select is(pg_temp.staff('select public.save_outlet_type(''00000000-0000-4000-8000-0000000e0001'', ''Kiosk'', 70, true, 1)::text') ->> 'result', 'done', 'an unused type can be retired');
select is(pg_temp.save(gen_random_uuid(), jsonb_build_object('type_id', '00000000-0000-4000-8000-0000000e0001')) ->> 'error', 'ERR invalid_fields {"type_id": "invalid"}', 'a retired type is not offered');
select is(pg_temp.publish((select id from public.outlets where name = 'X' and type_id = '00000000-0000-4000-8000-0000000e0001')) ->> 'error',
  'ERR publish_blocked {"problems": ["town_missing", "address_missing", "type_retired"]}', 'an outlet of a retired type cannot be published');
select is(pg_temp.staff('select public.save_outlet_type(''00000000-0000-4000-8000-0000000e0001'', ''Kiosk'', 70, false, 2)::text') ->> 'result', 'done', 'a retired type can be brought back');
select is((select retired from public.outlet_types where id = '00000000-0000-4000-8000-0000000e0001'), false, 'and is offered again');
select is(pg_temp.staff('select public.save_outlet_type(''00000000-0000-4000-8000-0000000e0001'', ''Kiosk'', 70, true, 3)::text') ->> 'result', 'done', 'and can be retired again');
select is(pg_temp.staff('select public.save_outlet_type(''00000000-0000-4000-8000-0000000e0007'', ''Rename Me'', 90, false, null)::text') ->> 'result', 'done', 'add a type to rename');
select is(pg_temp.staff('select public.save_outlet_type(''00000000-0000-4000-8000-0000000e0007'', ''Super Market'', 90, false, 1)::text') ->> 'result', 'done', 'rename it; its web address stays');
select is(pg_temp.staff('select public.save_outlet_type(''00000000-0000-4000-8000-0000000e0008'', ''Super-Market'', 95, false, null)::text') ->> 'error', 'ERR invalid_fields {"name": "taken"}', 'a new type cannot look the same as a renamed one');

select is(pg_temp.save('00000000-0000-4000-8000-00000000d001', jsonb_build_object('type_id', pg_temp.kind('supermarket'), 'town_id', '00000000-0000-4000-8000-0000000f0001', 'address', '5 Allen Avenue'),
  '{}', false, pg_temp.v('00000000-0000-4000-8000-00000000d001')) ->> 'error', 'ERR publish_blocked {"problems": ["name_missing"]}', 'a live shop cannot lose its name');
select is(pg_temp.save('00000000-0000-4000-8000-00000000d001', jsonb_build_object('name', 'Mama Put Store', 'type_id', pg_temp.kind('supermarket'), 'address', '5 Allen Avenue'),
  '{}', false, pg_temp.v('00000000-0000-4000-8000-00000000d001')) ->> 'error', 'ERR publish_blocked {"problems": ["town_missing"]}', 'or its town');
select is(pg_temp.town('00000000-0000-4000-8000-0000000f0005', 'Lagos', 'Yaba') ->> 'result', 'done', 'add Yaba');
select is(pg_temp.save(o, jsonb_build_object('name', n, 'type_id', pg_temp.kind('grocery-store'), 'town_id', '00000000-0000-4000-8000-0000000f0005', 'address', '2 Yaba Road')) ->> 'result', 'done', 'a shop in Yaba')
from (values ('00000000-0000-4000-8000-00000000d010'::uuid, 'Yaba Draft'), ('00000000-0000-4000-8000-00000000d011', 'Yaba Hidden')) x(o, n);
select is(pg_temp.publish('00000000-0000-4000-8000-00000000d011') ->> 'result', 'done', 'publish one');
select is(pg_temp.hide('00000000-0000-4000-8000-00000000d011', 'Details being checked') ->> 'result', 'done', 'and hide it');
select is(pg_temp.town('00000000-0000-4000-8000-0000000f0005', 'Lagos', 'Yaba', '{}', false, 1) ->> 'result', 'done', 'a town with no published shops can be made inactive');
select is(pg_temp.publish(o) ->> 'error', 'ERR publish_blocked {"problems": ["town_inactive"]}', 'a ' || s || ' shop cannot be published into an inactive town')
from (values ('00000000-0000-4000-8000-00000000d010'::uuid, 'draft'), ('00000000-0000-4000-8000-00000000d011', 'hidden')) x(o, s);
select is(pg_temp.hide('00000000-0000-4000-8000-00000000d003', 'Shop has closed') ->> 'error', 'ERR wrong_status {"status": "draft"}', 'a draft cannot be hidden');
select is(pg_temp.hide('00000000-0000-4000-8000-00000000d004', ' ') ->> 'error', 'ERR invalid_fields {"reason": "invalid"}', 'hiding needs a reason');
select is(pg_temp.hide(r.o, r.reason) ->> 'error', 'ERR invalid_fields {"reason": "invalid"}', 'a hiding reason ' || r.said || ' is refused')
from (values ('00000000-0000-4000-8000-00000000d004'::uuid, 'Anything', 'not on the list'), ('00000000-0000-4000-8000-00000000d004', 'Other', 'of Other with no words'), ('00000000-0000-4000-8000-00000000d004', 'Other:  ', 'of Other with only spaces'), ('00000000-0000-4000-8000-00000000d004', 'shop has closed', 'in different capitals')) r(o, reason, said);
select is(pg_temp.hide('00000000-0000-4000-8000-00000000d004', 'Shop has closed') ->> 'result', 'done', 'hide with a reason');
select is(pg_temp.hide('00000000-0000-4000-8000-00000000d004', 'Shop has closed') ->> 'error', 'ERR wrong_status {"status": "hidden"}', 'a hidden outlet cannot be hidden again');
select is(pg_temp.publish('00000000-0000-4000-8000-00000000d004') ->> 'result', 'done', 'a hidden outlet can be published again');
select is(pg_temp.hide('00000000-0000-4000-8000-00000000d004', 'Other: Moved to a new street') ->> 'result', 'done', 'and hidden again with Other and its words');
select is(pg_temp.staff(format('select public.delete_draft_outlet(%L, %s)::text', o, pg_temp.v(o))) ->> 'error', 'ERR wrong_status {"status": "' || s || '"}', 'a ' || s || ' outlet cannot be deleted')
from (values ('00000000-0000-4000-8000-00000000d001'::uuid, 'published'), ('00000000-0000-4000-8000-00000000d004', 'hidden')) x(o, s);
select is(pg_temp.staff(format('select public.delete_draft_outlet(%L, %s)::text', '00000000-0000-4000-8000-00000000d003', pg_temp.v('00000000-0000-4000-8000-00000000d003'))) ->> 'result', 'done', 'a never-published draft can be deleted');
select is((select string_agg(type, ',' order by id) from public.outlet_events where outlet_id = '00000000-0000-4000-8000-00000000d003'), 'created,deleted', 'its history is kept');
select is(pg_temp.save('00000000-0000-4000-8000-00000000d003', jsonb_build_object('name', 'Mama Put Store', 'town_id', '00000000-0000-4000-8000-0000000f0001'), '{}', true) ->> 'error', 'ERR not_found', 'a deleted draft cannot be created again by a repeat');
select is((select changes ->> 'name' from public.outlet_events where outlet_id = '00000000-0000-4000-8000-00000000d003' and type = 'deleted'), 'Mama Put Store', 'with its last values');
select is((select string_agg(type, ',' order by id) from public.outlet_events where outlet_id = '00000000-0000-4000-8000-00000000d004'),
  'created,edited,edited,published,hidden,published,hidden', 'every change is in the history');
select is((select reason from public.outlet_events where outlet_id = '00000000-0000-4000-8000-00000000d004' and type = 'hidden' order by id limit 1), 'Shop has closed', 'hiding keeps its reason');
select is((select changes -> 'address' from public.outlet_events where outlet_id = '00000000-0000-4000-8000-00000000d004' and type = 'edited' order by id desc limit 1),
  '{"new": "Km 4+200, Opebi Road", "old": "Shop 2, rxf5+fvr, Opebi"}', 'an edit records the old and new value');
select is(pg_temp.run_as(r, null, q), 'ERR permission denied for table outlet_events', r || ' cannot change history')
from unnest(array['anon', 'authenticated', 'service_role']) r
cross join unnest(array['update public.outlet_events set reason = ''x'' where true returning reason', 'delete from public.outlet_events where true returning reason']) q;
select is(pg_temp.try('update public.outlet_events set reason = ''x'' where true'), 'P0001 fixed_record', 'even the migration account cannot change history');
select is(pg_temp.try('delete from public.outlet_events where true'), 'P0001 fixed_record', 'or delete it');
select set_config('charis.personal_data_removal', 'on', true);
select is(pg_temp.try('update public.outlet_events set changes = ''{}'' where outlet_id = ''00000000-0000-4000-8000-00000000d003'''), 'ok', 'only the owner''s personal-data removal step can');
select set_config('charis.personal_data_removal', '', true);

select is(pg_temp.save('00000000-0000-4000-8000-00000000d006', jsonb_build_object('name', 'Alpha Shop', 'type_id', pg_temp.kind('grocery-store'), 'town_id', '00000000-0000-4000-8000-0000000f0001', 'address', '1 A Road'),
  '{00000000-0000-4000-8000-000000000a02}') ->> 'result', 'done', 'an outlet with no area');
select is(pg_temp.save('00000000-0000-4000-8000-00000000d007', jsonb_build_object('name', 'Zulu & Sons', 'type_id', pg_temp.kind('supermarket'), 'town_id', '00000000-0000-4000-8000-0000000f0001', 'area', 'Agidingbi', 'address', '9 Z Road'),
  '{00000000-0000-4000-8000-000000000a01,00000000-0000-4000-8000-000000000a02}') ->> 'result', 'done', 'an outlet in an earlier area');
select is(pg_temp.publish(o) ->> 'result', 'done', 'publish') from unnest(array['00000000-0000-4000-8000-00000000d006'::uuid, '00000000-0000-4000-8000-00000000d007']) o;

select is(r ->> 'kind', 'town', 'the town is found from: ' || q) from unnest(array['ikeja', 'IKEJA.', '  Ikeja ', 'ikj']) q cross join lateral (select pg_temp.search(format('q => %L', q)) r) x;
select is(r ->> 'kind' || ' ' || (r -> 'place' ->> 'town'), 'town Ikeja', 'the start of a town with shops finds it, as the suggestions do: ' || q) from unnest(array['ik', 'IKE']) q cross join lateral (select pg_temp.search(format('q => %L', q)) r) x;
select is(r ->> 'kind' || ' ' || (r -> 'place' ->> 'town'), 'town Port Harcourt', 'full stops are ignored: ' || q) from unnest(array['P.H.', 'p.h', 'Port-Harcourt']) q cross join lateral (select pg_temp.search(format('q => %L', q)) r) x;
select is(pg_temp.search('q => ''lag''') ->> 'kind', 'state', 'the start of a state with shops finds it');
select is(r ->> 'kind' || ' ' || (r ->> 'total') || ' ' || (r -> 'place' ->> 'area'), 'area 1 Allen', 'a neighbourhood finds its shops: ' || q) from unnest(array['allen', 'ALLEN.', 'all']) q cross join lateral (select pg_temp.search(format('q => %L', q)) r) x;
select is(pg_temp.search('area => ''agidingbi''') -> 'outlets' -> 0 ->> 'name', 'Zulu & Sons', 'a shared neighbourhood address works');
select is(pg_temp.search('area => ''nowhere''') ->> 'kind', 'none', 'an unknown neighbourhood is not recognised');
select is(pg_temp.anon('select public.outlet_places(''agi'')::text') -> 'areas', '[{"area": "Agidingbi", "count": 1, "area_slug": "agidingbi"}]', 'neighbourhoods are suggested');
select is(pg_temp.as_staff('select state_slug || ''/'' || town_slug from public.admin_outlet_list where id = ''00000000-0000-4000-8000-00000000d001'''), 'lagos/ikeja', 'the list has what View on website needs');
select is((select jsonb_agg(o ->> 'name') from jsonb_array_elements(pg_temp.search('q => ''ikeja''') -> 'outlets') o), '["Zulu & Sons", "Mama Put Store", "Alpha Shop"]', 'sorted by area, then name, with no area last');
select is(pg_temp.search('q => ''ikeja''') -> 'outlets' -> 1, '{"area": "Allen", "name": "Mama Put Store", "type": "Supermarket", "state": "Lagos", "town": "Ikeja", "address": "5 Allen Avenue", "products": ["Syrup"], "town_slug": "ikeja", "type_slug": "supermarket", "state_slug": "lagos", "description": "Groceries"}',
  'a card has public fields only, with no phone, WhatsApp, email or website, and switched-off products are left out');
select is((select count(*)::int from jsonb_array_elements(pg_temp.search('') -> 'outlets') o where o ?| array['phone', 'whatsapp', 'email', 'web_url']), 0,
  'no shop in a public search carries a phone, WhatsApp, email or website (owner, 6 December 2026)');
select is(pg_temp.search('q => ''ikeja''') ->> 'total', '3', 'drafts and hidden outlets are not shown');
select is(pg_temp.search('state => ''lagos'', town => ''ikeja'', type => ''supermarket''') -> 'outlets' -> 0 ->> 'name', 'Zulu & Sons', 'the type filter');
select is(pg_temp.search('state => ''lagos'', town => ''ikeja'', type => ''supermarket''') ->> 'total', '2', 'narrows the count');
select is(pg_temp.search('state => ''lagos'', town => ''ikeja'', product => ''00000000-0000-4000-8000-000000000a02''') ->> 'total', '2', 'the product filter');
select is(pg_temp.search('state => ''lagos'', town => ''ikeja'', product => ''00000000-0000-4000-8000-000000000a03''') ->> 'total', '0', 'a switched-off product finds no shop');
select is(pg_temp.search('state => ''lagos'', town => ''ikeja''') -> 'product_counts', '[{"id": "00000000-0000-4000-8000-000000000a02", "name": "Oats", "count": 2}, {"id": "00000000-0000-4000-8000-000000000a01", "name": "Syrup", "count": 2}]',
  'product chips count only switched-on products');
select is(pg_temp.search('state => ''lagos'', town => ''ikeja''') -> 'type_counts', '[{"name": "Supermarket", "slug": "supermarket", "count": 2}, {"name": "Grocery store", "slug": "grocery-store", "count": 1}]', 'type chip counts');
update public.products set active = true where id = '00000000-0000-4000-8000-000000000a03';
select is(pg_temp.search('q => ''ikeja''') -> 'outlets' -> 1 -> 'products', '["Hidden", "Syrup"]', 'a product switched back on shows again');
update public.products set active = false where id = '00000000-0000-4000-8000-000000000a03';
select is(r ->> 'kind', 'state', 'the state is found from: ' || q) from unnest(array['lagos', 'Lagos State', 'LAGOS']) q cross join lateral (select pg_temp.search(format('q => %L', q)) r) x;
select is(pg_temp.search('state => ''lagos''') ->> 'total', '3', 'a state shows its outlets');
select is(pg_temp.search('q => ''surulere''') -> 'place' ->> 'same_name', 'true', 'a shared town name is marked as such');
select is(pg_temp.search('q => ''surulere''') -> 'place' -> 'options', '[{"kind": "town", "town": "Surulere", "count": 0, "state": "Lagos", "town_slug": "surulere", "state_slug": "lagos"}, {"kind": "town", "town": "Surulere", "count": 0, "state": "Oyo", "town_slug": "surulere", "state_slug": "oyo"}]',
  'a name shared by two states asks which one');
select is(pg_temp.search('state => ''lagos'', town => ''surulere''') ->> 'fallback', 'true', 'a town with no shops falls back to its state');
select is(pg_temp.search('state => ''lagos'', town => ''surulere''') ->> 'total', '3', 'with the state''s outlets');
select is(pg_temp.search('state => ''oyo'', town => ''surulere''') ->> 'total', '0', 'nothing in the town or the state');
select is(pg_temp.search('state => ''oyo'', town => ''surulere''') ->> 'kind', 'town', 'but the town is still recognised');
select is(pg_temp.search('q => ''xyzville''') ->> 'kind', 'none', 'an unknown place is not recognised');
select is(pg_temp.search('') ->> 'kind', 'all', 'a search with no place lists all shops');
select is(pg_temp.search('') ->> 'total', (select count(*)::text from public.outlets o join public.outlet_towns x on x.id = o.town_id where o.status = 'published' and x.active), 'all shops means every published shop in an active town');
select is(pg_temp.search('q => ''''') ->> 'kind', 'none', 'an empty typed search is still not a place');
select is(pg_temp.search('q => ''port harcourt''') ->> 'total', '0', 'drafts never show, even in a known town');
select is(r ->> 'kind' || ' ' || (r ->> 'total'), 'name 1', 'a shop name is found, published only: ' || q)
from unnest(array['q => ''mama put''', 'name => ''Mama Put''']) q cross join lateral (select pg_temp.search(q) r) x;
select is(pg_temp.search(format('q => %L', q)) ->> 'kind', 'none', 'typed wildcards match nothing: ' || q) from unnest(array['%%', '__', '%a%']) q;
select is(pg_temp.anon(format('select public.outlet_places(%L)::text', q)), '{"areas": [], "shops": [], "towns": [], "states": []}', 'and suggest nothing: ' || q) from unnest(array['%%', '__']) q;
select is(pg_temp.search(format('q => %L', repeat('x', 60))) ->> 'kind', 'none', 'a 60-character search is fine');
select is(pg_temp.search(format('q => %L', repeat('x', 61))) ->> 'error', 'ERR invalid_fields {"q": "invalid"}', 'a 61-character search is refused');
select is(pg_temp.search(format('name => %L', repeat('x', 61))) ->> 'error', 'ERR invalid_fields {"name": "invalid"}', 'and so is a 61-character name');

select is(pg_temp.anon('select public.outlet_places()::text'), '{"areas": [], "shops": [], "towns": [{"town": "Ikeja", "count": 3, "state": "Lagos", "town_slug": "ikeja", "state_slug": "lagos"}], "states": [{"count": 3, "state": "Lagos", "state_slug": "lagos"}]}',
  'browse lists only places with published outlets');
select is(pg_temp.anon('select public.outlet_places(''ik'')::text') -> 'towns' -> 0 ->> 'town', 'Ikeja', 'suggestions after 2 characters');
select is(pg_temp.anon('select public.outlet_places(''i'')::text'), '{"areas": [], "shops": [], "towns": [], "states": []}', 'nothing for 1 character');
select is(pg_temp.anon('select public.outlet_places(''mama'')::text') -> 'shops', '[{"area": "Allen", "name": "Mama Put Store", "town": "Ikeja", "state": "Lagos", "state_slug": "lagos", "branch_label": null}]',
  'suggestions include matching shops');
select is(pg_temp.anon('select public.outlet_places(''sur'')::text') -> 'towns', '[]', 'towns with no published outlets are not suggested');
select is(pg_temp.call('approved', 'select public.search_outlets(''ikeja'')::text') ->> 'total', '3', 'a signed-in person can search too');

insert into public.outlets (id, name, type_id, town_id, address, status, ever_published, created_at, updated_at)
select gen_random_uuid(), 'Bulk ' || lpad(n::text, 3, '0'), pg_temp.kind('other'), '00000000-0000-4000-8000-0000000f0003', n || ' Bulk Road', 'published', true, now(), now()
from generate_series(1, 200) n;
select is(r ->> 'total' || ' ' || jsonb_array_length(r -> 'outlets'), '200 200', '200 outlets are all returned') from (select pg_temp.search('state => ''oyo'', town => ''surulere''') r) x;
insert into public.outlets (id, name, type_id, town_id, address, status, ever_published, created_at, updated_at)
values (gen_random_uuid(), 'Bulk 201', pg_temp.kind('other'), '00000000-0000-4000-8000-0000000f0003', '201 Bulk Road', 'published', true, now(), now());
select is(r ->> 'total' || ' ' || jsonb_array_length(r -> 'outlets'), '201 200', '201 are cut to 200 with the true total') from (select pg_temp.search('state => ''oyo'', town => ''surulere''') r) x;
select is(r ->> 'total' || ' ' || jsonb_array_length(r -> 'outlets'), (select count(*) from public.outlets o join public.outlet_towns x on x.id = o.town_id where o.status = 'published' and x.active)::text || ' 200', 'all shops over 200 are cut to 200 with the true total') from (select pg_temp.search('') r) x;
select is((select string_agg((e ->> 'town') || '/' || (e ->> 'state'), ',' order by n) from jsonb_array_elements(pg_temp.search('') -> 'outlets') with ordinality t(e, n)),
  (select string_agg((e ->> 'town') || '/' || (e ->> 'state'), ',' order by lower(e ->> 'town'), lower(e ->> 'state'), n) from jsonb_array_elements(pg_temp.search('') -> 'outlets') with ordinality t(e, n)), 'all shops come in town order, then state');
select is(r ->> 'kind' || ' ' || (r ->> 'total'), 'all ' || (select count(*) from public.outlets o join public.outlet_towns x on x.id = o.town_id join public.outlet_types y on y.id = o.type_id
  where o.status = 'published' and x.active and y.slug = 'other')::text, 'a type filter with no place narrows all shops to that type') from (select pg_temp.search('type => ''other''') r) x;
update public.outlets set status = 'hidden', hidden_reason = 'x' where town_id = '00000000-0000-4000-8000-0000000f0003';
select is(pg_temp.town('00000000-0000-4000-8000-0000000f0003', 'Oyo', 'Surulere', '{}', false, 1) ->> 'result', 'done', 'a town with no published outlets can be made inactive');
update public.outlets set status = 'published', hidden_reason = null where town_id = '00000000-0000-4000-8000-0000000f0003';
select is(pg_temp.search('state => ''oyo'', town => ''surulere''') ->> 'kind', 'none', 'an inactive town is not searchable');
select is(r ->> 'total' || ' ' || jsonb_array_length(r -> 'outlets'), (select count(*) from public.outlets o join public.outlet_towns x on x.id = o.town_id where o.status = 'published' and x.active)::text || ' ' || (select count(*) from public.outlets o join public.outlet_towns x on x.id = o.town_id where o.status = 'published' and x.active)::text, 'all shops leave out an inactive town') from (select pg_temp.search('') r) x;
select is(pg_temp.anon('select public.outlet_places()::text') -> 'states', '[{"count": 3, "state": "Lagos", "state_slug": "lagos"}]', 'and its outlets never show');

select is(pg_temp.save('00000000-0000-4000-8000-00000000d008', jsonb_build_object('name', 'Linked Shop', 'type_id', pg_temp.kind('charis-distributor'), 'town_id', '00000000-0000-4000-8000-0000000f0001',
  'address', '3 Link Road', 'distributor_id', (pg_temp.dist('approved')).id)) ->> 'result', 'done', 'a shop linked to a distributor');
select is(pg_temp.publish('00000000-0000-4000-8000-00000000d008') ->> 'result', 'done', 'published');
select is(pg_temp.save('00000000-0000-4000-8000-00000000d009', jsonb_build_object('name', 'Other Linked', 'type_id', pg_temp.kind('charis-distributor'), 'town_id', '00000000-0000-4000-8000-0000000f0001',
  'address', '4 Link Road', 'distributor_id', (pg_temp.dist('other')).id)) ->> 'result', 'done', 'a shop linked to another distributor');
select is(pg_temp.publish('00000000-0000-4000-8000-00000000d009') ->> 'result', 'done', 'published');
select is(pg_temp.staff(format('select public.admin_outlets_linked_to(%L)::text', (pg_temp.dist('approved')).id)) -> 'published' -> 0 ->> 'name', 'Linked Shop', 'the close dialog can list linked shops');
select is(pg_temp.call('approved', format('select public.admin_outlets_linked_to(%L)::text', (pg_temp.dist('approved')).id)) ->> 'error', 'ERR not_allowed', 'only staff can');

select is(pg_temp.staff(format('select public.close_distributor(%L, %s, %L, null)::text', (pg_temp.dist('other')).id, (pg_temp.dist('other')).version, 'Closed')) ->> 'result', 'done',
  'the old four-argument call still closes an account');
select is((select status from public.outlets where id = '00000000-0000-4000-8000-00000000d009'), 'published', 'and hides nothing');
select is((select linked_account_closed from public.admin_outlet_list where id = '00000000-0000-4000-8000-00000000d009'), null, 'staff only see "Linked account closed" through their own session');
select is(pg_temp.as_staff('select linked_account_closed from public.admin_outlet_list where id = ''00000000-0000-4000-8000-00000000d009'''), 'true', 'staff see "Linked account closed"');
select is(pg_temp.as_staff('select linked_account_closed from public.admin_outlet_list where id = ''00000000-0000-4000-8000-00000000d008'''), 'false', 'but not for an approved account');
select is(pg_temp.save(gen_random_uuid(), jsonb_build_object('distributor_id', (pg_temp.dist('other')).id)) ->> 'error', 'ERR invalid_fields {"distributor_id": "not_approved"}', 'a closed account cannot be linked');

select is(pg_temp.staff(format('select public.close_distributor(id => %L, expected_version => %s, customer_message => %L, internal_note => null)::text',
  (pg_temp.dist('gone')).id, (pg_temp.dist('gone')).version, 'Closed')) ->> 'result', 'done', 'the admin app''s call with four named arguments still works');
create function pg_temp.close(hide boolean, shown text) returns jsonb language sql as $$
  select pg_temp.staff(format('select public.close_distributor(%L, %s, %L, null, %L, %s)::text', (pg_temp.dist('approved')).id, (pg_temp.dist('approved')).version, 'Closed', hide, shown))
$$;
select is(pg_temp.close(true, 'null') ->> 'error', 'ERR invalid_fields {"shown_outlet_ids": "required"}', 'hiding needs the list the dialog showed');
select is(pg_temp.close(true, '''{}''') ->> 'result', 'outlets_changed', 'a stale list closes nothing');
select is(pg_temp.close(false, '''{}''') -> 'outlets' -> 0 ->> 'name', 'Linked Shop', 'whichever choice, and returns the current list');
select is((pg_temp.dist('approved')).approval_status, 'approved', 'the account is still open');
select is(pg_temp.close(true, '''{00000000-0000-4000-8000-00000000d008}''') ->> 'result', 'done', 'close and hide the listed shops');
select is(pg_temp.staff(format('select public.close_distributor(%L, %s, %L, null, true, %L)::text', (pg_temp.dist('approved')).id, (pg_temp.dist('approved')).version - 1, 'Closed', '{00000000-0000-4000-8000-00000000d008}')) ->> 'result', 'stale',
  'repeating the close and hide is stale, not "the list changed"');

select is((select status || ': ' || hidden_reason from public.outlets where id = '00000000-0000-4000-8000-00000000d008'), 'hidden: Distributor account closed', 'the linked shop is hidden');
select is((select reason from public.outlet_events where outlet_id = '00000000-0000-4000-8000-00000000d008' order by id desc limit 1), 'Distributor account closed', 'with an event');
select is(pg_temp.staff(format('select public.admin_outlets_linked_to(%L)::text', (pg_temp.dist('approved')).id)) -> 'hidden_on_close' -> 0 ->> 'name', 'Linked Shop', 'the reopen screen can list shops hidden by the close');
select is(pg_temp.publish('00000000-0000-4000-8000-00000000d008') ->> 'result', 'done', 'staff may still publish it while the account is closed');
select is(pg_temp.staff(format('select public.admin_outlets_linked_to(%L)::text', (pg_temp.dist('approved')).id)) -> 'hidden_on_close', '[]', 'and then it is no longer listed as hidden');
select is(pg_temp.staff(format('select public.reopen_distributor(%L, %s, null, null)::text', (pg_temp.dist('approved')).id, (pg_temp.dist('approved')).version)) ->> 'result', 'done', 'reopen the account');
select is((select status from public.outlets where id = '00000000-0000-4000-8000-00000000d008'), 'published', 'reopening changes nothing on the shops');
select is(pg_temp.close(false, '''{00000000-0000-4000-8000-00000000d008}''') ->> 'result', 'done', 'close and leave the shops up');
select is((select status from public.outlets where id = '00000000-0000-4000-8000-00000000d008'), 'published', 'the shop stays on the website');

select is(pg_temp.as_staff('select string_agg(type, '','' order by id) from public.admin_outlet_events where outlet_id = ''00000000-0000-4000-8000-00000000d005'''), 'created,linked,unlinked', 'staff read history through the view');
select is(pg_temp.as_staff('select last_changed_by from public.admin_outlet_list where name = ''Kitchen World'''), 'Imported from the old page', 'the list says who changed each outlet last');
select is(pg_temp.as_staff('select problems::text from public.admin_outlet_list where name = ''Maryland Supermarket'''), '{address_map_code}', 'the list shows what stops publishing');
select is(pg_temp.as_staff('select published || '','' || not_published from public.admin_outlet_towns where name = ''Ikeja'''), '5,3', 'the towns list counts outlets');
select is(pg_temp.as_staff('select published || '','' || used from public.admin_outlet_types where slug = ''supermarket'''), '2,10', 'the types list counts outlets');

select is(pg_temp.town(i, st, n) ->> 'result', 'done', 'add ' || n) from (values ('00000000-0000-4000-8000-0000000f0010'::uuid, 'Kano', 'Kano Town'), ('00000000-0000-4000-8000-0000000f0011', 'Kaduna', 'Kaduna Town')) x(i, st, n);
select is(pg_temp.save(o, jsonb_build_object('name', n, 'type_id', pg_temp.kind('pharmacy'), 'town_id', w, 'area', ar, 'address', '1 North Road')) ->> 'result', 'done', 'a shop in ' || ar)
from (values ('00000000-0000-4000-8000-00000000d020'::uuid, 'North One', '00000000-0000-4000-8000-0000000f0010'::uuid, 'Gbagada'), ('00000000-0000-4000-8000-00000000d021', 'North Two', '00000000-0000-4000-8000-0000000f0011', 'Gbaja')) x(o, n, w, ar);
select is(pg_temp.publish(o) ->> 'result', 'done', 'publish') from unnest(array['00000000-0000-4000-8000-00000000d020'::uuid, '00000000-0000-4000-8000-00000000d021']) o;
select is((select string_agg(e ->> 'kind' || ':' || coalesce(e ->> 'town', e ->> 'state'), ',') from jsonb_array_elements(pg_temp.search('q => ''ka''') -> 'place' -> 'options') e),
  'town:Kaduna Town,town:Kano Town,state:Kaduna,state:Kano', 'the start of several places asks which, listing towns then states');
select is(pg_temp.search('q => ''ka''') -> 'place' ->> 'same_name', 'false', 'and is not marked as a shared name');
select is((select string_agg(e ->> 'kind' || ':' || (e ->> 'area'), ',') from jsonb_array_elements(pg_temp.search('q => ''gba''') -> 'place' -> 'options') e),
  'area:Gbagada,area:Gbaja', 'two neighbourhoods starting alike ask which');
select is(pg_temp.search('q => ''gbag''') ->> 'kind', 'area', 'one match goes straight there');
select is(pg_temp.save('00000000-0000-4000-8000-00000000d023', jsonb_build_object('name', 'Gbagbo Mart', 'type_id', pg_temp.kind('pharmacy'), 'town_id', '00000000-0000-4000-8000-0000000f0011', 'address', '4 North Road')) ->> 'result', 'done', 'a shop whose name starts like a neighbourhood');
select is(pg_temp.publish('00000000-0000-4000-8000-00000000d023') ->> 'result', 'done', 'publish it');
select is((select string_agg(e ->> 'kind' || ':' || coalesce(e ->> 'area', e ->> 'name') || ':' || (e ->> 'count'), ',') from jsonb_array_elements(pg_temp.search('q => ''gbag''') -> 'place' -> 'options') e),
  'area:Gbagada:1,name:Gbagbo Mart:1', 'part of a shop name that also starts a place asks which, listing the shop after the places');
select is(pg_temp.search('q => ''gbagb''') ->> 'kind' || ' ' || (pg_temp.search('q => ''gbagb''') ->> 'total'), 'name 1', 'part of a shop name alone goes straight to the shop');
select is(pg_temp.save(o, jsonb_build_object('name', n, 'type_id', pg_temp.kind('pharmacy'), 'town_id', '00000000-0000-4000-8000-0000000f0011', 'address', '5 North Road')) ->> 'result', 'done', 'another shop: ' || n)
from (values ('00000000-0000-4000-8000-00000000d024'::uuid, 'Gbagbo Mart Annex'), ('00000000-0000-4000-8000-00000000d025', 'Corner Mart'), ('00000000-0000-4000-8000-00000000d026', 'Bright Mart'), ('00000000-0000-4000-8000-00000000d027', 'Value Mart')) x(o, n);
select is(pg_temp.publish(o) ->> 'result', 'done', 'publish') from unnest(array['00000000-0000-4000-8000-00000000d024'::uuid, '00000000-0000-4000-8000-00000000d025', '00000000-0000-4000-8000-00000000d026', '00000000-0000-4000-8000-00000000d027']) o;
select is(pg_temp.search('q => ''mart''') ->> 'kind' || ' ' || (pg_temp.search('q => ''mart''') ->> 'total'), 'name 5', 'several shops and no place still list every matching shop');
select is((select string_agg(e ->> 'kind' || ':' || coalesce(e ->> 'area', e ->> 'name') || ':' || (e ->> 'count'), ',') from jsonb_array_elements(pg_temp.search('q => ''gbag''') -> 'place' -> 'options') e),
  'area:Gbagada:1,name:Gbagbo Mart:2,name:Gbagbo Mart Annex:1', 'a shop chip counts what it opens');
select is(pg_temp.save('00000000-0000-4000-8000-00000000d028', jsonb_build_object('name', 'Gbagbo ' || repeat('x', 54), 'type_id', pg_temp.kind('pharmacy'), 'town_id', '00000000-0000-4000-8000-0000000f0011', 'address', '6 North Road')) ->> 'result', 'done', 'a shop with a 61-character name');
select is(pg_temp.publish('00000000-0000-4000-8000-00000000d028') ->> 'result', 'done', 'publish it');
select is(pg_temp.save('00000000-0000-4000-8000-00000000d029', jsonb_build_object('name', 'Gbagbo Draft', 'type_id', pg_temp.kind('pharmacy'), 'town_id', '00000000-0000-4000-8000-0000000f0011', 'address', '7 North Road')) ->> 'result', 'done', 'a draft shop that is never published');
select is((select string_agg(e ->> 'kind' || ':' || coalesce(e ->> 'area', e ->> 'name'), ',') from jsonb_array_elements(pg_temp.search('q => ''gbag''') -> 'place' -> 'options') e),
  'area:Gbagada,name:Gbagbo Mart,name:Gbagbo Mart Annex', 'a name longer than the name search allows, and a draft, are never chips');
select is(pg_temp.anon('select public.outlet_places(''gbagbo'')::text') -> 'shops' @> jsonb_build_array(jsonb_build_object('name', 'Gbagbo ' || repeat('x', 54))), false, 'a shop name longer than the name search allows is never suggested');
select is(pg_temp.search(format('name => %L', e ->> 'name')) ->> 'total', e ->> 'count', 'the chip count equals what its name search shows: ' || (e ->> 'name'))
from jsonb_array_elements(pg_temp.search('q => ''gbag''') -> 'place' -> 'options') e where e ->> 'kind' = 'name';
select is(pg_temp.search('q => ''mart''') -> 'place' ->> 'name', 'mart', 'a name search keeps the typed words');
select is(pg_temp.save('00000000-0000-4000-8000-00000000d022', jsonb_build_object('name', 'North Three', 'type_id', pg_temp.kind('pharmacy'), 'town_id', '00000000-0000-4000-8000-0000000f0010', 'area', 'Ọọ', 'address', '3 North Road')) ->> 'result', 'done', 'a shop whose area has no Latin letters');
select is(pg_temp.publish('00000000-0000-4000-8000-00000000d022') ->> 'result', 'done', 'publish it');
select is(pg_temp.anon('select public.outlet_places(''ọọ'')::text') -> 'areas', '[]', 'an area search cannot find is never suggested');

select is(pg_temp.town('00000000-0000-4000-8000-0000000f000b', 'Lagos', 'Repeattown') ->> 'result', 'done', 'add a town for the repeat checks');
insert into public.outlets (id, name, type_id, town_id, address, status, created_at, updated_at)
values ('00000000-0000-4000-8000-00000000d0c4', 'Repeat Shop', pg_temp.kind('other'), '00000000-0000-4000-8000-0000000f000b', '1 Test Road', 'draft', now(), now());
select is(pg_temp.staff(format('select public.publish_outlet(%L, %s)::text', '00000000-0000-4000-8000-00000000d0c4', 1)) ->> 'result', 'done', 'publish once');
select is(pg_temp.staff(format('select public.publish_outlet(%L, %s)::text', '00000000-0000-4000-8000-00000000d0c4', 1)) ->> 'result', 'done', 'pressing Publish again after a lost answer is done, not stale');
select is(pg_temp.staff(format('select public.hide_outlet(%L, %s, %L)::text', '00000000-0000-4000-8000-00000000d0c4', 2, 'Shop has closed')) ->> 'result', 'done', 'hide once');
select is(pg_temp.staff(format('select public.hide_outlet(%L, %s, %L)::text', '00000000-0000-4000-8000-00000000d0c4', 2, 'Shop has closed')) ->> 'result', 'done', 'pressing Hide again with the same reason is done, not stale');
select is(pg_temp.staff(format('select public.hide_outlet(%L, %s, %L)::text', '00000000-0000-4000-8000-00000000d0c4', 2, 'Details being checked')) ->> 'result', 'stale', 'a different reason from an old screen is stale');
select is(pg_temp.call('staff2', format('select public.publish_outlet(%L, %s)::text', '00000000-0000-4000-8000-00000000d0c4', 1)) ->> 'result', 'stale', 'someone else''s old screen is stale');
select is((select string_agg(type, ',' order by id) from public.outlet_events where outlet_id = '00000000-0000-4000-8000-00000000d0c4'), 'published,hidden', 'and each change is recorded once');

select * from finish();
rollback;
