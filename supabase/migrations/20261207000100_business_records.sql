create table public.br_requests (
  key uuid primary key,
  created_by uuid not null,
  function text not null,
  request_hash text not null,
  result jsonb,
  record_id uuid,
  txid bigint not null,
  at timestamptz not null
);
alter table public.br_requests enable row level security;

create table public.br_category_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  kind text not null check (kind in ('expense', 'machinery', 'income')),
  sort int not null
);
alter table public.br_category_groups enable row level security;

create table public.br_categories (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.br_category_groups,
  name text not null check (length(name) between 1 and 80),
  name_key text not null,
  system text check (system in ('other', 'salaries')),
  active boolean not null default true,
  version int not null default 1,
  check (system is null or active),
  unique (group_id, name_key)
);
create unique index br_categories_one_system on public.br_categories (group_id, system) where system is not null;
alter table public.br_categories enable row level security;

create table public.br_payees (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 120),
  name_key text not null unique,
  kind text not null check (kind in ('supplier', 'staff', 'lender', 'other')),
  note text,
  active boolean not null default true,
  version int not null default 1
);
alter table public.br_payees enable row level security;

create table public.br_staff (
  id uuid primary key default gen_random_uuid(),
  payee_id uuid not null unique references public.br_payees,
  role_title text,
  usual_pay_kobo bigint not null check (usual_pay_kobo > 0),
  started_on date not null,
  left_on date check (left_on = date_trunc('month', left_on)::date),
  version int not null default 1,
  check (left_on is null or left_on >= date_trunc('month', started_on)::date)
);
alter table public.br_staff enable row level security;

create table public.br_loans (
  id uuid primary key default gen_random_uuid(),
  lender_payee_id uuid not null references public.br_payees,
  received_on date not null,
  amount_kobo bigint not null check (amount_kobo > 0),
  method text not null check (method in ('transfer', 'cash', 'cheque', 'pos')),
  terms_note text,
  version int not null default 1,
  created_by uuid not null,
  created_at timestamptz not null,
  voided_at timestamptz,
  voided_by uuid,
  void_reason text,
  check ((voided_at is null) = (voided_by is null) and (voided_at is null) = (void_reason is null))
);
alter table public.br_loans enable row level security;

create table public.br_entries (
  id uuid primary key default gen_random_uuid(),
  request_key uuid not null,
  kind text not null check (kind in ('expense', 'salary', 'loan_repayment', 'owner_out', 'other_income', 'loan_received', 'owner_in')),
  direction text not null check (direction in ('out', 'in')),
  paid_on date not null,
  amount_kobo bigint not null check (amount_kobo > 0),
  category_id uuid references public.br_categories,
  payee_id uuid references public.br_payees,
  method text not null check (method in ('transfer', 'cash', 'cheque', 'pos')),
  reference text,
  note text,
  salary_month date check (salary_month = date_trunc('month', salary_month)::date),
  staff_id uuid references public.br_staff,
  loan_id uuid references public.br_loans,
  interest_kobo bigint check (interest_kobo >= 0 and interest_kobo <= amount_kobo),
  version int not null default 1,
  created_by uuid not null,
  created_at timestamptz not null,
  voided_at timestamptz,
  voided_by uuid,
  void_reason text,
  check (direction = case when kind in ('other_income', 'loan_received', 'owner_in') then 'in' else 'out' end),
  check ((kind = 'salary') = (salary_month is not null) and (kind = 'salary') = (staff_id is not null)),
  check ((kind in ('loan_received', 'loan_repayment')) = (loan_id is not null)),
  check ((kind = 'loan_repayment') = (interest_kobo is not null)),
  check ((kind in ('expense', 'salary', 'other_income')) = (category_id is not null)),
  check (kind not in ('owner_in', 'owner_out') or payee_id is null),
  check ((voided_at is null) = (voided_by is null) and (voided_at is null) = (void_reason is null))
);
create index on public.br_entries (paid_on);
create index on public.br_entries (loan_id);
create index on public.br_entries (staff_id, salary_month);
create index on public.br_entries (request_key);
alter table public.br_entries enable row level security;

create table public.br_entry_versions (
  entry_id uuid not null references public.br_entries,
  version int not null,
  row jsonb not null,
  action text not null check (action in ('recorded', 'edited', 'voided')),
  reason text,
  by uuid not null,
  at timestamptz not null,
  primary key (entry_id, version),
  check (version = 1 or reason is not null)
);
alter table public.br_entry_versions enable row level security;

create table public.br_files (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid references public.br_entries,
  loan_id uuid references public.br_loans,
  storage_path text not null unique,
  mime_type text not null,
  size_bytes bigint not null,
  added_by uuid not null,
  added_at timestamptz not null,
  removed_at timestamptz,
  removed_by uuid,
  remove_reason text,
  check ((entry_id is null) <> (loan_id is null)),
  check ((removed_at is null) = (removed_by is null) and (removed_at is null) = (remove_reason is null))
);
create index on public.br_files (entry_id);
create index on public.br_files (loan_id);
alter table public.br_files enable row level security;

create table public.br_months (
  month date primary key check (month = date_trunc('month', month)::date),
  locked boolean not null,
  version int not null
);
alter table public.br_months enable row level security;

create table public.br_month_events (
  id bigint generated always as identity primary key,
  month date not null,
  action text not null check (action in ('locked', 'reopened')),
  reason text,
  data jsonb,
  by uuid not null,
  at timestamptz not null,
  check (action <> 'reopened' or reason is not null),
  check (action <> 'locked' or data is not null)
);
create index on public.br_month_events (month);
alter table public.br_month_events enable row level security;

create table public.br_change_history (
  id bigint generated always as identity primary key,
  table_name text not null,
  row_id uuid not null,
  action text not null check (action in ('created', 'edited', 'voided', 'switched_off', 'switched_on', 'file_added', 'file_removed')),
  before jsonb,
  after jsonb,
  reason text,
  by uuid not null,
  at timestamptz not null
);
create index on public.br_change_history (table_name, row_id);
alter table public.br_change_history enable row level security;

create trigger keep_fixed before update or delete on public.br_entry_versions for each row execute function private.keep_fixed('');
create trigger keep_fixed before update or delete on public.br_change_history for each row execute function private.keep_fixed('');
create trigger keep_fixed before update or delete on public.br_month_events for each row execute function private.keep_fixed('');

create function private.br_owner_step() returns boolean
language sql stable set search_path = ''
as $$ select current_setting('charis.personal_data_removal', true) = 'on' and session_user = 'postgres' $$;

create function private.br_requests_write_once() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if private.br_owner_step() then return coalesce(new, old); end if;
  if tg_op = 'UPDATE' and old.result is null and old.record_id is null and old.txid = txid_current()
    and new.key = old.key and new.created_by = old.created_by and new.function = old.function
    and new.request_hash = old.request_hash and new.txid = old.txid and new.at = old.at then
    return new;
  end if;
  raise exception 'fixed_record' using errcode = 'P0001';
end
$$;
create trigger write_once before update or delete on public.br_requests for each row execute function private.br_requests_write_once();

create function private.br_files_write_once() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if private.br_owner_step() then return coalesce(new, old); end if;
  if tg_op = 'UPDATE' and old.removed_at is null and new.removed_at is not null
    and (to_jsonb(old) - '{removed_at,removed_by,remove_reason}'::text[]) = (to_jsonb(new) - '{removed_at,removed_by,remove_reason}'::text[]) then
    return new;
  end if;
  raise exception 'fixed_record' using errcode = 'P0001';
end
$$;
create trigger write_once before update or delete on public.br_files for each row execute function private.br_files_write_once();

create function private.br_never_deleted() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if private.br_owner_step() then return old; end if;
  raise exception 'fixed_record' using errcode = 'P0001';
end
$$;
create trigger never_deleted before delete on public.br_categories for each row execute function private.br_never_deleted();
create trigger never_deleted before delete on public.br_payees for each row execute function private.br_never_deleted();
create trigger never_deleted before delete on public.br_staff for each row execute function private.br_never_deleted();
create trigger never_deleted before delete on public.br_loans for each row execute function private.br_never_deleted();
create trigger never_deleted before delete on public.br_entries for each row execute function private.br_never_deleted();
create trigger never_deleted before delete on public.br_months for each row execute function private.br_never_deleted();

create function private.br_name_key(name text) returns text
language sql immutable set search_path = ''
as $$ select lower(regexp_replace(btrim(coalesce(name, ''), E' \t\r\n'), '\s+', ' ', 'g')) $$;

insert into public.br_category_groups (name, kind, sort) values
  ('Making the goods', 'expense', 1), ('People', 'expense', 2), ('Delivery and logistics', 'expense', 3), ('Premises', 'expense', 4),
  ('Machinery and equipment', 'machinery', 5), ('Running the business', 'expense', 6), ('Other income', 'income', 7);
insert into public.br_categories (group_id, name, name_key, system)
select g.id, c.name, private.br_name_key(c.name), c.system
from (values
  ('Making the goods', 'Ingredients and raw materials', null), ('Making the goods', 'Packaging and labels', null), ('Making the goods', 'Factory supplies', null), ('Making the goods', 'Other', 'other'),
  ('People', 'Salaries and wages', 'salaries'), ('People', 'Casual labour', null), ('People', 'Staff welfare', null), ('People', 'Other', 'other'),
  ('Delivery and logistics', 'Fuel', null), ('Delivery and logistics', 'Drivers and transport hire', null), ('Delivery and logistics', 'Vehicle repairs and servicing', null),
  ('Delivery and logistics', 'Delivery fees paid to others', null), ('Delivery and logistics', 'Other', 'other'),
  ('Premises', 'Rent', null), ('Premises', 'Power and diesel', null), ('Premises', 'Water', null), ('Premises', 'Repairs and maintenance', null), ('Premises', 'Other', 'other'),
  ('Machinery and equipment', 'Machines', null), ('Machinery and equipment', 'Generators', null), ('Machinery and equipment', 'Vehicles', null),
  ('Machinery and equipment', 'Freezers and cold storage', null), ('Machinery and equipment', 'Tools and other equipment', null), ('Machinery and equipment', 'Other', 'other'),
  ('Running the business', 'Phone and internet', null), ('Running the business', 'Software and hosting', null), ('Running the business', 'Bank charges', null),
  ('Running the business', 'Marketing', null), ('Running the business', 'Professional fees', null), ('Running the business', 'Licences, levies and taxes paid', null),
  ('Running the business', 'Travel', null), ('Running the business', 'Other', 'other'),
  ('Other income', 'Sale of old equipment', null), ('Other income', 'Grants', null), ('Other income', 'Other', 'other')
) c(group_name, name, system) join public.br_category_groups g on g.name = c.group_name;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('records', 'records', false, 10485760, '{application/pdf,image/jpeg,image/png}');
create policy records_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'records' and (select public.is_admin()) and (storage.foldername(name))[1] = (select auth.uid())::text
    and array_length(storage.foldername(name), 1) = 2
    and (storage.foldername(name))[2] ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
    and storage.filename(name) ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$');

create function private.br_today() returns date
language sql volatile set search_path = ''
as $$ select private.lagos_day(private.clock_now()) $$;

create function private.br_month(d date) returns date
language sql immutable set search_path = ''
as $$ select date_trunc('month', d)::date $$;

create function private.br_text(value text) returns text
language sql immutable set search_path = ''
as $$ select nullif(btrim(coalesce(value, ''), E' \t\r\n'), '') $$;

create function private.br_uuid(value text) returns uuid
language sql immutable set search_path = ''
as $$ select case when value ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then value::uuid end $$;

create function private.br_int(value text) returns bigint
language sql immutable set search_path = ''
as $$ select case when value ~ '^-?[0-9]{1,15}$' then value::bigint end $$;

create function private.br_date(value text) returns date
language plpgsql immutable set search_path = ''
as $$
begin
  if value !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or value::date < date '2000-01-01' then return null; end if;
  return value::date;
exception when others then
  return null;
end
$$;

create function private.br_month_arg(value text) returns date
language sql immutable set search_path = ''
as $$ select private.br_date(case when value ~ '^[0-9]{4}-[0-9]{2}$' then value || '-01' else value end) $$;

create function private.br_who(id uuid) returns text
language sql stable security definer set search_path = ''
as $$ select coalesce((select a.display_name from public.admins a where a.user_id = id), 'An admin') $$;

