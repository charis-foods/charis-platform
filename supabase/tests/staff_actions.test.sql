begin;
create extension if not exists pgtap with schema extensions;
select no_plan();
delete from public.notification_jobs where true;
delete from public.admin_notifications where true;
update public.settings set contact_phone = '0801', contact_email = 'c@pgtap.test', notification_recipients = '{one@pgtap.test,two@pgtap.test}' where id = 1;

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
insert into pg_temp.people (who) values ('staff'), ('enrolling'), ('removed'), ('ended'), ('nobody'), ('pending'), ('approved'), ('declined'), ('closed');
insert into auth.users (id, email, email_confirmed_at, encrypted_password) select id, who || '@pgtap.test', now(), 'old' from pg_temp.people;
insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, secret, created_at, updated_at)
select gen_random_uuid(), id, 'Charis', 'totp', 'verified', 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', now(), now() from pg_temp.people where who in ('staff', 'ended');
insert into auth.sessions (id, user_id, aal, factor_id) select p.session, p.id, 'aal2', f.id from pg_temp.people p left join auth.mfa_factors f on f.user_id = p.id;
insert into public.admins (user_id, display_name, email, status, factor_id) select p.id, 'Staff ' || who, who || '@pgtap.test', case who when 'staff' then 'active' when 'ended' then 'active' else who end, f.id
from pg_temp.people p left join auth.mfa_factors f on f.user_id = p.id where who in ('staff', 'enrolling', 'removed', 'ended');
delete from auth.sessions where id = (select session from pg_temp.people where who = 'ended');
insert into public.distributors (user_id, contact_name, business_name, email, phone, location_id, delivery_address, approval_status, status_message, terms_accepted_at, terms_version, created_at, updated_at)
select id, 'Ada', who || ' Foods', who || '@pgtap.test', '08031234567', (select min(l.id) from public.locations l), who || ' Street', who, 'Old message', now(), '2026-11-30-draft', '2026-01-01', '2026-01-01'
from pg_temp.people where who in ('pending', 'approved', 'declined', 'closed');
create function pg_temp.as_person(p text, q text) returns text language sql as $$
  select pg_temp.run_as('authenticated', (select json_build_object('role', 'authenticated', 'sub', id, 'session_id', session, 'aal', 'aal2') from pg_temp.people where who = p), q)
$$;
create function pg_temp.d(p text) returns public.distributors language sql as $$ select d from public.distributors d where email = p || '@pgtap.test' $$;
create function pg_temp.act(f text, p text, v int default 1, message text default 'Hello there', note text default 'Why', who text default 'staff') returns text language sql as $$
  select pg_temp.as_person(who, format('select public.%I(%L, %L, %L, %L)', f || '_distributor', (pg_temp.d(p)).id, v, message, note))
$$;
create function pg_temp.trace() returns text language sql as $$
  select concat_ws('/', (select count(*) from public.distributor_reviews), (select count(*) from public.distributor_events), (select count(*) from public.notification_jobs), (select string_agg(approval_status || version || coalesce(status_message, '-'), ',' order by email) from public.distributors))
$$;

create table pg_temp.before as select pg_temp.trace() as t;
select is(pg_temp.act(f, 'pending', 1, 'Hello there', 'Why', who), 'ERR not_allowed', who || ' cannot ' || f)
from unnest(array['enrolling', 'removed', 'ended', 'nobody', 'pending', 'approved', 'declined', 'closed']) who cross join unnest(array['approve', 'decline', 'close', 'reopen']) f;
select is(pg_temp.run_as(r, null, format('select public.%I(gen_random_uuid(), 1, ''x'', ''x'')', f || '_distributor')), 'ERR permission denied for function ' || f || '_distributor', r || ' cannot ' || f)
from unnest(array['anon', 'service_role']) r cross join unnest(array['approve', 'decline', 'close', 'reopen']) f;
select is(pg_temp.act(f, p)::jsonb ->> 'result', 'stale', f || ' a ' || p || ' account is refused') from (values
  ('approve', 'approved'), ('approve', 'closed'), ('decline', 'approved'), ('decline', 'declined'), ('decline', 'closed'), ('close', 'pending'), ('close', 'declined'), ('close', 'closed'),
  ('reopen', 'pending'), ('reopen', 'approved'), ('reopen', 'declined')) v(f, p);
