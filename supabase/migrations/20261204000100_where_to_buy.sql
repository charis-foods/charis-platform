create function private.norm(value text) returns text
language sql immutable set search_path = ''
as $$ select btrim(regexp_replace(translate(lower(coalesce(value, '')), '-.', ' '), '[[:space:]]+', ' ', 'g')) $$;

create function private.like_text(value text) returns text
language sql immutable set search_path = ''
as $$ select replace(replace(replace(value, '\', '\\'), '%', '\%'), '_', '\_') $$;

create function private.slug(value text) returns text
language sql immutable set search_path = ''
as $$ select btrim(regexp_replace(lower(coalesce(value, '')), '[^a-z0-9]+', '-', 'g'), '-') $$;

create table public.outlet_types (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name = btrim(name) and name ~ '[[:alnum:]]' and length(name) <= 60),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 60),
  sort_order int not null default 0 check (sort_order between 0 and 1000),
  retired boolean not null default false,
  version int not null default 1
);
create unique index outlet_types_name_key on public.outlet_types (lower(name));

create table public.outlet_towns (
  id uuid primary key default gen_random_uuid(),
  state text not null check (btrim(state) <> ''),
  name text not null check (name = btrim(name) and name ~ '[[:alnum:]]' and length(name) <= 80),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 80),
  aliases text[] not null default '{}' check (array_position(aliases, null) is null and cardinality(aliases) <= 20),
  active boolean not null default true,
  version int not null default 1,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  unique (state, slug)
);
create unique index outlet_towns_name_key on public.outlet_towns (state, lower(name));

create table public.outlets (
  id uuid primary key,
  name text check (name = btrim(name) and name ~ '[[:alnum:]]' and length(name) <= 160),
  branch_label text check (branch_label = btrim(branch_label) and branch_label ~ '[[:alnum:]]' and length(branch_label) <= 80),
  type_id uuid references public.outlet_types,
  description text check (description = btrim(description) and length(description) between 1 and 120),
  town_id uuid references public.outlet_towns,
  area text check (area = btrim(area) and area ~ '[[:alnum:]]' and length(area) <= 80),
  address text check (address = btrim(address) and address ~ '[[:alnum:]]' and length(address) <= 300),
  phone_e164 text check (phone_e164 ~ '^\+234[1-9][0-9]{9}$'),
  whatsapp_e164 text check (whatsapp_e164 ~ '^\+234[1-9][0-9]{9}$'),
  email text check (email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' and length(email) <= 254),
  web_url text check (web_url ~ '^https://[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+(:[0-9]{1,5})?(/[^[:space:]]*)?$' and length(web_url) <= 300),
  status text not null default 'draft' check (status in ('draft', 'published', 'hidden')),
  hidden_reason text check (hidden_reason = btrim(hidden_reason) and hidden_reason ~ '[[:alnum:]]' and length(hidden_reason) <= 500),
  distributor_id uuid references public.distributors on delete set null,
  internal_note text check (length(internal_note) <= 2000),
  published_at timestamptz,
  ever_published boolean not null default false,
  version int not null default 1,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  check (status <> 'published' or (name is not null and type_id is not null and town_id is not null and address is not null
    and address !~* '[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,3}')),
  check (status <> 'hidden' or hidden_reason is not null),
  check (status = 'draft' or ever_published)
);
create index on public.outlets (town_id);
create index on public.outlets (type_id);
create index on public.outlets (distributor_id);

create table public.outlet_products (
  outlet_id uuid not null references public.outlets on delete cascade,
  product_id uuid not null references public.products,
  primary key (outlet_id, product_id)
);
create index on public.outlet_products (product_id);

create table public.outlet_events (
  id bigint generated always as identity primary key,
  outlet_id uuid not null,
  type text not null check (type in ('created', 'edited', 'published', 'hidden', 'deleted', 'linked', 'unlinked')),
  actor_id uuid,
  at timestamptz not null,
  changes jsonb not null default '{}',
  reason text,
  confirmed_not_duplicate boolean not null default false
);
create index on public.outlet_events (outlet_id);
create trigger keep_fixed before update or delete on public.outlet_events for each row execute function private.keep_fixed('');

alter table public.outlet_types enable row level security;
alter table public.outlet_towns enable row level security;
alter table public.outlets enable row level security;
alter table public.outlet_products enable row level security;
alter table public.outlet_events enable row level security;
create policy admin_read on public.outlet_types for select to authenticated using ((select public.is_admin()));
create policy admin_read on public.outlet_towns for select to authenticated using ((select public.is_admin()));
create policy admin_read on public.outlets for select to authenticated using ((select public.is_admin()));
create policy admin_read on public.outlet_products for select to authenticated using ((select public.is_admin()));
create policy admin_read on public.outlet_events for select to authenticated using ((select public.is_admin()));
grant select on public.outlet_types, public.outlet_towns, public.outlets, public.outlet_products, public.outlet_events to authenticated;

create trigger record_history after insert or update or delete on public.outlet_types for each row execute function private.record_history();
create trigger record_history after insert or update or delete on public.outlet_towns for each row execute function private.record_history();

create function public.outlet_problems(o public.outlets) returns text[]
language sql stable set search_path = ''
as $$
  select array_remove(array[
    case when o.name is null then 'name_missing' end,
    case when o.type_id is null then 'type_missing' end,
    case when o.town_id is null then 'town_missing' end,
    case when o.address is null then 'address_missing' end,
    case when o.address ~* '[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,3}' then 'address_map_code' end,
    case when exists (select 1 from public.outlet_towns t where t.id = o.town_id and not t.active) then 'town_inactive' end,
    case when exists (select 1 from public.outlet_types t where t.id = o.type_id and t.retired) then 'type_retired' end
  ], null)
$$;
grant execute on function public.outlet_problems(public.outlets) to authenticated;

create function private.ng_phone(value text, field text) returns text
language plpgsql volatile set search_path = ''
as $$
declare
  digits text := regexp_replace(coalesce(value, ''), '[[:space:]().-]', '', 'g');
begin
  if digits = '' then return null; end if;
  if digits ~ '^0[1-9][0-9]{9}$' then return '+234' || substr(digits, 2); end if;
  if digits ~ '^\+?234[1-9][0-9]{9}$' then return '+234' || right(digits, 10); end if;
  perform private.refuse(field, 'invalid');
end
$$;

create function private.optional_uuid(fields jsonb, field text) returns uuid
language plpgsql volatile set search_path = ''
as $$
declare
  value text := fields ->> field;
begin
  if value is null or btrim(value) = '' then return null; end if;
  if jsonb_typeof(fields -> field) <> 'string' or value !~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then
    perform private.refuse(field, 'invalid');
  end if;
  return value::uuid;
end
$$;

create function private.read_outlet(fields jsonb) returns public.outlets
language plpgsql volatile set search_path = ''
as $$
declare
  n public.outlets;
begin
  if jsonb_typeof(fields) is distinct from 'object' then perform private.refuse('fields', 'invalid'); end if;
  n.name := private.optional_text(fields ->> 'name', 'name', 160);
  n.branch_label := private.optional_text(fields ->> 'branch_label', 'branch_label', 80);
  n.description := nullif(btrim(fields ->> 'description', E' \t\r\n'), '');
  if length(n.description) > 120 then perform private.refuse('description', 'too_long'); end if;
  n.type_id := private.optional_uuid(fields, 'type_id');
  n.town_id := private.optional_uuid(fields, 'town_id');
  n.area := private.optional_text(fields ->> 'area', 'area', 80);
  n.address := private.optional_text(fields ->> 'address', 'address', 300);
  n.phone_e164 := private.ng_phone(fields ->> 'phone', 'phone');
  n.whatsapp_e164 := private.ng_phone(fields ->> 'whatsapp', 'whatsapp');
  n.email := nullif(btrim(fields ->> 'email', E' \t\r\n'), '');
  if n.email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' or length(n.email) > 254 then perform private.refuse('email', 'invalid'); end if;
  n.web_url := nullif(btrim(fields ->> 'web_url', E' \t\r\n'), '');
  if n.web_url !~ '^https://[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+(:[0-9]{1,5})?(/[^[:space:]]*)?$' or length(n.web_url) > 300 then
    perform private.refuse('web_url', 'invalid');
  end if;
  n.distributor_id := private.optional_uuid(fields, 'distributor_id');
  n.internal_note := nullif(btrim(fields ->> 'internal_note', E' \t\r\n'), '');
  if length(n.internal_note) > 2000 then perform private.refuse('internal_note', 'too_long'); end if;
  return n;
end
$$;

create function private.outlet_view(o public.outlets) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'name', o.name, 'branch_label', o.branch_label,
    'type', (select t.name from public.outlet_types t where t.id = o.type_id),
    'description', o.description,
    'town', (select t.name || ', ' || t.state from public.outlet_towns t where t.id = o.town_id),
    'area', o.area, 'address', o.address, 'phone', o.phone_e164, 'whatsapp', o.whatsapp_e164,
    'email', o.email, 'web_url', o.web_url, 'internal_note', o.internal_note,
    'products', coalesce((select jsonb_agg(p.name order by p.name) from public.outlet_products op join public.products p on p.id = op.product_id where op.outlet_id = o.id), '[]'))