create function private.br_begin(key uuid, fn text, args jsonb, me uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  r public.br_requests;
  hash text := md5(args::text);
begin
  if key is null then return jsonb_build_object('result', 'invalid', 'fields', jsonb_build_array('request_key')); end if;
  insert into public.br_requests (key, created_by, function, request_hash, txid, at)
  values (key, me, fn, hash, txid_current(), private.clock_now()) on conflict on constraint br_requests_pkey do nothing;
  select * into r from public.br_requests x where x.key = br_begin.key;
  if r.txid = txid_current() and r.result is null then return null; end if;
  if r.created_by <> me or r.function <> fn then return jsonb_build_object('result', 'key_in_use'); end if;
  if r.request_hash = hash then return r.result; end if;
  if r.result ->> 'result' = 'done' then
    return jsonb_strip_nulls(jsonb_build_object('result', 'already_recorded', 'record_id', r.record_id, 'entry_ids', r.result -> 'entry_ids'));
  end if;
  return r.result;
end
$$;

create function private.br_finish(key uuid, outcome jsonb, record uuid default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  update public.br_requests x set result = outcome, record_id = record where x.key = br_finish.key;
  return outcome;
end
$$;

create function private.br_lock_months(months date[]) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  m date;
begin
  for m in select distinct private.br_month(x) from unnest(months) x where x is not null order by 1 loop
    perform pg_advisory_xact_lock(5005, (extract(year from m) * 100 + extract(month from m))::int);
  end loop;
end
$$;

create function private.br_locked(months date[]) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select case when min(m.month) is null then null
    else jsonb_build_object('result', 'month_locked', 'month', to_char(min(m.month), 'YYYY-MM')) end
  from public.br_months m where m.locked and m.month in (select private.br_month(x) from unnest(months) x where x is not null)
$$;

create function private.br_invalid(fields text[]) returns jsonb
language sql immutable set search_path = ''
as $$ select case when cardinality(fields) > 0 then jsonb_build_object('result', 'invalid', 'fields', to_jsonb(fields)) end $$;

create function private.br_last(kind text, id uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('by', private.br_who(x.by), 'at', x.at) from (
    select v.by, v.at from public.br_entry_versions v where br_last.kind = 'entry' and v.entry_id = br_last.id
    union all
    select h.by, h.at from public.br_change_history h
    where (br_last.kind = 'entry' and h.table_name = 'br_files' and coalesce(h.after, h.before) ->> 'entry_id' = br_last.id::text)
      or (br_last.kind = 'loan' and ((h.table_name = 'br_loans' and h.row_id = br_last.id) or (h.table_name = 'br_files' and coalesce(h.after, h.before) ->> 'loan_id' = br_last.id::text)))
      or (br_last.kind in ('br_categories', 'br_payees', 'br_staff') and h.table_name = br_last.kind and h.row_id = br_last.id)
  ) x order by x.at desc limit 1
$$;

create function private.br_stale(kind text, id uuid, version int) returns jsonb
language sql stable security definer set search_path = ''
as $$ select jsonb_build_object('result', 'stale', 'version', version) || coalesce(private.br_last(kind, id), jsonb_build_object('by', null, 'at', null)) $$;

create function private.br_month_stale(m date, version int) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('result', 'stale', 'version', version)
    || coalesce((select jsonb_build_object('by', private.br_who(e.by), 'at', e.at) from public.br_month_events e where e.month = m order by e.at desc, e.id desc limit 1),
      jsonb_build_object('by', null, 'at', null))
$$;

create function private.br_history(tbl text, id uuid, act text, before jsonb, after jsonb, reason text, me uuid) returns void
language sql security definer set search_path = ''
as $$ insert into public.br_change_history (table_name, row_id, action, before, after, reason, by, at) values (tbl, id, act, before, after, reason, me, private.clock_now()) $$;

create function private.br_save_version(e public.br_entries, act text, reason text, me uuid) returns void
language sql security definer set search_path = ''
as $$ insert into public.br_entry_versions (entry_id, version, row, action, reason, by, at) values (e.id, e.version, to_jsonb(e), act, reason, me, private.clock_now()) $$;

create function private.br_owed(loan uuid, without uuid default null) returns bigint
language sql stable security definer set search_path = ''
as $$
  select case when l.voided_at is not null then 0 else l.amount_kobo - coalesce((select sum(e.amount_kobo - e.interest_kobo) from public.br_entries e
    where e.loan_id = l.id and e.kind = 'loan_repayment' and e.voided_at is null and e.id is distinct from without), 0) end::bigint
  from public.br_loans l where l.id = loan
$$;

create function private.br_bad_file(paths jsonb, me uuid, key uuid, room int) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  p text;
begin
  if paths is null or jsonb_typeof(paths) = 'null' then return null; end if;
  if jsonb_typeof(paths) <> 'array' then return jsonb_build_object('problem', 'not_a_list'); end if;
  if jsonb_array_length(paths) > room then return jsonb_build_object('problem', 'too_many', 'room', greatest(room, 0)); end if;
  if (select count(distinct x) from jsonb_array_elements_text(paths) x) <> jsonb_array_length(paths) then return jsonb_build_object('problem', 'repeated'); end if;
  for p in select x from jsonb_array_elements_text(paths) x loop
    if p not like me::text || '/' || key::text || '/%' or private.br_uuid(split_part(p, '/', 3)) is null or split_part(p, '/', 4) <> '' then
      return jsonb_build_object('problem', 'wrong_place', 'path', p);
    end if;
    if exists (select 1 from public.br_files f where f.storage_path = p) then return jsonb_build_object('problem', 'already_used', 'path', p); end if;
    if not exists (select 1 from storage.objects b where b.bucket_id = 'records' and b.name = p) then return jsonb_build_object('problem', 'not_uploaded', 'path', p); end if;
    if not exists (select 1 from storage.objects b where b.bucket_id = 'records' and b.name = p
      and (b.metadata ->> 'size')::bigint between 1 and 10485760 and b.metadata ->> 'mimetype' in ('application/pdf', 'image/jpeg', 'image/png')) then
      return jsonb_build_object('problem', 'type_or_size', 'path', p);
    end if;
  end loop;
  return null;
end
$$;

create function private.br_check_files(paths jsonb, me uuid, key uuid, room int) returns boolean
language sql stable security definer set search_path = ''
as $$ select private.br_bad_file(paths, me, key, room) is null $$;

create function private.br_attach(paths jsonb, entry uuid, loan uuid, me uuid, log boolean) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  f public.br_files;
begin
  if paths is null or jsonb_typeof(paths) <> 'array' then return; end if;
  for f in
    insert into public.br_files (entry_id, loan_id, storage_path, mime_type, size_bytes, added_by, added_at)
    select entry, loan, b.name, b.metadata ->> 'mimetype', (b.metadata ->> 'size')::bigint, me, private.clock_now()
    from jsonb_array_elements_text(paths) with ordinality p(name, n) join storage.objects b on b.bucket_id = 'records' and b.name = p.name order by p.n
    returning *
  loop
    if log then perform private.br_history('br_files', f.id, 'file_added', null, to_jsonb(f), null, me); end if;
  end loop;
end
$$;

create function private.br_find_payee(given uuid, typed text) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  nm text := private.br_text(typed);
  p public.br_payees;
begin
  if given is not null and nm is not null then return jsonb_build_object('problem', private.br_invalid('{payee}')); end if;
  if given is not null then
    select * into p from public.br_payees x where x.id = given;
    if p.id is null then return jsonb_build_object('problem', private.br_invalid('{payee}')); end if;
  elsif nm is not null then
    if length(nm) > 120 then return jsonb_build_object('problem', private.br_invalid('{payee}')); end if;
    select * into p from public.br_payees x where x.name_key = private.br_name_key(nm);
  end if;
  if p.id is null then return jsonb_build_object('found', false); end if;
  if not p.active then return jsonb_build_object('found', true, 'id', p.id, 'kind', p.kind, 'problem', jsonb_build_object('result', 'payee_off', 'name', p.name)); end if;
  return jsonb_build_object('found', true, 'id', p.id, 'kind', p.kind);
end
$$;

create function private.br_make_payee(typed text, kind text, me uuid) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  nm text := private.br_text(typed);
  p public.br_payees;
begin
  insert into public.br_payees (name, name_key, kind) values (nm, private.br_name_key(nm), kind) on conflict (name_key) do nothing returning * into p;
  if p.id is not null then
    perform private.br_history('br_payees', p.id, 'created', null, to_jsonb(p), null, me);
    return p.id;
  end if;
  return (select x.id from public.br_payees x where x.name_key = private.br_name_key(nm));
end
$$;

create function private.br_category_fits(kind text, category uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.br_categories c join public.br_category_groups g on g.id = c.group_id where c.id = category
    and case br_category_fits.kind when 'expense' then g.kind in ('expense', 'machinery') and c.system is distinct from 'salaries'
      when 'other_income' then g.kind = 'income' else false end)
$$;

create function private.br_entry_fields(kind text, a jsonb) returns text[]
language plpgsql stable security definer set search_path = ''
as $$
declare
  bad text[] := '{}';
  amount bigint := private.br_int(a ->> 'amount_kobo');
  paid date := private.br_date(a ->> 'paid_on');
  interest bigint := private.br_int(a ->> 'interest_kobo');
begin
  if paid is null or paid > private.br_today() then bad := bad || 'paid_on'::text; end if;
  if amount is null or amount <= 0 then bad := bad || 'amount_kobo'::text; end if;
  if coalesce(a ->> 'method', '') not in ('transfer', 'cash', 'cheque', 'pos') then bad := bad || 'method'::text; end if;
  if length(private.br_text(a ->> 'reference')) > 60 then bad := bad || 'reference'::text; end if;
  if length(private.br_text(a ->> 'note')) > 500 then bad := bad || 'note'::text; end if;
  if kind = 'loan_repayment' then
    if interest is null or interest < 0 or (amount is not null and interest > amount) then bad := bad || 'interest_kobo'::text; end if;
  elsif a ->> 'interest_kobo' is not null then
    bad := bad || 'interest_kobo'::text;
  end if;
  return bad;
end
$$;

create function private.br_duplicates(kind text, paid date, amount bigint, payee uuid, ref text, typed_new boolean) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'paid_on', e.paid_on, 'amount_kobo', e.amount_kobo, 'payee', p.name, 'reference', e.reference, 'note', e.note, 'by', private.br_who(e.created_by), 'at', e.created_at)
    order by e.created_at), '[]')
  from public.br_entries e left join public.br_payees p on p.id = e.payee_id
  where e.voided_at is null and e.kind = br_duplicates.kind and e.paid_on = paid and e.amount_kobo = amount
    and ((not typed_new and payee is not null and e.payee_id = payee)
      or ((typed_new is false and payee is null or e.payee_id is null) and ref is not null and e.reference = ref))
$$;