select is(pg_temp.act(f, p, 2)::jsonb ->> 'result', 'stale', f || ' with another version is refused') from (values ('approve', 'pending'), ('decline', 'pending'), ('close', 'approved'), ('reopen', 'closed')) v(f, p);
select is(pg_temp.act(f, p, null)::jsonb ->> 'result', 'stale', f || ' with no version is refused') from (values ('approve', 'pending'), ('close', 'approved')) v(f, p);
select is(pg_temp.act(f, p, 1, m), 'ERR invalid_fields {"customer_message": "invalid"}', f || ' needs a message') from (values ('decline', 'pending'), ('close', 'approved')) v(f, p) cross join unnest(array['', '  ', '--', repeat('x', 1001)]) m;
select is(pg_temp.act('decline', 'pending', 1, null), 'ERR invalid_fields {"customer_message": "invalid"}', 'decline needs a message, not nothing');
select is(pg_temp.act('approve', 'pending', 1, 'Hello', repeat('x', 2001)), 'ERR invalid_fields {"internal_note": "invalid"}', 'a note that is too long is refused');
select is(pg_temp.as_person('staff', 'select public.approve_distributor(gen_random_uuid(), 1, null, null)'), 'ERR not_found', 'an unknown account');
select is(pg_temp.trace(), (select t from pg_temp.before), 'nothing refused changed anything');

insert into auth.mfa_factors (id, user_id, factor_type, status, created_at, updated_at) select gen_random_uuid(), id, 'totp', 'verified', now(), now() from pg_temp.people where who in ('approved', 'closed');
insert into auth.identities (provider_id, user_id, provider, identity_data) select id::text, id, p, '{}' from pg_temp.people cross join unnest(array['email', 'google']) p where who in ('approved', 'closed');
insert into auth.flow_state (id, user_id, auth_code, code_challenge_method, code_challenge, provider_type, authentication_method) select gen_random_uuid(), id, gen_random_uuid()::text, 's256', 'x', 'email', 'x' from pg_temp.people where who in ('approved', 'closed');
insert into auth.one_time_tokens (id, user_id, token_type, token_hash, relates_to) select gen_random_uuid(), id, 'recovery_token', id::text, 'x' from pg_temp.people where who in ('approved', 'closed');
update auth.users set recovery_token = 'r' || id, confirmation_token = 'c' || id, email_change = 'x@pgtap.test', email_change_token_new = 'n' || id, email_change_token_current = 'u' || id, reauthentication_token = 'a' || id
where id in (select id from pg_temp.people where who in ('approved', 'closed'));
create function pg_temp.login(p text) returns text language sql as $$
  select concat_ws(' ', 'sessions', (select count(*) from auth.sessions s where s.user_id = u.id), 'factors', (select count(*) from auth.mfa_factors f where f.user_id = u.id),
    'identities', (select string_agg(provider, ',' order by provider) from auth.identities i where i.user_id = u.id), 'flow', (select count(*) from auth.flow_state f where f.user_id = u.id),
    'tokens', (select count(*) from auth.one_time_tokens t where t.user_id = u.id), 'pending', concat(u.recovery_token, u.confirmation_token, u.email_change, u.email_change_token_new, u.email_change_token_current, u.reauthentication_token),
    'password', coalesce(u.encrypted_password, 'none'), 'banned', coalesce(u.banned_until > now() + interval '50 years', false))
  from auth.users u where u.email = p || '@pgtap.test'
$$;
select matches(pg_temp.login('approved'), 'sessions 1 factors 1 identities email,google flow 1 tokens 1 pending .+ password old banned f', 'before closing, every way in exists');

