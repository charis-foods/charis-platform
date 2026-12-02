begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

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

create function pg_temp.set_clock(t timestamptz) returns void language plpgsql as $$
begin execute format('create or replace function private.clock_now() returns timestamptz language sql volatile set search_path = '''' as $f$ select timestamptz %L $f$', t); end $$;
select pg_temp.set_clock('2027-03-04 05:06:07+00');
delete from private.owner_contact where true;
delete from private.owner_history where true;
delete from public.notification_jobs where true;
delete from public.settings_history where true;

select throws_ok($$update public.settings set lead_time_days = 6 where id = 1$$, '23514', null, 'fewer than 7 days is refused');
select lives_ok($$update public.settings set lead_time_days = 10 where id = 1$$, '7 or more is accepted');
select throws_ok($$update public.settings set lead_time_basis = 'working' where id = 1$$, '23514', null, 'lead time is calendar days');
select throws_ok($$insert into public.settings (id) values (2)$$, '23514', null, 'there is one settings row');
select throws_ok($$insert into public.settings (id) values (1)$$, '23505', null, 'and never two');
select throws_ok($$update public.settings set notification_recipients = array[null] where id = 1$$, '23514', null, 'an empty recipient is refused');
select is((select count(*)::int from public.settings_history), 1, 'only the accepted change is in the history');
select is((select jsonb_build_object('table', table_name, 'row', row_id, 'actor', actor, 'at', at, 'same', (old_value - 'lead_time_days') = (new_value - 'lead_time_days'), 'new', new_value -> 'lead_time_days') from public.settings_history),
  '{"table": "settings", "row": "1", "actor": "lead developer", "at": "2027-03-04T05:06:07+00:00", "same": true, "new": 10}'::jsonb, 'with who, when, before and after');
select is((select old_value -> 'lead_time_days' from public.settings_history), '7'::jsonb, 'the value before is kept');
update public.settings set lead_time_days = 10 where id = 1;
select is((select count(*)::int from public.settings_history), 1, 'saving the same values records nothing');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-00000000000a"}', true);
update public.settings set lead_time_days = 11 where id = 1;
select set_config('request.jwt.claims', '', true);
select is((select actor from public.settings_history order by id desc limit 1), '00000000-0000-4000-8000-00000000000a', 'a signed-in person is named');
delete from public.settings where id = 1;
select is((select (old_value is not null)::text || (new_value is null)::text from public.settings_history order by id desc limit 1), 'truetrue', 'a removal is recorded');
insert into public.settings (contact_phone, contact_email, notification_recipients) values ('08011112222', 'help@pgtap.test', '{one@pgtap.test}');
select is((select (old_value is null)::text || (new_value is not null)::text from public.settings_history order by id desc limit 1), 'truetrue', 'an addition is recorded');

create table pg_temp.people (who text primary key, id uuid default gen_random_uuid(), session uuid default gen_random_uuid());
insert into pg_temp.people (who) values ('none'), ('pending'), ('approved'), ('declined'), ('closed'), ('ended');
insert into auth.users (id, email, email_confirmed_at) select id, who || '@pgtap.test', now() from pg_temp.people;
insert into auth.sessions (id, user_id) select session, id from pg_temp.people where who <> 'ended';
insert into public.distributors (user_id, contact_name, business_name, email, phone, location_id, delivery_address, approval_status, terms_accepted_at, terms_version, created_at, updated_at)
select id, who, who, who || '@pgtap.test', '08031234567', (select min(l.id) from public.locations l), 'Street', case who when 'ended' then 'approved' else who end, now(), '2026-11-30-draft', now(), now() from pg_temp.people where who <> 'none';
create function pg_temp.as_person(p text, q text) returns text language sql as $$
  select pg_temp.run_as('authenticated', (select json_build_object('role', 'authenticated', 'sub', id, 'session_id', session, 'aal', 'aal2') from pg_temp.people where who = p), q)
$$;
select is(pg_temp.as_person(who, 'select to_json(s)::text from public.public_settings s'), expected, who || ' sees the public settings') from (values
  ('none', null), ('pending', '{"lead_time_days":7,"contact_phone":"08011112222","contact_email":"help@pgtap.test"}'), ('approved', '{"lead_time_days":7,"contact_phone":"08011112222","contact_email":"help@pgtap.test"}'),
  ('declined', null), ('closed', null), ('ended', null)) v(who, expected);
select is(pg_temp.run_as('anon', null, 'select count(*) from public.public_settings'), 'ERR permission denied for view public_settings', 'signed-out visitors cannot');
select ok((select 'security_barrier=true' = any(reloptions) from pg_class where oid = 'public.public_settings'::regclass), 'the view is a security barrier');
select is((select count(*)::int from pg_class where relnamespace = 'private'::regnamespace and relkind = 'r' and not relrowsecurity), 0, 'row security is on for every private table');
select is(pg_temp.run_as(r, null, q), 'ERR permission denied for schema private', r || ': ' || q)
from unnest(array['anon', 'authenticated', 'service_role']) r cross join unnest(array['select email from private.owner_contact', 'select count(*) from private.owner_history', 'select private.set_owner_contact(''x@x.test'', ''x'')', 'select private.owner_notice(''a'', ''b'', ''c'')']) q;

select throws_ok($$select private.owner_notice('A', 'B', 'why')$$, 'P0001', 'owner_contact_missing', 'a notice is refused while there is no address');
select throws_ok(format('select private.set_owner_contact(%L, ''why'')', e), 'P0001', 'invalid_fields', 'address refused: ' || coalesce(e, 'null'))
from unnest(array['', ' ', null, 'x', 'x@', '@x.test', 'x@test', 'a b@x.test', 'a@b@x.test', repeat('a', 250) || '@x.test']) e;
select throws_ok(format('select private.set_owner_contact(''first@pgtap.test'', %L)', r), 'P0001', 'invalid_fields', 'a reason is needed: ' || coalesce(left(r, 5), 'null'))
from unnest(array['', '  ', '...', null, repeat('x', 501)]) r;
select is((select count(*)::int from private.owner_contact) + (select count(*)::int from private.owner_history) + (select count(*)::int from public.notification_jobs), 0, 'refused calls save nothing');

select lives_ok($$select private.set_owner_contact('  First@PGTAP.test ', ' set up ')$$, 'the first address can be set');
select is((select email from private.owner_contact), 'first@pgtap.test', 'it is saved tidily');
select is((select jsonb_agg(jsonb_build_object('to', recipient, 'audience', audience, 'template', template, 'status', status, 'subject', payload ->> 'subject', 'text', payload ->> 'text', 'app', payload ->> 'app')) from public.notification_jobs),
  jsonb_build_array(jsonb_build_object('to', 'first@pgtap.test', 'audience', 'owner', 'template', 'owner_notice', 'status', 'pending', 'app', 'admin', 'subject', 'Charis platform: Owner contact changed',
    'text', E'Owner contact changed\nPrevious address: none\nBy: lead developer (postgres)\nReason: set up\nAt: 2027-03-04 06:06 Nigerian time')), 'and tells that address who, what, why and when');
delete from public.notification_jobs where true;
select lives_ok($$select private.set_owner_contact('second@pgtap.test', 'moved')$$, 'it can be changed');
select is((select string_agg(recipient || ': ' || split_part(payload ->> 'text', E'\n', 2), ' / ' order by recipient) from public.notification_jobs),
  'first@pgtap.test: New address: second@pgtap.test / second@pgtap.test: Previous address: first@pgtap.test', 'both the old and the new address are told');
delete from public.notification_jobs where true;
select lives_ok($$select private.set_owner_contact('SECOND@pgtap.test', 'same')$$, 'setting the same address again works');
select is((select count(*)::int from public.notification_jobs), 0, 'and sends nothing');
select is((select string_agg(action || '|' || detail || '|' || reason || '|' || at, ' / ' order by id) from private.owner_history),
  'Owner contact changed|Previous address: none|set up|2027-03-04 05:06:07+00 / Owner contact changed|New address: second@pgtap.test|moved|2027-03-04 05:06:07+00 / Owner contact changed|Previous address: first@pgtap.test|moved|2027-03-04 05:06:07+00', 'every change is kept');
select throws_ok($$select private.owner_notice('A', 'B', ' ')$$, 'P0001', 'invalid_fields', 'a notice needs a reason');
select throws_ok($$insert into private.owner_contact (id, email) values (2, 'x@x.test')$$, '23514', null, 'there is one owner address');

select * from finish();
rollback;
