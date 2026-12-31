begin;
create extension if not exists pgtap with schema extensions;
select no_plan();
update public.settings set contact_phone = '08011112222', contact_email = 'help@pgtap.test', notification_recipients = '{one@pgtap.test,two@pgtap.test}' where id = 1;

create function pg_temp.run_as(who text, claims json, q text) returns text
language plpgsql as $$
declare
  r text;
  d text;
begin
  perform set_config('request.jwt.claims', coalesce(claims::text, ''), true);
  execute format('set local role %I', who);
  begin
    execute q into r;
  exception when others then
    get stacked diagnostics d = pg_exception_detail;
    r := rtrim('ERR ' || sqlerrm || ' ' || coalesce(d, ''));
  end;
  reset role;
  perform set_config('request.jwt.claims', '', true);
  return r;
end $$;

create table pg_temp.people (who text primary key, id uuid default gen_random_uuid(), session uuid default gen_random_uuid());
insert into pg_temp.people (who) values ('none'), ('unverified'), ('pending'), ('approved'), ('declined'), ('closed'), ('ended'), ('new');
insert into auth.users (id, email, email_confirmed_at) select id, who || '@pgtap.test', case when who <> 'unverified' then now() end from pg_temp.people;
insert into auth.sessions (id, user_id, created_at) select session, id, now() from pg_temp.people;
insert into public.distributors (user_id, contact_name, business_name, email, phone, location_id, delivery_address, approval_status, status_message, terms_accepted_at, terms_version, created_at, updated_at)
select id, who, who || ' Foods', who || '@pgtap.test', '08031234567', (select min(l.id) from public.locations l), 'Street', case who when 'ended' then 'approved' else who end, 'Reason for ' || who, now(), '2026-11-30-draft', '2026-01-01', '2026-01-01'
from pg_temp.people where who in ('pending', 'approved', 'declined', 'closed', 'ended');
delete from auth.sessions where id = (select session from pg_temp.people where who = 'ended');

create function pg_temp.as_person(p text, q text) returns text language sql as $$
  select pg_temp.run_as('authenticated', (select json_build_object('role', 'authenticated', 'sub', id, 'session_id', session, 'aal', 'aal2') from pg_temp.people where who = p), q)
$$;
create function pg_temp.good() returns jsonb language sql as $$
  select jsonb_build_object('contact_name', 'A', 'business_name', 'B', 'phone', '08031234567', 'location_id', (select min(id) from public.locations), 'delivery_address', 'C')
$$;
create function pg_temp.register(p text, profile jsonb default pg_temp.good(), terms text default '2026-11-30-draft') returns text language sql as $$
  select pg_temp.as_person(p, format('select public.register_distributor(%L, %L)', profile, terms))
$$;
create function pg_temp.edit(p text, fields jsonb) returns text language sql as $$
  select pg_temp.as_person(p, format('select public.update_profile(%L)', fields))
$$;

select is((select count(*)::int from public.locations), 774, '774 places');
select is((select count(*)::int from public.locations where state = 'FCT'), 6, '6 in the FCT');
select is((select count(distinct state)::int from public.locations), 37, '36 states and the FCT');
select is((select count(*)::int from (select 1 from public.locations group by lower(regexp_replace(state || city_lga, '[^A-Za-z]', '', 'g')) having count(*) > 1) x), 0, 'no place is listed twice under two spellings');
select is((select string_agg(state || ' ' || n, ', ' order by state) from (select state, count(*) n from public.locations group by 1) x),
  'Abia 17, Adamawa 21, Akwa Ibom 31, Anambra 21, Bauchi 20, Bayelsa 8, Benue 23, Borno 27, Cross River 18, Delta 25, Ebonyi 13, Edo 18, Ekiti 16, Enugu 17, FCT 6, Gombe 11, Imo 27, Jigawa 27, Kaduna 23, Kano 44, Katsina 34, Kebbi 21, Kogi 21, Kwara 16, Lagos 20, Nasarawa 13, Niger 25, Ogun 20, Ondo 18, Osun 30, Oyo 33, Plateau 17, Rivers 23, Sokoto 23, Taraba 16, Yobe 17, Zamfara 14',
  'each state has its number of local governments');