create or replace function private.clock_now() returns timestamptz language sql volatile set search_path = '' as $$ select timestamptz '2030-01-01T10:00:00Z' $$;
select is(pg_temp.act('approve', 'pending', 1, null, ' Called them ')::jsonb, '{"result": "done", "status": "approved", "version": 2}', 'approve');
select is(pg_temp.act('decline', 'pending', 2)::jsonb ->> 'result', 'stale', 'decline after approve is refused');
select is(pg_temp.act('approve', 'pending', 1)::jsonb - 'at', '{"result": "stale", "status": "approved", "version": 2, "by": "Staff staff"}', 'approving twice says who already did');
select is((pg_temp.act('approve', 'pending', 1)::jsonb ->> 'at')::timestamptz, '2030-01-01T10:00:00Z', 'and when');
select is((pg_temp.d('pending')).status_message, null, 'an old message is cleared');
select is((pg_temp.d('pending')).updated_at, '2030-01-01T10:00:00Z', 'the clock is used');
select is((select row(outcome, customer_message, internal_note, at)::text from public.distributor_reviews), '(approved,,"Called them","2030-01-01 10:00:00+00")', 'the decision is kept');
select is((select by from public.distributor_reviews), (select id from pg_temp.people where who = 'staff'), 'with who made it');
select is((select row(type, actor_id = (select id from pg_temp.people where who = 'staff'), data)::text from public.distributor_events order by id desc limit 1), '(approved,t,"{""message"": null}")', 'and in the events');
select is(pg_temp.login('pending'), 'sessions 1 factors 0 identities flow 0 tokens 0 pending  password old banned f', 'approving leaves the login alone');
select is(pg_temp.act('approve', 'declined', 1, 'Welcome', null)::jsonb ->> 'status', 'approved', 'a declined account can be approved');
update public.distributors set approval_status = 'pending' where email = 'declined@pgtap.test';
select is(pg_temp.act('decline', 'declined', 2, ' Sorry ', null)::jsonb ->> 'status', 'declined', 'decline');
select is((pg_temp.d('declined')).status_message, 'Sorry', 'the reason is what the person sees');
select is(pg_temp.act('close', 'approved', 1, 'Closing', 'Duplicate')::jsonb ->> 'status', 'closed', 'close');
select is(pg_temp.login('approved'), 'sessions 0 factors 0 identities email flow 0 tokens 0 pending  password none banned t', 'closing clears every way in and bans');
select is(pg_temp.as_person('approved', 'select public.my_account_status()'), '{"status": "signed_out"}', 'an unexpired token gets nothing');
select is(pg_temp.login('pending'), 'sessions 1 factors 0 identities flow 0 tokens 0 pending  password old banned f', 'another login is not touched');
update auth.users set banned_until = now() + interval '100 years' where email = 'closed@pgtap.test';
select is(pg_temp.act('reopen', 'closed', 1, null, null)::jsonb ->> 'status', 'approved', 'reopen');
select is(pg_temp.login('closed'), 'sessions 0 factors 0 identities email flow 0 tokens 0 pending  password none banned f', 'reopening clears every old way in and lifts the ban');
select is(pg_temp.as_person('closed', 'select public.my_account_status()'), '{"status": "signed_out"}', 'a token from before stays useless');
update public.distributors set user_id = null where email = 'pending@pgtap.test';
select is(pg_temp.act('close', 'pending', 2)::jsonb ->> 'status', 'closed', 'an account whose login was deleted can still be closed');

select is((select string_agg(template || ' ' || audience || ' ' || recipient || ' ' || status || ' ' || coalesce(payload ->> 'path', '-'), ', ' order by source_id::int) from public.notification_jobs),
  'application_approved distributor pending@pgtap.test skipped /, application_approved distributor declined@pgtap.test skipped /, application_declined distributor declined@pgtap.test pending /, account_closed distributor approved@pgtap.test pending -, account_reopened distributor closed@pgtap.test pending /reset-password, account_closed distributor pending@pgtap.test pending -', 'each decision emails the person, and a newer one replaces an unsent one');
select is((select payload ->> 'text' from public.notification_jobs where template = 'application_declined'), E'Dear Ada,\n\nCharis could not approve your distributor application.\n\nFrom Charis: Sorry', 'the email says why');
select is((select count(*)::int from public.notification_jobs where payload::text like '%Duplicate%' or payload::text like '%Called them%'), 0, 'the internal note is never emailed');
create function pg_temp.claim(t text, r text) returns text language sql as $$
  select coalesce(pg_temp.run_as('service_role', null, format('select public.claim_notification_job(%L)', (select id from public.notification_jobs where template = t and recipient = r and status = 'pending' limit 1))), 'nothing')
