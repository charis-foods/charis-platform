create table public.terms_versions (
  version text primary key,
  published_at timestamptz not null,
  retired_at timestamptz
);
alter table public.terms_versions enable row level security;
insert into public.terms_versions (version, published_at) values ('2026-11-30-draft', '2026-11-30T00:00:00Z');

create sequence private.dealer_ref_seq;

create function private.next_dealer_ref() returns text
language plpgsql volatile set search_path = ''
as $$
declare
  n text := nextval('private.dealer_ref_seq')::text;
begin
  return 'CHR-D-' || lpad(n, greatest(5, length(n)), '0');
end
$$;

create table public.distributors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users on delete set null,
  dealer_ref text not null unique default private.next_dealer_ref(),
  contact_name text not null check (contact_name ~ '[[:alnum:]]' and length(contact_name) <= 120),
  business_name text not null check (business_name ~ '[[:alnum:]]' and length(business_name) <= 160),
  email text not null,
  phone text not null check (phone ~ '^0[789][01][0-9]{8}$'),
  location_id bigint not null references public.locations,
  delivery_address text not null check (delivery_address ~ '[[:alnum:]]' and length(delivery_address) <= 300),
  approval_status text not null default 'pending' check (approval_status in ('pending', 'approved', 'declined', 'closed')),
  status_message text,
  terms_accepted_at timestamptz not null,
  terms_version text not null references public.terms_versions,
  version int not null default 1,
  created_at timestamptz not null,
  updated_at timestamptz not null
);
alter table public.distributors enable row level security;

create table public.distributor_events (
  id bigint generated always as identity primary key,
  distributor_id uuid not null references public.distributors,
  type text not null check (type in ('registered', 'profile_changed', 'email_changed')),
  actor_id uuid,
  at timestamptz not null,
  data jsonb not null
);
create index on public.distributor_events (distributor_id);
alter table public.distributor_events enable row level security;

create function public.current_distributor_id() returns uuid
language sql stable security definer set search_path = ''
as $$
  select d.id from public.distributors d
  where public.session_is_live()
    and d.user_id = auth.uid()
    and d.approval_status in ('pending', 'approved')
$$;

create function public.approved_distributor_id() returns uuid
language sql stable security definer set search_path = ''
as $$
  select d.id from public.distributors d
  where public.session_is_live()
    and d.user_id = auth.uid()
    and d.approval_status = 'approved'
$$;

create function private.normal_phone(value text) returns text
language sql immutable set search_path = ''
as $$
  select regexp_replace(regexp_replace(value, '[ ().-]', '', 'g'), '^(\+?234)0?', '0')
$$;

create function private.read_profile(input jsonb, out profile jsonb, out errors jsonb)
language plpgsql stable set search_path = ''
as $$
declare
  field text;
  max_length int;
  value text;
begin
  if jsonb_typeof(input) is distinct from 'object' then
    raise exception 'invalid_profile' using errcode = 'P0001';
  end if;
  profile := '{}';
  errors := '{}';
  for field, max_length in values ('contact_name', 120), ('business_name', 160), ('phone', 40), ('delivery_address', 300) loop
    value := btrim(input ->> field, E' \t\r\n');
    if jsonb_typeof(input -> field) is distinct from 'string' or value !~ '[[:alnum:]]' then
      errors := errors || jsonb_build_object(field, 'required');
    elsif length(value) > max_length then
      errors := errors || jsonb_build_object(field, 'too_long');
    elsif field = 'phone' and private.normal_phone(value) !~ '^0[789][01][0-9]{8}$' then
      errors := errors || jsonb_build_object(field, 'invalid');
    else
      profile := profile || jsonb_build_object(field, case when field = 'phone' then private.normal_phone(value) else value end);
    end if;
  end loop;
  value := input ->> 'location_id';
  if jsonb_typeof(input -> 'location_id') is distinct from 'number' then
    errors := errors || jsonb_build_object('location_id', 'required');
  elsif value !~ '^[0-9]{1,15}$' or not exists (select 1 from public.locations l where l.id = value::bigint) then
    errors := errors || jsonb_build_object('location_id', 'invalid');
  else
    profile := profile || jsonb_build_object('location_id', value::bigint);
  end if;
end
$$;

create function private.refuse_fields(errors jsonb) returns void
language plpgsql immutable set search_path = ''
as $$
begin
  if errors <> '{}' then
    raise exception 'invalid_fields' using errcode = 'P0001', detail = errors::text;
  end if;
end
$$;

create function public.register_distributor(profile jsonb, terms_version text) returns jsonb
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
  end if;
  return jsonb_build_object('dealer_ref', d.dealer_ref, 'status', d.approval_status);
end
$$;

create function public.update_profile(fields jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  d public.distributors;
  before jsonb;
  checked record;
  now_at timestamptz;
begin
  select * into d from public.distributors where user_id = auth.uid() for update;
  if d.id is null or d.id is distinct from public.current_distributor_id() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  select * into checked from private.read_profile(fields);
  perform private.refuse_fields(checked.errors);
  before := jsonb_build_object('contact_name', d.contact_name, 'business_name', d.business_name, 'phone', d.phone,
    'location_id', d.location_id, 'delivery_address', d.delivery_address);
  if before <> checked.profile then
    now_at := private.clock_now();
    update public.distributors set
      contact_name = checked.profile ->> 'contact_name',
      business_name = checked.profile ->> 'business_name',
      phone = checked.profile ->> 'phone',
      location_id = (checked.profile ->> 'location_id')::bigint,
      delivery_address = checked.profile ->> 'delivery_address',
      version = version + 1,
      updated_at = now_at
    where id = d.id;
    insert into public.distributor_events (distributor_id, type, actor_id, at, data)
    values (d.id, 'profile_changed', auth.uid(), now_at, jsonb_build_object('before', before, 'after', checked.profile));
  end if;
  return checked.profile;
end
$$;

create function public.my_account_status() returns jsonb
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
    when d.approval_status = 'declined' then jsonb_build_object('status', 'declined', 'reason', d.status_message)
    else jsonb_build_object('status', d.approval_status)
  end;
end
$$;

create view public.my_profile with (security_barrier = true) as
  select d.dealer_ref, d.contact_name, d.business_name, d.email, d.phone, d.location_id, l.state, l.city_lga,
    d.delivery_address, d.approval_status, d.created_at
  from public.distributors d
  join public.locations l on l.id = d.location_id
  where d.id = public.current_distributor_id();

create function private.clear_password_on_verify() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  new.encrypted_password := null;
  return new;
end
$$;
create trigger clear_password_on_verify before update on auth.users
for each row when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
execute function private.clear_password_on_verify();

create function private.copy_login_email() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  d public.distributors;
  now_at timestamptz;
begin
  select * into d from public.distributors where user_id = new.id for update;
  if d.id is not null then
    now_at := private.clock_now();
    update public.distributors set email = new.email, version = version + 1, updated_at = now_at where id = d.id;
    insert into public.distributor_events (distributor_id, type, actor_id, at, data)
    values (d.id, 'email_changed', null, now_at, jsonb_build_object('before', d.email, 'after', new.email));
  end if;
  return null;
end
$$;
create trigger copy_login_email after update of email on auth.users
for each row when (old.email is distinct from new.email and new.email is not null)
execute function private.copy_login_email();

grant select on public.my_profile to authenticated;
grant execute on function
  public.current_distributor_id(),
  public.approved_distributor_id(),
  public.register_distributor(jsonb, text),
  public.update_profile(jsonb),
  public.my_account_status()
to authenticated;