create function private.br_record_entry(a jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  key uuid := private.br_uuid(a ->> 'request_key');
  kind text := a ->> 'kind';
  early jsonb;
  bad text[];
  paid date := private.br_date(a ->> 'paid_on');
  amount bigint := private.br_int(a ->> 'amount_kobo');
  interest bigint := private.br_int(a ->> 'interest_kobo');
  category uuid := private.br_uuid(a ->> 'category_id');
  given_payee uuid := private.br_uuid(a ->> 'payee_id');
  typed text := private.br_text(a ->> 'new_payee_name');
  loan_id uuid := private.br_uuid(a ->> 'loan_id');
  ref text := private.br_text(a ->> 'reference');
  note text := private.br_text(a ->> 'note');
  l public.br_loans;
  c public.br_categories;
  look jsonb;
  known boolean := false;
  problem jsonb;
  payee uuid;
  dupes jsonb;
  e public.br_entries;
begin
  early := private.br_begin(key, 'br_record_entry', a, me.user_id);
  if early is not null then return early; end if;
  if kind is null or kind not in ('expense', 'loan_repayment', 'owner_out', 'other_income', 'owner_in') then
    return private.br_finish(key, private.br_invalid('{kind}'));
  end if;
  perform private.br_lock_months(array[paid]);
  if kind = 'loan_repayment' and loan_id is not null then
    select * into l from public.br_loans x where x.id = loan_id for update;
  end if;
  bad := private.br_entry_fields(kind, a);
  if kind in ('expense', 'other_income') then
    select * into c from public.br_categories x where x.id = category;
    if c.id is null or not private.br_category_fits(kind, c.id) then bad := bad || 'category_id'::text;
    elsif c.system = 'other' and note is null then bad := bad || 'note'::text; end if;
  elsif a ->> 'category_id' is not null then
    bad := bad || 'category_id'::text;
  end if;
  if kind in ('owner_in', 'owner_out', 'loan_repayment') and (a ->> 'payee_id' is not null or typed is not null) then bad := bad || 'payee'::text; end if;
  if kind = 'loan_repayment' then
    if l.id is null then bad := bad || 'loan_id'::text;
    elsif paid is not null and paid < l.received_on then bad := bad || 'paid_on'::text; end if;
  elsif a ->> 'loan_id' is not null then
    bad := bad || 'loan_id'::text;
  end if;
  if not private.br_check_files(a -> 'file_paths', me.user_id, key, 3) then bad := bad || 'files'::text; end if;
  if cardinality(bad) > 0 then
    return private.br_finish(key, private.br_invalid(bad) || jsonb_strip_nulls(jsonb_build_object('file', private.br_bad_file(a -> 'file_paths', me.user_id, key, 3))));
  end if;
  problem := private.br_locked(array[paid]);
  if problem is not null then return private.br_finish(key, problem); end if;
  if kind in ('expense', 'other_income') and not c.active then
    return private.br_finish(key, jsonb_build_object('result', 'category_off', 'name', c.name));
  end if;
  if kind = 'loan_repayment' then
    if l.voided_at is not null then return private.br_finish(key, jsonb_build_object('result', 'loan_voided')); end if;
    if private.br_owed(l.id) - (amount - interest) < 0 then
      return private.br_finish(key, jsonb_build_object('result', 'loan_below_zero', 'owed_kobo', private.br_owed(l.id)));
    end if;
    payee := l.lender_payee_id;
  elsif kind in ('expense', 'other_income') then
    look := private.br_find_payee(given_payee, typed);
    if look -> 'problem' is not null then return private.br_finish(key, look -> 'problem'); end if;
    known := coalesce((look ->> 'found')::boolean, false);
    payee := private.br_uuid(look ->> 'id');
  end if;
  if not coalesce((a ->> 'confirm_duplicate')::boolean, false) then
    dupes := private.br_duplicates(kind, paid, amount, payee, ref, typed is not null and not known);
    if jsonb_array_length(dupes) > 0 then return private.br_finish(key, jsonb_build_object('result', 'possible_duplicate', 'matches', dupes)); end if;
  end if;
  if kind in ('expense', 'other_income') and typed is not null and not known then
    payee := private.br_make_payee(typed, case when kind = 'expense' then 'supplier' else 'other' end, me.user_id);
  end if;
  insert into public.br_entries (request_key, kind, direction, paid_on, amount_kobo, category_id, payee_id, method, reference, note, loan_id, interest_kobo, created_by, created_at)
  values (key, kind, case when kind in ('other_income', 'owner_in') then 'in' else 'out' end, paid, amount, case when kind in ('expense', 'other_income') then c.id end,
    payee, a ->> 'method', ref, note, case when kind = 'loan_repayment' then l.id end, case when kind = 'loan_repayment' then interest end, me.user_id, private.clock_now())
  returning * into e;
  perform private.br_save_version(e, 'recorded', null, me.user_id);
  perform private.br_attach(a -> 'file_paths', e.id, null, me.user_id, true);
  return private.br_finish(key, jsonb_build_object('result', 'done', 'record_id', e.id), e.id);
end
$$;

create function private.br_edit_entry(a jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  key uuid := private.br_uuid(a ->> 'request_key');
  early jsonb;
  peek public.br_entries;
  e public.br_entries;
  old public.br_entries;
  l public.br_loans;
  c public.br_categories;
  bad text[];
  paid date := private.br_date(a ->> 'paid_on');
  amount bigint := private.br_int(a ->> 'amount_kobo');
  interest bigint := private.br_int(a ->> 'interest_kobo');
  category uuid := private.br_uuid(a ->> 'category_id');
  given_payee uuid := private.br_uuid(a ->> 'payee_id');
  typed text := private.br_text(a ->> 'new_payee_name');
  ref text := private.br_text(a ->> 'reference');
  note_text text := private.br_text(a ->> 'note');
  why text := private.br_text(a ->> 'reason');
  look jsonb;
  problem jsonb;
  payee uuid;
begin
  early := private.br_begin(key, 'br_edit_entry', a, me.user_id);
  if early is not null then return early; end if;
  select * into peek from public.br_entries x where x.id = private.br_uuid(a ->> 'entry_id');
  if peek.id is null then return private.br_finish(key, private.br_invalid('{entry_id}')); end if;
  if peek.kind = 'loan_received' then return private.br_finish(key, jsonb_build_object('result', 'use_loan', 'loan_id', peek.loan_id)); end if;
  perform private.br_lock_months(array[peek.paid_on, paid, peek.salary_month]);
  if peek.kind = 'loan_repayment' then select * into l from public.br_loans x where x.id = peek.loan_id for update; end if;
  select * into e from public.br_entries x where x.id = peek.id for update;
  old := e;
  if e.version is distinct from private.br_int(a ->> 'expected_version') then return private.br_finish(key, private.br_stale('entry', e.id, e.version)); end if;
  if private.br_month(e.paid_on) <> private.br_month(peek.paid_on) then return private.br_finish(key, private.br_stale('entry', e.id, e.version)); end if;
  if e.voided_at is not null then return private.br_finish(key, jsonb_build_object('result', 'voided')); end if;
  bad := private.br_entry_fields(e.kind, a);
  if why is null or length(why) > 500 then bad := bad || 'reason'::text; end if;
  if e.kind in ('expense', 'other_income') then
    select * into c from public.br_categories x where x.id = category;
    if c.id is null or not private.br_category_fits(e.kind, c.id) then bad := bad || 'category_id'::text;
    elsif c.system = 'other' and note_text is null then bad := bad || 'note'::text; end if;
  elsif a ->> 'category_id' is not null and category is distinct from e.category_id then
    bad := bad || 'category_id'::text;
  end if;
  if e.kind in ('salary', 'loan_repayment', 'owner_in', 'owner_out')
    and (typed is not null or (a ->> 'payee_id' is not null and given_payee is distinct from e.payee_id)) then
    bad := bad || 'payee'::text;
  end if;
  if a ->> 'loan_id' is not null and private.br_uuid(a ->> 'loan_id') is distinct from e.loan_id then bad := bad || 'loan_id'::text; end if;
  if e.kind = 'loan_repayment' and paid is not null and paid < l.received_on then bad := bad || 'paid_on'::text; end if;
  if cardinality(bad) > 0 then return private.br_finish(key, private.br_invalid(bad)); end if;
  problem := private.br_locked(array[e.paid_on, paid, e.salary_month]);
  if problem is not null then return private.br_finish(key, problem); end if;
  if e.kind in ('expense', 'other_income') and not c.active and c.id is distinct from e.category_id then
    return private.br_finish(key, jsonb_build_object('result', 'category_off', 'name', c.name));
  end if;
  if e.kind = 'loan_repayment' then
    if l.voided_at is not null then return private.br_finish(key, jsonb_build_object('result', 'loan_voided')); end if;
    if private.br_owed(l.id, e.id) - (amount - interest) < 0 then
      return private.br_finish(key, jsonb_build_object('result', 'loan_below_zero', 'owed_kobo', private.br_owed(l.id, e.id)));
    end if;
  end if;
  payee := e.payee_id;
  if e.kind in ('expense', 'other_income') then
    if given_payee is not distinct from e.payee_id and typed is null then
      payee := e.payee_id;
    else
      look := private.br_find_payee(given_payee, typed);
      if look -> 'problem' is not null then return private.br_finish(key, look -> 'problem'); end if;
      payee := private.br_uuid(look ->> 'id');
      if typed is not null and payee is null then
        payee := private.br_make_payee(typed, case when e.kind = 'expense' then 'supplier' else 'other' end, me.user_id);
      end if;
    end if;
  end if;
  update public.br_entries x set paid_on = paid, amount_kobo = amount, category_id = case when e.kind in ('expense', 'other_income') then c.id else x.category_id end,
    payee_id = payee, method = a ->> 'method', reference = ref, note = note_text, interest_kobo = case when e.kind = 'loan_repayment' then interest end,
    version = x.version + 1
  where x.id = e.id returning * into e;
  perform private.br_save_version(e, 'edited', why, me.user_id);
  return private.br_finish(key, jsonb_build_object('result', 'done', 'record_id', e.id, 'version', e.version), e.id);
end
$$;

create function private.br_void_entry(a jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  key uuid := private.br_uuid(a ->> 'request_key');
  early jsonb;
  peek public.br_entries;
  e public.br_entries;
  why text := private.br_text(a ->> 'reason');
  problem jsonb;
begin
  early := private.br_begin(key, 'br_void_entry', a, me.user_id);
  if early is not null then return early; end if;
  select * into peek from public.br_entries x where x.id = private.br_uuid(a ->> 'entry_id');
  if peek.id is null then return private.br_finish(key, private.br_invalid('{entry_id}')); end if;
  if peek.kind = 'loan_received' then return private.br_finish(key, jsonb_build_object('result', 'use_loan', 'loan_id', peek.loan_id)); end if;
  perform private.br_lock_months(array[peek.paid_on, peek.salary_month]);
  if peek.kind = 'loan_repayment' then perform 1 from public.br_loans x where x.id = peek.loan_id for update; end if;
  select * into e from public.br_entries x where x.id = peek.id for update;
  if e.version is distinct from private.br_int(a ->> 'expected_version') then return private.br_finish(key, private.br_stale('entry', e.id, e.version)); end if;
  if e.voided_at is not null then return private.br_finish(key, jsonb_build_object('result', 'voided')); end if;
  if why is null or length(why) > 500 then return private.br_finish(key, private.br_invalid('{reason}')); end if;
  problem := private.br_locked(array[e.paid_on, e.salary_month]);
  if problem is not null then return private.br_finish(key, problem); end if;
  update public.br_entries x set voided_at = private.clock_now(), voided_by = me.user_id, void_reason = why, version = x.version + 1 where x.id = e.id returning * into e;
  perform private.br_save_version(e, 'voided', why, me.user_id);
  return private.br_finish(key, jsonb_build_object('result', 'done', 'record_id', e.id, 'version', e.version), e.id);
end
$$;

create function private.br_on_sheet(s public.br_staff, m date) returns boolean
language sql immutable set search_path = ''
as $$ select s.started_on <= (m + interval '1 month' - interval '1 day')::date and (s.left_on is null or s.left_on >= m) $$;

create function private.br_record_salaries(a jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  key uuid := private.br_uuid(a ->> 'request_key');
  early jsonb;
  bad text[] := '{}';
  sm date := private.br_month_arg(a ->> 'salary_month');
  paid date := private.br_date(a ->> 'paid_on');
  lines jsonb := a -> 'lines';
  line jsonb;
  s public.br_staff;
  problem jsonb;
  off jsonb := '[]';
  again jsonb := '[]';
  ids uuid[] := '{}';
  salaries uuid := (select c.id from public.br_categories c where c.system = 'salaries');
  e public.br_entries;
  amount bigint;
  bad_lines jsonb := '[]';
begin
  early := private.br_begin(key, 'br_record_salaries', a, me.user_id);
  if early is not null then return early; end if;
  if sm is null or sm <> private.br_month(sm) or sm > private.br_month(private.br_today()) then bad := bad || 'salary_month'::text; end if;
  if paid is null or paid > private.br_today() then bad := bad || 'paid_on'::text; end if;
  if coalesce(a ->> 'method', '') not in ('transfer', 'cash', 'cheque', 'pos') then bad := bad || 'method'::text; end if;
  if lines is null or jsonb_typeof(lines) <> 'array' or jsonb_array_length(lines) = 0
    or (select count(distinct private.br_uuid(x ->> 'staff_id')) from jsonb_array_elements(lines) x) <> jsonb_array_length(lines) then
    bad := bad || 'lines'::text;
  else
    for line in select x from jsonb_array_elements(lines) x loop
      amount := private.br_int(line ->> 'amount_kobo');
      if private.br_uuid(line ->> 'staff_id') is null or amount is null or amount <= 0 or length(private.br_text(line ->> 'note')) > 500 then
        bad_lines := bad_lines || jsonb_build_array(line ->> 'staff_id');
      end if;
    end loop;
    if jsonb_array_length(bad_lines) > 0 then bad := bad || 'lines'::text; end if;
  end if;
  if cardinality(bad) > 0 then return private.br_finish(key, private.br_invalid(bad) || jsonb_strip_nulls(jsonb_build_object('lines', nullif(bad_lines, '[]')))); end if;
  perform private.br_lock_months(array[sm, paid]);
  perform 1 from public.br_staff x where x.id in (select private.br_uuid(y ->> 'staff_id') from jsonb_array_elements(lines) y) order by x.id for update;
  problem := private.br_locked(array[sm, paid]);
  if problem is not null then return private.br_finish(key, problem); end if;
  for line in select x from jsonb_array_elements(lines) x loop
    select * into s from public.br_staff x where x.id = private.br_uuid(line ->> 'staff_id');
    if s.id is null or not private.br_on_sheet(s, sm) then
      off := off || jsonb_build_array(jsonb_build_object('staff_id', line ->> 'staff_id', 'name', (select p.name from public.br_payees p where p.id = s.payee_id)));
    elsif not coalesce((line ->> 'confirm_second')::boolean, false) and exists (select 1 from public.br_entries x where x.staff_id = s.id and x.salary_month = sm and x.voided_at is null) then
      again := again || jsonb_build_array(jsonb_build_object('staff_id', s.id, 'name', (select p.name from public.br_payees p where p.id = s.payee_id),
        'paid', (select jsonb_agg(jsonb_build_object('amount_kobo', x.amount_kobo, 'paid_on', x.paid_on) order by x.paid_on)
          from public.br_entries x where x.staff_id = s.id and x.salary_month = sm and x.voided_at is null)));
    end if;
  end loop;
  if jsonb_array_length(off) > 0 then return private.br_finish(key, jsonb_build_object('result', 'not_on_sheet', 'people', off)); end if;
  if jsonb_array_length(again) > 0 then return private.br_finish(key, jsonb_build_object('result', 'already_paid', 'people', again)); end if;
  for line in select x from jsonb_array_elements(lines) x loop
    select * into s from public.br_staff x where x.id = private.br_uuid(line ->> 'staff_id');
    insert into public.br_entries (request_key, kind, direction, paid_on, amount_kobo, category_id, payee_id, method, note, salary_month, staff_id, created_by, created_at)
    values (key, 'salary', 'out', paid, private.br_int(line ->> 'amount_kobo'), salaries, s.payee_id, a ->> 'method', private.br_text(line ->> 'note'), sm, s.id, me.user_id, private.clock_now())
    returning * into e;
    perform private.br_save_version(e, 'recorded', null, me.user_id);
    ids := ids || e.id;
  end loop;
  return private.br_finish(key, jsonb_build_object('result', 'done', 'record_id', null, 'entry_ids', to_jsonb(ids),
    'total_kobo', (select sum(x.amount_kobo) from public.br_entries x where x.id = any (ids))));
end
$$;

create function private.br_lender(given uuid, typed text) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  look jsonb;
begin
  if given is null and private.br_text(typed) is null then return private.br_invalid('{lender}'); end if;
  look := private.br_find_payee(given, typed);
  if look -> 'problem' ->> 'result' = 'invalid' or look ->> 'kind' = 'staff' then return private.br_invalid('{lender}'); end if;
  return look -> 'problem';
end
$$;

create function private.br_lender_id(given uuid, typed text, me uuid) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  look jsonb := private.br_find_payee(given, typed);
begin
  if (look ->> 'found')::boolean then return (look ->> 'id')::uuid; end if;
  return private.br_make_payee(typed, 'lender', me);
end
$$;

create function private.br_record_loan(a jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  key uuid := private.br_uuid(a ->> 'request_key');
  early jsonb;
  bad text[] := '{}';
  received date := private.br_date(a ->> 'received_on');
  amount bigint := private.br_int(a ->> 'amount_kobo');
  given uuid := private.br_uuid(a ->> 'lender_payee_id');
  typed text := private.br_text(a ->> 'new_lender_name');
  problem jsonb;
  l public.br_loans;
  e public.br_entries;
begin
  early := private.br_begin(key, 'br_record_loan', a, me.user_id);
  if early is not null then return early; end if;
  if received is null or received > private.br_today() then bad := bad || 'received_on'::text; end if;
  if amount is null or amount <= 0 then bad := bad || 'amount_kobo'::text; end if;
  if coalesce(a ->> 'method', '') not in ('transfer', 'cash', 'cheque', 'pos') then bad := bad || 'method'::text; end if;
  if length(private.br_text(a ->> 'terms_note')) > 1000 then bad := bad || 'terms_note'::text; end if;
  if not private.br_check_files(a -> 'file_paths', me.user_id, key, 3) then bad := bad || 'files'::text; end if;
  problem := private.br_lender(given, typed);
  if problem ->> 'result' = 'invalid' then bad := bad || 'lender'::text; end if;
  if cardinality(bad) > 0 then
    return private.br_finish(key, private.br_invalid(bad) || jsonb_strip_nulls(jsonb_build_object('file', private.br_bad_file(a -> 'file_paths', me.user_id, key, 3))));
  end if;
  perform private.br_lock_months(array[received]);
  if private.br_locked(array[received]) is not null then return private.br_finish(key, private.br_locked(array[received])); end if;
  if problem is not null then return private.br_finish(key, problem); end if;
  insert into public.br_loans (lender_payee_id, received_on, amount_kobo, method, terms_note, created_by, created_at)
  values (private.br_lender_id(given, typed, me.user_id), received, amount, a ->> 'method', private.br_text(a ->> 'terms_note'), me.user_id, private.clock_now())
  returning * into l;
  insert into public.br_entries (request_key, kind, direction, paid_on, amount_kobo, payee_id, method, loan_id, created_by, created_at)
  values (key, 'loan_received', 'in', l.received_on, l.amount_kobo, l.lender_payee_id, l.method, l.id, me.user_id, private.clock_now()) returning * into e;
  perform private.br_save_version(e, 'recorded', null, me.user_id);
  perform private.br_history('br_loans', l.id, 'created', null, to_jsonb(l), null, me.user_id);
  perform private.br_attach(a -> 'file_paths', null, l.id, me.user_id, true);
  return private.br_finish(key, jsonb_build_object('result', 'done', 'record_id', l.id), l.id);
end
$$;

create function private.br_edit_loan(a jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  key uuid := private.br_uuid(a ->> 'request_key');
  early jsonb;
  bad text[] := '{}';
  peek public.br_loans;
  l public.br_loans;
  before public.br_loans;
  e public.br_entries;
  received date := private.br_date(a ->> 'received_on');
  amount bigint := private.br_int(a ->> 'amount_kobo');
  given uuid := private.br_uuid(a ->> 'lender_payee_id');
  typed text := private.br_text(a ->> 'new_lender_name');
  why text := private.br_text(a ->> 'reason');
  problem jsonb;
  lender uuid;
  repaid bigint;
  first_paid date;
begin
  early := private.br_begin(key, 'br_edit_loan', a, me.user_id);
  if early is not null then return early; end if;
  select * into peek from public.br_loans x where x.id = private.br_uuid(a ->> 'loan_id');
  if peek.id is null then return private.br_finish(key, private.br_invalid('{loan_id}')); end if;
  perform private.br_lock_months(array[peek.received_on, received]);
  select * into l from public.br_loans x where x.id = peek.id for update;
  before := l;
  if l.version is distinct from private.br_int(a ->> 'expected_version') or private.br_month(l.received_on) <> private.br_month(peek.received_on) then
    return private.br_finish(key, private.br_stale('loan', l.id, l.version));
  end if;
  if l.voided_at is not null then return private.br_finish(key, jsonb_build_object('result', 'voided')); end if;
  select coalesce(sum(x.amount_kobo - x.interest_kobo), 0), min(x.paid_on) into repaid, first_paid
  from public.br_entries x where x.loan_id = l.id and x.kind = 'loan_repayment' and x.voided_at is null;
  if received is null or received > private.br_today() or (first_paid is not null and received > first_paid) then bad := bad || 'received_on'::text; end if;
  if amount is null or amount <= 0 then bad := bad || 'amount_kobo'::text; end if;
  if coalesce(a ->> 'method', '') not in ('transfer', 'cash', 'cheque', 'pos') then bad := bad || 'method'::text; end if;
  if length(private.br_text(a ->> 'terms_note')) > 1000 then bad := bad || 'terms_note'::text; end if;
  if why is null or length(why) > 500 then bad := bad || 'reason'::text; end if;
  problem := private.br_lender(given, typed);
  if problem ->> 'result' = 'invalid' then bad := bad || 'lender'::text; end if;
  if cardinality(bad) > 0 then return private.br_finish(key, private.br_invalid(bad)); end if;
  if private.br_locked(array[l.received_on, received]) is not null then return private.br_finish(key, private.br_locked(array[l.received_on, received])); end if;
  if amount < repaid then return private.br_finish(key, jsonb_build_object('result', 'below_repaid', 'repaid_kobo', repaid)); end if;
  if problem is not null and (given is distinct from l.lender_payee_id or typed is not null) then return private.br_finish(key, problem); end if;
  if (typed is not null and private.br_uuid(private.br_find_payee(null, typed) ->> 'id') is distinct from l.lender_payee_id)
    or (typed is null and given is distinct from l.lender_payee_id) then
    if first_paid is not null then return private.br_finish(key, jsonb_build_object('result', 'has_repayments')); end if;
    lender := private.br_lender_id(given, typed, me.user_id);
  else
    lender := l.lender_payee_id;
  end if;
  update public.br_loans x set lender_payee_id = lender, received_on = received, amount_kobo = amount, method = a ->> 'method',
    terms_note = private.br_text(a ->> 'terms_note'), version = x.version + 1 where x.id = l.id returning * into l;
  select * into e from public.br_entries x where x.loan_id = l.id and x.kind = 'loan_received' for update;
  update public.br_entries x set paid_on = l.received_on, amount_kobo = l.amount_kobo, payee_id = l.lender_payee_id, method = l.method, version = x.version + 1
  where x.id = e.id returning * into e;
  perform private.br_save_version(e, 'edited', why, me.user_id);
  perform private.br_history('br_loans', l.id, 'edited', to_jsonb(before), to_jsonb(l), why, me.user_id);
  return private.br_finish(key, jsonb_build_object('result', 'done', 'record_id', l.id, 'version', l.version), l.id);
end
$$;

create function private.br_void_loan(a jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  key uuid := private.br_uuid(a ->> 'request_key');
  early jsonb;
  peek public.br_loans;
  l public.br_loans;
  before public.br_loans;
  e public.br_entries;
  why text := private.br_text(a ->> 'reason');
begin
  early := private.br_begin(key, 'br_void_loan', a, me.user_id);
  if early is not null then return early; end if;
  select * into peek from public.br_loans x where x.id = private.br_uuid(a ->> 'loan_id');
  if peek.id is null then return private.br_finish(key, private.br_invalid('{loan_id}')); end if;
  perform private.br_lock_months(array[peek.received_on]);
  select * into l from public.br_loans x where x.id = peek.id for update;
  before := l;
  if l.version is distinct from private.br_int(a ->> 'expected_version') or private.br_month(l.received_on) <> private.br_month(peek.received_on) then
    return private.br_finish(key, private.br_stale('loan', l.id, l.version));
  end if;
  if l.voided_at is not null then return private.br_finish(key, jsonb_build_object('result', 'voided')); end if;
  if why is null or length(why) > 500 then return private.br_finish(key, private.br_invalid('{reason}')); end if;
  if private.br_locked(array[l.received_on]) is not null then return private.br_finish(key, private.br_locked(array[l.received_on])); end if;
  if exists (select 1 from public.br_entries x where x.loan_id = l.id and x.kind = 'loan_repayment' and x.voided_at is null) then
    return private.br_finish(key, jsonb_build_object('result', 'has_repayments'));
  end if;
  update public.br_loans x set voided_at = private.clock_now(), voided_by = me.user_id, void_reason = why, version = x.version + 1 where x.id = l.id returning * into l;
  select * into e from public.br_entries x where x.loan_id = l.id and x.kind = 'loan_received' for update;
  update public.br_entries x set voided_at = l.voided_at, voided_by = me.user_id, void_reason = why, version = x.version + 1 where x.id = e.id returning * into e;
  perform private.br_save_version(e, 'voided', why, me.user_id);
  perform private.br_history('br_loans', l.id, 'voided', to_jsonb(before), to_jsonb(l), why, me.user_id);
  return private.br_finish(key, jsonb_build_object('result', 'done', 'record_id', l.id, 'version', l.version), l.id);
end
$$;

create function private.br_file_target(entry uuid, loan uuid, out months date[], out kind text, out problem jsonb)
language plpgsql stable security definer set search_path = ''
as $$
declare
  e public.br_entries;
  l public.br_loans;
begin
  problem := null;
  if (entry is null) = (loan is null) then problem := private.br_invalid('{record}'); return; end if;
  if entry is not null then
    select * into e from public.br_entries x where x.id = entry;
    if e.id is null then problem := private.br_invalid('{record}'); return; end if;
    if e.kind = 'loan_received' then problem := jsonb_build_object('result', 'use_loan', 'loan_id', e.loan_id); return; end if;
    months := array[e.paid_on, e.salary_month];
    kind := 'entry';
  else
    select * into l from public.br_loans x where x.id = loan;
    if l.id is null then problem := private.br_invalid('{record}'); return; end if;
    months := array[l.received_on];
    kind := 'loan';
  end if;
end
$$;

create function private.br_file_change(a jsonb, entry uuid, loan uuid, fn text, key uuid, me public.admins, adding boolean, file public.br_files) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  t record;
  e public.br_entries;
  l public.br_loans;
  version int;
  voided boolean;
  months date[];
  why text := private.br_text(a ->> 'reason');
  room int;
  problem jsonb;
  after public.br_files;
begin
  select * into t from private.br_file_target(entry, loan);
  if t.problem is not null then return private.br_finish(key, t.problem); end if;
  perform private.br_lock_months(t.months);
  if entry is not null then
    select * into e from public.br_entries x where x.id = entry for update;
    version := e.version; voided := e.voided_at is not null; months := array[e.paid_on, e.salary_month];
  else
    select * into l from public.br_loans x where x.id = loan for update;
    version := l.version; voided := l.voided_at is not null; months := array[l.received_on];
  end if;
  if version is distinct from private.br_int(a ->> 'expected_version')
    or (select array_agg(distinct private.br_month(x) order by private.br_month(x)) from unnest(months) x where x is not null)
      is distinct from (select array_agg(distinct private.br_month(x) order by private.br_month(x)) from unnest(t.months) x where x is not null) then
    return private.br_finish(key, private.br_stale(t.kind, coalesce(entry, loan), version));
  end if;
  if voided then return private.br_finish(key, jsonb_build_object('result', 'voided')); end if;
  if adding then
    room := 3 - (select count(*) from public.br_files f where (f.entry_id = entry or f.loan_id = loan) and f.removed_at is null)::int;
    if a -> 'paths' is null or jsonb_typeof(a -> 'paths') <> 'array' or jsonb_array_length(a -> 'paths') = 0
      or not private.br_check_files(a -> 'paths', me.user_id, key, room) then
      return private.br_finish(key, private.br_invalid('{files}') || jsonb_strip_nulls(jsonb_build_object('file',
        coalesce(private.br_bad_file(a -> 'paths', me.user_id, key, room), jsonb_build_object('problem', 'none_given')))));
    end if;
  else
    select * into file from public.br_files x where x.id = file.id;
    if file.removed_at is not null then return private.br_finish(key, private.br_stale(t.kind, coalesce(entry, loan), version)); end if;
    if why is null or length(why) > 500 then return private.br_finish(key, private.br_invalid('{reason}')); end if;
  end if;
  problem := private.br_locked(months);
  if problem is not null then return private.br_finish(key, problem); end if;
  if adding then
    perform private.br_attach(a -> 'paths', entry, loan, me.user_id, true);
  else
    update public.br_files x set removed_at = private.clock_now(), removed_by = me.user_id, remove_reason = why where x.id = file.id returning * into after;
    perform private.br_history('br_files', file.id, 'file_removed', to_jsonb(file), to_jsonb(after), why, me.user_id);
  end if;
  if entry is not null then
    update public.br_entries x set version = x.version + 1 where x.id = entry returning x.version into version;
  else
    update public.br_loans x set version = x.version + 1 where x.id = loan returning x.version into version;
  end if;
  return private.br_finish(key, jsonb_build_object('result', 'done', 'record_id', coalesce(entry, loan), 'version', version), coalesce(entry, loan));
end
$$;

create function private.br_add_files(a jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  key uuid := private.br_uuid(a ->> 'request_key');
  early jsonb;
begin
  early := private.br_begin(key, 'br_add_files', a, me.user_id);
  if early is not null then return early; end if;
  return private.br_file_change(a, private.br_uuid(a ->> 'entry_id'), private.br_uuid(a ->> 'loan_id'), 'br_add_files', key, me, true, null);
end
$$;

create function private.br_remove_file(a jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  key uuid := private.br_uuid(a ->> 'request_key');
  early jsonb;
  f public.br_files;
begin
  early := private.br_begin(key, 'br_remove_file', a, me.user_id);
  if early is not null then return early; end if;
  select * into f from public.br_files x where x.id = private.br_uuid(a ->> 'file_id');
  if f.id is null then return private.br_finish(key, private.br_invalid('{file_id}')); end if;
  return private.br_file_change(a, f.entry_id, f.loan_id, 'br_remove_file', key, me, false, f);
end
$$;

create function private.br_sale_rows(from_day date, to_day date)
returns table (source text, line_kind text, id uuid, order_id uuid, order_ref text, party text, day date, counted_kobo bigint)
language sql stable security definer set search_path = ''
as $$
  select 'distributor', 'payment', c.id, o.id, o.invoice_number, d.business_name, c.credit_date, c.amount_kobo
  from public.payment_credits c join public.orders o on o.id = c.order_id join public.distributors d on d.id = o.distributor_id
  where c.voided_at is null and c.credit_date between from_day and to_day
  union all
  select 'distributor', 'refund', r.id, o.id, o.invoice_number, d.business_name, r.refund_date, -r.amount_kobo
  from public.refunds r join public.orders o on o.id = r.order_id join public.distributors d on d.id = o.distributor_id
  where r.refund_date between from_day and to_day
  union all
  select 'supermarket', 'payment', p.id, o.id, o.invoice_number, a.name, p.received_on, p.amount_kobo
  from public.sm_payments p join public.sm_orders o on o.id = p.order_id join public.sm_accounts a on a.id = o.account_id
  where p.voided_at is null and p.received_on between from_day and to_day
  union all
  select 'supermarket', 'refund', r.id, o.id, o.invoice_number, a.name, r.refunded_on, -r.amount_kobo
  from public.sm_refunds r join public.sm_orders o on o.id = r.order_id join public.sm_accounts a on a.id = o.account_id
  where r.voided_at is null and r.refunded_on between from_day and to_day
$$;

create function private.br_payout_rows(from_day date, to_day date)
returns table (line_kind text, id uuid, payout_id uuid, distributor text, day date, counted_kobo bigint)
language sql stable security definer set search_path = ''
as $$
  select 'payout', p.id, p.id, d.business_name, p.paid_on, p.total_kobo
  from public.distributor_payouts p join public.distributors d on d.id = p.distributor_id
  where p.voided_at is null and p.paid_on between from_day and to_day
  union all
  select 'kept_' || s.kind, s.id, p.id, d.business_name, p.paid_on, case s.kind when 'share' then s.amount_kobo else -s.amount_kobo end
  from public.sm_adjustment_settlements s join public.distributor_payouts p on p.id = s.payout_id join public.distributors d on d.id = p.distributor_id
  where s.undone_at is null and p.voided_at is not null and p.paid_on between from_day and to_day
$$;

create function private.br_kept_payouts(from_day date, to_day date) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('payout_id', p.id, 'distributor', d.business_name, 'day', p.paid_on, 'total_kobo', p.total_kobo,
    'void_reason', p.void_reason, 'got_this_money', true, 'counted_kobo', (select coalesce(sum(case s.kind when 'share' then s.amount_kobo else -s.amount_kobo end), 0)
      from public.sm_adjustment_settlements s where s.payout_id = p.id and s.undone_at is null)) order by p.paid_on, p.id), '[]')
  from public.distributor_payouts p join public.distributors d on d.id = p.distributor_id
  where p.voided_at is not null and p.paid_on between from_day and to_day
    and exists (select 1 from public.sm_adjustment_settlements s where s.payout_id = p.id and s.undone_at is null)
$$;

create function private.br_counted(e public.br_entries, figure text) returns bigint
language sql immutable set search_path = ''
as $$
  select case
    when e.voided_at is not null then 0
    when figure = 'interest' then e.interest_kobo
    else e.amount_kobo end
$$;

create function private.br_in_figure(e public.br_entries, figure text) returns boolean
language sql immutable set search_path = ''
as $$
  select case figure
    when 'expense' then e.kind in ('expense', 'salary')
    when 'other_income' then e.kind = 'other_income'
    when 'interest' then e.kind = 'loan_repayment' and e.interest_kobo > 0
    when 'repayments' then e.kind = 'loan_repayment'
    when 'loan_received' then e.kind = 'loan_received'
    when 'owner_in' then e.kind = 'owner_in'
    when 'owner_out' then e.kind = 'owner_out'
    else false end
$$;

create function private.br_entry_sum(from_day date, to_day date, figure text) returns bigint
language sql stable security definer set search_path = ''
as $$
  select coalesce(sum(private.br_counted(e, figure)), 0)::bigint from public.br_entries e
  where e.voided_at is null and e.paid_on between from_day and to_day and private.br_in_figure(e, figure)
$$;

create function private.br_figures(from_day date, to_day date) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  sd bigint;
  ss bigint;
  po bigint;
  oi bigint := private.br_entry_sum(from_day, to_day, 'other_income');
  ex bigint := private.br_entry_sum(from_day, to_day, 'expense');
  it bigint := private.br_entry_sum(from_day, to_day, 'interest');
  lr bigint := private.br_entry_sum(from_day, to_day, 'loan_received');
  rp bigint := private.br_entry_sum(from_day, to_day, 'repayments');
  oin bigint := private.br_entry_sum(from_day, to_day, 'owner_in');
  oout bigint := private.br_entry_sum(from_day, to_day, 'owner_out');
begin
  select coalesce(sum(r.counted_kobo) filter (where r.source = 'distributor'), 0), coalesce(sum(r.counted_kobo) filter (where r.source = 'supermarket'), 0)
  into sd, ss from private.br_sale_rows(from_day, to_day) r;
  select coalesce(sum(r.counted_kobo), 0) into po from private.br_payout_rows(from_day, to_day) r;
  return jsonb_build_object(
    'sales_distributor', sd, 'sales_supermarket', ss, 'sales', sd + ss, 'other_income', oi, 'income', sd + ss + oi,
    'expenses', ex, 'payouts', po, 'interest', it, 'spending', ex + po + it, 'profit', sd + ss + oi - ex - po - it,
    'loan_received', lr, 'repayments', rp, 'owner_in', oin, 'owner_out', oout,
    'cash_in', sd + ss + oi + lr + oin, 'cash_out', ex + po + rp + oout, 'net_cash', sd + ss + oi + lr + oin - (ex + po + rp + oout));
end
$$;

create function private.br_month_end(m date) returns date
language sql immutable set search_path = ''
as $$ select (m + interval '1 month' - interval '1 day')::date $$;

create function private.br_month_data(m date) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('sales_distributor', f -> 'sales_distributor', 'sales_supermarket', f -> 'sales_supermarket', 'payouts', f -> 'payouts')
  from private.br_figures(m, private.br_month_end(m)) f
$$;

create function private.br_changed(m date) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select case when prev.data is null or private.br_month_data(br_changed.m) = prev.data then null else jsonb_build_object(
    'sales_distributor', (now_data ->> 'sales_distributor')::bigint - (prev.data ->> 'sales_distributor')::bigint,
    'sales_supermarket', (now_data ->> 'sales_supermarket')::bigint - (prev.data ->> 'sales_supermarket')::bigint,
    'payouts', (now_data ->> 'payouts')::bigint - (prev.data ->> 'payouts')::bigint) end
  from (select private.br_month_data(br_changed.m) as now_data) n
  left join lateral (select e.data from public.br_month_events e where e.month = br_changed.m and e.action = 'locked' order by e.at desc, e.id desc limit 1) prev on true
$$;

create function private.br_status(m date) returns text
language sql stable security definer set search_path = ''
as $$
  select case when coalesce((select x.locked from public.br_months x where x.month = br_status.m), false) then 'locked'
    when exists (select 1 from public.br_month_events e where e.month = br_status.m) then 'reopened' else 'open' end
$$;

create function private.br_events(m date) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('action', e.action, 'reason', e.reason, 'by', private.br_who(e.by), 'at', e.at) order by e.at, e.id), '[]')
  from public.br_month_events e where e.month = br_events.m
$$;

create function private.br_lock_month(a jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  key uuid := private.br_uuid(a ->> 'request_key');
  early jsonb;
  m date := private.br_month_arg(a ->> 'month');
  mrow public.br_months;
  current_version int;
begin
  early := private.br_begin(key, 'br_lock_month', a, me.user_id);
  if early is not null then return early; end if;
  if m is null or m <> private.br_month(m) or m > private.br_month(private.br_today()) then return private.br_finish(key, private.br_invalid('{month}')); end if;
  perform private.br_lock_months(array[m]);
  select * into mrow from public.br_months x where x.month = m for update;
  current_version := coalesce(mrow.version, 0);
  if current_version is distinct from private.br_int(a ->> 'expected_version') or coalesce(mrow.locked, false) then
    return private.br_finish(key, private.br_month_stale(m, current_version));
  end if;
  insert into public.br_months (month, locked, version) values (m, true, 1)
  on conflict (month) do update set locked = true, version = public.br_months.version + 1 returning * into mrow;
  insert into public.br_month_events (month, action, data, by, at) values (m, 'locked', private.br_month_data(m), me.user_id, private.clock_now());
  return private.br_finish(key, jsonb_build_object('result', 'done', 'month', to_char(m, 'YYYY-MM'), 'version', mrow.version));
end
$$;

create function private.br_reopen_month(a jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  key uuid := private.br_uuid(a ->> 'request_key');
  early jsonb;
  m date := private.br_month_arg(a ->> 'month');
  why text := private.br_text(a ->> 'reason');
  mrow public.br_months;
begin
  early := private.br_begin(key, 'br_reopen_month', a, me.user_id);
  if early is not null then return early; end if;
  if m is null or m <> private.br_month(m) then return private.br_finish(key, private.br_invalid('{month}')); end if;
  perform private.br_lock_months(array[m]);
  select * into mrow from public.br_months x where x.month = m for update;
  if coalesce(mrow.version, 0) is distinct from private.br_int(a ->> 'expected_version') or not coalesce(mrow.locked, false) then
    return private.br_finish(key, private.br_month_stale(m, coalesce(mrow.version, 0)));
  end if;
  if why is null or length(why) > 500 then return private.br_finish(key, private.br_invalid('{reason}')); end if;
  update public.br_months x set locked = false, version = x.version + 1 where x.month = m returning * into mrow;
  insert into public.br_month_events (month, action, reason, by, at) values (m, 'reopened', why, me.user_id, private.clock_now());
  return private.br_finish(key, jsonb_build_object('result', 'done', 'month', to_char(m, 'YYYY-MM'), 'version', mrow.version));
end
$$;

create function private.br_save_category(a jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  key uuid := private.br_uuid(a ->> 'request_key');
  early jsonb;
  cat_ref uuid := private.br_uuid(a ->> 'category_id');
  nm text := private.br_text(a ->> 'name');
  want_active boolean := coalesce((a ->> 'active')::boolean, true);
  c public.br_categories;
  before public.br_categories;
  g uuid;
begin
  early := private.br_begin(key, 'br_save_category', a, me.user_id);
  if early is not null then return early; end if;
  if nm is null or length(nm) > 80 then return private.br_finish(key, private.br_invalid('{name}')); end if;
  if cat_ref is null then
    g := private.br_uuid(a ->> 'group_id');
    if not exists (select 1 from public.br_category_groups x where x.id = g) then return private.br_finish(key, private.br_invalid('{group_id}')); end if;
    perform pg_advisory_xact_lock(5006, hashtext(g::text || private.br_name_key(nm)));
    if exists (select 1 from public.br_categories x where x.group_id = g and x.name_key = private.br_name_key(nm)) then
      return private.br_finish(key, jsonb_build_object('result', 'duplicate', 'fields', jsonb_build_array('name')));
    end if;
    insert into public.br_categories (group_id, name, name_key) values (g, nm, private.br_name_key(nm)) returning * into c;
    perform private.br_history('br_categories', c.id, 'created', null, to_jsonb(c), null, me.user_id);
    return private.br_finish(key, jsonb_build_object('result', 'done', 'record_id', c.id, 'version', c.version), c.id);
  end if;
  select * into c from public.br_categories x where x.id = cat_ref for update;
  if c.id is null then return private.br_finish(key, private.br_invalid('{category_id}')); end if;
  before := c;
  if c.version is distinct from private.br_int(a ->> 'expected_version') then return private.br_finish(key, private.br_stale('br_categories', c.id, c.version)); end if;
  if c.system is not null and (a ->> 'active')::boolean is false then return private.br_finish(key, private.br_invalid('{active}')); end if;
  perform pg_advisory_xact_lock(5006, hashtext(c.group_id::text || private.br_name_key(nm)));
  if exists (select 1 from public.br_categories x where x.group_id = c.group_id and x.name_key = private.br_name_key(nm) and x.id <> c.id) then
    return private.br_finish(key, jsonb_build_object('result', 'duplicate', 'fields', jsonb_build_array('name')));
  end if;
  update public.br_categories x set name = nm, name_key = private.br_name_key(nm), active = coalesce((a ->> 'active')::boolean, x.active), version = x.version + 1 where x.id = c.id returning * into c;
  perform private.br_history('br_categories', c.id,
    case when before.active and not c.active then 'switched_off' when not before.active and c.active then 'switched_on' else 'edited' end,
    to_jsonb(before), to_jsonb(c), null, me.user_id);
  return private.br_finish(key, jsonb_build_object('result', 'done', 'record_id', c.id, 'version', c.version), c.id);
end
$$;

create function private.br_save_payee(a jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  key uuid := private.br_uuid(a ->> 'request_key');
  early jsonb;
  payee_ref uuid := private.br_uuid(a ->> 'payee_id');
  nm text := private.br_text(a ->> 'name');
  kind_text text := a ->> 'kind';
  note_text text := private.br_text(a ->> 'note');
  want_active boolean := coalesce((a ->> 'active')::boolean, true);
  p public.br_payees;
  before public.br_payees;
  bad text[] := '{}';
begin
  early := private.br_begin(key, 'br_save_payee', a, me.user_id);
  if early is not null then return early; end if;
  if nm is null or length(nm) > 120 then bad := bad || 'name'::text; end if;
  if kind_text is null or kind_text not in ('supplier', 'lender', 'other') then bad := bad || 'kind'::text; end if;
  if length(note_text) > 500 then bad := bad || 'note'::text; end if;
  if cardinality(bad) > 0 then return private.br_finish(key, private.br_invalid(bad)); end if;
  if payee_ref is null then
    insert into public.br_payees (name, name_key, kind, note) values (nm, private.br_name_key(nm), kind_text, note_text)
    on conflict (name_key) do nothing returning * into p;
    if p.id is null then return private.br_finish(key, jsonb_build_object('result', 'duplicate', 'fields', jsonb_build_array('name'))); end if;
    perform private.br_history('br_payees', p.id, 'created', null, to_jsonb(p), null, me.user_id);
    return private.br_finish(key, jsonb_build_object('result', 'done', 'record_id', p.id, 'version', p.version), p.id);
  end if;
  select * into p from public.br_payees x where x.id = payee_ref for update;
  if p.id is null then return private.br_finish(key, private.br_invalid('{payee_id}')); end if;
  if p.kind = 'staff' then return private.br_finish(key, jsonb_build_object('result', 'staff_payee')); end if;
  before := p;
  if p.version is distinct from private.br_int(a ->> 'expected_version') then return private.br_finish(key, private.br_stale('br_payees', p.id, p.version)); end if;
  perform pg_advisory_xact_lock(5007, hashtext(private.br_name_key(nm)));
  if exists (select 1 from public.br_payees x where x.name_key = private.br_name_key(nm) and x.id <> p.id) then
    return private.br_finish(key, jsonb_build_object('result', 'duplicate', 'fields', jsonb_build_array('name')));
  end if;
  update public.br_payees x set name = nm, name_key = private.br_name_key(nm), kind = kind_text, note = note_text, active = coalesce((a ->> 'active')::boolean, x.active), version = x.version + 1
  where x.id = p.id returning * into p;
  perform private.br_history('br_payees', p.id,
    case when before.active and not p.active then 'switched_off' when not before.active and p.active then 'switched_on' else 'edited' end,
    to_jsonb(before), to_jsonb(p), null, me.user_id);
  return private.br_finish(key, jsonb_build_object('result', 'done', 'record_id', p.id, 'version', p.version), p.id);
end
$$;

create function private.br_save_staff(a jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  key uuid := private.br_uuid(a ->> 'request_key');
  early jsonb;
  staff_ref uuid := private.br_uuid(a ->> 'staff_id');
  nm text := private.br_text(a ->> 'name');
  role_text text := private.br_text(a ->> 'role_title');
  pay bigint := private.br_int(a ->> 'usual_pay_kobo');
  started date := private.br_date(a ->> 'started_on');
  left_month date := private.br_month_arg(a ->> 'left_on');
  why text := private.br_text(a ->> 'reason');
  bad text[] := '{}';
  s public.br_staff;
  before jsonb;
  p public.br_payees;
begin
  early := private.br_begin(key, 'br_save_staff', a, me.user_id);
  if early is not null then return early; end if;
  if nm is null or length(nm) > 120 then bad := bad || 'name'::text; end if;
  if length(role_text) > 80 then bad := bad || 'role_title'::text; end if;
  if pay is null or pay <= 0 then bad := bad || 'usual_pay_kobo'::text; end if;
  if started is null then bad := bad || 'started_on'::text; end if;
  if a ->> 'left_on' is not null and (left_month is null or left_month <> private.br_month(left_month) or (started is not null and left_month < private.br_month(started))) then
    bad := bad || 'left_on'::text;
  end if;
  if length(why) > 500 then bad := bad || 'reason'::text; end if;
  if cardinality(bad) > 0 then return private.br_finish(key, private.br_invalid(bad)); end if;
  if staff_ref is null then
    insert into public.br_payees (name, name_key, kind) values (nm, private.br_name_key(nm), 'staff') on conflict (name_key) do nothing returning * into p;
    if p.id is null then return private.br_finish(key, jsonb_build_object('result', 'duplicate', 'fields', jsonb_build_array('name'))); end if;
    insert into public.br_staff (payee_id, role_title, usual_pay_kobo, started_on, left_on) values (p.id, role_text, pay, started, left_month) returning * into s;
    perform private.br_history('br_payees', p.id, 'created', null, to_jsonb(p), null, me.user_id);
    perform private.br_history('br_staff', s.id, 'created', null, to_jsonb(s) || jsonb_build_object('name', p.name), null, me.user_id);
    return private.br_finish(key, jsonb_build_object('result', 'done', 'record_id', s.id, 'version', s.version), s.id);
  end if;
  select * into s from public.br_staff x where x.id = staff_ref for update;
  if s.id is null then return private.br_finish(key, private.br_invalid('{staff_id}')); end if;
  select * into p from public.br_payees x where x.id = s.payee_id for update;
  before := to_jsonb(s) || jsonb_build_object('name', p.name);
  if s.version is distinct from private.br_int(a ->> 'expected_version') then return private.br_finish(key, private.br_stale('br_staff', s.id, s.version)); end if;
  if pay <> s.usual_pay_kobo and why is null then return private.br_finish(key, private.br_invalid('{reason}')); end if;
  perform pg_advisory_xact_lock(5007, hashtext(private.br_name_key(nm)));
  if exists (select 1 from public.br_payees x where x.name_key = private.br_name_key(nm) and x.id <> p.id) then
    return private.br_finish(key, jsonb_build_object('result', 'duplicate', 'fields', jsonb_build_array('name')));
  end if;
  if exists (select 1 from public.br_entries e where e.staff_id = s.id and e.voided_at is null
    and (e.salary_month < private.br_month(started) or (left_month is not null and e.salary_month > left_month))) then
    return private.br_finish(key, private.br_invalid('{started_on,left_on}') || jsonb_build_object('name', p.name,
      'month', (select to_char(min(e.salary_month), 'YYYY-MM') from public.br_entries e where e.staff_id = s.id and e.voided_at is null
        and (e.salary_month < private.br_month(started) or (left_month is not null and e.salary_month > left_month)))));
  end if;
  if p.name is distinct from nm then
    update public.br_payees x set name = nm, name_key = private.br_name_key(nm), version = x.version + 1 where x.id = p.id returning * into p;
    perform private.br_history('br_payees', p.id, 'edited', jsonb_build_object('name', before ->> 'name'), jsonb_build_object('name', p.name), null, me.user_id);
  end if;
  update public.br_staff x set role_title = role_text, usual_pay_kobo = pay, started_on = started, left_on = left_month, version = x.version + 1
  where x.id = s.id returning * into s;
  perform private.br_history('br_staff', s.id, 'edited', before, to_jsonb(s) || jsonb_build_object('name', p.name),
    case when (before ->> 'usual_pay_kobo')::bigint <> s.usual_pay_kobo then why end, me.user_id);
  return private.br_finish(key, jsonb_build_object('result', 'done', 'record_id', s.id, 'version', s.version), s.id);
end
$$;

create function private.br_need_admin() returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
end
$$;

create function private.br_entry_json(e public.br_entries, figure text) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('id', e.id, 'kind', e.kind, 'direction', e.direction, 'paid_on', e.paid_on, 'amount_kobo', e.amount_kobo,
    'interest_kobo', e.interest_kobo, 'counted_kobo', private.br_counted(e, coalesce(figure, '')), 'category_id', e.category_id, 'category', c.name,
    'group_id', g.id, 'group', g.name, 'payee_id', e.payee_id, 'payee', p.name, 'method', e.method, 'reference', e.reference, 'note', e.note,
    'salary_month', e.salary_month, 'staff_id', e.staff_id, 'loan_id', e.loan_id, 'version', e.version, 'voided', e.voided_at is not null,
    'void_reason', e.void_reason, 'files', (select count(*) from public.br_files f where f.entry_id = e.id and f.removed_at is null))
  from (select 1) one left join public.br_categories c on c.id = e.category_id left join public.br_category_groups g on g.id = c.group_id
    left join public.br_payees p on p.id = e.payee_id
$$;

create function public.admin_br_entries(filters jsonb default '{}', figure text default null, page int default 1) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  f jsonb := coalesce(filters, '{}');
  m date := private.br_month_arg(f ->> 'month');
  sm date := private.br_month_arg(f ->> 'salary_month');
  q text := private.br_name_key(f ->> 'search');
  show_voided boolean := figure is null and coalesce((f ->> 'show_voided')::boolean, false);
  size int := 25;
begin
  perform private.br_need_admin();
  if (f ->> 'month' is not null and m is null) or (figure is not null and m is null) or m <> private.br_month(m) then
    return private.br_invalid('{month}');
  end if;
  if (f ->> 'salary_month' is not null and sm is null) or sm <> private.br_month(sm) then
    return private.br_invalid('{salary_month}');
  end if;
  if figure is not null and figure not in ('expense', 'other_income', 'interest', 'repayments', 'loan_received', 'owner_in', 'owner_out') then
    return private.br_invalid('{figure}');
  end if;
  return (with matched as (
    select e as r, e.id, e.paid_on, e.created_at from public.br_entries e
      left join public.br_categories c on c.id = e.category_id left join public.br_payees p on p.id = e.payee_id
    where (show_voided or e.voided_at is null)
      and (figure is null or private.br_in_figure(e, figure))
      and (m is null or (e.paid_on between m and private.br_month_end(m)))
      and (f ->> 'kind' is null or e.kind = f ->> 'kind')
      and (f ->> 'category_id' is null or e.category_id = private.br_uuid(f ->> 'category_id'))
      and (f ->> 'group_id' is null or c.group_id = private.br_uuid(f ->> 'group_id'))
      and (f ->> 'payee_id' is null or e.payee_id = private.br_uuid(f ->> 'payee_id'))
      and (f ->> 'loan_id' is null or e.loan_id = private.br_uuid(f ->> 'loan_id'))
      and (sm is null or e.salary_month = sm)
      and (f ->> 'method' is null or e.method = f ->> 'method')
      and (q = '' or strpos(private.br_name_key(concat_ws(' ', e.note, p.name, e.reference)), q) > 0)
  ), shown as (
    select x.r, row_number() over (order by x.paid_on desc, x.created_at desc, x.id) as n from matched x
  )
  select jsonb_build_object(
    'rows', coalesce((select jsonb_agg(private.br_entry_json(y.r, figure) order by y.n) from shown y
      where page <= 0 or y.n between (page - 1) * size + 1 and page * size), '[]'),
    'total_rows', (select count(*) from matched),
    'page', page, 'page_size', size,
    'totals', (select jsonb_build_object(
      'out_kobo', coalesce(sum((x.r).amount_kobo) filter (where (x.r).direction = 'out' and (x.r).voided_at is null), 0),
      'in_kobo', coalesce(sum((x.r).amount_kobo) filter (where (x.r).direction = 'in' and (x.r).voided_at is null), 0),
      'counted_kobo', coalesce(sum(private.br_counted(x.r, coalesce(figure, ''))), 0)) from matched x)));
end
$$;

create function public.admin_br_sales_lines(month date, kind text) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.br_need_admin();
  if month is null then return private.br_invalid('{month}'); end if;
  if kind is null or kind not in ('distributor', 'supermarket') then return private.br_invalid('{kind}'); end if;
  return (select jsonb_build_object('rows', coalesce(jsonb_agg(jsonb_build_object('line_kind', r.line_kind, 'id', r.id, 'order_id', r.order_id, 'order_ref', r.order_ref,
      'party', r.party, 'day', r.day, 'counted_kobo', r.counted_kobo) order by r.day, r.order_ref, r.id), '[]'),
    'totals', jsonb_build_object('counted_kobo', coalesce(sum(r.counted_kobo), 0)))
    from private.br_sale_rows(private.br_month(admin_br_sales_lines.month), private.br_month_end(private.br_month(admin_br_sales_lines.month))) r
    where r.source = admin_br_sales_lines.kind);
end
$$;

create function public.admin_br_payout_lines(month date) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.br_need_admin();
  if month is null then return private.br_invalid('{month}'); end if;
  return (select jsonb_build_object('rows', coalesce(jsonb_agg(jsonb_build_object('line_kind', r.line_kind, 'id', r.id, 'payout_id', r.payout_id,
      'distributor', r.distributor, 'day', r.day, 'counted_kobo', r.counted_kobo) order by r.day, r.payout_id, r.line_kind, r.id), '[]'),
    'kept_payouts', private.br_kept_payouts(private.br_month(admin_br_payout_lines.month), private.br_month_end(private.br_month(admin_br_payout_lines.month))),
    'totals', jsonb_build_object('counted_kobo', coalesce(sum(r.counted_kobo), 0)))
    from private.br_payout_rows(private.br_month(admin_br_payout_lines.month), private.br_month_end(private.br_month(admin_br_payout_lines.month))) r);
end
$$;

create function private.br_groups(from_day date, to_day date) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('group_id', g.id, 'group', g.name, 'kind', g.kind,
    'total_kobo', (select coalesce(sum(e.amount_kobo), 0) from public.br_entries e join public.br_categories c on c.id = e.category_id
      where c.group_id = g.id and e.voided_at is null and e.kind in ('expense', 'salary', 'other_income') and e.paid_on between from_day and to_day),
    'categories', (select coalesce(jsonb_agg(jsonb_build_object('category_id', c.id, 'category', c.name, 'total_kobo', t.total) order by t.total desc, c.name), '[]')
      from public.br_categories c cross join lateral (select coalesce(sum(e.amount_kobo), 0)::bigint as total from public.br_entries e
        where e.category_id = c.id and e.voided_at is null and e.paid_on between from_day and to_day) t
      where c.group_id = g.id and t.total > 0)) order by g.sort), '[]')
  from public.br_category_groups g
$$;

create function public.admin_br_month(month date) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  m date := private.br_month(month);
begin
  perform private.br_need_admin();
  if m is null then return private.br_invalid('{month}'); end if;
  return private.br_figures(m, private.br_month_end(m)) || jsonb_build_object(
    'month', to_char(m, 'YYYY-MM'), 'status', private.br_status(m),
    'version', coalesce((select x.version from public.br_months x where x.month = m), 0),
    'groups', private.br_groups(m, private.br_month_end(m)), 'events', private.br_events(m), 'changed', private.br_changed(m));
end
$$;

create function public.admin_br_year(year int) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.br_need_admin();
  if year is null or year < 2000 or year > 2100 then return private.br_invalid('{year}'); end if;
  return (select jsonb_build_object('year', admin_br_year.year, 'months', jsonb_agg(jsonb_build_object('month', to_char(y.m, 'YYYY-MM'),
      'income', y.income, 'spending', y.spending, 'profit', y.profit, 'status', private.br_status(y.m), 'year_to_date', y.ytd) order by y.m),
    'totals', jsonb_build_object('income', sum(y.income), 'spending', sum(y.spending), 'profit', sum(y.profit)))
    from (select x.m, (x.f ->> 'income')::bigint as income, (x.f ->> 'spending')::bigint as spending, (x.f ->> 'profit')::bigint as profit,
        sum((x.f ->> 'profit')::bigint) over (order by x.m) as ytd
      from (select g.m::date as m, private.br_figures(g.m::date, private.br_month_end(g.m::date)) as f
        from generate_series(make_date(admin_br_year.year, 1, 1), make_date(admin_br_year.year, 12, 1), interval '1 month') g(m)) x) y);
end
$$;

create function public.admin_br_by_category(from_day date, to_day date) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.br_need_admin();
  if from_day is null then return private.br_invalid('{from_day}'); end if;
  if to_day is null or from_day > to_day then return private.br_invalid('{to_day}'); end if;
  return (with t as (
    select c.id, c.name, g.name as group_name, sum(e.amount_kobo)::bigint as total
    from public.br_entries e join public.br_categories c on c.id = e.category_id join public.br_category_groups g on g.id = c.group_id
    where e.voided_at is null and e.kind in ('expense', 'salary') and e.paid_on between from_day and to_day group by c.id, c.name, g.name)
  select jsonb_build_object('total_kobo', coalesce((select sum(total) from t), 0),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('category_id', t.id, 'category', t.name, 'group', t.group_name, 'total_kobo', t.total,
      'share', round(t.total * 100.0 / (select sum(total) from t), 1)) order by t.total desc, t.name) from t), '[]')));
end
$$;

create function private.br_loan_json(l public.br_loans) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('id', l.id, 'lender_payee_id', l.lender_payee_id, 'lender', p.name, 'received_on', l.received_on, 'amount_kobo', l.amount_kobo,
    'method', l.method, 'terms_note', l.terms_note, 'version', l.version, 'voided', l.voided_at is not null, 'void_reason', l.void_reason,
    'principal_repaid_kobo', r.principal, 'interest_paid_kobo', r.interest, 'owed_kobo', private.br_owed(l.id),
    'status', case when l.voided_at is not null then 'voided' when private.br_owed(l.id) = 0 then 'paid_off' when r.n = 0 then 'not_repaid' else 'being_repaid' end)
  from public.br_payees p,
    lateral (select coalesce(sum(e.amount_kobo - e.interest_kobo), 0)::bigint as principal, coalesce(sum(e.interest_kobo), 0)::bigint as interest, count(*) as n
      from public.br_entries e where e.loan_id = l.id and e.kind = 'loan_repayment' and e.voided_at is null) r
  where p.id = l.lender_payee_id
$$;

create function public.admin_br_loans() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.br_need_admin();
  return (select jsonb_build_object('rows', coalesce(jsonb_agg(private.br_loan_json(l) order by l.received_on desc, l.created_at desc), '[]'),
    'total_owed_kobo', coalesce(sum(private.br_owed(l.id)), 0)) from public.br_loans l);
end
$$;

create function public.admin_br_machinery(year int) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.br_need_admin();
  if year is null or year < 2000 or year > 2100 then return private.br_invalid('{year}'); end if;
  return (select jsonb_build_object('rows', coalesce(jsonb_agg(private.br_entry_json(e, 'expense') order by e.paid_on, e.created_at), '[]'),
    'total_kobo', coalesce(sum(e.amount_kobo), 0))
    from public.br_entries e join public.br_categories c on c.id = e.category_id join public.br_category_groups g on g.id = c.group_id
    where g.kind = 'machinery' and e.voided_at is null and extract(year from e.paid_on) = admin_br_machinery.year);
end
$$;

create function public.admin_br_settings() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  y date := date_trunc('year', private.br_today())::date;
begin
  perform private.br_need_admin();
  return jsonb_build_object(
    'groups', (select jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'kind', g.kind,
      'categories', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'system', c.system, 'active', c.active, 'version', c.version,
        'entries', (select count(*) from public.br_entries e where e.category_id = c.id)) order by c.system nulls first, c.name), '[]')
        from public.br_categories c where c.group_id = g.id)) order by g.sort) from public.br_category_groups g),
    'payees', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'kind', p.kind, 'note', p.note, 'active', p.active, 'version', p.version,
      'entries', (select count(*) from public.br_entries e where e.payee_id = p.id),
      'out_this_year_kobo', (select coalesce(sum(e.amount_kobo), 0) from public.br_entries e where e.payee_id = p.id and e.voided_at is null and e.direction = 'out' and e.paid_on >= y),
      'in_this_year_kobo', (select coalesce(sum(e.amount_kobo), 0) from public.br_entries e where e.payee_id = p.id and e.voided_at is null and e.direction = 'in' and e.paid_on >= y))
      order by p.name_key), '[]') from public.br_payees p));