$$;
select is(pg_temp.claim('application_approved', 'declined@pgtap.test'), 'nothing', 'an approval since replaced by a refusal is not sent');
select is((select status || ': ' || last_error from public.notification_jobs where template = 'application_approved' and recipient = 'declined@pgtap.test'), 'skipped: A newer email replaced it', 'and says so');
select isnt(pg_temp.claim('application_declined', 'declined@pgtap.test'), 'nothing', 'the latest decision is sent');
select isnt(pg_temp.claim('account_closed', 'approved@pgtap.test'), 'nothing', 'closing is sent');
select isnt(pg_temp.claim('account_reopened', 'closed@pgtap.test'), 'nothing', 'reopening is sent');

insert into public.distributors (contact_name, business_name, email, phone, location_id, delivery_address, approval_status, terms_accepted_at, terms_version, created_at, updated_at)
values ('A', 'DECLINED foods', 'm1@pgtap.test', '07050000001', (select min(id) from public.locations), 'Elsewhere', 'pending', now(), '2026-11-30-draft', now(), now()),
  ('A', 'Other', 'm2@pgtap.test', '07050000002', (select min(id) from public.locations), 'DECLINED street', 'pending', now(), '2026-11-30-draft', now(), now()),
  ('A', 'Third', 'm3@pgtap.test', '07050000003', (select max(id) from public.locations), 'declined Street', 'pending', now(), '2026-11-30-draft', now(), now());
select is(pg_temp.as_person('staff', format('select string_agg(business_name || '':'' || same_phone || same_name || same_address, '','' order by business_name) from public.admin_distributor_matches where distributor_id = %L and business_name in (''DECLINED foods'', ''Other'', ''Third'')', (pg_temp.d('declined')).id)),
  'DECLINED foods:falsetruefalse,Other:falsefalsetrue', 'matches by name and by address in the same place');
select is(pg_temp.as_person('staff', format('select count(*) from public.admin_distributor_matches where distributor_id = %L and same_phone', (pg_temp.d('declined')).id)), '3', 'and by phone');
select is(pg_temp.as_person(who, 'select (select count(*) from public.admin_distributor_matches) + (select count(*) from public.admin_unsent_jobs) + (select count(*) from public.distributor_reviews)'), '0', who || ' sees none of it') from unnest(array['nobody', 'removed', 'ended', 'closed']) who;

create function pg_temp.good() returns jsonb language sql as $$ select '{"lead_time_days": 9, "contact_phone": " 0802 ", "contact_email": "help@pgtap.test", "seller_legal_name": "Test Ltd", "seller_rc_number": "RC1", "seller_address": "1 Road", "notification_recipients": [" B@pgtap.test ", "a@pgtap.test", "a@pgtap.test"]}'::jsonb $$;
create function pg_temp.save(f jsonb, v int default 1, who text default 'staff') returns text language sql as $$ select pg_temp.as_person(who, format('select public.update_settings(%L, %L)', f, v)) $$;
update public.settings set version = 1 where id = 1;
delete from public.settings_history where true;
select is(pg_temp.save(pg_temp.good(), 1, who), 'ERR not_allowed', who || ' cannot change settings') from unnest(array['nobody', 'removed', 'enrolling', 'ended', 'closed']) who;
select is(pg_temp.save(pg_temp.good(), 2)::jsonb, '{"result": "stale", "version": 1}', 'a stale settings screen is refused');
select is(pg_temp.save(pg_temp.good() || x), 'ERR invalid_fields {"lead_time_days": "invalid"}', 'lead time: ' || x::text) from unnest(array['{"lead_time_days": 6}', '{"lead_time_days": 7.5}', '{"lead_time_days": "9"}', '{"lead_time_days": null}', '{"lead_time_days": -9}', '{"lead_time_days": 1000}']::jsonb[]) x;
select is(pg_temp.save(pg_temp.good() || x), 'ERR invalid_fields {"notification_recipients": "invalid"}', 'recipients: ' || left(x::text, 60)) from unnest(array['{"notification_recipients": []}', '{"notification_recipients": ["x"]}', '{"notification_recipients": [null]}', '{"notification_recipients": "a@b.co"}', '{"notification_recipients": ["a@b.co", ""]}', '{"notification_recipients": null}']::jsonb[]) x;
select is(pg_temp.save(pg_temp.good() || jsonb_build_object(f, ' ')), format('ERR invalid_fields {"%s": "invalid"}', f), f || ' cannot be emptied') from unnest(array['contact_phone', 'contact_email', 'seller_legal_name', 'seller_rc_number', 'seller_address']) f;
select is((select count(*)::int from public.settings_history), 0, 'no refused change was recorded');
select is(pg_temp.save(pg_temp.good())::jsonb, '{"result": "done", "version": 2}', 'settings are saved');
select is((select row(lead_time_days, contact_phone, seller_legal_name, seller_rc_number, seller_address, notification_recipients)::text from public.settings), '(9,0802,"Test Ltd",RC1,"1 Road","{a@pgtap.test,b@pgtap.test}")', 'with recipients tidied');
select is(pg_temp.save(pg_temp.good() || '{"lead_time_days": 7}', 2)::jsonb ->> 'result', 'done', 'seven days is allowed');
select is((select string_agg(actor, ',') from public.settings_history where table_name = 'settings'), (select id || ',' || id from pg_temp.people where who = 'staff'), 'each change names the person');