$$;

create function private.outlet_diff(old_view jsonb, new_view jsonb) returns jsonb
language sql immutable set search_path = ''
as $$
  select coalesce(jsonb_object_agg(k, jsonb_build_object('old', old_view -> k, 'new', new_view -> k)), '{}')
  from jsonb_object_keys(new_view) k
  where old_view -> k is distinct from new_view -> k and not (coalesce(old_view -> k, 'null') = 'null' and coalesce(new_view -> k, 'null') = 'null')
$$;

create function private.outlet_stale(o public.outlets) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('result', 'stale', 'id', o.id, 'status', o.status, 'version', o.version) || coalesce((
    select jsonb_build_object('by', coalesce(a.display_name, 'Imported from the old page'), 'at', e.at)
    from public.outlet_events e left join public.admins a on a.user_id = e.actor_id
    where e.outlet_id = o.id order by e.id desc limit 1), '{}')
$$;

create function private.lock_outlet_links(o public.outlets, n public.outlets) returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  perform 1 from public.distributors x where x.id in (o.distributor_id, n.distributor_id) order by x.id for share;
  perform 1 from public.outlet_types x where x.id in (o.type_id, n.type_id) order by x.id for share;
  perform 1 from public.outlet_towns x where x.id in (o.town_id, n.town_id) order by x.id for share;
end
$$;

