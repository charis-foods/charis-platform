create or replace function public.search_outlets(q text default null, state text default null, town text default null, name text default null,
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
              group by private.slug(o.area)
              union all
              select * from (
                select 4, lower(min(o.name)), jsonb_build_object('kind', 'name', 'name', min(o.name), 'count', (
                  select count(*) from public.outlets o2 join public.outlet_towns x2 on x2.id = o2.town_id
                  where x2.active and o2.status = 'published' and private.norm(o2.name) like '%' || private.like_text(private.norm(min(o.name))) || '%'))
                from public.outlets o join public.outlet_towns x on x.id = o.town_id
                where x.active and o.status = 'published' and private.norm(o.name) like '%' || private.like_text(nq) || '%'
                group by private.norm(o.name)
                having length(min(o.name)) <= 60
                order by 2
                limit 3) s) c;
            if not exists (select 1 from jsonb_array_elements(options) e where e ->> 'kind' <> 'name') then
              options := '[]';
            end if;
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

create or replace function public.outlet_places(q text default null) returns jsonb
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
        where o.status = 'published' and t.active and o.area is not null and private.slug(o.area) <> '' and private.norm(o.area) like private.like_text(nq) || '%'
        group by private.slug(o.area) order by min(lower(o.area)) limit 3) x), '[]') end,
    'shops', case when q is null then '[]'::jsonb else coalesce((
      select jsonb_agg(jsonb_build_object('name', x.name, 'branch_label', x.branch_label, 'area', x.area, 'town', x.town,
        'state', x.state, 'state_slug', private.slug(x.state)) order by lower(x.name), x.id)
      from (
        select o.id, o.name, o.branch_label, o.area, t.name as town, t.state
        from public.outlets o join public.outlet_towns t on t.id = o.town_id
        where o.status = 'published' and t.active and length(o.name) <= 60 and private.norm(o.name) like '%' || private.like_text(nq) || '%'
        order by lower(o.name), o.id limit 3) x), '[]') end);
end
$$;