end
$$;

create function public.admin_br_months() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  first_day date;
  this_month date := private.br_month(private.br_today());
begin
  perform private.br_need_admin();
  select least(min(x)) into first_day from (
    select min(c.credit_date) x from public.payment_credits c where c.voided_at is null union all select min(r.refund_date) from public.refunds r
    union all select min(p.received_on) from public.sm_payments p where p.voided_at is null union all select min(r.refunded_on) from public.sm_refunds r where r.voided_at is null
    union all select min(p.paid_on) from public.distributor_payouts p where p.voided_at is null union all select min(e.paid_on) from public.br_entries e where e.voided_at is null
    union all select min(e.salary_month) from public.br_entries e where e.voided_at is null union all select min(e.month) from public.br_month_events e) t;
  first_day := least(coalesce(private.br_month(first_day), this_month), this_month);
  return (select jsonb_build_object('rows', jsonb_agg(jsonb_build_object('month', to_char(g.m, 'YYYY-MM'), 'status', private.br_status(g.m::date),
      'version', coalesce((select x.version from public.br_months x where x.month = g.m::date), 0),
      'locked_by', (select private.br_who(e.by) from public.br_month_events e where e.month = g.m::date and e.action = 'locked' order by e.at desc, e.id desc limit 1),
      'locked_at', (select e.at from public.br_month_events e where e.month = g.m::date and e.action = 'locked' order by e.at desc, e.id desc limit 1),
      'events', private.br_events(g.m::date), 'changed', private.br_changed(g.m::date)) order by g.m desc))
    from generate_series(first_day, this_month, interval '1 month') g(m));
