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
delete from public.notification_jobs where true;
delete from public.admin_notifications where true;
update public.settings set notification_recipients = '{one@pgtap.test,two@pgtap.test}' where id = 1;

create table pg_temp.people (n int primary key, id uuid default gen_random_uuid(), session uuid default gen_random_uuid());
insert into pg_temp.people (n) select generate_series(1, 4);
insert into auth.users (id, email, email_confirmed_at) select id, n || '@pgtap.test', now() from pg_temp.people;
insert into auth.sessions (id, user_id) select session, id from pg_temp.people;
create function pg_temp.register(p int, name text default 'Foods') returns text language sql as $$
  select pg_temp.run_as('authenticated', (select json_build_object('role', 'authenticated', 'sub', id, 'session_id', session, 'aal', 'aal2') from pg_temp.people where n = p),
    format('select public.register_distributor(%L, ''2026-11-30-draft'') ->> ''status''', jsonb_build_object('contact_name', 'A', 'business_name', name, 'phone', '08031234567', 'location_id', (select min(id) from public.locations), 'delivery_address', 'C')))
$$;
create function pg_temp.queued() returns bigint language sql as $$ select count(*) from net.http_request_queue q where exists (select 1 from public.notification_jobs j where j.id::text = convert_from(q.body, 'UTF8')::jsonb ->> 'id') $$;
create function pg_temp.job(p int) returns public.notification_jobs language sql as $$
  select j from public.notification_jobs j join public.distributors d on d.id = j.distributor_id where d.user_id = (select id from pg_temp.people where n = p) order by j.recipient limit 1
$$;

select is(pg_temp.register(1), 'pending', 'registering works');
select is((select jsonb_agg(jsonb_build_object('to', recipient, 'audience', audience, 'template', template, 'status', status, 'at', created_at, 'error', last_error, 'own', distributor_id = d.id, 'payload', payload) order by recipient)
    from public.notification_jobs j cross join (select id, dealer_ref from public.distributors where email = '1@pgtap.test') d),
  (select jsonb_agg(jsonb_build_object('to', r, 'audience', 'admin', 'template', 'new_application', 'status', 'pending', 'at', '2027-03-04T05:06:07+00:00', 'error', null, 'own', true, 'payload',
    jsonb_build_object('app', 'admin', 'path', '/applications', 'subject', 'New distributor application ' || d.dealer_ref, 'text', 'Foods has applied to become a distributor.')))
    from unnest(array['one@pgtap.test', 'two@pgtap.test']) r cross join (select dealer_ref from public.distributors where email = '1@pgtap.test') d), 'each recipient has an email saved with it');
select is((select jsonb_agg(to_jsonb(n) - 'id' - 'distributor_id') from public.admin_notifications n),
  '[{"type": "new_application", "title": "New application: Foods", "created_at": "2027-03-04T05:06:07+00:00", "read_at": null, "read_by": null, "order_id": null}]'::jsonb, 'and staff have one alert');
select is(pg_temp.queued(), 2::bigint, 'each email calls the function once');
select is((select string_agg(distinct q.url || ' ' || (q.headers ->> 'x-webhook-secret') || ' ' || q.timeout_milliseconds || ' ' || (select string_agg(k, ',') from jsonb_object_keys(convert_from(q.body, 'UTF8')::jsonb) k), ';')
    from net.http_request_queue q where exists (select 1 from public.notification_jobs j where j.id::text = convert_from(q.body, 'UTF8')::jsonb ->> 'id')),
  (select decrypted_secret from vault.decrypted_secrets where name = 'send_notifications_url') || ' ' || (select decrypted_secret from vault.decrypted_secrets where name = 'webhook_secret') || ' 30000 id', 'with the saved address, the secret and nothing but the id');
select pg_temp.register(1);
select is((select count(*)::int from public.notification_jobs), 2, 'registering again sends nothing more');
select is((select count(*)::int from public.admin_notifications), 1, 'and alerts nobody again');

