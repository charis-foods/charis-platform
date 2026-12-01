create table public.distributor_reviews (
  id bigint generated always as identity primary key,
  distributor_id uuid not null references public.distributors,
  outcome text not null check (outcome in ('approved', 'declined', 'closed', 'reopened')),
  customer_message text,
  internal_note text,
  by uuid not null,
  at timestamptz not null
);
create index on public.distributor_reviews (distributor_id);
alter table public.distributor_reviews enable row level security;
create policy admin_read on public.distributor_reviews for select to authenticated using ((select public.is_admin()));
grant select on public.distributor_reviews to authenticated;

alter table public.distributor_events drop constraint distributor_events_type_check;
alter table public.distributor_events add constraint distributor_events_type_check
  check (type in ('registered', 'profile_changed', 'email_changed', 'approved', 'declined', 'closed', 'reopened'));

alter table public.settings
  add column seller_legal_name text,
  add column seller_rc_number text,
  add column seller_address text;

alter table public.notification_jobs
  add column source_id text,
  add column original_at timestamptz;
alter table public.notification_jobs drop constraint notification_jobs_template_check;
alter table public.notification_jobs add constraint notification_jobs_template_check check (template in (
  'new_application', 'owner_notice', 'application_approved', 'application_declined', 'account_closed', 'account_reopened', 'test'));

create function private.require_admin() returns public.admins
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins;
begin
  select * into a from public.admins where user_id = auth.uid() for share;
  if a.user_id is null or not public.is_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  return a;
end
$$;

create function private.optional_text(value text, field text, max_length int) returns text
language plpgsql volatile set search_path = ''
as $$
begin
  if coalesce(btrim(value, E' \t\r\n'), '') = '' then
    return null;
  end if;
  return private.require_text(value, field, max_length);
end
$$;

