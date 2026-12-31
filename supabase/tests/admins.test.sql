begin;
create extension if not exists pgtap with schema extensions;
select no_plan();
delete from public.settings_history where true;

create function pg_temp.run_as(who text, claims json, q text) returns text
language plpgsql as $$
declare
  r text;
begin
  perform set_config('request.jwt.claims', coalesce(claims::text, ''), true);
  execute format('set local role %I', who);
  begin
    execute q into r;
  exception when others then
    r := 'ERR ' || sqlerrm;
  end;
  reset role;
  perform set_config('request.jwt.claims', '', true);
  return r;
end $$;
create function pg_temp.try(q text) returns text language plpgsql as $$
begin
  execute q;
  return 'ok';
exception when others then
  return sqlstate || ' ' || sqlerrm;
end $$;

create table pg_temp.people (who text primary key, id uuid default gen_random_uuid(), session uuid default gen_random_uuid());
insert into pg_temp.people (who) values ('active'), ('enrolling'), ('removed'), ('ended'), ('none'), ('approved');
insert into auth.users (id, email, email_confirmed_at) select id, who || '@pgtap.test', now() from pg_temp.people;
insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, secret, created_at, updated_at)
select gen_random_uuid(), id, 'Charis', 'totp', 'verified', 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', now(), now() from pg_temp.people where who in ('active', 'ended');
insert into auth.sessions (id, user_id, aal, factor_id) select p.session, p.id, 'aal2', f.id from pg_temp.people p left join auth.mfa_factors f on f.user_id = p.id;
insert into public.distributors (user_id, contact_name, business_name, email, phone, location_id, delivery_address, approval_status, terms_accepted_at, terms_version, created_at, updated_at)
select id, who, who, who || '@pgtap.test', '08031234567', (select min(l.id) from public.locations l), 'Street', 'approved', now(), '2026-11-30-draft', now(), now() from pg_temp.people where who = 'approved';
insert into public.distributor_events (distributor_id, type, at, data) select id, 'registered', now(), '{}' from public.distributors where email = 'approved@pgtap.test';
insert into public.admin_notifications (type, title, created_at) values ('new_application', 'x', now());
insert into public.notification_jobs (audience, recipient, template, payload, status, created_at) values ('owner', 'x', 'owner_notice', '{}', 'failed', now());
insert into public.admins (user_id, display_name, email, status, factor_id)
select p.id, who, who || '@pgtap.test', case who when 'ended' then 'active' else who end, f.id
from pg_temp.people p left join auth.mfa_factors f on f.user_id = p.id where who in ('active', 'enrolling', 'removed', 'ended');
delete from auth.sessions where id = (select session from pg_temp.people where who = 'ended');

create function pg_temp.as_person(p text, q text, aal text default 'aal2') returns text language sql as $$
  select pg_temp.run_as('authenticated', (select json_build_object('role', 'authenticated', 'sub', id, 'session_id', session, 'aal', aal) from pg_temp.people where who = p), q)
$$;

select is(pg_temp.as_person(who, 'select public.is_admin()::text || '' '' || (public.my_admin_status())::text'), expected, who || ': staff check') from (values
  ('active', 'true {"status": "active", "has_factor": true}'), ('enrolling', 'false {"status": "enrolling", "has_factor": false}'), ('removed', 'false {"status": "not_staff", "has_factor": false}'),
  ('ended', 'false {"status": "not_staff", "has_factor": false}'), ('none', 'false {"status": "not_staff", "has_factor": false}'), ('approved', 'false {"status": "not_staff", "has_factor": false}')) v(who, expected);
select is(pg_temp.as_person('active', 'select public.is_admin()::text || '' '' || (public.my_admin_status())::text', a), 'false {"status": "active", "has_factor": true}', 'a password alone is not enough: ' || coalesce(a, 'no level'))
from unnest(array['aal1', null, 'AAL2', 'aal3']) a;
select is(pg_temp.as_person('active', format('select count(*) from public.%I', t), 'aal1'), '0', 'a password alone sees no row of ' || t) from unnest(array['admins', 'settings', 'distributors']) t;
select is(pg_temp.run_as('authenticated', (select json_build_object('role', 'authenticated', 'sub', a.id, 'session_id', b.session) from pg_temp.people a, pg_temp.people b where a.who = 'active' and b.who = 'none'), 'select public.is_admin()'),
  'false', 'a staff id with another person''s session is not staff');