create function public.save_outlet(id uuid, fields jsonb, product_ids uuid[], confirm_not_duplicate boolean, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  n public.outlets := private.read_outlet(fields);
  peek public.outlets;
  c public.outlets;
  d public.distributors;
  other public.outlets;
  wanted uuid[];
  had uuid[];
  old_view jsonb;
  new_view jsonb;
  diff jsonb;
  problems text[];
  creating boolean;
  now_at timestamptz;
begin
  if save_outlet.id is null then perform private.refuse('id', 'required'); end if;
  perform pg_advisory_xact_lock(hashtextextended('outlet:' || save_outlet.id::text, 0));
  if product_ids is null then perform private.refuse('product_ids', 'required'); end if;
  if array_position(product_ids, null) is not null then perform private.refuse('product_ids', 'invalid'); end if;
  wanted := coalesce((select array_agg(distinct x order by x) from unnest(product_ids) x), '{}');
  if exists (select 1 from unnest(wanted) x where not exists (select 1 from public.products p where p.id = x)) then
    perform private.refuse('product_ids', 'invalid');
  end if;
  select * into peek from public.outlets x where x.id = save_outlet.id;
  if n.name is not null and n.town_id is not null then
    perform pg_advisory_xact_lock(hashtextextended('outlet_name:' || n.town_id::text || ':' || lower(n.name), 0));
  end if;
  perform private.lock_outlet_links(peek, n);
  select * into c from public.outlets x where x.id = save_outlet.id for update;
  creating := c.id is null;
  if creating and (expected_version is not null or exists (select 1 from public.outlet_events e where e.outlet_id = save_outlet.id and e.type = 'deleted')) then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  if not creating then
    had := coalesce((select array_agg(op.product_id order by op.product_id) from public.outlet_products op where op.outlet_id = c.id), '{}');
    if c.version is distinct from expected_version or c.version is distinct from peek.version then
      if (select e.actor_id from public.outlet_events e where e.outlet_id = c.id order by e.id desc limit 1) = a.user_id
        and had = wanted
        and (c.name, c.branch_label, c.type_id, c.description, c.town_id, c.area, c.address, c.phone_e164, c.whatsapp_e164, c.email, c.web_url, c.distributor_id, c.internal_note)
          is not distinct from (coalesce(n.name, (select c.name from public.distributors x where x.id = n.distributor_id and x.id = c.distributor_id and left(btrim(x.business_name), 160) = c.name)), n.branch_label, n.type_id, n.description, n.town_id, n.area, n.address, n.phone_e164, n.whatsapp_e164, n.email, n.web_url, n.distributor_id, n.internal_note)
      then
        return jsonb_build_object('result', 'done', 'id', c.id, 'version', c.version);
      end if;
      return private.outlet_stale(c);
    end if;
  end if;
  if n.distributor_id is not null and n.distributor_id is distinct from c.distributor_id then
    select * into d from public.distributors x where x.id = n.distributor_id;
    if d.id is null or d.approval_status <> 'approved' then perform private.refuse('distributor_id', 'not_approved'); end if;
    if n.name is null then n.name := left(btrim(d.business_name), 160); end if;
  end if;
  if n.type_id is not null and n.type_id is distinct from c.type_id
    and not exists (select 1 from public.outlet_types t where t.id = n.type_id and not t.retired) then
    perform private.refuse('type_id', 'invalid');
  end if;
  if n.town_id is not null and n.town_id is distinct from c.town_id
    and not exists (select 1 from public.outlet_towns t where t.id = n.town_id) then
    perform private.refuse('town_id', 'invalid');
  end if;
  if n.name is not null and n.town_id is not null and n.branch_label is null and not coalesce(confirm_not_duplicate, false)
    and (creating or n.name is distinct from c.name or n.town_id is distinct from c.town_id or n.branch_label is distinct from c.branch_label) then
    select * into other from public.outlets x
    where x.id <> save_outlet.id and x.town_id = n.town_id and lower(x.name) = lower(n.name) and x.branch_label is null
    order by x.created_at limit 1;
    if other.id is not null then
      raise exception 'duplicate' using errcode = 'P0001', detail = jsonb_build_object('other_id', other.id, 'other_name', other.name)::text;
    end if;
  end if;
  now_at := private.clock_now();
  n.id := save_outlet.id;
  n.status := coalesce(c.status, 'draft');
  n.hidden_reason := c.hidden_reason;
  n.published_at := c.published_at;
  n.ever_published := coalesce(c.ever_published, false);
  if n.status = 'published' then
    problems := public.outlet_problems(n);
    if cardinality(problems) > 0 then
      raise exception 'publish_blocked' using errcode = 'P0001', detail = jsonb_build_object('problems', to_jsonb(problems))::text;
    end if;
  end if;
  if creating then
    old_view := '{}';
    insert into public.outlets (id, name, branch_label, type_id, description, town_id, area, address, phone_e164, whatsapp_e164, email, web_url,
      status, distributor_id, internal_note, created_at, updated_at)
    values (n.id, n.name, n.branch_label, n.type_id, n.description, n.town_id, n.area, n.address, n.phone_e164, n.whatsapp_e164, n.email, n.web_url,
      'draft', n.distributor_id, n.internal_note, now_at, now_at)
    returning * into c;
  else
    old_view := private.outlet_view(c);
    update public.outlets x set
      name = n.name, branch_label = n.branch_label, type_id = n.type_id, description = n.description, town_id = n.town_id, area = n.area,
      address = n.address, phone_e164 = n.phone_e164, whatsapp_e164 = n.whatsapp_e164, email = n.email, web_url = n.web_url,
      distributor_id = n.distributor_id, internal_note = n.internal_note
    where x.id = c.id;
  end if;
  delete from public.outlet_products op where op.outlet_id = n.id and op.product_id <> all (wanted);
  insert into public.outlet_products (outlet_id, product_id) select n.id, x from unnest(wanted) x on conflict do nothing;
  select * into c from public.outlets x where x.id = n.id;
  new_view := private.outlet_view(c);
  diff := private.outlet_diff(old_view, new_view);
  if not creating and diff = '{}' and n.distributor_id is not distinct from (select x.distributor_id from public.outlets x where x.id = n.id) and had = wanted
    and c.distributor_id is not distinct from peek.distributor_id then
    return jsonb_build_object('result', 'done', 'id', c.id, 'version', c.version);
  end if;
  if not creating then
    update public.outlets x set version = x.version + 1, updated_at = now_at where x.id = c.id returning * into c;
  end if;
  if creating or diff <> '{}' then
    insert into public.outlet_events (outlet_id, type, actor_id, at, changes, confirmed_not_duplicate)
    values (c.id, case when creating then 'created' else 'edited' end, a.user_id, now_at, diff, coalesce(confirm_not_duplicate, false));
  end if;
  if c.distributor_id is distinct from peek.distributor_id then
    if peek.distributor_id is not null then
      insert into public.outlet_events (outlet_id, type, actor_id, at, changes)
      values (c.id, 'unlinked', a.user_id, now_at, jsonb_build_object('distributor', (select x.business_name || ' (' || x.dealer_ref || ')' from public.distributors x where x.id = peek.distributor_id)));
    end if;
    if c.distributor_id is not null then
      insert into public.outlet_events (outlet_id, type, actor_id, at, changes)
      values (c.id, 'linked', a.user_id, now_at, jsonb_build_object('distributor', (select x.business_name || ' (' || x.dealer_ref || ')' from public.distributors x where x.id = c.distributor_id)));
    end if;
  end if;
  return jsonb_build_object('result', 'done', 'id', c.id, 'version', c.version);
end
$$;

create function public.publish_outlet(id uuid, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  peek public.outlets;
  c public.outlets;
  problems text[];
  now_at timestamptz;
begin
  select * into peek from public.outlets x where x.id = publish_outlet.id;
  perform private.lock_outlet_links(peek, peek);
  select * into c from public.outlets x where x.id = publish_outlet.id for update;
  if c.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if c.version is distinct from expected_version or c.version is distinct from peek.version then return private.outlet_stale(c); end if;
  if c.status = 'published' then return jsonb_build_object('result', 'done', 'id', c.id, 'version', c.version); end if;
  problems := public.outlet_problems(c);
  if cardinality(problems) > 0 then
    raise exception 'publish_blocked' using errcode = 'P0001', detail = jsonb_build_object('problems', to_jsonb(problems))::text;
  end if;
  now_at := private.clock_now();
  update public.outlets x set status = 'published', hidden_reason = null, published_at = now_at, ever_published = true,
    version = x.version + 1, updated_at = now_at
  where x.id = c.id returning * into c;
  insert into public.outlet_events (outlet_id, type, actor_id, at) values (c.id, 'published', a.user_id, now_at);
  return jsonb_build_object('result', 'done', 'id', c.id, 'version', c.version);
end
$$;

create function public.hide_outlet(id uuid, expected_version int, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  checked_reason text := private.require_text(reason, 'reason', 500);
  peek public.outlets;
  c public.outlets;
  now_at timestamptz;
begin
  select * into peek from public.outlets x where x.id = hide_outlet.id;
  perform private.lock_outlet_links(peek, peek);
  select * into c from public.outlets x where x.id = hide_outlet.id for update;
  if c.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if c.version is distinct from expected_version or c.version is distinct from peek.version then return private.outlet_stale(c); end if;
  if c.status <> 'published' then raise exception 'wrong_status' using errcode = 'P0001', detail = jsonb_build_object('status', c.status)::text; end if;
  now_at := private.clock_now();
  update public.outlets x set status = 'hidden', hidden_reason = checked_reason, version = x.version + 1, updated_at = now_at
  where x.id = c.id returning * into c;
  insert into public.outlet_events (outlet_id, type, actor_id, at, reason) values (c.id, 'hidden', a.user_id, now_at, checked_reason);
  return jsonb_build_object('result', 'done', 'id', c.id, 'version', c.version);
end
$$;

create function public.delete_draft_outlet(id uuid, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  peek public.outlets;
  c public.outlets;
  last_view jsonb;
begin
  select * into peek from public.outlets x where x.id = delete_draft_outlet.id;
  perform private.lock_outlet_links(peek, peek);
  select * into c from public.outlets x where x.id = delete_draft_outlet.id for update;
  if c.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if c.version is distinct from expected_version or c.version is distinct from peek.version then return private.outlet_stale(c); end if;
  if c.ever_published or c.status <> 'draft' then
    raise exception 'wrong_status' using errcode = 'P0001', detail = jsonb_build_object('status', c.status)::text;
  end if;
  last_view := private.outlet_view(c);
  delete from public.outlets x where x.id = c.id;
  insert into public.outlet_events (outlet_id, type, actor_id, at, changes) values (c.id, 'deleted', a.user_id, private.clock_now(), last_view);
  return jsonb_build_object('result', 'done', 'id', c.id);
end
$$;

create function private.setting_stale(table_name text, id uuid, version int) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('result', 'stale', 'id', id, 'version', version) || coalesce((
    select jsonb_build_object('by', coalesce(a.display_name, h.actor), 'at', h.at)
    from public.settings_history h left join public.admins a on a.user_id::text = h.actor
    where h.table_name = setting_stale.table_name and h.row_id = setting_stale.id::text order by h.id desc limit 1), '{}')
$$;

create function public.save_outlet_town(id uuid, state text, name text, aliases text[], active boolean, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  checked_name text := private.require_text(name, 'name', 80);
  checked_aliases text[];
  t public.outlet_towns;
  in_use int;
  now_at timestamptz := private.clock_now();
begin
  if save_outlet_town.id is null then perform private.refuse('id', 'required'); end if;
  perform pg_advisory_xact_lock(hashtextextended('outlet_town:' || save_outlet_town.id::text, 0));
  if active is null then perform private.refuse('active', 'required'); end if;
  if not exists (select 1 from public.locations l where l.state = save_outlet_town.state) then perform private.refuse('state', 'invalid'); end if;
  if array_position(aliases, null) is not null then perform private.refuse('aliases', 'invalid'); end if;
  select coalesce(array_agg(distinct btrim(x)), '{}') into checked_aliases from unnest(aliases) x where btrim(x) <> '';
  if cardinality(checked_aliases) > 20 or exists (select 1 from unnest(checked_aliases) x where length(x) > 40 or x !~ '[[:alnum:]]') then
    perform private.refuse('aliases', 'invalid');
  end if;
  select * into t from public.outlet_towns x where x.id = save_outlet_town.id for update;
  if t.id is null then
    if expected_version is not null then raise exception 'not_found' using errcode = 'P0001'; end if;
    if private.slug(checked_name) = '' then perform private.refuse('name', 'invalid'); end if;
    if exists (select 1 from public.outlet_towns x where x.state = save_outlet_town.state
      and (lower(x.name) = lower(checked_name) or x.slug = private.slug(checked_name) or private.slug(x.name) = private.slug(checked_name))) then
      perform private.refuse('name', 'taken');
    end if;
    insert into public.outlet_towns (id, state, name, slug, aliases, active, created_at, updated_at)
    values (save_outlet_town.id, save_outlet_town.state, checked_name, private.slug(checked_name), checked_aliases, active, now_at, now_at)
    returning * into t;
    return jsonb_build_object('result', 'done', 'id', t.id, 'version', t.version);
  end if;
  if t.version is distinct from expected_version then
    if expected_version is null and (t.state, t.name, t.aliases, t.active) is not distinct from (save_outlet_town.state, checked_name, checked_aliases, save_outlet_town.active) then
      return jsonb_build_object('result', 'done', 'id', t.id, 'version', t.version);
    end if;
    return private.setting_stale('outlet_towns', t.id, t.version);
  end if;
  if t.state <> save_outlet_town.state then perform private.refuse('state', 'fixed'); end if;
  if exists (select 1 from public.outlet_towns x where x.id <> t.id and x.state = t.state
    and (lower(x.name) = lower(checked_name) or x.slug = private.slug(checked_name) or private.slug(x.name) = private.slug(checked_name))) then
    perform private.refuse('name', 'taken');
  end if;
  if t.active and not active then
    select count(*) into in_use from public.outlets o where o.town_id = t.id and o.status = 'published';
    if in_use > 0 then raise exception 'in_use' using errcode = 'P0001', detail = jsonb_build_object('published', in_use)::text; end if;
  end if;
  if (t.name, t.aliases, t.active) is not distinct from (checked_name, checked_aliases, active) then
    return jsonb_build_object('result', 'done', 'id', t.id, 'version', t.version);
  end if;
  update public.outlet_towns x set name = checked_name, aliases = checked_aliases, active = save_outlet_town.active,
    version = x.version + 1, updated_at = now_at
  where x.id = t.id returning * into t;
  return jsonb_build_object('result', 'done', 'id', t.id, 'version', t.version);
end
$$;

create function public.save_outlet_type(id uuid, name text, sort_order int, retired boolean, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  checked_name text := private.require_text(name, 'name', 60);
  t public.outlet_types;
  in_use int;
begin
  if save_outlet_type.id is null then perform private.refuse('id', 'required'); end if;
  perform pg_advisory_xact_lock(hashtextextended('outlet_type:' || save_outlet_type.id::text, 0));
  if retired is null then perform private.refuse('retired', 'required'); end if;
  if sort_order is null or sort_order not between 0 and 1000 then perform private.refuse('sort_order', 'invalid'); end if;
  select * into t from public.outlet_types x where x.id = save_outlet_type.id for update;
  if t.id is null then
    if expected_version is not null then raise exception 'not_found' using errcode = 'P0001'; end if;
    if private.slug(checked_name) = '' then perform private.refuse('name', 'invalid'); end if;
    if exists (select 1 from public.outlet_types x where lower(x.name) = lower(checked_name) or x.slug = private.slug(checked_name)) then
      perform private.refuse('name', 'taken');
    end if;
    insert into public.outlet_types (id, name, slug, sort_order, retired)
    values (save_outlet_type.id, checked_name, private.slug(checked_name), sort_order, retired)
    returning * into t;
    return jsonb_build_object('result', 'done', 'id', t.id, 'version', t.version);
  end if;
  if t.version is distinct from expected_version then
    if expected_version is null and (t.name, t.sort_order, t.retired) is not distinct from (checked_name, save_outlet_type.sort_order, save_outlet_type.retired) then
      return jsonb_build_object('result', 'done', 'id', t.id, 'version', t.version);
    end if;
    return private.setting_stale('outlet_types', t.id, t.version);
  end if;
  if exists (select 1 from public.outlet_types x where x.id <> t.id
    and (lower(x.name) = lower(checked_name) or x.slug = private.slug(checked_name) or private.slug(x.name) = private.slug(checked_name))) then
    perform private.refuse('name', 'taken');
  end if;
  if retired and not t.retired then
    select count(*) into in_use from public.outlets o where o.type_id = t.id and o.status = 'published';
    if in_use > 0 then raise exception 'in_use' using errcode = 'P0001', detail = jsonb_build_object('published', in_use)::text; end if;
  end if;
  if (t.name, t.sort_order, t.retired) is not distinct from (checked_name, save_outlet_type.sort_order, save_outlet_type.retired) then
    return jsonb_build_object('result', 'done', 'id', t.id, 'version', t.version);
  end if;
  update public.outlet_types x set name = checked_name, sort_order = save_outlet_type.sort_order, retired = save_outlet_type.retired,
    version = x.version + 1
  where x.id = t.id returning * into t;
  return jsonb_build_object('result', 'done', 'id', t.id, 'version', t.version);
end
$$;

create function private.linked_outlets(distributor uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'name', o.name, 'branch_label', o.branch_label, 'area', o.area,
    'town', t.name) order by lower(o.name), o.id), '[]')
  from public.outlets o left join public.outlet_towns t on t.id = o.town_id
  where o.distributor_id = distributor and o.status = 'published'
$$;

create function public.admin_outlets_linked_to(distributor_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  return jsonb_build_object('published', private.linked_outlets(distributor_id),
    'hidden_on_close', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'name', o.name, 'branch_label', o.branch_label, 'area', o.area,
      'town', t.name, 'version', o.version, 'problems', public.outlet_problems(o)) order by lower(o.name), o.id)
      from public.outlets o left join public.outlet_towns t on t.id = o.town_id
      where o.distributor_id = admin_outlets_linked_to.distributor_id and o.status = 'hidden' and o.hidden_reason = 'Distributor account closed'), '[]'));
end
$$;

drop function public.close_distributor(uuid, int, text, text);
create function public.close_distributor(id uuid, expected_version int, customer_message text, internal_note text,
  hide_linked_outlets boolean default false, shown_outlet_ids uuid[] default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  current_ids uuid[];
  r jsonb;
  now_at timestamptz;
begin
  if coalesce(hide_linked_outlets, false) and shown_outlet_ids is null then perform private.refuse('shown_outlet_ids', 'required'); end if;
  if array_position(shown_outlet_ids, null) is not null then perform private.refuse('shown_outlet_ids', 'invalid'); end if;
  perform 1 from auth.users u join public.distributors x on x.user_id = u.id where x.id = close_distributor.id for update of u;
  perform 1 from public.distributors x where x.id = close_distributor.id for update;
  if not exists (select 1 from public.distributors x where x.id = close_distributor.id and x.version = expected_version and x.approval_status = 'approved') then
    return private.decide_distributor(close_distributor.id, expected_version, '{approved}', 'closed', 'closed', customer_message, internal_note);
  end if;
  if shown_outlet_ids is not null then
    current_ids := coalesce((select array_agg(o.id order by o.id) from public.outlets o
      where o.distributor_id = close_distributor.id and o.status = 'published'), '{}');
    if not (current_ids @> shown_outlet_ids and current_ids <@ shown_outlet_ids) then
      return jsonb_build_object('result', 'outlets_changed', 'outlets', private.linked_outlets(close_distributor.id));
    end if;
  end if;
  r := private.decide_distributor(close_distributor.id, expected_version, '{approved}', 'closed', 'closed', customer_message, internal_note);
  if r ->> 'result' = 'done' and coalesce(hide_linked_outlets, false) and cardinality(current_ids) > 0 then
    now_at := private.clock_now();
    perform 1 from public.outlets o where o.id = any (current_ids) order by o.id for update;
    insert into public.outlet_events (outlet_id, type, actor_id, at, reason)
    select o.id, 'hidden', a.user_id, now_at, 'Distributor account closed' from public.outlets o where o.id = any (current_ids) and o.status = 'published';
    update public.outlets o set status = 'hidden', hidden_reason = 'Distributor account closed', version = o.version + 1, updated_at = now_at
    where o.id = any (current_ids) and o.status = 'published';
  end if;
  return r;
end
$$;

create function private.public_outlet(o public.outlets, t public.outlet_towns, y public.outlet_types) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'name', o.name, 'branch_label', o.branch_label, 'type', y.name, 'type_slug', y.slug, 'description', o.description,
    'area', o.area, 'address', o.address, 'town', t.name, 'town_slug', t.slug, 'state', t.state, 'state_slug', private.slug(t.state),
    'phone', o.phone_e164, 'whatsapp', o.whatsapp_e164, 'email', o.email, 'web_url', o.web_url,
    'products', coalesce((select jsonb_agg(p.name order by p.name) from public.outlet_products op
      join public.products p on p.id = op.product_id and p.active where op.outlet_id = o.id), '[]')))
