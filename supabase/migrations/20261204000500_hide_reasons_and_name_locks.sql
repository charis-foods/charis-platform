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
