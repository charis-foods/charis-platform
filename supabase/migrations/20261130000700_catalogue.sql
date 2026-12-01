create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name ~ '[[:alnum:]]' and length(name) <= 120),
  category text not null check (category ~ '[[:alnum:]]' and length(category) <= 60),
  description text check (length(description) <= 2000),
  image_path text check (length(image_path) <= 200),
  active boolean not null default false,
  version int not null default 1
);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products,
  label text not null check (label ~ '[[:alnum:]]' and length(label) <= 80),
  ordering_unit text check (ordering_unit in ('unit', 'pack', 'carton')),
  units_per_ordering_unit int check (units_per_ordering_unit between 1 and 100000),
  available boolean not null default false,
  min_qty int check (min_qty between 1 and 100000),
  qty_increment int check (qty_increment between 1 and 100000),
  version int not null default 1,
  unique (product_id, label),
  check (not available or (ordering_unit is not null and units_per_ordering_unit is not null and min_qty is not null and qty_increment is not null))
);

create table public.variant_prices (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null unique references public.product_variants,
  price_kobo bigint not null check (price_kobo between 1 and 100000000000),
  version int not null default 1
);

create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  state text not null,
  location_id bigint references public.locations,
  charge_kobo bigint check (charge_kobo between 0 and 100000000000),
  enabled boolean not null default false,
  version int not null default 1,
  unique nulls not distinct (state, location_id)
);
create index on public.delivery_zones (location_id);

create table public.variant_restrictions (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants,
  zone_id uuid not null references public.delivery_zones,
  version int not null default 1,
  unique (variant_id, zone_id)
);
create index on public.variant_restrictions (zone_id);

alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.variant_prices enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.variant_restrictions enable row level security;

create policy admin_read on public.products for select to authenticated using ((select public.is_admin()));
create policy admin_read on public.product_variants for select to authenticated using ((select public.is_admin()));
create policy admin_read on public.variant_prices for select to authenticated using ((select public.is_admin()));
create policy admin_read on public.delivery_zones for select to authenticated using ((select public.is_admin()));
create policy admin_read on public.variant_restrictions for select to authenticated using ((select public.is_admin()));
create policy distributor_read on public.products for select to authenticated
  using (active and (select public.current_distributor_id()) is not null);
create policy distributor_read on public.product_variants for select to authenticated
  using ((select public.current_distributor_id()) is not null and exists (select 1 from public.products p where p.id = product_id and p.active));
create policy distributor_read on public.variant_prices for select to authenticated
  using ((select public.approved_distributor_id()) is not null and exists (
    select 1 from public.product_variants v join public.products p on p.id = v.product_id where v.id = variant_id and p.active));
grant select on public.products, public.product_variants, public.variant_prices, public.delivery_zones, public.variant_restrictions to authenticated;

create trigger record_history after insert or update or delete on public.products for each row execute function private.record_history();
create trigger record_history after insert or update or delete on public.product_variants for each row execute function private.record_history();
create trigger record_history after insert or update or delete on public.variant_prices for each row execute function private.record_history();
create trigger record_history after insert or update or delete on public.delivery_zones for each row execute function private.record_history();
create trigger record_history after insert or update or delete on public.variant_restrictions for each row execute function private.record_history();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 10485760, '{image/jpeg,image/png}');
create policy product_images_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and (select public.is_admin()));
create policy product_images_admin_select on storage.objects for select to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()));

create function private.stale(version int) returns jsonb
language sql immutable set search_path = ''
as $$ select jsonb_build_object('result', 'stale', 'version', version) $$;

create function private.done(id uuid, version int) returns jsonb
language sql immutable set search_path = ''
as $$ select jsonb_build_object('result', 'done', 'id', id, 'version', version) $$;

create function private.refuse(field text, code text) returns void
language plpgsql volatile set search_path = ''
as $$
begin
  raise exception 'invalid_fields' using errcode = 'P0001', detail = jsonb_build_object(field, code)::text;
end
$$;

create function private.whole_number(fields jsonb, field text, low bigint, high bigint, required boolean) returns bigint
language plpgsql volatile set search_path = ''
as $$
declare
  value text := fields ->> field;
begin
  if value is null then
    if required then perform private.refuse(field, 'required'); end if;
    return null;
  end if;
  if jsonb_typeof(fields -> field) <> 'number' or value !~ '^[0-9]{1,15}$' or value::bigint not between low and high then
    perform private.refuse(field, 'invalid');
  end if;
  return value::bigint;
