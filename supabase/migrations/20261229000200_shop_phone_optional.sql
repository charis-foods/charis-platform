-- Owner, 29 December 2026: a shop does not need a phone number to take supermarket orders.
-- It needs only a name, a town and a street address. The shop phone stays optional, for staff only.
-- Compatible with the live admin: the view keeps the same columns, and the refusal code is unchanged.

create or replace function private.sm_branch_problem(o public.outlets) returns text
language sql stable security definer set search_path = ''
as $$
  select case when o.name is null or o.town_id is null or o.address is null then 'branch_incomplete' end
$$;

create or replace view public.admin_sm_branches with (security_invoker = true) as
  select b.outlet_id, b.account_id, b.distributor_id, b.linked_since, b.version, o.name, o.branch_label, o.address, o.phone_e164, o.status as outlet_status,
    t.name as town, t.state, d.business_name as distributor_name, d.approval_status as distributor_status,
    (select count(*) from public.sm_orders x where x.outlet_id = b.outlet_id) as order_count,
    (select count(*) from public.sm_orders x cross join lateral public.sm_money(x.id) m where x.outlet_id = b.outlet_id and not m.complete) as open_orders,
    (select count(*) from public.sm_orders x cross join lateral public.sm_money(x.id) m where x.outlet_id = b.outlet_id and m.share_status in ('pending', 'due', 'adjusted')) as unpaid_shares,
    coalesce((select sum(greatest(0, -m.balance)) from public.sm_orders x cross join lateral public.sm_money(x.id) m where x.outlet_id = b.outlet_id and x.status = 'delivered' and x.written_off_at is null), 0)::bigint as owed_kobo,
    (o.name is null or o.town_id is null or o.address is null) as incomplete
  from public.sm_branches b join public.outlets o on o.id = b.outlet_id left join public.outlet_towns t on t.id = o.town_id
    left join public.distributors d on d.id = b.distributor_id
  where (select public.is_admin());
