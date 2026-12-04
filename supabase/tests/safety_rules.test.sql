begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.run_as(who text, claims json, q text) returns text
language plpgsql as $$
declare r text;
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

create table public.probe_table (id bigint generated always as identity, note text);
insert into public.probe_table (note) values ('x');
create function public.probe_function() returns int language sql as 'select 1';
create sequence public.probe_sequence;
create table private.probe_table (id int);
create function private.probe_function() returns int language sql as 'select 1';

select is(pg_temp.run_as(r, null, q), 'ERR permission denied for ' || what, r || ': ' || q)
from unnest(array['anon', 'authenticated', 'service_role']) r
cross join (values
  ('select count(*) from public.probe_table', 'table probe_table'),
  ('insert into public.probe_table (note) values (''y'') returning note', 'table probe_table'),
  ('update public.probe_table set note = ''z'' where true returning note', 'table probe_table'),
  ('delete from public.probe_table where true returning note', 'table probe_table'),
  ('truncate public.probe_table', 'table probe_table'),
  ('select nextval(''public.probe_sequence'')', 'sequence probe_sequence'),
  ('select public.probe_function()', 'function probe_function'),
  ('select count(*) from private.probe_table', 'schema private'),
  ('select private.probe_function()', 'schema private'),
  ('select private.clock_now()', 'schema private')
) t(q, what);

select is((select count(*)::int from public.probe_table), 1, 'no refused statement changed anything');

select ok(not has_function_privilege(r, p.oid, 'execute'), r || ' cannot execute private.' || p.proname)
from unnest(array['anon', 'authenticated', 'service_role']) r
cross join pg_proc p where p.pronamespace = 'private'::regnamespace;

select ok(not has_schema_privilege(r, 'private', 'usage') and not has_schema_privilege(r, 'private', 'create'), r || ' has nothing on the private schema')
from unnest(array['anon', 'authenticated', 'service_role']) r;

select is(
  (select coalesce(string_agg(relname, ','), '') from pg_class where relnamespace in ('public'::regnamespace, 'private'::regnamespace) and pg_get_userbyid(relowner) <> 'postgres'),
  '', 'every table belongs to the migration account');
select is(
  (select coalesce(string_agg(proname, ','), '') from pg_proc where pronamespace in ('public'::regnamespace, 'private'::regnamespace) and pg_get_userbyid(proowner) <> 'postgres'),
  '', 'every function belongs to the migration account');
select is(
  (select coalesce(string_agg(proname, ','), '') from pg_proc where pronamespace in ('public'::regnamespace, 'private'::regnamespace) and prosecdef and not coalesce('search_path=""' = any(proconfig), false)),
  '', 'every definer function has an empty search path');

select is((select trim(prosrc) from pg_proc where oid = 'private.clock_now()'::regprocedure), 'select clock_timestamp()', 'the clock is the real clock');
create or replace function private.clock_now() returns timestamptz language sql volatile set search_path = '' as $$ select timestamptz '2030-01-01' $$;
select is(private.clock_now(), timestamptz '2030-01-01', 'a test can set the clock');

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@example.test'),
  ('00000000-0000-4000-8000-00000000000b', 'b@example.test');
insert into auth.sessions (id, user_id) values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-00000000000a'),
  ('00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-00000000000a'),
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-00000000000b');

create function pg_temp.live(claims json) returns text language sql as
$$ select pg_temp.run_as('authenticated', claims, 'select public.session_is_live()') $$;
create function pg_temp.token(who text, session text) returns json language sql as
$$ select json_build_object('role', 'authenticated', 'sub', '00000000-0000-4000-8000-00000000000' || who, 'session_id', session) $$;

select is(pg_temp.live(pg_temp.token('a', '00000000-0000-4000-8000-0000000000a1')), 'true', 'a live session passes');
select is(pg_temp.live(pg_temp.token('b', '00000000-0000-4000-8000-0000000000b1')), 'true', 'so does another person''s own session');
select is(pg_temp.live(pg_temp.token('a', '00000000-0000-4000-8000-0000000000b1')), 'false', 'someone else''s session fails');
select is(pg_temp.live(pg_temp.token('a', '00000000-0000-4000-8000-0000000000ff')), 'false', 'an unknown session fails');
select is(pg_temp.live(pg_temp.token('a', v)), 'false', 'session value refused cleanly: ' || coalesce(v, 'null'))
from unnest(array['', 'x', '00000000', '00000000-0000-4000-8000-0000000000a1x', null]) v;
select is(pg_temp.live('{"role":"authenticated","sub":"00000000-0000-4000-8000-00000000000a"}'), 'false', 'a token with no session fails');
select is(pg_temp.live('{"role":"authenticated","session_id":"00000000-0000-4000-8000-0000000000a1"}'), 'false', 'a token with no person fails');
select is(pg_temp.live('{"role":"authenticated","sub":"x","session_id":"00000000-0000-4000-8000-0000000000a1"}'), 'false', 'a token with a malformed person fails');
select is(pg_temp.live(null), 'false', 'no token fails');

delete from auth.sessions where id = '00000000-0000-4000-8000-0000000000a1';
select is(pg_temp.live(pg_temp.token('a', '00000000-0000-4000-8000-0000000000a1')), 'false', 'an ended session fails at once');
select is(pg_temp.live(pg_temp.token('a', '00000000-0000-4000-8000-0000000000a2')), 'true', 'the same person''s other session still passes');

select is(pg_temp.run_as(r, null, 'select public.session_is_live()'), 'ERR permission denied for function session_is_live', r || ' cannot call the session check')
from unnest(array['anon', 'service_role']) r;
select is(
  (select string_agg(proname, ',' order by proname) from pg_proc p where pronamespace = 'public'::regnamespace and proname not like 'probe%' and has_function_privilege('authenticated', p.oid, 'execute')),
  'add_staff_note,admin_account_allowed,admin_outlets_linked_to,approve_distributor,approved_distributor_id,bank_account_ready,can_make_invoice_pdf,can_read_invoice,can_read_receipt,can_resend,cancel_order,cart_is_mine,cart_item_allowed,close_distributor,complete_order,correct_payment,create_location,create_product,create_variant,create_zone,current_distributor_id,decline_distributor,delete_draft_outlet,flag_payment,go_ahead_short,hide_outlet,is_admin,issue_revised_invoice,mark_notification_read,move_outlet_type,my_account_status,my_admin_status,my_attempt,my_payment_instructions,notify_can_pay,order_money,order_wording,outlet_places,outlet_problems,place_order,publish_outlet,quote_cart,record_payment,record_refund,register_distributor,remove_admin,reopen_delivery,reopen_distributor,reopen_order,reschedule_delivery,resend_notification,save_outlet,save_outlet_town,save_outlet_type,schedule_delivery,search_outlets,send_test_notification,session_is_live,set_bank_account,set_variant_restriction,submit_payment,update_price,update_product,update_profile,update_settings,update_variant,update_zone,void_payment', 'a signed-in person can call only these functions');

select * from finish();
rollback;
