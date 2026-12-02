alter table public.admins
  add column enrolment_opened_at timestamptz,
  add column activated_at timestamptz,
  add column removed_by uuid references auth.users,
  add column removed_at timestamptz;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.session_is_live()
    and coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    and exists (select 1 from public.admins a where a.user_id = auth.uid() and a.status = 'active')
$$;

create or replace function public.my_admin_status() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'status', case when public.session_is_live() and a.status in ('enrolling', 'active') then a.status else 'not_staff' end,
    'has_factor', coalesce(public.session_is_live() and a.status in ('enrolling', 'active')
      and exists (select 1 from auth.mfa_factors f where f.user_id = a.user_id and f.status = 'verified'), false))
  from (select auth.uid() as id) me left join public.admins a on a.user_id = me.id
$$;

create function private.open_admin_enrolment(target_email text, name text, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  u auth.users;
  clean_name text := private.require_text(name, 'name', 120);
  now_at timestamptz;
begin
  perform private.require_text(reason, 'reason', 500);
  select * into u from auth.users where lower(email) = lower(btrim(target_email)) for update;
  if u.id is null then
    raise exception 'no_such_user' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.distributors d where d.user_id = u.id) then
    raise exception 'already_a_distributor' using errcode = 'P0001';
  end if;
  now_at := private.clock_now();
  perform private.clear_login(u.id);
  update auth.users set banned_until = null where id = u.id;
  insert into public.admins (user_id, display_name, email, status, enrolment_opened_at)
  values (u.id, clean_name, u.email, 'enrolling', now_at)
  on conflict (user_id) do update set display_name = excluded.display_name, email = excluded.email, status = 'enrolling',
    enrolment_opened_at = excluded.enrolment_opened_at, activated_at = null, removed_by = null, removed_at = null;
  perform private.owner_notice('Admin enrolment opened', clean_name || ', ' || u.email || ', may now set a password and a second code.', reason);
end
$$;

create function private.activate_admin(target_email text, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins;
  u auth.users;
begin
  perform private.require_text(reason, 'reason', 500);
  select * into u from auth.users where lower(email) = lower(btrim(target_email));
  select * into a from public.admins where user_id = u.id for update;
  if a.user_id is null or a.status <> 'enrolling' then
    raise exception 'not_enrolling' using errcode = 'P0001';
  end if;
  if u.email_confirmed_at is null then
    raise exception 'email_not_verified' using errcode = 'P0001';
  end if;
  if (select count(*) from auth.mfa_factors f where f.user_id = u.id and f.status = 'verified') <> 1
    or not exists (select 1 from auth.mfa_factors f where f.user_id = u.id and f.status = 'verified' and f.created_at > a.enrolment_opened_at) then
    raise exception 'needs_one_new_factor' using errcode = 'P0001';
  end if;
  update public.admins set status = 'active', activated_at = private.clock_now() where user_id = u.id;
  perform private.owner_notice('Admin activated', a.display_name || ', ' || u.email || ', now has staff access.', reason);
end
$$;

create function public.remove_admin(target uuid, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins;
  a public.admins;
  why text;
begin
  if not public.is_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  why := private.require_text(reason, 'reason', 500);
  lock table public.admins in share row exclusive mode;
  select * into me from public.admins where user_id = auth.uid();
  if me.status is distinct from 'active' then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  select * into a from public.admins where user_id = target;
  if a.user_id is null then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  if a.status = 'removed' then
    return jsonb_build_object('result', 'stale', 'status', 'removed', 'at', a.removed_at,
      'by', (select r.display_name from public.admins r where r.user_id = a.removed_by));
  end if;
  if a.status = 'active' and (select count(*) from public.admins where status = 'active') <= 1 then
    return jsonb_build_object('result', 'last_admin');
  end if;
  update public.admins set status = 'removed', removed_by = me.user_id, removed_at = private.clock_now() where user_id = a.user_id;
  update auth.users set banned_until = private.clock_now() + interval '100 years' where id = a.user_id;
  delete from auth.sessions where user_id = a.user_id;
  delete from auth.one_time_tokens where user_id = a.user_id;
  delete from auth.flow_state where user_id = a.user_id;
  perform private.owner_notice('Admin removed', a.display_name || ', ' || a.email || ', was removed by ' || me.display_name || '.', why);
  return jsonb_build_object('result', 'done');
end
$$;

revoke all on function public.remove_admin(uuid, text) from public;
grant execute on function public.remove_admin(uuid, text) to authenticated;