end
$$;

create function public.admin_br_salary_sheet(salary_month date) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  m date := private.br_month(salary_month);
begin
  perform private.br_need_admin();
  if m is null then return private.br_invalid('{month}'); end if;
  return (select jsonb_build_object('month', to_char(m, 'YYYY-MM'), 'rows', coalesce(jsonb_agg(jsonb_build_object('staff_id', s.id, 'name', p.name, 'role_title', s.role_title,
      'usual_pay_kobo', s.usual_pay_kobo, 'paid', (select coalesce(jsonb_agg(jsonb_build_object('entry_id', e.id, 'amount_kobo', e.amount_kobo, 'paid_on', e.paid_on) order by e.paid_on), '[]')
        from public.br_entries e where e.staff_id = s.id and e.salary_month = m and e.voided_at is null)) order by p.name_key), '[]'))
    from public.br_staff s join public.br_payees p on p.id = s.payee_id where private.br_on_sheet(s, m));
end
$$;

create function public.admin_br_staff() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.br_need_admin();
  return (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'payee_id', p.id, 'name', p.name, 'role_title', s.role_title, 'usual_pay_kobo', s.usual_pay_kobo,
    'started_on', s.started_on, 'left_on', s.left_on, 'version', s.version, 'history', public.admin_br_history('br_staff', s.id)) order by s.left_on is not null, p.name_key), '[]')
    from public.br_staff s join public.br_payees p on p.id = s.payee_id);
