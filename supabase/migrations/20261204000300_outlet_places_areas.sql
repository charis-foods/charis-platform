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
        where o.status = 'published' and t.active and private.norm(o.name) like '%' || private.like_text(nq) || '%'
        order by lower(o.name), o.id limit 3) x), '[]') end);
end
$$;