select ok(obj_description('public.locations'::regclass) like '%github.com/xosasx/nigerian-local-government-areas%', 'the places name their source');

select is((select coalesce(string_agg(relname, ','), '') from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity), '', 'row security is on for every table');
select is((select string_agg(relname, ',' order by relname) from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'v', 'm', 'p') and relname not like 'pg\_%'),
  'admin_blog_post_events,admin_blog_posts,admin_distributor_matches,admin_help_answer_events,admin_help_answers,admin_money_totals,admin_notifications,admin_order_list,admin_outlet_events,admin_outlet_list,admin_outlet_towns,admin_outlet_types,admin_price_history,admin_queue_counts,admin_sm_accounts,admin_sm_branches,admin_sm_closes,admin_sm_late_pdfs,admin_sm_orders,admin_sm_outlet_choices,admin_sm_owed,admin_sm_payout_history,admin_sm_payouts,admin_sm_queue_counts,admin_sm_restore_candidates,admin_sm_stale_copies,admin_sm_totals,admin_sm_unlinks,admin_unsent_jobs,admin_website_answer_events,admin_website_answers,admins,blog_author_events,blog_authors,blog_post_events,blog_posts,br_categories,br_category_groups,br_change_history,br_entries,br_entry_versions,br_files,br_loans,br_month_events,br_months,br_payees,br_requests,br_staff,cart_items,carts,delivery_completions,delivery_schedules,delivery_zones,distributor_events,distributor_payouts,distributor_reviews,distributors,help_answer_events,help_answers,help_question_events,help_questions,invoices,locations,my_balances,my_closures,my_deliveries,my_invoices,my_order_events,my_orders,my_payment_confirmations,my_payout_account,my_payout_lines,my_payouts,my_profile,my_settlements,my_sm_branches,my_sm_shares,my_voided_payouts,notification_jobs,order_closures,order_events,order_items,orders,outlet_events,outlet_products,outlet_town_live,outlet_towns,outlet_types,outlets,own_prices,payment_confirmations,payment_credits,payment_reviews,payment_submissions,payout_account_history,payout_accounts,payout_checks,payout_lines,price_changes,product_variants,products,public_settings,refunds,settings,settings_history,sm_accounts,sm_adjustment_settlements,sm_branches,sm_credit_moves,sm_events,sm_invoices,sm_order_lines,sm_orders,sm_payments,sm_refunds,sm_returns,staff_notes,submission_files,terms_versions,unanswered_questions,variant_mm_prices,variant_prices,variant_restrictions,variant_sm_prices,website_answer_events,website_answers', 'these are the only tables and views');
