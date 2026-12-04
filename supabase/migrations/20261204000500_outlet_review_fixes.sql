create table public.outlet_town_live (
  town_id uuid primary key references public.outlet_towns (id) on delete cascade,
  at timestamptz not null
);
alter table public.outlet_town_live enable row level security;
create policy admin_read on public.outlet_town_live for select to authenticated using ((select public.is_admin()));
grant select on public.outlet_town_live to authenticated;
insert into public.outlet_town_live (town_id, at)
select distinct o.town_id, now() from public.outlets o where o.town_id is not null and o.ever_published;

create function private.mark_town_live() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.status = 'published' and new.town_id is not null then
    insert into public.outlet_town_live (town_id, at) values (new.town_id, private.clock_now()) on conflict (town_id) do nothing;
  end if;
  return null;
end
$$;

create trigger mark_town_live after insert or update of status, town_id on public.outlets for each row execute function private.mark_town_live();

create or replace view public.admin_outlet_towns with (security_invoker = true) as
  select t.id, t.state, t.name, t.slug, t.aliases, t.active, t.version,
    (select count(*) from public.outlets o where o.town_id = t.id and o.status = 'published')::int as published,
    (select count(*) from public.outlets o where o.town_id = t.id and o.status <> 'published')::int as not_published,
    exists (select 1 from public.outlet_town_live l where l.town_id = t.id) as went_live
  from public.outlet_towns t
  where (select public.is_admin());

