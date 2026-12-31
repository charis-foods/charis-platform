-- Part P, PR 5 (DESIGN §P8, PRD AC-80.6): the new supermarket order screen shows each size at the price this shop pays
-- (its own, its head office's own, or the base supermarket price) and the linked distributor's middleman price used,
-- the same prices create_sm_order checks the screen against (private.sm_line_prices).
create function public.admin_sm_prices_used(account_id uuid, outlet_id uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  b public.sm_branches;
  d uuid;
begin
  select * into b from public.sm_branches x where x.outlet_id = admin_sm_prices_used.outlet_id and x.account_id = admin_sm_prices_used.account_id;
  if b.outlet_id is null then perform private.refuse('outlet_id', 'invalid'); end if;
  select x.id into d from public.distributors x where x.id = b.distributor_id and x.approval_status = 'approved';
  return coalesce((select jsonb_object_agg(v.id, jsonb_build_object('sm', p.sm_kobo, 'source', p.sm_source, 'dist', p.dist_kobo))
    from public.product_variants v cross join lateral private.sm_line_prices(b.account_id, b.outlet_id, d, v.id) p), '{}');
end
$$;
revoke all on function public.admin_sm_prices_used(uuid, uuid) from public, anon, authenticated, service_role;
grant execute on function public.admin_sm_prices_used(uuid, uuid) to authenticated;
