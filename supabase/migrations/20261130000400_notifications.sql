create extension if not exists pg_net;

create table public.notification_jobs (
  id uuid primary key default gen_random_uuid(),
  distributor_id uuid references public.distributors,
  audience text not null check (audience in ('distributor', 'admin', 'owner')),
  recipient text not null,
  template text not null check (template in ('new_application', 'owner_notice')),
  payload jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'sending', 'sent', 'failed', 'unknown', 'skipped')),
  created_at timestamptz not null,
  claimed_at timestamptz,
  sent_at timestamptz,
  last_error text,
  replaced_by uuid references public.notification_jobs,
  check (template <> 'new_application' or distributor_id is not null)
);
create index on public.notification_jobs (distributor_id);
create index on public.notification_jobs (replaced_by);
alter table public.notification_jobs enable row level security;

create table public.admin_notifications (
  id bigint generated always as identity primary key,
  type text not null check (type in ('new_application')),
  distributor_id uuid references public.distributors,
  title text not null,
  created_at timestamptz not null,
  read_at timestamptz,
  read_by uuid
);
create index on public.admin_notifications (distributor_id);
alter table public.admin_notifications enable row level security;

create function private.queue_admin_emails(template text, distributor uuid, payload jsonb, now_at timestamptz) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  recipients text[];
begin
  select s.notification_recipients into recipients from public.settings s;
  if cardinality(recipients) = 0 then
    insert into public.notification_jobs (distributor_id, audience, recipient, template, payload, status, created_at, last_error)
    values (distributor, 'admin', '', template, payload, 'failed', now_at, 'No notification recipients are set');
  else
    insert into public.notification_jobs (distributor_id, audience, recipient, template, payload, created_at)
    select distributor, 'admin', r, template, payload, now_at from unnest(recipients) r;
  end if;
end
$$;

create function private.require_text(value text, field text, max_length int) returns text
language plpgsql immutable set search_path = ''
as $$
declare
  trimmed text := btrim(value, E' \t\r\n');
begin
  if trimmed is null or trimmed !~ '[[:alnum:]]' or length(trimmed) > max_length then
    raise exception 'invalid_fields' using errcode = 'P0001', detail = jsonb_build_object(field, 'invalid')::text;
  end if;
  return trimmed;
end
$$;