$$;

create function public.outlet_places(q text default null) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  nq text := private.norm(q);
begin
  perform set_config('response.headers', '[{"Cache-Control": "public, max-age=300"}]', true);
  if length(coalesce(q, '')) > 60 then perform private.refuse('q', 'invalid'); end if;
  if q is not null and length(nq) < 2 then
    return jsonb_build_object('towns', '[]'::jsonb, 'states', '[]'::jsonb, 'areas', '[]'::jsonb, 'shops', '[]'::jsonb);
  end if;
  return jsonb_build_object(
    'towns', coalesce((
      select jsonb_agg(jsonb_build_object('state', x.state, 'state_slug', private.slug(x.state), 'town', x.name, 'town_slug', x.slug, 'count', x.n)
        order by lower(x.name), x.state)
      from (
        select t.state, t.name, t.slug, count(*) as n
        from public.outlet_towns t join public.outlets o on o.town_id = t.id and o.status = 'published'
        where t.active and (q is null or private.norm(t.name) like private.like_text(nq) || '%' or private.norm(t.name) like '% ' || private.like_text(nq) || '%'
          or exists (select 1 from unnest(t.aliases) al where private.norm(al) like private.like_text(nq) || '%'))
        group by t.id) x), '[]'),
    'states', coalesce((
      select jsonb_agg(jsonb_build_object('state', x.state, 'state_slug', private.slug(x.state), 'count', x.n) order by x.state)
      from (
        select t.state, count(*) as n
        from public.outlet_towns t join public.outlets o on o.town_id = t.id and o.status = 'published'
        where t.active and (q is null or private.norm(t.state) like private.like_text(nq) || '%' or private.norm(t.state || ' state') like private.like_text(nq) || '%')
        group by t.state) x), '[]'),
    'areas', case when q is null then '[]'::jsonb else coalesce((
      select jsonb_agg(jsonb_build_object('area', x.area, 'area_slug', x.slug, 'count', x.n) order by lower(x.area))
      from (
        select min(o.area) as area, private.slug(o.area) as slug, count(*) as n
        from public.outlets o join public.outlet_towns t on t.id = o.town_id
        where o.status = 'published' and t.active and o.area is not null and private.norm(o.area) like private.like_text(nq) || '%'
        group by private.slug(o.area) order by min(lower(o.area)) limit 3) x), '[]') end,
    'shops', case when q is null then '[]'::jsonb else coalesce((
      select jsonb_agg(jsonb_build_object('name', x.name, 'branch_label', x.branch_label, 'area', x.area, 'town', x.town,
        'state', x.state, 'state_slug', private.slug(x.state)) order by lower(x.name), x.id)
      from (
        select o.id, o.name, o.branch_label, o.area, t.name as town, t.state
        from public.outlets o join public.outlet_towns t on t.id = o.town_id
        where o.status = 'published' and t.active and private.norm(o.name) like '%' || private.like_text(nq) || '%'
        order by lower(o.name), o.id limit 3) x), '[]') end);