update public.settings set notification_recipients = '{}' where id = 1;
select is(pg_temp.register(2, E'Line\nBreak'), 'pending', 'registering works with no recipients');
select is((pg_temp.job(2)).status || '|' || (pg_temp.job(2)).last_error || '|' || (pg_temp.job(2)).recipient, 'failed|No notification recipients are set|', 'the email is saved as failed, with the reason');
select is(pg_temp.queued(), 2::bigint, 'and calls nothing');
select is((select count(*)::int from public.admin_notifications where title like '%Line%'), 1, 'staff still have the alert');
select ok((pg_temp.job(2)).payload ->> 'subject' !~ '[\r\n]', 'a business name cannot add lines to a subject');

update public.settings set notification_recipients = '{one@pgtap.test}' where id = 1;
select vault.update_secret((select id from vault.secrets where name = 'webhook_secret'), null, 'renamed_secret');
select is(pg_temp.register(3), 'pending', 'registering works with no secret saved');
select is((pg_temp.job(3)).status, 'pending', 'and the email waits');
select is(pg_temp.queued(), 2::bigint, 'and nothing is called');
select vault.update_secret((select id from vault.secrets where name = 'renamed_secret'), null, 'webhook_secret');
select vault.update_secret((select id from vault.secrets where name = 'send_notifications_url'), null, 'renamed_url');
select is(pg_temp.register(4), 'pending', 'registering works with no address saved');
select is((pg_temp.job(4)).status, 'pending', 'and the email waits');
select is(pg_temp.queued(), 2::bigint, 'and nothing is called');
select vault.update_secret((select id from vault.secrets where name = 'renamed_url'), null, 'send_notifications_url');

create function pg_temp.claim(id uuid) returns text language sql as $$ select pg_temp.run_as('service_role', null, format('select public.claim_notification_job(%L)', id)) $$;
create function pg_temp.finish(id uuid, outcome text, error text) returns text language sql as $$ select pg_temp.run_as('service_role', null, format('select public.finish_notification_job(%L, %L, %L)', id, outcome, error)) $$;
create function pg_temp.state(p uuid) returns text language sql as $$ select concat_ws('|', status, coalesce(claimed_at::text, '-'), coalesce(sent_at::text, '-'), coalesce(last_error, '-')) from public.notification_jobs where id = p $$;
select pg_temp.set_clock('2027-03-04 06:00:00+00');

create temp table j as select (pg_temp.job(1)).id one, (pg_temp.job(3)).id three, (pg_temp.job(4)).id four, (pg_temp.job(2)).id two;
select is(pg_temp.finish((select one from j), 'sent', null), 'false', 'an email cannot be finished before it is claimed');
select is(pg_temp.claim((select one from j))::jsonb, (select jsonb_build_object('id', id, 'recipient', recipient, 'payload', payload) from public.notification_jobs where id = (select one from j)), 'claiming returns what to send');
select is(pg_temp.state((select one from j)), 'sending|2027-03-04 06:00:00+00|-|-', 'it is now being sent');
select is(pg_temp.claim((select one from j)), null, 'it is claimed only once');
select is(pg_temp.finish((select one from j), o, null), 'ERR invalid_outcome', 'outcome refused: ' || coalesce(o, 'null')) from unnest(array['pending', 'skipped', 'sending', '', null]) o;
select pg_temp.set_clock('2027-03-04 06:00:05+00');
select is(pg_temp.finish((select one from j), 'sent', 'ignored'), 'true', 'it can be finished');
select is(pg_temp.state((select one from j)), 'sent|2027-03-04 06:00:00+00|2027-03-04 06:00:05+00|-', 'as sent, with the time');
select is(pg_temp.finish((select one from j), 'failed', 'late'), 'false', 'and only once');
select is(pg_temp.claim((select one from j)), null, 'a sent email is never claimed again');
select is(pg_temp.claim((select two from j)), null, 'a failed email is not claimed');
select is(pg_temp.claim(gen_random_uuid()), null, 'an unknown email is not claimed');
select is(pg_temp.claim(null), null, 'nor is nothing');