delete from public.notification_jobs where true;
insert into public.admin_notifications (type, title, created_at) values ('new_application', 'One', now());
select is(pg_temp.as_person('nobody', format('select public.mark_notification_read(%s)', (select id from public.admin_notifications))), 'ERR not_allowed', 'only staff mark alerts');
select is(pg_temp.as_person('staff', format('select public.mark_notification_read(%s)', (select id from public.admin_notifications))), 'true', 'staff mark an alert');
select is(pg_temp.as_person('staff', format('select public.mark_notification_read(%s)', (select id from public.admin_notifications))), 'false', 'the second time does nothing');
select is((select read_by from public.admin_notifications), (select id from pg_temp.people where who = 'staff'), 'and it says who');

create function pg_temp.resend(id uuid, sure boolean default false, who text default 'staff') returns jsonb language sql as $$ select pg_temp.as_person(who, format('select public.resend_notification(%L, %L)', id, sure))::jsonb $$;
create function pg_temp.job(s text, age interval default '0', audience text default 'admin', recipient text default 'a@pgtap.test', t text default 'new_application') returns uuid language plpgsql as $$
declare j uuid;
begin
  insert into public.notification_jobs (distributor_id, audience, recipient, template, payload, status, created_at, claimed_at, last_error)
  values ((select d.id from public.distributors d where d.phone = '07050000001'), audience, recipient, t, '{"app": "admin", "subject": "s", "text": "t"}', s, private.clock_now() - age, private.clock_now() - age, case when s = 'skipped' then 'No longer true' end) returning id into j;
  return j;
end $$;
select is(pg_temp.as_person(who, format('select public.resend_notification(%L, true)', pg_temp.job('failed'))), 'ERR not_allowed', who || ' cannot resend') from unnest(array['nobody', 'removed', 'ended']) who;
select is(pg_temp.as_person('staff', 'select public.resend_notification(gen_random_uuid(), true)'), 'ERR not_found', 'an unknown email');
delete from public.notification_jobs where true;
select is(pg_temp.resend(pg_temp.job(s, age::interval), sure) ->> 'result', want, s || ' ' || age || ' ' || sure) from (values
  ('failed', '0', false, 'done'), ('skipped', '0', true, 'skipped'), ('pending', '4 minutes 59 seconds', true, 'in_progress'), ('pending', '5 minutes', false, 'done'),
  ('sending', '9 minutes 59 seconds', true, 'in_progress'), ('sending', '10 minutes', false, 'confirm'), ('sending', '10 minutes', true, 'done'),
  ('unknown', '0', false, 'confirm'), ('unknown', '0', true, 'done'), ('sent', '0', false, 'confirm'), ('sent', '0', true, 'done')) v(s, age, sure, want);