create function private.owner_notice(action text, detail text, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  address text;
  checked_reason text := private.require_text(reason, 'reason', 500);
  now_at timestamptz;
begin
  select c.email into address from private.owner_contact c for share;
  if address is null then
    raise exception 'owner_contact_missing' using errcode = 'P0001';
  end if;
  now_at := private.clock_now();
  insert into private.owner_history (action, detail, reason, at) values (action, detail, checked_reason, now_at);
  insert into public.notification_jobs (audience, recipient, template, payload, created_at)
  values ('owner', address, 'owner_notice', jsonb_build_object(
    'app', 'admin',
    'subject', 'Charis platform: ' || action,
    'text', concat_ws(E'\n', action, detail, 'By: ' || coalesce(auth.uid()::text, 'lead developer (' || session_user || ')'),
      'Reason: ' || checked_reason, 'At: ' || to_char(now_at at time zone 'Africa/Lagos', 'YYYY-MM-DD HH24:MI') || ' Nigerian time')), now_at);
end
$$;

create function private.set_owner_contact(new_email text, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  address text := lower(private.require_text(new_email, 'email', 254));
  previous text;
begin
  if address !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'invalid_fields' using errcode = 'P0001', detail = '{"email": "invalid"}';
  end if;
  perform private.require_text(reason, 'reason', 500);
  lock table private.owner_contact in share row exclusive mode;
  select c.email into previous from private.owner_contact c;
  if previous = address then
    return;
  end if;
  if previous is not null then
    perform private.owner_notice('Owner contact changed', 'New address: ' || address, reason);
  end if;
  insert into private.owner_contact (email) values (address)
  on conflict (id) do update set email = excluded.email;
  perform private.owner_notice('Owner contact changed', 'Previous address: ' || coalesce(previous, 'none'), reason);
end
$$;

create function public.claim_notification_job(job_id uuid) returns jsonb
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
  still_true := case j.template
    when 'new_application' then exists (
      select 1 from public.distributors d where d.id = j.distributor_id and d.approval_status = 'pending')
    when 'owner_notice' then true
    else false
  end;
  update public.notification_jobs set
    status = case when still_true then 'sending' else 'skipped' end,
    claimed_at = private.clock_now(),
    last_error = case when not still_true then 'No longer true' end
  where id = j.id;
  return case when still_true then jsonb_build_object('id', j.id, 'recipient', j.recipient, 'payload', j.payload) end;
end
$$;

create function public.finish_notification_job(job_id uuid, outcome text, error text) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if outcome is null or outcome not in ('sent', 'failed', 'unknown') then
    raise exception 'invalid_outcome' using errcode = 'P0001';
  end if;
  update public.notification_jobs set
    status = outcome,
    sent_at = case when outcome = 'sent' then private.clock_now() end,
    last_error = case when outcome <> 'sent' then left(coalesce(nullif(error, ''), 'No reason given'), 500) end
  where id = job_id and status = 'sending';
  return found;
end
$$;
grant execute on function public.claim_notification_job(uuid), public.finish_notification_job(uuid, text, text) to service_role;

create function private.send_job() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  address text;
  secret text;
begin
  select s.decrypted_secret into address from vault.decrypted_secrets s where s.name = 'send_notifications_url';
  select s.decrypted_secret into secret from vault.decrypted_secrets s where s.name = 'webhook_secret';
  if address is not null and secret is not null then
    perform net.http_post(
      url := address,
      body := jsonb_build_object('id', new.id),
      headers := jsonb_build_object('content-type', 'application/json', 'x-webhook-secret', secret),
      timeout_milliseconds := 30000);
  end if;
  return null;
exception when others then
  return null;
end
$$;
create trigger send_job after insert on public.notification_jobs
for each row when (new.status = 'pending') execute function private.send_job();

create or replace function public.register_distributor(profile jsonb, terms_version text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  u auth.users;
  d public.distributors;
  checked record;
  now_at timestamptz;
begin
  select * into u from auth.users where id = auth.uid() for update;
  if u.id is null or not public.session_is_live() or u.email_confirmed_at is null or u.email is null then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  select * into d from public.distributors where user_id = u.id;
  if d.approval_status = 'closed' then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if d.id is null then
    select * into checked from private.read_profile(profile);
    if not exists (
      select 1 from public.terms_versions t
      where t.version = register_distributor.terms_version and t.retired_at is null
    ) then
      checked.errors := checked.errors || '{"terms_version": "invalid"}';
    end if;
    perform private.refuse_fields(checked.errors);
    now_at := private.clock_now();
    insert into public.distributors (user_id, contact_name, business_name, email, phone, location_id, delivery_address, terms_accepted_at, terms_version, created_at, updated_at)
    values (u.id, checked.profile ->> 'contact_name', checked.profile ->> 'business_name', u.email, checked.profile ->> 'phone',
      (checked.profile ->> 'location_id')::bigint, checked.profile ->> 'delivery_address', now_at, register_distributor.terms_version, now_at, now_at)
    returning * into d;
    insert into public.distributor_events (distributor_id, type, actor_id, at, data)
    values (d.id, 'registered', u.id, now_at, checked.profile || jsonb_build_object('terms_version', d.terms_version));
    insert into public.admin_notifications (type, distributor_id, title, created_at)
    values ('new_application', d.id, 'New application: ' || d.business_name, now_at);
    perform private.queue_admin_emails('new_application', d.id, jsonb_build_object(
      'app', 'admin',
      'path', '/applications',
      'subject', 'New distributor application ' || d.dealer_ref,
      'text', d.business_name || ' has applied to become a distributor.'), now_at);
  end if;
  return jsonb_build_object('dealer_ref', d.dealer_ref, 'status', d.approval_status);
end
$$;

create or replace function public.my_account_status() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  u auth.users;
  d public.distributors;
begin
  if not public.session_is_live() then
    return jsonb_build_object('status', 'signed_out');
  end if;
  select * into u from auth.users where id = auth.uid();
  select * into d from public.distributors where user_id = u.id;
  return case
    when d.id is null then jsonb_build_object('status', 'no_profile', 'email', u.email,
      'verified', u.email_confirmed_at is not null, 'has_password', coalesce(u.encrypted_password, '') <> '')
    when d.approval_status = 'closed' then jsonb_build_object('status', 'signed_out')
    when d.approval_status = 'declined' then (select jsonb_build_object('status', 'declined', 'reason', d.status_message,
      'contact_phone', s.contact_phone, 'contact_email', s.contact_email) from public.settings s)
    else jsonb_build_object('status', d.approval_status)
  end;
end
$$;