create function private.clear_login(target uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  delete from auth.sessions where user_id = target;
  delete from auth.mfa_factors where user_id = target;
  delete from auth.identities where user_id = target and provider <> 'email';
  delete from auth.flow_state where user_id = target;
  delete from auth.one_time_tokens where user_id = target;
  update auth.users set
    encrypted_password = null,
    confirmation_token = '',
    recovery_token = '',
    email_change = '',
    email_change_token_new = '',
    email_change_token_current = '',
    email_change_confirm_status = 0,
    reauthentication_token = ''
  where id = target;
end
$$;

create function private.queue_distributor_email(template text, distributor public.distributors, payload jsonb, source text, now_at timestamptz) returns void
language sql security definer set search_path = ''
as $$
  insert into public.notification_jobs (distributor_id, audience, recipient, template, payload, source_id, created_at)
  values (distributor.id, 'distributor', distributor.email, template, payload, source, now_at)
$$;

create function private.decide_distributor(target uuid, expected_version int, allowed text[], new_status text, outcome text, message text, note text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  d public.distributors;
  review public.distributor_reviews;
  checked_message text;
  checked_note text := private.optional_text(note, 'internal_note', 2000);
  now_at timestamptz;
begin
  perform 1 from auth.users u join public.distributors x on x.user_id = u.id where x.id = target for update of u;
  select * into d from public.distributors where id = target for update;
  if d.id is null then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  if d.version is distinct from expected_version or d.approval_status <> all (allowed) then
    return jsonb_build_object('result', 'stale', 'status', d.approval_status, 'version', d.version) || coalesce((
      select jsonb_build_object('by', x.display_name, 'at', r.at)
      from public.distributor_reviews r left join public.admins x on x.user_id = r.by
      where r.distributor_id = d.id order by r.id desc limit 1), '{}');
  end if;
  checked_message := case when outcome in ('declined', 'closed')
    then private.require_text(message, 'customer_message', 1000)
    else private.optional_text(message, 'customer_message', 1000) end;
  now_at := private.clock_now();
  update public.distributors set
    approval_status = new_status, status_message = checked_message, version = version + 1, updated_at = now_at
  where id = d.id returning * into d;
  insert into public.distributor_reviews (distributor_id, outcome, customer_message, internal_note, by, at)
  values (d.id, decide_distributor.outcome, checked_message, checked_note, a.user_id, now_at) returning * into review;
  insert into public.distributor_events (distributor_id, type, actor_id, at, data)
  values (d.id, decide_distributor.outcome, a.user_id, now_at, jsonb_build_object('message', checked_message));
  if d.user_id is not null then
    if outcome = 'closed' then
      perform private.clear_login(d.user_id);
      update auth.users set banned_until = now_at + interval '100 years' where id = d.user_id;
    elsif outcome = 'reopened' then
      perform private.clear_login(d.user_id);
      update auth.users set banned_until = null where id = d.user_id;
    end if;
  end if;
  perform private.queue_distributor_email(
    case outcome when 'approved' then 'application_approved' when 'declined' then 'application_declined' when 'closed' then 'account_closed' else 'account_reopened' end,
    d, jsonb_strip_nulls(jsonb_build_object(
      'app', 'portal',
      'path', case when outcome = 'closed' then null when outcome = 'reopened' then '/reset-password' else '/' end,
      'subject', case outcome when 'approved' then 'Your Charis distributor account is approved' when 'declined' then 'Your Charis distributor application'
        when 'closed' then 'Your Charis distributor account is closed' else 'Your Charis distributor account is open again' end,
      'text', concat_ws(E'\n\n',
        'Dear ' || d.contact_name || ',',
        case outcome when 'approved' then 'Charis has approved your distributor account. You can now see prices and place orders.'
          when 'declined' then 'Charis could not approve your distributor application.'
          when 'closed' then 'Your Charis distributor account is closed. You can no longer sign in.'
          else 'Your Charis distributor account is open again. Use "Forgot password" to set a new password before you sign in.' end,
        'From Charis: ' || checked_message))), review.id::text, now_at);
  return jsonb_build_object('result', 'done', 'status', d.approval_status, 'version', d.version);
end
$$;

create function public.approve_distributor(id uuid, expected_version int, customer_message text, internal_note text) returns jsonb
language sql volatile security definer set search_path = ''
as $$ select private.decide_distributor(id, expected_version, '{pending,declined}', 'approved', 'approved', customer_message, internal_note) $$;

create function public.decline_distributor(id uuid, expected_version int, customer_message text, internal_note text) returns jsonb
language sql volatile security definer set search_path = ''
as $$ select private.decide_distributor(id, expected_version, '{pending}', 'declined', 'declined', customer_message, internal_note) $$;

create function public.close_distributor(id uuid, expected_version int, customer_message text, internal_note text) returns jsonb
language sql volatile security definer set search_path = ''
as $$ select private.decide_distributor(id, expected_version, '{approved}', 'closed', 'closed', customer_message, internal_note) $$;

create function public.reopen_distributor(id uuid, expected_version int, customer_message text, internal_note text) returns jsonb
language sql volatile security definer set search_path = ''
as $$ select private.decide_distributor(id, expected_version, '{closed}', 'approved', 'reopened', customer_message, internal_note) $$;

create view public.admin_distributor_matches with (security_invoker = true) as
  select d.id as distributor_id, o.id as other_id, o.dealer_ref, o.business_name, o.approval_status, o.updated_at,
    o.phone = d.phone as same_phone,
    lower(o.business_name) = lower(d.business_name) as same_name,
    o.location_id = d.location_id and lower(o.delivery_address) = lower(d.delivery_address) as same_address
  from public.distributors d
  join public.distributors o on o.id <> d.id
    and (o.phone = d.phone or lower(o.business_name) = lower(d.business_name)
      or (o.location_id = d.location_id and lower(o.delivery_address) = lower(d.delivery_address)))
  where (select public.is_admin());
grant select on public.admin_distributor_matches to authenticated;

create function public.update_settings(fields jsonb, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  s public.settings;
  recipients text[];
  r text;
  days int;
begin
  select * into s from public.settings where id = 1 for update;
  if s.version is distinct from expected_version then
    return jsonb_build_object('result', 'stale', 'version', s.version);
  end if;
  if jsonb_typeof(fields -> 'lead_time_days') is distinct from 'number' or (fields ->> 'lead_time_days') !~ '^[0-9]{1,3}$' then
    raise exception 'invalid_fields' using errcode = 'P0001', detail = '{"lead_time_days": "invalid"}';
  end if;
  days := (fields ->> 'lead_time_days')::int;
  if days < 7 then
    raise exception 'invalid_fields' using errcode = 'P0001', detail = '{"lead_time_days": "invalid"}';
  end if;
  if jsonb_typeof(fields -> 'notification_recipients') is distinct from 'array' then
    raise exception 'invalid_fields' using errcode = 'P0001', detail = '{"notification_recipients": "invalid"}';
  end if;
  select array_agg(distinct lower(btrim(x))) into recipients from jsonb_array_elements_text(fields -> 'notification_recipients') x;
  if recipients is null or cardinality(recipients) > 20 then
    raise exception 'invalid_fields' using errcode = 'P0001', detail = '{"notification_recipients": "invalid"}';
  end if;
  foreach r in array recipients loop
    if r is null or r !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' or length(r) > 254 then
      raise exception 'invalid_fields' using errcode = 'P0001', detail = '{"notification_recipients": "invalid"}';
    end if;
  end loop;
  update public.settings set
    lead_time_days = days,
    notification_recipients = recipients,
    contact_phone = private.require_text(fields ->> 'contact_phone', 'contact_phone', 60),
    contact_email = private.require_text(fields ->> 'contact_email', 'contact_email', 254),
    seller_legal_name = private.require_text(fields ->> 'seller_legal_name', 'seller_legal_name', 200),
    seller_rc_number = private.require_text(fields ->> 'seller_rc_number', 'seller_rc_number', 60),
    seller_address = private.require_text(fields ->> 'seller_address', 'seller_address', 300),
    version = version + 1
  where id = 1 returning * into s;
  return jsonb_build_object('result', 'done', 'version', s.version);
end
$$;

create function public.mark_notification_read(id bigint) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
begin
  update public.admin_notifications n set read_at = private.clock_now(), read_by = a.user_id
  where n.id = mark_notification_read.id and n.read_at is null;
  return found;
end
$$;

create function public.send_test_notification() returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  job uuid;
  now_at timestamptz := private.clock_now();
begin
  insert into public.notification_jobs (audience, recipient, template, payload, created_at)
  values ('admin', a.email, 'test', jsonb_build_object('app', 'admin', 'path', '/notifications', 'subject', 'Charis platform: test email',
    'text', 'This is a test email from the Charis platform, sent by ' || a.display_name || '.'), now_at)
  returning id into job;
  return job;
end
$$;

create function private.job_is_stuck(j public.notification_jobs, now_at timestamptz) returns boolean
language sql immutable set search_path = ''
as $$
  select (j.status = 'pending' and j.created_at <= now_at - interval '5 minutes')
    or (j.status = 'sending' and j.claimed_at <= now_at - interval '10 minutes')
$$;

create function public.resend_notification(job_id uuid, confirm_possible_duplicate boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  j public.notification_jobs;
  now_at timestamptz;
  to_send text[];
  recipients text[];
  new_id uuid;
  first_id uuid;
  r text;
begin
  select * into j from public.notification_jobs where id = job_id for update;
  if j.id is null then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  if j.replaced_by is not null then
    return jsonb_build_object('result', 'replaced');
  end if;
  if j.status = 'skipped' then
    return jsonb_build_object('result', 'skipped', 'reason', j.last_error);
  end if;
  now_at := private.clock_now();
  if j.status in ('pending', 'sending') and not private.job_is_stuck(j, now_at) then
    return jsonb_build_object('result', 'in_progress');
  end if;
  if j.status in ('unknown', 'sending', 'sent') and confirm_possible_duplicate is not true then
    return jsonb_build_object('result', 'confirm');
  end if;
  if j.audience = 'owner' or j.template = 'test' then
    to_send := array[j.recipient];
  elsif j.audience = 'distributor' then
    to_send := array[(select d.email from public.distributors d where d.id = j.distributor_id)];
  else
    select s.notification_recipients into recipients from public.settings s;
    to_send := case when j.recipient = any (recipients) then array[j.recipient] when j.recipient = '' then recipients else recipients[1:1] end;
  end if;
  if coalesce(cardinality(to_send), 0) = 0 then
    return jsonb_build_object('result', 'no_recipient');
  end if;
  if j.status = 'pending' then
    update public.notification_jobs set status = 'failed', last_error = 'It was never picked up' where id = j.id;
  end if;
  foreach r in array to_send loop
    insert into public.notification_jobs (distributor_id, audience, recipient, template, payload, source_id, original_at, created_at)
    values (j.distributor_id, j.audience, r, j.template, j.payload, j.source_id, coalesce(j.original_at, j.created_at), now_at)
    returning id into new_id;
    first_id := coalesce(first_id, new_id);
  end loop;
  update public.notification_jobs set replaced_by = first_id where id = j.id;
  return jsonb_build_object('result', 'done', 'id', first_id);
end
$$;

create view public.admin_unsent_jobs with (security_invoker = true) as
  select j.* from public.notification_jobs j
  where (select public.is_admin()) and j.replaced_by is null
    and (j.status in ('failed', 'unknown')
      or (j.status = 'pending' and j.created_at <= now() - interval '5 minutes')
      or (j.status = 'sending' and j.claimed_at <= now() - interval '10 minutes'));
grant select on public.admin_unsent_jobs to authenticated;

create function private.job_still_true(j public.notification_jobs) returns boolean
language sql stable security definer set search_path = ''
as $$
  select case
    when j.template = 'new_application' then exists (
      select 1 from public.distributors d where d.id = j.distributor_id and d.approval_status = 'pending')
    when j.template in ('owner_notice', 'test') then true
    when j.template in ('application_approved', 'application_declined', 'account_closed', 'account_reopened') then
      j.source_id = (select max(r.id)::text from public.distributor_reviews r where r.distributor_id = j.distributor_id)
    else false
  end
$$;

create or replace function public.claim_notification_job(job_id uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  j public.notification_jobs;
  still_true boolean;
begin
  select * into j from public.notification_jobs where id = job_id for update;
  if j.id is null or j.status <> 'pending' then
    return null;
  end if;
  still_true := coalesce(private.job_still_true(j), false);
  update public.notification_jobs set
    status = case when still_true then 'sending' else 'skipped' end,
    claimed_at = private.clock_now(),
    last_error = case when not still_true then 'No longer true' end
  where id = j.id;
  return case when still_true then jsonb_build_object('id', j.id, 'recipient', j.recipient, 'payload', j.payload) end;
end
$$;

grant execute on function
  public.approve_distributor(uuid, int, text, text),
  public.decline_distributor(uuid, int, text, text),
  public.close_distributor(uuid, int, text, text),
  public.reopen_distributor(uuid, int, text, text),
  public.update_settings(jsonb, int),
  public.mark_notification_read(bigint),
  public.send_test_notification(),
  public.resend_notification(uuid, boolean)
to authenticated;