select is(pg_temp.run_as(r, null, 'select public.' || f || '()'), 'ERR permission denied for function ' || f, r || ' cannot call ' || f)
from unnest(array['anon', 'service_role']) r cross join unnest(array['is_admin', 'my_admin_status']) f;

create function pg_temp.tables() returns setof text language sql as $$
  select unnest(array['admins', 'distributors', 'distributor_events', 'terms_versions', 'settings', 'settings_history', 'notification_jobs', 'admin_notifications'])
$$;
create function pg_temp.rows_in(t text) returns text language plpgsql as $$
declare n text;
begin
  execute format('select count(*) from public.%I', t) into n;
  return n;
end $$;
select isnt(pg_temp.rows_in(t), '0', t || ' has rows to see') from pg_temp.tables() t;
select is(pg_temp.as_person('active', format('select count(*) from public.%I', t)), pg_temp.rows_in(t), 'active staff see every row of ' || t) from pg_temp.tables() t;
select is(pg_temp.as_person(who, format('select count(*) from public.%I', t)), '0', who || ' sees no row of ' || t)
from pg_temp.tables() t cross join pg_temp.people where who <> 'active';
select is(pg_temp.run_as(r, null, format('select count(*) from public.%I', t)), 'ERR permission denied for table ' || t, r || ' cannot read ' || t)
from pg_temp.tables() t cross join unnest(array['anon', 'service_role']) r;
select is(pg_temp.as_person('active', q), 'ERR permission denied for table ' || t, 'active staff cannot: ' || left(q, 6) || ' ' || t)
from pg_temp.tables() t cross join lateral (values
  (format('delete from public.%I where true returning 1', t)),
  (format('insert into public.%I default values returning 1', t))) v(q);
select is(pg_temp.as_person('enrolling', 'update public.admins set status = ''active'' where true returning 1'), 'ERR permission denied for table admins', 'nobody can make themselves staff');
select is((select string_agg(tablename || ':' || policyname, ' ' order by tablename, policyname) from pg_policies where schemaname = 'public'),
  'admin_notifications:admin_read admins:admin_read blog_author_events:admin_read blog_authors:admin_read blog_post_events:admin_read blog_posts:admin_read cart_items:own carts:own delivery_completions:admin_read delivery_schedules:admin_read delivery_zones:admin_read distributor_events:admin_read distributor_payouts:admin_read distributor_reviews:admin_read distributors:admin_read help_answer_events:admin_read help_answers:admin_read invoices:admin_read locations:read_all notification_jobs:admin_read order_closures:admin_read order_events:admin_read order_items:admin_read order_items:distributor_read orders:admin_read orders:distributor_read outlet_events:admin_read outlet_products:admin_read outlet_town_live:admin_read outlet_towns:admin_read outlet_types:admin_read outlets:admin_read own_prices:admin_read payment_confirmations:admin_read payment_credits:admin_read payment_reviews:admin_read payment_submissions:admin_read payment_submissions:distributor_read payout_account_history:admin_read payout_accounts:admin_read payout_checks:admin_read payout_lines:admin_read price_changes:admin_read product_variants:admin_read product_variants:distributor_read products:admin_read products:distributor_read refunds:admin_read settings:admin_read settings_history:admin_read sm_accounts:admin_read sm_adjustment_settlements:admin_read sm_branches:admin_read sm_credit_moves:admin_read sm_events:admin_read sm_invoices:admin_read sm_order_lines:admin_read sm_orders:admin_read sm_payments:admin_read sm_refunds:admin_read sm_returns:admin_read staff_notes:admin_read submission_files:admin_read submission_files:distributor_read terms_versions:admin_read variant_mm_prices:admin_read variant_prices:admin_read variant_prices:distributor_read variant_restrictions:admin_read variant_sm_prices:admin_read website_answer_events:admin_read website_answers:admin_read', 'these are the only row rules');

