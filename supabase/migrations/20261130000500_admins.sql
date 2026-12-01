create table public.admins (
  user_id uuid primary key references auth.users,
  display_name text not null check (display_name ~ '[[:alnum:]]' and length(display_name) <= 120),
  email text not null unique,
  role text not null default 'admin' check (role = 'admin'),
  status text not null check (status in ('enrolling', 'active', 'removed'))
);
alter table public.admins enable row level security;

create function private.refuse_distributor_login() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform 1 from auth.users where id = new.user_id for update;
  if exists (select 1 from public.distributors d where d.user_id = new.user_id) then
    raise exception 'already_a_distributor' using errcode = 'P0001';
  end if;
  return new;
end
$$;
create trigger refuse_distributor_login before insert or update of user_id on public.admins
for each row execute function private.refuse_distributor_login();

create or replace function private.record_history() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  old_value jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  new_value jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
begin
  if old_value is distinct from new_value then
    insert into public.settings_history (table_name, row_id, actor, at, old_value, new_value)
    values (tg_table_name, coalesce(new_value, old_value) ->> coalesce(tg_argv[0], 'id'), coalesce(auth.uid()::text, 'lead developer'), private.clock_now(), old_value, new_value);
  end if;
  return null;
end
$$;
create trigger record_history after insert or update or delete on public.admins
for each row execute function private.record_history('user_id');

create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.session_is_live()
    and exists (select 1 from public.admins a where a.user_id = auth.uid() and a.status = 'active')
$$;

create function public.my_admin_status() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('status', case when public.is_admin() then 'active' else 'not_staff' end)
$$;

create policy admin_read on public.admins for select to authenticated using ((select public.is_admin()));
create policy admin_read on public.distributors for select to authenticated using ((select public.is_admin()));
create policy admin_read on public.distributor_events for select to authenticated using ((select public.is_admin()));
create policy admin_read on public.terms_versions for select to authenticated using ((select public.is_admin()));
create policy admin_read on public.settings for select to authenticated using ((select public.is_admin()));
create policy admin_read on public.settings_history for select to authenticated using ((select public.is_admin()));
create policy admin_read on public.notification_jobs for select to authenticated using ((select public.is_admin()));
create policy admin_read on public.admin_notifications for select to authenticated using ((select public.is_admin()));

grant select on
  public.admins,
  public.distributors,
  public.distributor_events,
  public.terms_versions,
  public.settings,
  public.settings_history,
  public.notification_jobs,
  public.admin_notifications
to authenticated;
grant execute on function public.is_admin(), public.my_admin_status() to authenticated;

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
  if exists (select 1 from public.admins a where a.user_id = u.id) then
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
    when exists (select 1 from public.admins a where a.user_id = u.id) then jsonb_build_object('status', 'staff')
    when d.id is null then jsonb_build_object('status', 'no_profile', 'email', u.email,
      'verified', u.email_confirmed_at is not null, 'has_password', coalesce(u.encrypted_password, '') <> '')
    when d.approval_status = 'closed' then jsonb_build_object('status', 'signed_out')
    when d.approval_status = 'declined' then (select jsonb_build_object('status', 'declined', 'reason', d.status_message,
      'contact_phone', s.contact_phone, 'contact_email', s.contact_email) from public.settings s)
    else jsonb_build_object('status', d.approval_status)
  end;
end
$$;
