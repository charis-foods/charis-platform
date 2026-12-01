create table public.settings (
  id int primary key default 1 check (id = 1),
  lead_time_days int not null default 7 check (lead_time_days >= 7),
  lead_time_basis text not null default 'calendar' check (lead_time_basis = 'calendar'),
  contact_phone text,
  contact_email text,
  notification_recipients text[] not null default '{}' check (array_position(notification_recipients, null) is null),
  version int not null default 1
);
alter table public.settings enable row level security;

create table public.settings_history (
  id bigint generated always as identity primary key,
  table_name text not null,
  row_id text not null,
  actor text not null,
  at timestamptz not null,
  old_value jsonb,
  new_value jsonb
);
alter table public.settings_history enable row level security;

create function private.record_history() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  old_value jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  new_value jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
begin
  if old_value is distinct from new_value then
    insert into public.settings_history (table_name, row_id, actor, at, old_value, new_value)
    values (tg_table_name, coalesce(new_value, old_value) ->> 'id', coalesce(auth.uid()::text, 'lead developer'), private.clock_now(), old_value, new_value);
  end if;
  return null;
end
$$;
create trigger record_history after insert or update or delete on public.settings
for each row execute function private.record_history();

insert into public.settings default values;

create view public.public_settings with (security_barrier = true) as
  select s.lead_time_days, s.contact_phone, s.contact_email
  from public.settings s
  where public.current_distributor_id() is not null;
grant select on public.public_settings to authenticated;

create table private.owner_contact (
  id int primary key default 1 check (id = 1),
  email text not null check (email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')
);
alter table private.owner_contact enable row level security;

create table private.owner_history (
  id bigint generated always as identity primary key,
  action text not null,
  detail text not null,
  reason text not null,
  at timestamptz not null
);
alter table private.owner_history enable row level security;