select is((select count(*)::int from public.notification_jobs where replaced_by is not null), 5, 'each resend is linked to the email it replaces');
select is((select status || last_error from public.notification_jobs where replaced_by is not null and last_error like 'It%'), 'failedIt was never picked up', 'a stale waiting email is marked failed first');
delete from public.notification_jobs where replaced_by is not null;
delete from public.notification_jobs where true;
create table pg_temp.one as select pg_temp.job('failed', '3 hours') as id;
select is(pg_temp.resend((select id from pg_temp.one)) ->> 'result', 'done', 'resent');
select is(pg_temp.resend((select id from pg_temp.one)) ->> 'result', 'replaced', 'twice gives one replacement');
select is((select count(*)::int from public.notification_jobs), 2, 'and only one new email');
select is((select original_at from public.notification_jobs where replaced_by is null), timestamptz '2030-01-01T10:00:00Z' - interval '3 hours', 'it keeps the time of the first');
select is((select payload::text || source_id is null from public.notification_jobs where replaced_by is null), true, 'and nothing is added');
create function pg_temp.sent_to(j uuid) returns text language plpgsql as $$
begin
  perform pg_temp.resend(j, true);
  return (select string_agg(n.recipient, ',' order by n.recipient) from public.notification_jobs n where n.replaced_by is null and n.original_at is not null and n.id not in (select x.id from pg_temp.seen x));
end $$;
create table pg_temp.seen (id uuid);
insert into pg_temp.seen select id from public.notification_jobs;
select is(pg_temp.sent_to(pg_temp.job('failed', '0', 'admin', 'b@pgtap.test')), 'b@pgtap.test', 'a current recipient keeps theirs');
insert into pg_temp.seen select id from public.notification_jobs;
select is(pg_temp.sent_to(pg_temp.job('failed', '0', 'admin', 'gone@pgtap.test')), 'a@pgtap.test', 'a past recipient is replaced by a current one');
insert into pg_temp.seen select id from public.notification_jobs;
select is(pg_temp.sent_to(pg_temp.job('failed', '0', 'admin', '')), 'a@pgtap.test,b@pgtap.test', 'one saved with no recipients goes to all of them now');
insert into pg_temp.seen select id from public.notification_jobs;
update public.distributors set email = 'corrected@pgtap.test' where email = 'm1@pgtap.test';
insert into public.notification_jobs (id, distributor_id, audience, recipient, template, payload, status, created_at) select '00000000-0000-4000-8000-0000000000e1', id, 'distributor', 'm1@pgtap.test', 'application_approved', '{}', 'failed', now() from public.distributors where email = 'corrected@pgtap.test';
select is(pg_temp.sent_to('00000000-0000-4000-8000-0000000000e1'), 'corrected@pgtap.test', 'a corrected address is used');
insert into pg_temp.seen select id from public.notification_jobs;
select is(pg_temp.sent_to(pg_temp.job('failed', '0', 'owner', 'old-owner@pgtap.test', 'owner_notice')), 'old-owner@pgtap.test', 'an owner alarm keeps its saved recipient');

delete from public.notification_jobs where replaced_by is not null;
delete from public.notification_jobs where true;
create or replace function private.clock_now() returns timestamptz language sql volatile set search_path = '' as $$ select now() $$;
select pg_temp.job(s, age::interval) from (values ('failed', '0'), ('unknown', '0'), ('pending', '4 minutes'), ('pending', '6 minutes'), ('sending', '9 minutes'), ('sending', '11 minutes'), ('sent', '1 day'), ('skipped', '1 day')) v(s, age);
select is(pg_temp.as_person('staff', 'select string_agg(status, '','' order by status) from public.admin_unsent_jobs'), 'failed,pending,sending,unknown', 'only emails that need somebody are listed');
select is(pg_temp.as_person('nobody', 'select public.send_test_notification()'), 'ERR not_allowed', 'only staff send a test');
select isnt(pg_temp.as_person('staff', 'select public.send_test_notification()'), null, 'a test email');
select is((select recipient || ' ' || audience || ' ' || (payload ->> 'app') from public.notification_jobs where template = 'test'), 'staff@pgtap.test admin admin', 'goes to the person who asked');
select isnt(pg_temp.claim('test', 'staff@pgtap.test'), 'nothing', 'and is always sent');

select * from finish();
rollback;