select is(
  (select string_agg(format('%s:%s:%s', r, c.relname, p), ' ' order by r, c.relname, p)
   from pg_class c cross join unnest(array['anon', 'authenticated', 'service_role']) r cross join unnest(array['select', 'insert', 'update', 'delete', 'truncate', 'references', 'trigger']) p
   where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'v') and has_table_privilege(r, c.oid, p)),
  'anon:locations:select authenticated:admin_blog_post_events:select authenticated:admin_blog_posts:select authenticated:admin_distributor_matches:select authenticated:admin_help_answer_events:select authenticated:admin_help_answers:select authenticated:admin_money_totals:select authenticated:admin_notifications:select authenticated:admin_order_list:select authenticated:admin_outlet_events:select authenticated:admin_outlet_list:select authenticated:admin_outlet_towns:select authenticated:admin_outlet_types:select authenticated:admin_price_history:select authenticated:admin_queue_counts:select authenticated:admin_sm_accounts:select authenticated:admin_sm_branches:select authenticated:admin_sm_closes:select authenticated:admin_sm_late_pdfs:select authenticated:admin_sm_orders:select authenticated:admin_sm_outlet_choices:select authenticated:admin_sm_owed:select authenticated:admin_sm_payout_history:select authenticated:admin_sm_payouts:select authenticated:admin_sm_queue_counts:select authenticated:admin_sm_restore_candidates:select authenticated:admin_sm_stale_copies:select authenticated:admin_sm_totals:select authenticated:admin_sm_unlinks:select authenticated:admin_unsent_jobs:select authenticated:admin_website_answer_events:select authenticated:admin_website_answers:select authenticated:admins:select authenticated:blog_author_events:select authenticated:blog_authors:select authenticated:blog_post_events:select authenticated:blog_posts:select authenticated:cart_items:delete authenticated:cart_items:insert authenticated:cart_items:select authenticated:cart_items:update authenticated:carts:insert authenticated:carts:select authenticated:delivery_completions:select authenticated:delivery_schedules:select authenticated:delivery_zones:select authenticated:distributor_events:select authenticated:distributor_payouts:select authenticated:distributor_reviews:select authenticated:distributors:select authenticated:help_answer_events:select authenticated:help_answers:select authenticated:invoices:select authenticated:locations:select authenticated:my_balances:select authenticated:my_closures:select authenticated:my_deliveries:select authenticated:my_invoices:select authenticated:my_order_events:select authenticated:my_orders:select authenticated:my_payment_confirmations:select authenticated:my_payout_account:select authenticated:my_payout_lines:select authenticated:my_payouts:select authenticated:my_profile:select authenticated:my_settlements:select authenticated:my_sm_branches:select authenticated:my_sm_shares:select authenticated:my_voided_payouts:select authenticated:notification_jobs:select authenticated:order_closures:select authenticated:order_events:select authenticated:order_items:select authenticated:orders:select authenticated:outlet_events:select authenticated:outlet_products:select authenticated:outlet_town_live:select authenticated:outlet_towns:select authenticated:outlet_types:select authenticated:outlets:select authenticated:own_prices:select authenticated:payment_confirmations:select authenticated:payment_credits:select authenticated:payment_reviews:select authenticated:payment_submissions:select authenticated:payout_account_history:select authenticated:payout_accounts:select authenticated:payout_checks:select authenticated:payout_lines:select authenticated:price_changes:select authenticated:product_variants:select authenticated:products:select authenticated:public_settings:select authenticated:refunds:select authenticated:settings:select authenticated:settings_history:select authenticated:sm_accounts:select authenticated:sm_adjustment_settlements:select authenticated:sm_branches:select authenticated:sm_credit_moves:select authenticated:sm_events:select authenticated:sm_invoices:select authenticated:sm_order_lines:select authenticated:sm_orders:select authenticated:sm_payments:select authenticated:sm_refunds:select authenticated:sm_returns:select authenticated:staff_notes:select authenticated:submission_files:select authenticated:terms_versions:select authenticated:variant_mm_prices:select authenticated:variant_prices:select authenticated:variant_restrictions:select authenticated:variant_sm_prices:select authenticated:website_answer_events:select authenticated:website_answers:select', 'these are the only permissions on tables');
select is((select count(*)::int from pg_attribute a join pg_class c on c.oid = a.attrelid where c.relnamespace = 'public'::regnamespace and a.attacl is not null), 0, 'no column has its own permission');
select is(
  (select string_agg(format('%s:%s', r, p.proname), ' ' order by r, p.proname) from pg_proc p cross join unnest(array['anon', 'service_role']) r where p.pronamespace = 'public'::regnamespace and has_function_privilege(r, p.oid, 'execute')),
  'anon:blog_author anon:blog_post anon:blog_post_slugs anon:blog_posts anon:outlet_places anon:record_unanswered anon:search_outlets anon:website_answers service_role:claim_notification_job service_role:finish_invoice_pdf service_role:finish_notification_job service_role:finish_sm_invoice_pdf service_role:finish_sm_invoice_remake service_role:invoice_for_pdf service_role:receipt_file service_role:recheck_notification_job service_role:record_file service_role:sm_invoice_for_pdf service_role:sm_receipt_for_pdf', 'signed-out visitors can call only the two outlet searches, the two Ask Charis functions and the four blog functions; the server key only claims, rechecks and finishes emails');