create function pg_temp.check_active() returns text language sql as $$
  select pg_temp.as_person('active', 'select public.is_admin()::text || '' '' || (public.my_admin_status())::text')
$$;
insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, secret, created_at, updated_at)
select gen_random_uuid(), id, 'Second', 'totp', 'verified', 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', now(), now() from pg_temp.people where who = 'active';
update auth.sessions s set factor_id = f.id from auth.mfa_factors f where f.user_id = s.user_id and f.friendly_name = 'Second';
select is(pg_temp.check_active(), 'false {"status": "not_staff", "has_factor": false}', 'a session checked with another code is not staff');
select is(pg_temp.as_person('active', 'select (public.my_admin_status())::text', 'aal1'), '{"status": "active", "has_factor": true}', 'a password-only session is still asked for the code');
update auth.sessions s set factor_id = a.factor_id from public.admins a where a.user_id = s.user_id and a.user_id = (select id from pg_temp.people where who = 'active');
select is(pg_temp.check_active(), 'true {"status": "active", "has_factor": true}', 'the session checked with the activated code is staff');
update auth.mfa_factors set status = 'unverified' where id = (select factor_id from public.admins where user_id = (select id from pg_temp.people where who = 'active'));
select is(pg_temp.check_active(), 'false {"status": "not_staff", "has_factor": false}', 'an activated code that is no longer verified gives nothing');
update auth.mfa_factors set status = 'verified' where id = (select factor_id from public.admins where user_id = (select id from pg_temp.people where who = 'active'));
create table pg_temp.kept as select * from auth.mfa_factors where id = (select factor_id from public.admins where user_id = (select id from pg_temp.people where who = 'active'));
delete from auth.mfa_factors where id = (select id from pg_temp.kept);
select is(pg_temp.check_active(), 'false {"status": "not_staff", "has_factor": false}', 'removing the activated code ends staff access');
select is(pg_temp.as_person('active', 'select (public.my_admin_status())::text', 'aal1'), '{"status": "not_staff", "has_factor": false}', 'and a password alone cannot set up another');
insert into auth.mfa_factors select * from pg_temp.kept;
delete from auth.mfa_factors where friendly_name = 'Second';
update auth.sessions s set factor_id = a.factor_id from public.admins a where a.user_id = s.user_id;
select is(pg_temp.check_active(), 'true {"status": "active", "has_factor": true}', 'putting the code back restores access');

update public.admins set status = 'removed' where user_id = (select id from pg_temp.people where who = 'active');
select is(pg_temp.as_person('active', 'select public.is_admin()'), 'false', 'a removed person is not staff on the next call');
update public.admins set status = 'active' where user_id = (select id from pg_temp.people where who = 'active');

select is(pg_temp.as_person(who, 'select public.my_account_status()'), '{"status": "staff"}', who || ' staff login is told apart in the portal') from unnest(array['active', 'enrolling', 'removed']) who;
select is(pg_temp.as_person('ended', 'select public.my_account_status()'), '{"status": "signed_out"}', 'an ended staff session is signed out');
select is(pg_temp.as_person(who, format('select public.register_distributor(%L, %L)',
  (select jsonb_build_object('contact_name', 'A', 'business_name', 'B', 'phone', '08031234567', 'location_id', min(id), 'delivery_address', 'C') from public.locations), '2026-11-30-draft')) like expected, true, who || ' registering')
from (values ('active', 'ERR not_allowed'), ('enrolling', 'ERR not_allowed'), ('removed', 'ERR not_allowed'), ('none', '%"pending"%')) v(who, expected);

create function pg_temp.add(who_in text, name text default 'A', role text default 'admin', status text default 'active') returns text language sql as $$
  select pg_temp.try(format('insert into public.admins (user_id, display_name, email, role, status) values (%L, %L, %L, %L, %L)', (select id from pg_temp.people where who = who_in), name, who_in || '2@pgtap.test', role, status))
