alter table public.admins add column factor_id uuid;

update public.admins a set factor_id = (select f.id from auth.mfa_factors f where f.user_id = a.user_id and f.status = 'verified')
where a.status = 'active' and (select count(*) from auth.mfa_factors f where f.user_id = a.user_id and f.status = 'verified') = 1;

create function private.session_factor() returns uuid
language sql stable security definer set search_path = ''
as $$
  select s.factor_id
  from auth.sessions s
  where s.id = case
      when auth.jwt() ->> 'session_id' ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
      then (auth.jwt() ->> 'session_id')::uuid
    end
    and s.user_id::text = auth.jwt() ->> 'sub'
$$;

create function private.admin_factor_ok(a public.admins) returns boolean
language sql stable security definer set search_path = ''
as $$
  select a.factor_id is not null
    and exists (select 1 from auth.mfa_factors f where f.id = a.factor_id and f.user_id = a.user_id and f.status = 'verified')
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.session_is_live()
    and coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    and exists (
      select 1 from public.admins a
      where a.user_id = auth.uid() and a.status = 'active'
        and private.admin_factor_ok(a)
        and private.session_factor() = a.factor_id
    )
$$;

create or replace function public.my_admin_status() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select case
    when public.session_is_live() and a.status = 'enrolling' then jsonb_build_object('status', 'enrolling',
      'has_factor', exists (select 1 from auth.mfa_factors f where f.user_id = a.user_id and f.status = 'verified'))
    when public.session_is_live() and a.status = 'active' and private.admin_factor_ok(a)
      and (coalesce(auth.jwt() ->> 'aal', '') <> 'aal2' or private.session_factor() is not distinct from a.factor_id)
      then jsonb_build_object('status', 'active', 'has_factor', true)
    else jsonb_build_object('status', 'not_staff', 'has_factor', false)
  end
  from (select auth.uid() as id) me left join public.admins a on a.user_id = me.id
$$;

create or replace function private.open_admin_enrolment(target_email text, name text, reason text) returns void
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
    enrolment_opened_at = excluded.enrolment_opened_at, activated_at = null, removed_by = null, removed_at = null, factor_id = null;
  perform private.owner_notice('Admin enrolment opened', clean_name || ', ' || u.email || ', may now set a password and a second code.', reason);
end
$$;

create or replace function private.activate_admin(target_email text, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins;
  u auth.users;
  factor uuid;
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
  if (select count(*) from auth.mfa_factors f where f.user_id = u.id and f.status = 'verified') <> 1 then
    raise exception 'needs_one_new_factor' using errcode = 'P0001';
  end if;
  select f.id into factor from auth.mfa_factors f where f.user_id = u.id and f.status = 'verified' and f.created_at > a.enrolment_opened_at;
  if factor is null then
    raise exception 'needs_one_new_factor' using errcode = 'P0001';
  end if;
  update public.admins set status = 'active', activated_at = private.clock_now(), factor_id = factor where user_id = u.id;
  perform private.owner_notice('Admin activated', a.display_name || ', ' || u.email || ', now has staff access.', reason);
end
$$;

revoke all on function private.session_factor() from public, anon, authenticated, service_role;
revoke all on function private.admin_factor_ok(public.admins) from public, anon, authenticated, service_role;