end
$$;

create function private.area_outlets(area_slug text) returns uuid[]
language sql stable security definer set search_path = ''
as $$
  select coalesce(array_agg(o.id), '{}') from public.outlets o join public.outlet_towns x on x.id = o.town_id
  where x.active and o.status = 'published' and o.area is not null and area_slug <> '' and private.slug(o.area) = area_slug
$$;

create function public.search_outlets(q text default null, state text default null, town text default null, name text default null,
  area text default null, type text default null, product uuid default null) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  nq text;
  kind text := 'none';
  place jsonb := '{}';
  fallback boolean := false;
  t public.outlet_towns;
  towns uuid[];
  found_state text;
  area_slug text;
  options jsonb;
  scope uuid[] := '{}';
  total int;
begin
  perform set_config('response.headers', '[{"Cache-Control": "public, max-age=300"}]', true);
  if length(coalesce(q, '')) > 60 then perform private.refuse('q', 'invalid'); end if;
  if length(coalesce(name, '')) > 60 then perform private.refuse('name', 'invalid'); end if;
  if town is not null then
    select * into t from public.outlet_towns x where x.slug = town and private.slug(x.state) = coalesce(search_outlets.state, '') and x.active;
    if t.id is not null then kind := 'town'; end if;
  elsif state is not null then
    select l.state into found_state from public.locations l where private.slug(l.state) = search_outlets.state limit 1;
    if found_state is not null then kind := 'state'; end if;
  elsif search_outlets.area is not null then
    if cardinality(private.area_outlets(search_outlets.area)) > 0 then area_slug := search_outlets.area; kind := 'area'; end if;
  elsif name is not null then
    nq := private.norm(name);
    if length(nq) >= 2 then kind := 'name'; end if;
  elsif q is not null then
    nq := private.norm(q);
    if length(nq) >= 2 then
      select array_agg(x.id order by x.state) into towns from public.outlet_towns x
      where x.active and (private.norm(x.name) = nq or exists (select 1 from unnest(x.aliases) al where private.norm(al) = nq));
      if cardinality(towns) = 1 then
        select * into t from public.outlet_towns x where x.id = towns[1];
        kind := 'town';
      elsif cardinality(towns) > 1 then
        kind := 'choose';
      else
        select l.state into found_state from (select distinct x.state from public.locations x) l
        where private.norm(l.state) = nq or private.norm(l.state || ' state') = nq limit 1;
        if found_state is not null then
          kind := 'state';
        else
          select private.slug(o.area) into area_slug from public.outlets o join public.outlet_towns x on x.id = o.town_id
          where x.active and o.status = 'published' and private.norm(o.area) = nq and private.slug(o.area) <> '' limit 1;
          if area_slug is not null then
            kind := 'area';
          else
            select coalesce(jsonb_agg(c.option order by c.k1, c.k2), '[]') into options from (
              select 1 as k1, lower(x.name) || x.state as k2, jsonb_build_object('kind', 'town', 'state', x.state, 'state_slug', private.slug(x.state), 'town', x.name, 'town_slug', x.slug,
                'count', (select count(*) from public.outlets o where o.town_id = x.id and o.status = 'published')) as option
              from public.outlet_towns x
              where x.active and exists (select 1 from public.outlets o where o.town_id = x.id and o.status = 'published')
                and (private.norm(x.name) like private.like_text(nq) || '%' or private.norm(x.name) like '% ' || private.like_text(nq) || '%'
                  or exists (select 1 from unnest(x.aliases) al where private.norm(al) like private.like_text(nq) || '%'))
              union all
              select 2, x.state, jsonb_build_object('kind', 'state', 'state', x.state, 'state_slug', private.slug(x.state), 'count', count(*))
              from public.outlet_towns x join public.outlets o on o.town_id = x.id and o.status = 'published'
              where x.active and (private.norm(x.state) like private.like_text(nq) || '%' or private.norm(x.state || ' state') like private.like_text(nq) || '%')
              group by x.state
              union all
              select 3, private.slug(o.area), jsonb_build_object('kind', 'area', 'area', min(o.area), 'area_slug', private.slug(o.area), 'count', count(*))
              from public.outlets o join public.outlet_towns x on x.id = o.town_id
              where x.active and o.status = 'published' and o.area is not null and private.slug(o.area) <> '' and private.norm(o.area) like private.like_text(nq) || '%'
              group by private.slug(o.area)) c;
            if jsonb_array_length(options) = 1 then
              case options -> 0 ->> 'kind'
                when 'town' then
                  select * into t from public.outlet_towns x where x.slug = options -> 0 ->> 'town_slug' and x.state = options -> 0 ->> 'state';
                  kind := 'town';
                when 'state' then
                  found_state := options -> 0 ->> 'state';
                  kind := 'state';
                else
                  area_slug := options -> 0 ->> 'area_slug';
                  kind := 'area';
              end case;
            elsif jsonb_array_length(options) > 1 then
              kind := 'choose';
            elsif exists (select 1 from public.outlets o join public.outlet_towns x on x.id = o.town_id
              where o.status = 'published' and x.active and private.norm(o.name) like '%' || private.like_text(nq) || '%') then
              kind := 'name';
            end if;
          end if;
        end if;
      end if;
    end if;
  end if;

  if kind = 'choose' then
    return jsonb_build_object('kind', kind, 'fallback', false, 'total', 0, 'outlets', '[]'::jsonb, 'type_counts', '[]'::jsonb, 'product_counts', '[]'::jsonb,
      'place', jsonb_build_object('same_name', options is null, 'text', btrim(q), 'options', coalesce(options, (select jsonb_agg(jsonb_build_object('kind', 'town', 'state', x.state, 'state_slug', private.slug(x.state), 'town', x.name, 'town_slug', x.slug,
        'count', (select count(*) from public.outlets o where o.town_id = x.id and o.status = 'published')) order by x.state)
        from public.outlet_towns x where x.id = any (towns)))));
  end if;

  if kind = 'town' then
    place := jsonb_build_object('state', t.state, 'state_slug', private.slug(t.state), 'town', t.name, 'town_slug', t.slug);
    scope := coalesce((select array_agg(o.id) from public.outlets o where o.town_id = t.id and o.status = 'published'), '{}');
    if cardinality(scope) = 0 then
      scope := coalesce((select array_agg(o.id) from public.outlets o join public.outlet_towns x on x.id = o.town_id
        where x.state = t.state and x.active and o.status = 'published'), '{}');
      fallback := cardinality(scope) > 0;
    end if;
  elsif kind = 'state' then
    place := jsonb_build_object('state', found_state, 'state_slug', private.slug(found_state));
    scope := coalesce((select array_agg(o.id) from public.outlets o join public.outlet_towns x on x.id = o.town_id
      where x.state = found_state and x.active and o.status = 'published'), '{}');
  elsif kind = 'area' then
    scope := private.area_outlets(area_slug);
    place := jsonb_build_object('area', (select min(o.area) from public.outlets o where o.id = any (scope)), 'area_slug', area_slug,
      'towns', (select jsonb_agg(distinct x.name) from public.outlets o join public.outlet_towns x on x.id = o.town_id where o.id = any (scope)));
  elsif kind = 'name' then
    place := jsonb_build_object('name', btrim(coalesce(search_outlets.name, q)));
    scope := coalesce((select array_agg(o.id) from public.outlets o join public.outlet_towns x on x.id = o.town_id
      where x.active and o.status = 'published' and private.norm(o.name) like '%' || private.like_text(nq) || '%'), '{}');
  else
    place := jsonb_build_object('text', btrim(coalesce(q, search_outlets.name, '')));
  end if;

  select count(*) into total
  from public.outlets o join public.outlet_types y on y.id = o.type_id
  where o.id = any (scope) and (search_outlets.type is null or y.slug = search_outlets.type)
    and (product is null or exists (select 1 from public.outlet_products op join public.products p on p.id = op.product_id and p.active
      where op.outlet_id = o.id and op.product_id = search_outlets.product));

  return jsonb_build_object('kind', kind, 'place', place, 'fallback', fallback, 'total', total,
    'outlets', coalesce((
      select jsonb_agg(x.j order by x.k1, x.k2a, x.k2b, x.k3, x.k4)
      from (
        select private.public_outlet(o, w, y) as j, lower(w.name) as k1, o.area is null as k2a, lower(o.area) as k2b, lower(o.name) as k3, lower(coalesce(o.branch_label, '')) as k4
        from public.outlets o join public.outlet_towns w on w.id = o.town_id join public.outlet_types y on y.id = o.type_id
        where o.id = any (scope) and (search_outlets.type is null or y.slug = search_outlets.type)
          and (product is null or exists (select 1 from public.outlet_products op join public.products p on p.id = op.product_id and p.active
            where op.outlet_id = o.id and op.product_id = search_outlets.product))
        order by lower(w.name), o.area is null, lower(o.area), lower(o.name), lower(coalesce(o.branch_label, '')), o.id
        limit 200) x), '[]'),
    'type_counts', coalesce((
      select jsonb_agg(jsonb_build_object('slug', x.slug, 'name', x.name, 'count', x.n) order by x.sort_order, lower(x.name))
      from (
        select y.slug, y.name, y.sort_order, count(*) as n
        from public.outlets o join public.outlet_types y on y.id = o.type_id
        where o.id = any (scope)
          and (product is null or exists (select 1 from public.outlet_products op join public.products p on p.id = op.product_id and p.active
            where op.outlet_id = o.id and op.product_id = search_outlets.product))
        group by y.id) x), '[]'),
    'product_counts', coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'count', x.n) order by lower(x.name))
      from (
        select p.id, p.name, count(*) as n
        from public.outlets o join public.outlet_types y on y.id = o.type_id
        join public.outlet_products op on op.outlet_id = o.id join public.products p on p.id = op.product_id and p.active
        where o.id = any (scope) and (search_outlets.type is null or y.slug = search_outlets.type)
        group by p.id) x), '[]'));