end
$$;

create function private.yes_no(fields jsonb, field text) returns boolean
language plpgsql volatile set search_path = ''
as $$
begin
  if jsonb_typeof(fields -> field) is distinct from 'boolean' then perform private.refuse(field, 'invalid'); end if;
  return (fields ->> field)::boolean;
end
$$;

create function public.create_product(fields jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  p public.products;
begin
  insert into public.products (name, category, description, image_path)
  values (private.require_text(fields ->> 'name', 'name', 120), private.require_text(fields ->> 'category', 'category', 60),
    private.optional_text(fields ->> 'description', 'description', 2000), private.optional_text(fields ->> 'image_path', 'image_path', 200))
  returning * into p;
  return private.done(p.id, p.version);
end
$$;

create function public.update_product(id uuid, fields jsonb, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  p public.products;
begin
  select * into p from public.products x where x.id = update_product.id for update;
  if p.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if p.version is distinct from expected_version then return private.stale(p.version); end if;
  update public.products x set
    name = private.require_text(fields ->> 'name', 'name', 120),
    category = private.require_text(fields ->> 'category', 'category', 60),
    description = private.optional_text(fields ->> 'description', 'description', 2000),
    image_path = private.optional_text(fields ->> 'image_path', 'image_path', 200),
    active = private.yes_no(fields, 'active'),
    version = x.version + 1
  where x.id = p.id returning * into p;
  return private.done(p.id, p.version);
end
$$;

create function private.check_variant(v public.product_variants) returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if v.available then
    if v.ordering_unit is null then perform private.refuse('ordering_unit', 'required'); end if;
    if v.units_per_ordering_unit is null then perform private.refuse('units_per_ordering_unit', 'required'); end if;
    if v.min_qty is null then perform private.refuse('min_qty', 'required'); end if;
    if v.qty_increment is null then perform private.refuse('qty_increment', 'required'); end if;
    if not exists (select 1 from public.variant_prices p where p.variant_id = v.id) then perform private.refuse('price_kobo', 'required'); end if;
  end if;
end
$$;

create function private.read_variant(v public.product_variants, fields jsonb) returns public.product_variants
language plpgsql volatile set search_path = ''
as $$
begin
  v.label := private.require_text(fields ->> 'label', 'label', 80);
  v.ordering_unit := fields ->> 'ordering_unit';
  if v.ordering_unit is not null and v.ordering_unit not in ('unit', 'pack', 'carton') then perform private.refuse('ordering_unit', 'invalid'); end if;
  v.units_per_ordering_unit := private.whole_number(fields, 'units_per_ordering_unit', 1, 100000, false);
  v.min_qty := private.whole_number(fields, 'min_qty', 1, 100000, false);
  v.qty_increment := private.whole_number(fields, 'qty_increment', 1, 100000, false);
  return v;
end
$$;

create function public.create_variant(product_id uuid, fields jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  v public.product_variants;
begin
  if not exists (select 1 from public.products p where p.id = create_variant.product_id) then raise exception 'not_found' using errcode = 'P0001'; end if;
  v := private.read_variant(v, fields);
  insert into public.product_variants (product_id, label, ordering_unit, units_per_ordering_unit, min_qty, qty_increment)
  values (create_variant.product_id, v.label, v.ordering_unit, v.units_per_ordering_unit, v.min_qty, v.qty_increment)
  returning * into v;
  return private.done(v.id, v.version);
exception when unique_violation then
  perform private.refuse('label', 'taken');
end
$$;

create function public.update_variant(id uuid, fields jsonb, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  v public.product_variants;
begin
  select * into v from public.product_variants x where x.id = update_variant.id for update;
  if v.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if v.version is distinct from expected_version then return private.stale(v.version); end if;
  v := private.read_variant(v, fields);
  v.available := private.yes_no(fields, 'available');
  perform private.check_variant(v);
  update public.product_variants x set
    label = v.label, ordering_unit = v.ordering_unit, units_per_ordering_unit = v.units_per_ordering_unit, available = v.available,
    min_qty = v.min_qty, qty_increment = v.qty_increment, version = x.version + 1
  where x.id = v.id returning * into v;
  return private.done(v.id, v.version);
exception when unique_violation then
  perform private.refuse('label', 'taken');
end
$$;

create function public.update_price(variant_id uuid, price_kobo bigint, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  v public.product_variants;
  p public.variant_prices;
begin
  if price_kobo is null or price_kobo not between 1 and 100000000000 then perform private.refuse('price_kobo', 'invalid'); end if;
  select * into v from public.product_variants x where x.id = update_price.variant_id for update;
  if v.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  select * into p from public.variant_prices x where x.variant_id = v.id for update;
  if p.version is distinct from expected_version then return private.stale(p.version); end if;
  if p.id is null then
    insert into public.variant_prices (variant_id, price_kobo) values (v.id, update_price.price_kobo) returning * into p;
  else
    update public.variant_prices x set price_kobo = update_price.price_kobo, version = x.version + 1 where x.id = p.id returning * into p;
  end if;
  return private.done(p.id, p.version);
end
$$;

create function public.create_zone(fields jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  z public.delivery_zones;
  place bigint := private.whole_number(fields, 'location_id', 1, 999999999999999, false);
  charge bigint := private.whole_number(fields, 'charge_kobo', 0, 100000000000, false);
begin
  if not exists (select 1 from public.locations l where l.state = fields ->> 'state' and (place is null or l.id = place)) then
    perform private.refuse(case when place is null then 'state' else 'location_id' end, 'invalid');
  end if;
  insert into public.delivery_zones (state, location_id, charge_kobo, enabled)
  values (fields ->> 'state', place, charge, private.yes_no(fields, 'enabled'))
  returning * into z;
  return private.done(z.id, z.version);
exception when unique_violation then
  perform private.refuse('state', 'taken');
end
$$;

create function public.update_zone(id uuid, fields jsonb, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  z public.delivery_zones;
begin
  select * into z from public.delivery_zones x where x.id = update_zone.id for update;
  if z.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if z.version is distinct from expected_version then return private.stale(z.version); end if;
  update public.delivery_zones x set
    charge_kobo = private.whole_number(fields, 'charge_kobo', 0, 100000000000, false),
    enabled = private.yes_no(fields, 'enabled'),
    version = x.version + 1
  where x.id = z.id returning * into z;
  return private.done(z.id, z.version);
end
$$;

create function public.set_variant_restriction(variant_id uuid, zone_id uuid, restricted boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
begin
  if restricted is null then perform private.refuse('restricted', 'required'); end if;
  perform 1 from public.product_variants v where v.id = set_variant_restriction.variant_id for update;
  if not found or not exists (select 1 from public.delivery_zones z where z.id = set_variant_restriction.zone_id) then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  if restricted then
    insert into public.variant_restrictions (variant_id, zone_id)
    values (set_variant_restriction.variant_id, set_variant_restriction.zone_id) on conflict do nothing;
  else
    delete from public.variant_restrictions r
    where r.variant_id = set_variant_restriction.variant_id and r.zone_id = set_variant_restriction.zone_id;
  end if;
  return jsonb_build_object('result', 'done');
end
$$;

create function public.create_location(state text, city_lga text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  l public.locations;
begin
  if not exists (select 1 from public.locations x where x.state = create_location.state) then perform private.refuse('state', 'invalid'); end if;
  if exists (select 1 from public.locations x where x.state = create_location.state and lower(x.city_lga) = lower(btrim(create_location.city_lga))) then
    perform private.refuse('city_lga', 'taken');
  end if;
  insert into public.locations (state, city_lga) values (create_location.state, private.require_text(create_location.city_lga, 'city_lga', 80)) returning * into l;
  insert into public.settings_history (table_name, row_id, actor, at, new_value)
  values ('locations', l.id::text, a.user_id::text, private.clock_now(), to_jsonb(l));
  return jsonb_build_object('result', 'done', 'id', l.id);
end
$$;

alter table public.settings
  add column bank_name text,
  add column bank_account_name text,
  add column bank_account_number text;

create table private.bank_account_lock (
  id int primary key default 1 check (id = 1),
  bank_name text not null,
  account_name text not null,
  account_number text not null check (account_number ~ '^[0-9]{10}$'),
  required_text text not null
);
alter table private.bank_account_lock enable row level security;
create table private.bank_account_lock_history (
  id bigint generated always as identity primary key,
  old_value jsonb,
  new_value jsonb not null,
  reason text not null,
  by text not null,
  at timestamptz not null
);
alter table private.bank_account_lock_history enable row level security;

alter table public.admin_notifications drop constraint admin_notifications_type_check;
alter table public.admin_notifications add constraint admin_notifications_type_check check (type in ('new_application', 'bank_change_refused'));

create function private.plain(value text) returns text
language sql immutable set search_path = ''
as $$ select lower(regexp_replace(btrim(value, E' \t\r\n'), '\s+', ' ', 'g')) $$;

create function private.bank_ready() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from private.bank_account_lock k join public.settings s on s.id = 1
    where private.plain(s.bank_name) = private.plain(k.bank_name)
      and private.plain(s.bank_account_name) = private.plain(k.account_name)
      and s.bank_account_number = k.account_number)
$$;

create function public.bank_account_ready() returns boolean
language sql stable security definer set search_path = ''
as $$ select case when public.is_admin() then private.bank_ready() end $$;

create function private.after_bank_change(now_at timestamptz) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  return;
end
$$;

create function private.set_bank_account_lock(bank text, name text, number text, required_text text, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  before private.bank_account_lock;
  after private.bank_account_lock;
  now_at timestamptz;
begin
  lock table private.bank_account_lock in share row exclusive mode;
  select * into before from private.bank_account_lock for update;
  perform 1 from public.settings for update;
  after.id := 1;
  after.bank_name := private.require_text(bank, 'bank', 120);
  after.account_name := private.require_text(name, 'name', 160);
  after.account_number := btrim(number);
  after.required_text := private.require_text(required_text, 'required_text', 80);
  if after.account_number is null or after.account_number !~ '^[0-9]{10}$' then perform private.refuse('number', 'invalid'); end if;
  if position(private.plain(after.required_text) in private.plain(after.account_name)) = 0 then perform private.refuse('name', 'invalid'); end if;
  perform private.require_text(reason, 'reason', 500);
  now_at := private.clock_now();
  insert into private.bank_account_lock values (after.*)
  on conflict (id) do update set bank_name = excluded.bank_name, account_name = excluded.account_name, account_number = excluded.account_number, required_text = excluded.required_text;
  insert into private.bank_account_lock_history (old_value, new_value, reason, by, at)
  values (case when before.id is not null then to_jsonb(before) end, to_jsonb(after), btrim(reason), 'lead developer (' || session_user || ')', now_at);
  perform private.owner_notice('Bank account lock changed', 'The approved bank account was set.', reason);
  perform private.after_bank_change(now_at);
end
$$;

create function public.set_bank_account(bank text, name text, number text, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  k private.bank_account_lock;
  s public.settings;
  now_at timestamptz;
  bank_text text;
  name_text text;
begin
  select * into k from private.bank_account_lock for update;
  select * into s from public.settings where id = 1 for update;
  if s.version is distinct from expected_version then return private.stale(s.version); end if;
  bank_text := regexp_replace(private.require_text(bank, 'bank', 120), '\s+', ' ', 'g');
  name_text := regexp_replace(private.require_text(name, 'name', 160), '\s+', ' ', 'g');
  if btrim(coalesce(number, '')) !~ '^[0-9]{10}$' then perform private.refuse('number', 'invalid'); end if;
  if k.id is null or private.plain(bank_text) <> private.plain(k.bank_name) or private.plain(name_text) <> private.plain(k.account_name) or btrim(number) <> k.account_number then
    now_at := private.clock_now();
    insert into public.settings_history (table_name, row_id, actor, at, new_value)
    values ('bank_account_refused', '1', a.user_id::text, now_at, jsonb_build_object('bank_name', bank_text, 'bank_account_name', name_text, 'bank_account_number', btrim(number)));
    insert into public.admin_notifications (type, title, created_at) values ('bank_change_refused', 'Bank account change refused: ' || a.display_name, now_at);
    return jsonb_build_object('result', 'no_match', 'version', s.version);
  end if;
  update public.settings set bank_name = bank_text, bank_account_name = name_text, bank_account_number = btrim(number), version = version + 1
  where id = 1 returning * into s;
  return jsonb_build_object('result', 'done', 'version', s.version);
end
$$;

grant execute on function
  public.create_product(jsonb), public.update_product(uuid, jsonb, int),
  public.create_variant(uuid, jsonb), public.update_variant(uuid, jsonb, int),
  public.update_price(uuid, bigint, int),
  public.create_zone(jsonb), public.update_zone(uuid, jsonb, int),
  public.set_variant_restriction(uuid, uuid, boolean),
  public.create_location(text, text),
  public.set_bank_account(text, text, text, int), public.bank_account_ready()
to authenticated;