select ok((select 'security_barrier=true' = any(reloptions) from pg_class where oid = 'public.my_profile'::regclass), 'the profile view is a security barrier');

select is(pg_temp.as_person(p.who, format('select count(*) from public.%I', t)), '0', p.who || ' sees nothing in ' || t)
from pg_temp.people p cross join unnest(array['distributors', 'distributor_events', 'terms_versions', 'settings', 'settings_history', 'notification_jobs', 'admin_notifications', 'admins']) t;
select is(pg_temp.as_person('approved', q), 'ERR permission denied for table ' || t, 'approved cannot: ' || q) from (values
  ('update public.distributors set approval_status = ''approved'' where true returning 1', 'distributors'),
  ('delete from public.distributor_events where true returning 1', 'distributor_events'),
  ('insert into public.distributor_events default values returning 1', 'distributor_events'),
  ('insert into public.terms_versions values (''x'', now()) returning 1', 'terms_versions'),
  ('update public.locations set city_lga = ''x'' where true returning 1', 'locations'),
  ('insert into public.locations (state, city_lga) values (''x'', ''y'') returning 1', 'locations')) v(q, t);

select is(pg_temp.as_person(who, 'select string_agg(contact_name, '','') from public.my_profile'), expected, who || ' sees the right profile') from (values
  ('none', null), ('unverified', null), ('pending', 'pending'), ('approved', 'approved'), ('declined', null), ('closed', null), ('ended', null)) v(who, expected);
select is(pg_temp.run_as('anon', null, 'select count(*) from public.my_profile'), 'ERR permission denied for view my_profile', 'signed-out visitors cannot read the profile view');
select is((select string_agg(attname, ',' order by attnum) from pg_attribute where attrelid = 'public.my_profile'::regclass and attnum > 0),
  'dealer_ref,contact_name,business_name,email,phone,location_id,state,city_lga,delivery_address,approval_status,created_at', 'the profile view shows only these columns');

select is(pg_temp.as_person(who, 'select (public.current_distributor_id() is not null)::text || ''/'' || (public.approved_distributor_id() is not null)::text'), expected, who || ': current/approved') from (values
  ('none', 'false/false'), ('unverified', 'false/false'), ('pending', 'true/false'), ('approved', 'true/true'), ('declined', 'false/false'), ('closed', 'false/false'), ('ended', 'false/false')) v(who, expected);
select is(pg_temp.as_person('pending', 'select public.current_distributor_id()'), (select d.id::text from public.distributors d where contact_name = 'pending'), 'it is your own id');

select is(pg_temp.as_person(who, 'select public.my_account_status()')::jsonb, expected, who || ' status') from (values
  ('none', '{"status": "no_profile", "email": "none@pgtap.test", "verified": true, "has_password": false}'::jsonb),
  ('unverified', '{"status": "no_profile", "email": "unverified@pgtap.test", "verified": false, "has_password": false}'),
  ('pending', '{"status": "pending"}'),
  ('approved', '{"status": "approved"}'),
  ('declined', '{"status": "declined", "reason": "Reason for declined", "contact_phone": "08011112222", "contact_email": "help@pgtap.test"}'),
  ('closed', '{"status": "signed_out"}'),
  ('ended', '{"status": "signed_out"}')) v(who, expected);