select pg_temp.claim((select three from j));
select pg_temp.finish((select three from j), 'unknown', repeat('x', 600));
select is(pg_temp.state((select three from j)), 'unknown|2027-03-04 06:00:05+00|-|' || repeat('x', 500), 'unknown keeps its reason, cut to 500, and no sent time');
select pg_temp.claim((select four from j));
select pg_temp.finish((select four from j), 'failed', '');
select is(pg_temp.state((select four from j)), 'failed|2027-03-04 06:00:05+00|-|No reason given', 'a failure always has a reason');

create function pg_temp.new_job(t text, d uuid) returns uuid language sql as $$ insert into public.notification_jobs (distributor_id, audience, recipient, template, payload, created_at) values (d, 'admin', 'x@pgtap.test', t, '{}', now()) returning id $$;
create temp table k as select s, null::text claimed, pg_temp.new_job('new_application', d.id) id, d.id distributor from public.distributors d cross join unnest(array['approved', 'declined', 'closed', 'pending']) s where d.email = '1@pgtap.test';
do $$ declare r record; begin for r in select * from k loop
  update public.distributors set approval_status = r.s where id = r.distributor;
  update k set claimed = pg_temp.claim(r.id) where id = r.id;
end loop; end $$;
select is((select string_agg(s, ',') from k where claimed is not null), 'pending', 'only an email that is still true is handed over');
select is(pg_temp.state(id), case s when 'pending' then 'sending|2027-03-04 06:00:05+00|-|-' else 'skipped|2027-03-04 06:00:05+00|-|No longer true' end, 'a new application email when the account is ' || s) from k;
select is(pg_temp.finish((select id from k where s = 'approved'), 'sent', null), 'false', 'a skipped email stays skipped');
select throws_ok($$select pg_temp.new_job('new_application', null)$$, '23514', null, 'an application email names its distributor');
select throws_ok($$select pg_temp.new_job('other', null)$$, '23514', null, 'an unknown email kind is refused');
select is(pg_temp.run_as(r, null, q), 'ERR permission denied for function ' || f, r || ' cannot ' || f) from unnest(array['anon', 'authenticated']) r
cross join (values ('select public.claim_notification_job(null)', 'claim_notification_job'), ('select public.finish_notification_job(null, ''sent'', null)', 'finish_notification_job')) v(q, f);
select is(pg_temp.run_as('service_role', null, format('select count(*) from public.%I', t)), 'ERR permission denied for table ' || t, 'the server key cannot read ' || t) from unnest(array['notification_jobs', 'admin_notifications', 'settings', 'settings_history', 'distributors']) t;
create temp table o as select pg_temp.new_job('owner_notice', null) id;
select isnt(pg_temp.claim((select id from o)), null, 'an owner notice is always sent');

create function pg_temp.recheck(id uuid) returns text language sql as $$ select pg_temp.run_as('service_role', null, format('select public.recheck_notification_job(%L)', id)) $$;
select is(pg_temp.recheck((select id from o)), 'true', 'an owner notice being sent can be tried again');
select is(pg_temp.recheck((select id from k where s = 'pending')), 'true', 'a new application email being sent can be tried again while the application is pending');
update public.distributors set approval_status = 'approved' where id = (select distributor from k where s = 'pending');
select is(pg_temp.recheck((select id from k where s = 'pending')), 'false', 'but not once the application was decided');
select is(pg_temp.recheck((select one from j)), 'false', 'a sent email is not tried again');
select is(pg_temp.recheck((select three from j)), 'false', 'an unknown email is not tried again by the function');
select is(pg_temp.recheck(pg_temp.new_job('owner_notice', null)), 'false', 'a pending email is not tried again before it is claimed');
select is(pg_temp.recheck(gen_random_uuid()), 'false', 'an unknown id is not tried again');
select is(pg_temp.recheck(null), 'false', 'nor is nothing');
select is(pg_temp.run_as(r, null, 'select public.recheck_notification_job(null)'), 'ERR permission denied for function recheck_notification_job', r || ' cannot recheck_notification_job') from unnest(array['anon', 'authenticated']) r;

select * from finish();
rollback;