$$;
select is(pg_temp.add('approved'), 'P0001 already_a_distributor', 'a distributor cannot be made staff');
select is(pg_temp.try(format('update public.admins set user_id = %L where user_id = %L', (select id from pg_temp.people where who = 'approved'), (select id from pg_temp.people where who = 'removed'))), 'P0001 already_a_distributor', 'nor can a staff row be moved to one');
insert into pg_temp.people (who) values ('fresh');
insert into auth.users (id, email) select id, 'fresh@pgtap.test' from pg_temp.people where who = 'fresh';
select matches(pg_temp.add('fresh', n, r, s), '^23514 .*' || c, c || ' is checked') from (values
  (' ', 'admin', 'active', 'display_name'), (repeat('x', 121), 'admin', 'active', 'display_name'), ('A', 'owner', 'active', 'role'), ('A', 'admin', 'other', 'status')) v(n, r, s, c);
select matches(pg_temp.try('insert into public.admins (user_id, display_name, email, status) select id, ''A'', ''active@pgtap.test'', ''active'' from pg_temp.people where who = ''fresh'''), '^23505', 'an email is used once');
select matches(pg_temp.try('insert into public.admins (user_id, display_name, email, status) values (gen_random_uuid(), ''A'', ''ghost@pgtap.test'', ''active'')'), '^23503', 'staff need a login');
select matches(pg_temp.try(format('delete from auth.users where id = %L', (select id from pg_temp.people where who = 'removed'))), '^23503', 'a login with a staff record cannot be deleted');

delete from public.settings_history where true;
select is(pg_temp.add('fresh', repeat('x', 120)), 'ok', 'a new person is added');
update public.admins set status = 'removed' where email = 'fresh2@pgtap.test';
select is((select string_agg(table_name || ' ' || actor || ' ' || coalesce(old_value ->> 'status', '-') || ' ' || (new_value ->> 'status'), ', ' order by id) from public.settings_history
  where row_id = (select id::text from pg_temp.people where who = 'fresh')), 'admins lead developer - active, admins lead developer active removed', 'staff changes are recorded under the person');

update public.admins set status = 'removed' where status = 'active' and user_id <> (select id from pg_temp.people where who = 'active');
select is(pg_temp.as_person('active', format('select public.remove_admin(%L, ''Leaving'')', (select id from pg_temp.people where who = 'active'))), '{"result": "last_admin"}', 'the last active admin cannot be removed');
select is(pg_temp.as_person('active', format('select public.remove_admin(%L, ''Leaving'')', (select id from pg_temp.people where who = 'removed'))), '{"at": null, "by": null, "result": "stale", "status": "removed"}', 'removing someone already removed changes nothing');
select is(pg_temp.as_person(who, format('select public.remove_admin(%L, ''Leaving'')', (select id from pg_temp.people where who = 'removed')), a), 'ERR not_allowed', who || ' cannot remove anyone (' || a || ')')
from (values ('active', 'aal1'), ('enrolling', 'aal2'), ('none', 'aal2'), ('approved', 'aal2')) v(who, a);
select is(pg_temp.as_person('active', format('select public.remove_admin(%L, %L)', (select id from pg_temp.people where who = 'enrolling'), r)), 'ERR invalid_fields', 'a reason is required: ' || coalesce(quote_literal(r), 'null'))
from unnest(array['', '  ', null]) r;
select is(pg_temp.as_person('active', format('select public.remove_admin(%L, ''Never started'')', (select id from pg_temp.people where who = 'enrolling'))), '{"result": "done"}', 'someone still enrolling can be removed');
select is(pg_temp.as_person('active', format('select public.remove_admin(%L, ''Typo'')', gen_random_uuid())), 'ERR not_found', 'an unknown person cannot be removed');
select is(has_function_privilege(r, f, 'execute'), false, r || ' cannot run ' || f)
from unnest(array['anon', 'authenticated', 'service_role']) r cross join unnest(array['private.open_admin_enrolment(text, text, text)', 'private.activate_admin(text, text)']) f;
select is(has_function_privilege(r, 'public.remove_admin(uuid, text)', 'execute'), false, r || ' cannot run remove_admin') from unnest(array['anon', 'service_role']) r;

select * from finish();
rollback;