end
$$;

create view public.admin_outlet_list with (security_invoker = true) as
  select o.id, o.name, o.branch_label, o.type_id, y.name as type_name, y.retired as type_retired, o.description,
    o.town_id, w.name as town_name, w.state, w.active as town_active, w.slug as town_slug, btrim(regexp_replace(lower(w.state), '[^a-z0-9]+', '-', 'g'), '-') as state_slug, o.area, o.address, o.phone_e164, o.whatsapp_e164,
    o.email, o.web_url, o.status, o.hidden_reason, o.distributor_id, d.business_name as distributor_name, d.dealer_ref,
    coalesce(d.approval_status = 'closed', false) as linked_account_closed, o.internal_note, o.published_at, o.ever_published,
    o.version, o.created_at, o.updated_at,
    coalesce((select array_agg(op.product_id order by op.product_id) from public.outlet_products op where op.outlet_id = o.id), '{}') as product_ids,
    public.outlet_problems(o) as problems,
    (select e.at from public.outlet_events e where e.outlet_id = o.id order by e.id desc limit 1) as last_changed_at,
    (select coalesce(a.display_name, case when e.actor_id is null then 'Imported from the old page' end)
      from public.outlet_events e left join public.admins a on a.user_id = e.actor_id where e.outlet_id = o.id order by e.id desc limit 1) as last_changed_by
  from public.outlets o
  left join public.outlet_types y on y.id = o.type_id
  left join public.outlet_towns w on w.id = o.town_id
  left join public.distributors d on d.id = o.distributor_id
  where (select public.is_admin());