select is(pg_temp.register(who), 'ERR not_allowed', who || ' cannot register') from unnest(array['unverified', 'closed', 'ended']) who;
select is((pg_temp.register(who)::jsonb) ->> 'status', who, who || ' gets the existing account back') from unnest(array['pending', 'approved', 'declined']) who;
select is(pg_temp.register('none', pg_temp.good(), t), 'ERR invalid_fields {"terms_version": "invalid"}', 'terms refused: ' || coalesce(t, 'null')) from unnest(array['x', '', null]) t;
insert into public.terms_versions values ('retired', '2026-01-01', '2026-02-01');
select is(pg_temp.register('none', pg_temp.good(), 'retired'), 'ERR invalid_fields {"terms_version": "invalid"}', 'retired terms are refused');
select is(pg_temp.register('none', p), 'ERR invalid_profile', 'not a profile: ' || coalesce(p::text, 'null')) from unnest(array['[]', '"x"', 'null', null]::jsonb[]) p;

select is(pg_temp.register('none', pg_temp.good() || jsonb_build_object(f, v)), format('ERR invalid_fields {"%s": "%s"}', f, e), f || ' ' || left(v::text, 24) || ' is ' || e) from (values
  ('contact_name', '""'::jsonb, 'required'), ('contact_name', '"  \t\n"', 'required'), ('contact_name', '"..."', 'required'), ('contact_name', 'null', 'required'), ('contact_name', '5', 'required'), ('contact_name', '{"a": 1}', 'required'),
  ('contact_name', to_jsonb(repeat('x', 121)), 'too_long'), ('business_name', to_jsonb(repeat('x', 161)), 'too_long'), ('delivery_address', to_jsonb(repeat('x', 301)), 'too_long'), ('phone', to_jsonb(repeat('1', 41)), 'too_long'),
  ('business_name', '5', 'required'), ('delivery_address', '""', 'required'), ('phone', '""', 'required'), ('phone', '8031234567', 'required'),
  ('location_id', 'null', 'required'), ('location_id', '"1"', 'required'), ('location_id', '0', 'invalid'), ('location_id', '-1', 'invalid'), ('location_id', '1.5', 'invalid'), ('location_id', '999999', 'invalid'), ('location_id', '99999999999999999999', 'invalid')) v(f, v, e);
select is(pg_temp.register('none', pg_temp.good() - f), format('ERR invalid_fields {"%s": "required"}', f), f || ' missing') from unnest(array['contact_name', 'phone', 'location_id', 'delivery_address']) f;
select is((select profile ->> 'business_name' from private.read_profile(pg_temp.good() || jsonb_build_object('contact_name', 'Ada Obi') || v)), 'Ada Obi', 'a blank business name takes the contact name: ' || v::text) from unnest(array['{"business_name": " "}', '{"business_name": ""}', '{"business_name": "  "}', '{"business_name": "..."}', '{"business_name": null}']::jsonb[]) v;
select is((select profile ->> 'business_name' from private.read_profile((pg_temp.good() - 'business_name') || '{"contact_name": "Ada Obi"}')), 'Ada Obi', 'a missing business name takes the contact name');
select is((select errors from private.read_profile(pg_temp.good() || '{"contact_name": "", "business_name": ""}')), '{"contact_name": "required"}'::jsonb, 'with no contact name either, only the contact name is asked for');
select is(pg_temp.register('none', pg_temp.good() || jsonb_build_object('phone', p)), 'ERR invalid_fields {"phone": "invalid"}', 'phone refused: ' || p) from unnest(array[
  '0803123456', '080312345678', '0603123456', '06031234567', '012345678', '08231234567', '07331234567', '+448031234567', '0803123456a', '08031234567x', '++2348031234567', '2340', '0803-123-456', '٠٨٠٣١٢٣٤٥٦٧a']) p;
select is((select count(*)::int from public.distributors where user_id = (select id from pg_temp.people where who = 'none')), 0, 'a refused registration saves nothing');

select is(pg_temp.edit('pending', pg_temp.good() || jsonb_build_object('phone', p))::jsonb ->> 'phone', e, 'phone accepted: ' || p) from (values
  ('08031234567', '08031234567'), ('0803 123 4567', '08031234567'), ('0803-123-4567', '08031234567'), ('(0803) 123.4567', '08031234567'), ('+2348031234567', '08031234567'), ('2348031234567', '08031234567'),
  ('+234 (0) 803 123 4567', '08031234567'), ('07012345678', '07012345678'), ('08112345678', '08112345678'), ('09012345678', '09012345678'), ('09112345678', '09112345678')) v(p, e);

