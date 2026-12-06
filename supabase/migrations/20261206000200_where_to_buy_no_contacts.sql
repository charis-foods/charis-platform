create or replace function private.public_outlet(o public.outlets, t public.outlet_towns, y public.outlet_types) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'name', o.name, 'branch_label', o.branch_label, 'type', y.name, 'type_slug', y.slug, 'description', o.description,
    'area', o.area, 'address', o.address, 'town', t.name, 'town_slug', t.slug, 'state', t.state, 'state_slug', private.slug(t.state),
    'products', coalesce((select jsonb_agg(p.name order by p.name) from public.outlet_products op
      join public.products p on p.id = op.product_id and p.active where op.outlet_id = o.id), '[]')))
$$;