create or replace function public.hide_outlet(id uuid, expected_version int, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  checked_reason text := private.require_text(reason, 'reason', 500);
  peek public.outlets;
  c public.outlets;
  now_at timestamptz;
begin
  if checked_reason not in ('No longer stocks Charis', 'Shop has closed', 'Details being checked') and checked_reason !~ '^Other: .*[[:alnum:]]' then
    perform private.refuse('reason', 'invalid');
  end if;
  select * into peek from public.outlets x where x.id = hide_outlet.id;
  perform private.lock_outlet_links(peek, peek);
  select * into c from public.outlets x where x.id = hide_outlet.id for update;
  if c.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if c.status = 'hidden' and c.version is distinct from expected_version
    and (select e.actor_id = a.user_id and e.type = 'hidden' and e.reason = checked_reason from public.outlet_events e where e.outlet_id = c.id order by e.id desc limit 1) then
    return jsonb_build_object('result', 'done', 'id', c.id, 'version', c.version);
  end if;
  if c.version is distinct from expected_version or c.version is distinct from peek.version then return private.outlet_stale(c); end if;
  if c.status <> 'published' then raise exception 'wrong_status' using errcode = 'P0001', detail = jsonb_build_object('status', c.status)::text; end if;
  now_at := private.clock_now();
  update public.outlets x set status = 'hidden', hidden_reason = checked_reason, version = x.version + 1, updated_at = now_at
  where x.id = c.id returning * into c;
  insert into public.outlet_events (outlet_id, type, actor_id, at, reason) values (c.id, 'hidden', a.user_id, now_at, checked_reason);
  return jsonb_build_object('result', 'done', 'id', c.id, 'version', c.version);
end
$$;

create or replace function public.save_outlet_town(id uuid, state text, name text, aliases text[], active boolean, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  checked_name text := private.require_text(name, 'name', 80);
  checked_aliases text[];
  t public.outlet_towns;
  in_use int;
  live_before boolean;
  now_at timestamptz := private.clock_now();
begin
  if save_outlet_town.id is null then perform private.refuse('id', 'required'); end if;
  perform pg_advisory_xact_lock(hashtextextended('outlet_town:' || save_outlet_town.id::text, 0));
  perform pg_advisory_xact_lock(hashtextextended('outlet_town_name:' || coalesce(save_outlet_town.state, '') || ':' || private.slug(checked_name), 0));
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
  live_before := exists (select 1 from public.outlet_town_live l where l.town_id = t.id);
  if not live_before and private.slug(checked_name) = '' then perform private.refuse('name', 'invalid'); end if;
  if t.state <> save_outlet_town.state and live_before then perform private.refuse('state', 'fixed'); end if;
  if exists (select 1 from public.outlet_towns x where x.id <> t.id and x.state = save_outlet_town.state
    and (lower(x.name) = lower(checked_name) or x.slug = private.slug(checked_name) or private.slug(x.name) = private.slug(checked_name))) then
    perform private.refuse('name', 'taken');
  end if;
  if t.active and not active then
    select count(*) into in_use from public.outlets o where o.town_id = t.id and o.status = 'published';
    if in_use > 0 then raise exception 'in_use' using errcode = 'P0001', detail = jsonb_build_object('published', in_use)::text; end if;
  end if;
  if (t.state, t.name, t.aliases, t.active) is not distinct from (save_outlet_town.state, checked_name, checked_aliases, active) then
    return jsonb_build_object('result', 'done', 'id', t.id, 'version', t.version);
  end if;
  update public.outlet_towns x set state = save_outlet_town.state, slug = case when live_before then x.slug else private.slug(checked_name) end, name = checked_name, aliases = checked_aliases, active = save_outlet_town.active,
    version = x.version + 1, updated_at = now_at
  where x.id = t.id returning * into t;
  return jsonb_build_object('result', 'done', 'id', t.id, 'version', t.version);
end
$$;

create or replace function public.save_outlet_type(id uuid, name text, sort_order int, retired boolean, expected_version int) returns jsonb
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
  perform pg_advisory_xact_lock(hashtextextended('outlet_type_name:' || private.slug(checked_name), 0));
  if retired is null then perform private.refuse('retired', 'required'); end if;
  if sort_order is null or sort_order not between 0 and 1000 then perform private.refuse('sort_order', 'invalid'); end if;
  select * into t from public.outlet_types x where x.id = save_outlet_type.id for update;
  if t.id is null then
    if expected_version is not null then raise exception 'not_found' using errcode = 'P0001'; end if;
    if private.slug(checked_name) = '' then perform private.refuse('name', 'invalid'); end if;
    if exists (select 1 from public.outlet_types x where lower(x.name) = lower(checked_name) or x.slug = private.slug(checked_name) or private.slug(x.name) = private.slug(checked_name)) then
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

create or replace function public.save_outlet(id uuid, fields jsonb, product_ids uuid[], confirm_not_duplicate boolean, expected_version int) returns jsonb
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
  lock_name text;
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
  lock_name := coalesce(n.name, (select left(btrim(x.business_name), 160) from public.distributors x where x.id = n.distributor_id));
  if lock_name is not null and n.town_id is not null then
    perform pg_advisory_xact_lock(hashtextextended('outlet_name:' || n.town_id::text || ':' || lower(lock_name), 0));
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
  if n.name is not null and n.town_id is not null and n.branch_label is null
    and (creating or n.name is distinct from c.name or n.town_id is distinct from c.town_id or n.branch_label is distinct from c.branch_label) then
    select * into other from public.outlets x
    where x.id <> save_outlet.id and x.town_id = n.town_id and lower(x.name) = lower(n.name) and x.branch_label is null
    order by x.created_at limit 1;
    if other.id is not null and not coalesce(confirm_not_duplicate, false) then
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
    values (c.id, case when creating then 'created' else 'edited' end, a.user_id, now_at, diff, other.id is not null and coalesce(confirm_not_duplicate, false));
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

create or replace function public.publish_outlet(id uuid, expected_version int) returns jsonb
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
  if c.status = 'published' and c.version is distinct from expected_version
    and (select e.actor_id = a.user_id and e.type = 'published' from public.outlet_events e where e.outlet_id = c.id order by e.id desc limit 1) then
    return jsonb_build_object('result', 'done', 'id', c.id, 'version', c.version);
  end if;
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