create view public.admin_outlet_events with (security_invoker = true) as
  select e.id, e.outlet_id, e.type, e.actor_id, coalesce(a.display_name, case when e.actor_id is null then 'Imported from the old page' end) as actor_name,
    e.at, e.changes, e.reason, e.confirmed_not_duplicate
  from public.outlet_events e left join public.admins a on a.user_id = e.actor_id
  where (select public.is_admin());

create view public.admin_outlet_towns with (security_invoker = true) as
  select t.id, t.state, t.name, t.slug, t.aliases, t.active, t.version,
    (select count(*) from public.outlets o where o.town_id = t.id and o.status = 'published')::int as published,
    (select count(*) from public.outlets o where o.town_id = t.id and o.status <> 'published')::int as not_published
  from public.outlet_towns t
  where (select public.is_admin());

create view public.admin_outlet_types with (security_invoker = true) as
  select y.id, y.name, y.slug, y.sort_order, y.retired, y.version,
    (select count(*) from public.outlets o where o.type_id = y.id and o.status = 'published')::int as published,
    (select count(*) from public.outlets o where o.type_id = y.id)::int as used
  from public.outlet_types y
  where (select public.is_admin());

grant select on public.admin_outlet_list, public.admin_outlet_events, public.admin_outlet_towns, public.admin_outlet_types to authenticated;

grant execute on function
  public.save_outlet(uuid, jsonb, uuid[], boolean, int),
  public.publish_outlet(uuid, int),
  public.hide_outlet(uuid, int, text),
  public.delete_draft_outlet(uuid, int),
  public.save_outlet_town(uuid, text, text, text[], boolean, int),
  public.save_outlet_type(uuid, text, int, boolean, int),
  public.admin_outlets_linked_to(uuid),
  public.close_distributor(uuid, int, text, text, boolean, uuid[])
to authenticated;
grant execute on function public.search_outlets(text, text, text, text, text, text, uuid), public.outlet_places(text) to anon, authenticated;