end
$$;

create function private.br_files_json(entry uuid, loan uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'mime_type', f.mime_type, 'size_bytes', f.size_bytes, 'added_by', private.br_who(f.added_by), 'added_at', f.added_at,
    'present', exists (select 1 from storage.objects b where b.bucket_id = 'records' and b.name = f.storage_path)) order by f.added_at, f.id), '[]')
  from public.br_files f where f.removed_at is null and (f.entry_id = br_files_json.entry or f.loan_id = br_files_json.loan)
$$;

create function public.admin_br_history(table_name text, id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.br_need_admin();
  return (select coalesce(jsonb_agg(jsonb_build_object('action', h.action, 'before', h.before, 'after', h.after, 'reason', h.reason, 'by', private.br_who(h.by), 'at', h.at)
    order by h.at desc, h.id desc), '[]') from public.br_change_history h
    where (h.table_name = admin_br_history.table_name and h.row_id = admin_br_history.id)
      or (admin_br_history.table_name = 'br_loans' and h.table_name = 'br_files' and coalesce(h.after, h.before) ->> 'loan_id' = admin_br_history.id::text));
end
$$;

create function public.admin_br_entry(id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  e public.br_entries;
begin
  perform private.br_need_admin();
  select * into e from public.br_entries x where x.id = admin_br_entry.id;
  if e.id is null then return null; end if;
  return private.br_entry_json(e, null) || jsonb_build_object(
    'files', private.br_files_json(e.id, null),
    'versions', (select jsonb_agg(jsonb_build_object('version', v.version, 'action', v.action, 'row', v.row, 'reason', v.reason, 'by', private.br_who(v.by), 'at', v.at) order by v.version desc)
      from public.br_entry_versions v where v.entry_id = e.id),
    'file_history', (select coalesce(jsonb_agg(jsonb_build_object('action', h.action, 'reason', h.reason, 'by', private.br_who(h.by), 'at', h.at) order by h.at desc, h.id desc), '[]')
      from public.br_change_history h where h.table_name = 'br_files' and coalesce(h.after, h.before) ->> 'entry_id' = e.id::text),
    'last', private.br_last('entry', e.id),
    'loan_received_on', (select l.received_on from public.br_loans l where l.id = e.loan_id));
end
$$;

create function public.admin_br_loan(id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  l public.br_loans;
begin
  perform private.br_need_admin();
  select * into l from public.br_loans x where x.id = admin_br_loan.id;
  if l.id is null then return null; end if;
  return private.br_loan_json(l) || jsonb_build_object(
    'files', private.br_files_json(null, l.id),
    'repayments', (select coalesce(jsonb_agg(r.j order by r.paid_on, r.created_at), '[]') from (
      select e.paid_on, e.created_at, private.br_entry_json(e, null) || jsonb_build_object('owed_after_kobo', l.amount_kobo - sum(case when e.voided_at is null then e.amount_kobo - e.interest_kobo else 0 end)
        over (order by e.paid_on, e.created_at, e.id)) as j
      from public.br_entries e where e.loan_id = l.id and e.kind = 'loan_repayment') r),
    'history', public.admin_br_history('br_loans', l.id),
    'last', private.br_last('loan', l.id));
end
$$;

create function public.can_read_record_file(file_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select public.is_admin() and exists (select 1 from public.br_files f where f.id = file_id and f.removed_at is null) $$;

create function public.record_file(file_id uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$ select jsonb_build_object('storage_path', f.storage_path, 'mime_type', f.mime_type) from public.br_files f where f.id = file_id and f.removed_at is null $$;

create function public.br_record_entry(request_key uuid, kind text, paid_on date, amount_kobo bigint, category_id uuid default null, payee_id uuid default null,
  new_payee_name text default null, method text default null, reference text default null, note text default null, loan_id uuid default null,
  interest_kobo bigint default null, file_paths text[] default null, confirm_duplicate boolean default false) returns jsonb
language sql security definer set search_path = ''
as $$ select private.br_record_entry(jsonb_build_object('request_key', $1, 'kind', $2, 'paid_on', $3, 'amount_kobo', $4, 'category_id', $5, 'payee_id', $6,
  'new_payee_name', $7, 'method', $8, 'reference', $9, 'note', $10, 'loan_id', $11, 'interest_kobo', $12, 'file_paths', to_jsonb($13), 'confirm_duplicate', $14)) $$;

create function public.br_edit_entry(request_key uuid, entry_id uuid, expected_version int, paid_on date, amount_kobo bigint, category_id uuid default null,
  payee_id uuid default null, new_payee_name text default null, method text default null, reference text default null, note text default null,
  interest_kobo bigint default null, reason text default null) returns jsonb
language sql security definer set search_path = ''
as $$ select private.br_edit_entry(jsonb_build_object('request_key', $1, 'entry_id', $2, 'expected_version', $3, 'paid_on', $4, 'amount_kobo', $5, 'category_id', $6,
  'payee_id', $7, 'new_payee_name', $8, 'method', $9, 'reference', $10, 'note', $11, 'interest_kobo', $12, 'reason', $13)) $$;

create function public.br_void_entry(request_key uuid, entry_id uuid, expected_version int, reason text) returns jsonb
language sql security definer set search_path = ''
as $$ select private.br_void_entry(jsonb_build_object('request_key', $1, 'entry_id', $2, 'expected_version', $3, 'reason', $4)) $$;

create function public.br_record_salaries(request_key uuid, salary_month date, paid_on date, method text, lines jsonb) returns jsonb
language sql security definer set search_path = ''
as $$ select private.br_record_salaries(jsonb_build_object('request_key', $1, 'salary_month', $2, 'paid_on', $3, 'method', $4, 'lines', $5)) $$;

create function public.br_record_loan(request_key uuid, lender_payee_id uuid, new_lender_name text, received_on date, amount_kobo bigint, method text,
  terms_note text default null, file_paths text[] default null) returns jsonb
language sql security definer set search_path = ''
as $$ select private.br_record_loan(jsonb_build_object('request_key', $1, 'lender_payee_id', $2, 'new_lender_name', $3, 'received_on', $4, 'amount_kobo', $5,
  'method', $6, 'terms_note', $7, 'file_paths', to_jsonb($8))) $$;

create function public.br_edit_loan(request_key uuid, loan_id uuid, expected_version int, lender_payee_id uuid, new_lender_name text, received_on date,
  amount_kobo bigint, method text, terms_note text, reason text) returns jsonb
language sql security definer set search_path = ''
as $$ select private.br_edit_loan(jsonb_build_object('request_key', $1, 'loan_id', $2, 'expected_version', $3, 'lender_payee_id', $4, 'new_lender_name', $5,
  'received_on', $6, 'amount_kobo', $7, 'method', $8, 'terms_note', $9, 'reason', $10)) $$;

create function public.br_void_loan(request_key uuid, loan_id uuid, expected_version int, reason text) returns jsonb
language sql security definer set search_path = ''
as $$ select private.br_void_loan(jsonb_build_object('request_key', $1, 'loan_id', $2, 'expected_version', $3, 'reason', $4)) $$;

create function public.br_add_files(request_key uuid, entry_id uuid, loan_id uuid, expected_version int, paths text[]) returns jsonb
language sql security definer set search_path = ''
as $$ select private.br_add_files(jsonb_build_object('request_key', $1, 'entry_id', $2, 'loan_id', $3, 'expected_version', $4, 'paths', to_jsonb($5))) $$;

create function public.br_remove_file(request_key uuid, file_id uuid, expected_version int, reason text) returns jsonb
language sql security definer set search_path = ''
as $$ select private.br_remove_file(jsonb_build_object('request_key', $1, 'file_id', $2, 'expected_version', $3, 'reason', $4)) $$;

create function public.br_lock_month(request_key uuid, month date, expected_version int) returns jsonb
language sql security definer set search_path = ''
as $$ select private.br_lock_month(jsonb_build_object('request_key', $1, 'month', $2, 'expected_version', $3)) $$;

create function public.br_reopen_month(request_key uuid, month date, expected_version int, reason text) returns jsonb
language sql security definer set search_path = ''
as $$ select private.br_reopen_month(jsonb_build_object('request_key', $1, 'month', $2, 'expected_version', $3, 'reason', $4)) $$;

create function public.br_save_category(request_key uuid, category_id uuid, group_id uuid, name text, active boolean, expected_version int) returns jsonb
language sql security definer set search_path = ''
as $$ select private.br_save_category(jsonb_build_object('request_key', $1, 'category_id', $2, 'group_id', $3, 'name', $4, 'active', $5, 'expected_version', $6)) $$;

create function public.br_save_payee(request_key uuid, payee_id uuid, name text, kind text, note text, active boolean, expected_version int) returns jsonb
language sql security definer set search_path = ''
as $$ select private.br_save_payee(jsonb_build_object('request_key', $1, 'payee_id', $2, 'name', $3, 'kind', $4, 'note', $5, 'active', $6, 'expected_version', $7)) $$;

create function public.br_save_staff(request_key uuid, staff_id uuid, name text, role_title text, usual_pay_kobo bigint, started_on date, left_on date,
  expected_version int, reason text default null) returns jsonb
language sql security definer set search_path = ''
as $$ select private.br_save_staff(jsonb_build_object('request_key', $1, 'staff_id', $2, 'name', $3, 'role_title', $4, 'usual_pay_kobo', $5, 'started_on', $6,
  'left_on', $7, 'expected_version', $8, 'reason', $9)) $$;

grant execute on function public.record_file(uuid) to service_role;
grant execute on function
  public.can_read_record_file(uuid),
  public.br_record_entry(uuid, text, date, bigint, uuid, uuid, text, text, text, text, uuid, bigint, text[], boolean),
  public.br_edit_entry(uuid, uuid, int, date, bigint, uuid, uuid, text, text, text, text, bigint, text),
  public.br_void_entry(uuid, uuid, int, text),
  public.br_record_salaries(uuid, date, date, text, jsonb),
  public.br_record_loan(uuid, uuid, text, date, bigint, text, text, text[]),
  public.br_edit_loan(uuid, uuid, int, uuid, text, date, bigint, text, text, text),
  public.br_void_loan(uuid, uuid, int, text),
  public.br_add_files(uuid, uuid, uuid, int, text[]),
  public.br_remove_file(uuid, uuid, int, text),
  public.br_lock_month(uuid, date, int),
  public.br_reopen_month(uuid, date, int, text),
  public.br_save_category(uuid, uuid, uuid, text, boolean, int),
  public.br_save_payee(uuid, uuid, text, text, text, boolean, int),
  public.br_save_staff(uuid, uuid, text, text, bigint, date, date, int, text),
  public.admin_br_month(date),
  public.admin_br_year(int),
  public.admin_br_by_category(date, date),
  public.admin_br_loans(),
  public.admin_br_machinery(int),
  public.admin_br_entries(jsonb, text, int),
  public.admin_br_sales_lines(date, text),
  public.admin_br_payout_lines(date),
  public.admin_br_settings(),
  public.admin_br_months(),
  public.admin_br_salary_sheet(date),
  public.admin_br_staff(),
  public.admin_br_history(text, uuid),
  public.admin_br_entry(uuid),
  public.admin_br_loan(uuid)
to authenticated;