create function pg_temp.set_clock(t timestamptz) returns void language plpgsql as $$
begin execute format('create or replace function private.clock_now() returns timestamptz language sql volatile set search_path = '''' as $f$ select timestamptz %L $f$', t); end $$;
select pg_temp.set_clock('2027-03-04 05:06:07+00');
select is(pg_temp.register('new', pg_temp.good() || '{"contact_name": "  Ada  ", "delivery_address": "Line 1\nLine 2", "email": "x@x.test", "approval_status": "approved", "dealer_ref": "CHR-D-1", "user_id": "x"}')::jsonb ->> 'status', 'pending', 'a new registration is pending whatever else is sent');
select is((select to_jsonb(d) - 'id' - 'dealer_ref' - 'user_id' - 'location_id' - 'trusted_phone' - 'trusted_phone_set_at' - 'trusted_phone_reason' from public.distributors d where user_id = (select id from pg_temp.people where who = 'new')), '{"contact_name": "Ada", "business_name": "B", "email": "new@pgtap.test", "phone": "08031234567", "delivery_address": "Line 1\nLine 2", "approval_status": "pending", "status_message": null, "terms_accepted_at": "2027-03-04T05:06:07+00:00", "terms_version": "2026-11-30-draft", "version": 1, "created_at": "2027-03-04T05:06:07+00:00", "updated_at": "2027-03-04T05:06:07+00:00"}'::jsonb, 'it saves exactly this');
select matches((select dealer_ref from public.distributors where email = 'new@pgtap.test'), '^CHR-D-[0-9]{5,}$', 'it has a reference');
select is((select jsonb_agg(jsonb_build_object('type', e.type, 'own', e.actor_id = d.user_id, 'at', e.at, 'data', e.data - 'location_id')) from public.distributor_events e join public.distributors d on d.id = e.distributor_id where d.email = 'new@pgtap.test'),
  '[{"type": "registered", "own": true, "at": "2027-03-04T05:06:07+00:00", "data": {"contact_name": "Ada", "business_name": "B", "phone": "08031234567", "delivery_address": "Line 1\nLine 2", "terms_version": "2026-11-30-draft"}}]'::jsonb, 'and one history entry');

create temp table new_one as select id, dealer_ref, user_id from public.distributors where email = 'new@pgtap.test';
select is((select count(*)::int from new_one), 1, 'the new account is found');
select pg_temp.set_clock('2027-03-05 00:00:00+00');
update auth.sessions set created_at = '2027-03-05 00:00:00+00' where true;
select is(pg_temp.edit('new', pg_temp.good() || '{"contact_name": "Ada", "delivery_address": "Line 1\nLine 2"}')::jsonb ->> 'contact_name', 'Ada', 'saving without a change works');
select is((select version from public.distributors where id = (select id from new_one)), 1, 'and changes nothing');
create temp table others_before as select to_jsonb(d) row from public.distributors d where id <> (select id from new_one);
create temp table changed as select jsonb_build_object('contact_name', 'Bola', 'business_name', 'Bola Foods', 'phone', '09098765432', 'location_id', (select max(id) from public.locations), 'delivery_address', '2 New Street') fields;
select is(pg_temp.edit('new', (select fields from changed) || '{"email": "x@x.test", "approval_status": "approved", "dealer_ref": "CHR-D-1", "version": 99, "user_id": null}')::jsonb, (select fields from changed), 'a profile can be changed');
select is((select to_jsonb(d) - 'trusted_phone' - 'trusted_phone_set_at' - 'trusted_phone_reason' from public.distributors d where id = (select id from new_one)),
  (select to_jsonb(n) || fields from new_one n, changed) || '{"email": "new@pgtap.test", "approval_status": "pending", "status_message": null, "terms_accepted_at": "2027-03-04T05:06:07+00:00", "terms_version": "2026-11-30-draft", "version": 2, "created_at": "2027-03-04T05:06:07+00:00", "updated_at": "2027-03-05T00:00:00+00:00"}', 'only the allowed fields change');
select is((select count(*)::int from public.distributors d where id <> (select id from new_one) and to_jsonb(d) not in (select row from others_before)), 0, 'and nobody else''s');
select is((select e.data -> 'before' ->> 'contact_name' || '>' || (e.data -> 'after' ->> 'contact_name') || ' ' || e.at from public.distributor_events e where type = 'profile_changed' and at = '2027-03-05'), 'Ada>Bola 2027-03-05 00:00:00+00', 'the change is in the history');
select is(pg_temp.edit(who, pg_temp.good()), 'ERR not_allowed', who || ' cannot edit a profile') from unnest(array['none', 'unverified', 'declined', 'closed', 'ended']) who;
select is(pg_temp.edit('approved', pg_temp.good() || '{"contact_name": ""}'), 'ERR invalid_fields {"contact_name": "required"}', 'a bad edit is refused');
select is(pg_temp.edit('approved', null), 'ERR invalid_profile', 'an empty edit is refused');
select is((select count(*)::int from public.distributors where contact_name = 'approved'), 1, 'and changes nothing');

select is((select count(*)::int from public.distributors where contact_name = 'closed' and version = 1), 1, 'refused calls left the closed account alone');

update auth.users set email = 'moved@pgtap.test' where email = 'approved@pgtap.test';
select is((select email || ' ' || version from public.distributors where contact_name = 'approved'), 'moved@pgtap.test 2', 'the login email is copied');
select is((select e.data || jsonb_build_object('actor', e.actor_id) from public.distributor_events e where type = 'email_changed'), '{"before": "approved@pgtap.test", "after": "moved@pgtap.test", "actor": null}'::jsonb, 'and recorded');
update auth.users set email = 'none2@pgtap.test' where email = 'none@pgtap.test';
select is((select count(*)::int from public.distributor_events where type = 'email_changed'), 1, 'a login without a profile records nothing');

insert into auth.users (id, email, encrypted_password) values ('00000000-0000-4000-8000-0000000000f1', 'pw@pgtap.test', 'stranger');
update auth.users set last_sign_in_at = now() where email = 'pw@pgtap.test';
select is((select encrypted_password from auth.users where email = 'pw@pgtap.test'), 'stranger', 'other changes leave the password');
update auth.users set email_confirmed_at = now() where email = 'pw@pgtap.test';
select is((select encrypted_password from auth.users where email = 'pw@pgtap.test'), null, 'verifying the email clears it');
update auth.users set encrypted_password = 'owner' where email = 'pw@pgtap.test';
update auth.users set email_confirmed_at = now() + interval '1 day' where email = 'pw@pgtap.test';
select is((select encrypted_password from auth.users where email = 'pw@pgtap.test'), 'owner', 'a password set after verifying stays');
update auth.users set encrypted_password = 'both', email_confirmed_at = null where email = 'pw@pgtap.test';
update auth.users set encrypted_password = 'together', email_confirmed_at = now() where email = 'pw@pgtap.test';
select is((select encrypted_password from auth.users where email = 'pw@pgtap.test'), null, 'a password sent with the verification is cleared too');

delete from auth.users where email = 'pending@pgtap.test';
select is((select count(*)::int from public.distributors where email = 'pending@pgtap.test' and user_id is null), 1, 'deleting the login keeps the business record');

alter sequence private.dealer_ref_seq restart with 42;
select is(private.next_dealer_ref(), 'CHR-D-00042', 'references have five digits');
alter sequence private.dealer_ref_seq restart with 99999;
select is(private.next_dealer_ref(), 'CHR-D-99999', 'up to 99999');
select is(private.next_dealer_ref(), 'CHR-D-100000', 'and then grow instead of repeating');

select * from finish();
rollback;
