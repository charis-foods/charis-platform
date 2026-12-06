create or replace function private.sm_add_line(target uuid, line int, v uuid, q int) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  sp bigint;
  dp bigint;
  pv public.product_variants;
begin
  select * into pv from public.product_variants x where x.id = v;
  if pv.id is null then perform private.refuse('lines.' || (line - 1) || '.variant_id', 'invalid'); end if;
  if pv.ordering_unit is null or btrim(pv.ordering_unit) = '' or pv.units_per_ordering_unit is null then
    perform private.refuse('lines.' || (line - 1) || '.variant_id', 'no_unit');
  end if;
  select x.price_kobo into sp from public.variant_sm_prices x where x.variant_id = v;
  if sp is null then perform private.refuse('lines.' || (line - 1) || '.variant_id', 'no_price'); end if;
  select x.price_kobo into dp from public.variant_prices x where x.variant_id = v;
  insert into public.sm_order_lines (order_id, line_no, variant_id, product_name, variant_label, ordering_unit, units_per_ordering_unit, sm_unit_price_kobo, dist_unit_price_kobo, qty_ordered)
  select target, line, pv.id, p.name, pv.label, pv.ordering_unit, pv.units_per_ordering_unit, sp, dp, q
  from public.products p where p.id = pv.product_id;
end
$$;

drop function public.create_sm_order(uuid, uuid, uuid, jsonb, bigint, bigint);

create function public.create_sm_order(idem_key uuid, account_id uuid, outlet_id uuid, lines jsonb, delivery_charge bigint, distributor_part bigint,
  shown_prices jsonb, shown_distributor uuid, shown_branch_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  hash text := md5(jsonb_build_object('account_id', account_id, 'outlet_id', outlet_id, 'lines', lines, 'charge', delivery_charge, 'part', distributor_part)::text);
  found public.sm_orders;
  a public.sm_accounts;
  b public.sm_branches;
  ol public.outlets;
  d public.distributors;
  o public.sm_orders;
  r record;
  n int := 0;
  seen jsonb;
  sp bigint;
  dp bigint;
  seller jsonb := private.sm_seller();
  now_at timestamptz := private.clock_now();
begin
  if idem_key is null then perform private.refuse('idem_key', 'required'); end if;
  perform pg_advisory_xact_lock(hashtextextended('sm_order:' || idem_key::text, 0));
  select * into found from public.sm_orders x where x.idempotency_key = idem_key;
  if found.id is not null then
    if found.request_hash <> hash then return jsonb_build_object('result', 'key_reused'); end if;
    return private.sm_done(found) || jsonb_build_object('invoice_number', found.invoice_number, 'replayed', true, 'entered_at', found.created_at);
  end if;
  if jsonb_typeof(shown_prices) is distinct from 'object' then perform private.refuse('shown_prices', 'required'); end if;
  select * into b from public.sm_branches x where x.outlet_id = create_sm_order.outlet_id;
  d := private.sm_lock_distributor(b.distributor_id, false);
  select * into a from public.sm_accounts x where x.id = create_sm_order.account_id for share;
  if a.id is null or a.status <> 'active' then perform private.refuse('account_id', 'not_active'); end if;
  select * into b from public.sm_branches x where x.outlet_id = create_sm_order.outlet_id for share;
  if b.outlet_id is null or b.account_id <> a.id then perform private.refuse('outlet_id', 'not_a_branch'); end if;
  if b.distributor_id is distinct from d.id or b.version is distinct from shown_branch_version or (case when d.approval_status = 'approved' then d.id end) is distinct from shown_distributor then
    return jsonb_build_object('result', 'changed', 'what', 'branch');
  end if;
  for r in select * from private.sm_read_lines(lines) loop
    seen := shown_prices -> r.variant_id::text;
    select x.price_kobo into sp from public.variant_sm_prices x where x.variant_id = r.variant_id for share;
    select x.price_kobo into dp from public.variant_prices x where x.variant_id = r.variant_id for share;
    if seen is null or jsonb_typeof(seen) <> 'object' or (seen ->> 'sm')::bigint is distinct from sp or (seen ->> 'dist')::bigint is distinct from dp then
      return jsonb_build_object('result', 'changed', 'what', 'price');
    end if;
  end loop;
  select * into ol from public.outlets x where x.id = b.outlet_id;
  if private.sm_branch_problem(ol) is not null then perform private.refuse('outlet_id', 'branch_incomplete'); end if;
  if seller ->> 'legal_name' is null then raise exception 'seller_not_ready' using errcode = 'P0001'; end if;
  insert into public.sm_orders (account_id, outlet_id, idempotency_key, request_hash, distributor_id, delivery_charge_kobo, distributor_part_kobo,
    account_snapshot, branch_snapshot, seller_snapshot, entered_by, created_at, updated_at)
  values (a.id, b.outlet_id, idem_key, hash, case when d.approval_status = 'approved' then d.id end, 0, 0,
    jsonb_build_object('account_ref', a.account_ref, 'name', a.name, 'billing_mode', a.billing_mode, 'contact_name', a.contact_name,
      'phone', a.phone_e164, 'email', a.email, 'billing_address', a.billing_address, 'state', a.state),
    jsonb_build_object('name', ol.name, 'branch_label', ol.branch_label, 'address', ol.address, 'area', ol.area, 'phone', ol.phone_e164,
      'town', (select t.name from public.outlet_towns t where t.id = ol.town_id), 'state', (select t.state from public.outlet_towns t where t.id = ol.town_id)),
    seller, me.user_id, now_at, now_at)
  returning * into o;
  for r in select * from private.sm_read_lines(lines) loop
    n := n + 1;
    perform private.sm_add_line(o.id, n, r.variant_id, r.qty);
  end loop;
  perform private.sm_issue(o, null, null, false, me.user_id, now_at);
  perform private.sm_check_part(o, delivery_charge, distributor_part);
  update public.sm_orders x set delivery_charge_kobo = delivery_charge, distributor_part_kobo = distributor_part where x.id = o.id returning * into o;
  perform private.sm_event(a.id, o.id, b.outlet_id, o.distributor_id, null, 'order_entered', 'internal',
    jsonb_build_object('delivery_charge_kobo', delivery_charge, 'distributor_part_kobo', distributor_part), now_at);
  return private.sm_done(o) || jsonb_build_object('invoice_number', o.invoice_number);
end
$$;

revoke all on function public.create_sm_order(uuid, uuid, uuid, jsonb, bigint, bigint, jsonb, uuid, int) from public, anon, authenticated, service_role;
grant execute on function public.create_sm_order(uuid, uuid, uuid, jsonb, bigint, bigint, jsonb, uuid, int) to authenticated;

alter table public.sm_returns alter column distributor_reason drop not null;

create or replace function public.mark_sm_delivered(id uuid, expected_version int, delivered_on date, received_by text, quantities jsonb, reason text, distributor_reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  o public.sm_orders := private.sm_order_for_update(mark_sm_delivered.id);
  who text;
  short boolean := false;
  l public.sm_order_lines;
  q int;
  why text;
  dwhy text;
  now_at timestamptz := private.clock_now();
begin
  if o.version is distinct from expected_version then return private.sm_stale(o); end if;
  if o.status not in ('invoiced', 'scheduled') then raise exception 'wrong_status' using errcode = 'P0001', detail = jsonb_build_object('status', o.status)::text; end if;
  if mark_sm_delivered.delivered_on is null or mark_sm_delivered.delivered_on > private.lagos_day(now_at) or mark_sm_delivered.delivered_on < private.lagos_day(o.created_at) then
    perform private.refuse('delivered_on', 'invalid');
  end if;
  who := private.require_text(received_by, 'received_by', 120);
  if jsonb_typeof(quantities) is distinct from 'object' then perform private.refuse('quantities', 'required'); end if;
  for l in select * from public.sm_order_lines x where x.order_id = o.id and not x.removed order by x.line_no for update loop
    q := private.whole_number(quantities, l.line_no::text, 0, l.qty_ordered, true);
    if q < l.qty_ordered then short := true; end if;
    update public.sm_order_lines x set qty_delivered = q where x.id = l.id;
  end loop;
  if short then
    why := private.sm_reason(reason, 'reason');
    if o.distributor_id is not null then dwhy := private.sm_reason(distributor_reason, 'distributor_reason'); end if;
  end if;
  update public.sm_orders x set status = 'delivered', delivered_on = mark_sm_delivered.delivered_on, delivery_date = coalesce(x.delivery_date, mark_sm_delivered.delivered_on), received_by = who, version = x.version + 1, updated_at = now_at
  where x.id = o.id returning * into o;
  if short then perform private.sm_issue(o, why, dwhy, false, me.user_id, now_at); end if;
  perform private.sm_event(o.account_id, o.id, null, o.distributor_id, null, 'delivered', 'distributor',
    jsonb_build_object('delivered_on', o.delivered_on, 'short', short, 'reason', why, 'distributor_reason', dwhy), now_at);
  return private.sm_done(o);
end
$$;

create or replace function public.record_sm_return(id uuid, expected_version int, line_no int, qty int, reason text, distributor_reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  o public.sm_orders := private.sm_order_for_update(record_sm_return.id);
  l public.sm_order_lines;
  why text;
  dwhy text;
  now_at timestamptz := private.clock_now();
begin
  if o.version is distinct from expected_version then return private.sm_stale(o); end if;
  if o.status <> 'delivered' then raise exception 'wrong_status' using errcode = 'P0001', detail = jsonb_build_object('status', o.status)::text; end if;
  perform private.sm_no_money_changes(o);
  select * into l from public.sm_order_lines x where x.order_id = o.id and x.line_no = record_sm_return.line_no and not x.removed for update;
  if l.id is null then perform private.refuse('line_no', 'invalid'); end if;
  if qty is null or qty < 1 or qty > coalesce(l.qty_delivered, 0) - l.qty_returned then perform private.refuse('qty', 'invalid'); end if;
  why := private.sm_reason(reason, 'reason');
  if o.distributor_id is not null then dwhy := private.sm_reason(distributor_reason, 'distributor_reason'); end if;
  insert into public.sm_returns (order_id, line_no, qty, reason, distributor_reason, by, at) values (o.id, l.line_no, qty, why, dwhy, me.user_id, now_at);
  update public.sm_order_lines x set qty_returned = x.qty_returned + record_sm_return.qty where x.id = l.id;
  update public.sm_orders x set version = x.version + 1, updated_at = now_at where x.id = o.id returning * into o;
  perform private.sm_issue(o, why, dwhy, false, me.user_id, now_at);
  perform private.sm_event(o.account_id, o.id, null, o.distributor_id, null, 'return_recorded', 'distributor',
    jsonb_build_object('line_no', l.line_no, 'qty', qty, 'reason', why, 'distributor_reason', dwhy), now_at);
  return private.sm_done(o);
end
$$;

create view public.admin_sm_restore_candidates with (security_invoker = true) as
  select e.id as close_event_id, e.distributor_id, x.id as order_id
  from public.sm_events e
    join public.sm_branches b on b.distributor_id = e.distributor_id
    join public.sm_orders x on x.outlet_id = b.outlet_id
  where (select public.is_admin()) and e.type = 'shares_forfeited'
    and x.distributor_id is null and x.status <> 'cancelled' and x.created_at >= e.at
    and x.created_at <= coalesce((select min(r.at) from public.distributor_events r where r.distributor_id = e.distributor_id and r.type = 'reopened' and r.at >= e.at), 'infinity')
    and not exists (select 1 from public.payout_lines l where l.order_id = x.id);

grant select on public.admin_sm_restore_candidates to authenticated;

drop function public.restore_forfeited_shares(uuid, bigint, jsonb, text);

create function public.restore_forfeited_shares(distributor_id uuid, close_event_id bigint, parts jsonb, reason text, shown_orders uuid[]) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  d public.distributors := private.sm_lock_distributor(restore_forfeited_shares.distributor_id, true);
  ev public.sm_events;
  why text := private.sm_reason(reason, 'reason');
  restored int;
  given int := 0;
  o public.sm_orders;
  part bigint;
  eligible uuid[];
  now_at timestamptz := private.clock_now();
begin
  if d.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if d.approval_status <> 'approved' then raise exception 'not_approved' using errcode = 'P0001'; end if;
  select * into ev from public.sm_events e where e.id = close_event_id and e.type = 'shares_forfeited' and e.distributor_id = d.id;
  if ev.id is null then perform private.refuse('close_event_id', 'invalid'); end if;
  if jsonb_typeof(coalesce(parts, '{}')) <> 'object' then perform private.refuse('parts', 'invalid'); end if;
  if shown_orders is null then perform private.refuse('shown_orders', 'required'); end if;
  perform 1 from public.sm_orders x where x.forfeited_close_event = ev.id or (x.distributor_id is null and x.outlet_id in (
    select b.outlet_id from public.sm_branches b where b.distributor_id = d.id)) order by x.id for update;
  eligible := coalesce((select array_agg(c.order_id order by c.order_id) from public.admin_sm_restore_candidates c where c.close_event_id = ev.id), '{}');
  if not (eligible @> shown_orders and eligible <@ shown_orders) then
    return jsonb_build_object('result', 'orders_changed', 'orders', to_jsonb(eligible));
  end if;
  update public.sm_orders x set forfeited_closed_at = null, forfeited_close_event = null, version = x.version + 1, updated_at = now_at
  where x.forfeited_close_event = ev.id;
  get diagnostics restored = row_count;
  for o in select x.* from public.sm_orders x where x.id = any (eligible) order by x.id loop
    if coalesce(parts, '{}') -> o.id::text is null then perform private.refuse('parts.' || o.id, 'required'); end if;
    if jsonb_typeof(parts -> o.id::text) <> 'number' or (parts ->> o.id::text) !~ '^[0-9]{1,15}$' then perform private.refuse('parts.' || o.id, 'invalid'); end if;
    part := (parts ->> o.id::text)::bigint;
    if part >o.delivery_charge_kobo or part > private.sm_margin(o.id) then perform private.refuse('parts.' || o.id, 'invalid'); end if;
    update public.sm_orders x set distributor_id = d.id, distributor_part_kobo = part, version = x.version + 1, updated_at = now_at where x.id = o.id;
    perform private.sm_event(o.account_id, o.id, null, d.id, null, 'distributor_given', 'internal', jsonb_build_object('part_kobo', part, 'reason', why), now_at);
    given := given + 1;
  end loop;
  perform private.sm_event(null, null, null, d.id, null, 'shares_restored', 'internal', jsonb_build_object('close_event', ev.id, 'restored', restored, 'given', given, 'reason', why), now_at);
  insert into public.distributor_events (distributor_id, type, actor_id, at, data)
  values (d.id, 'shares_restored', me.user_id, now_at, jsonb_build_object('close_event', ev.id, 'restored', restored, 'given', given, 'reason', why));
  return jsonb_build_object('result', 'done', 'restored', restored, 'given', given);
end
$$;

revoke all on function public.restore_forfeited_shares(uuid, bigint, jsonb, text, uuid[]) from public, anon, authenticated, service_role;
grant execute on function public.restore_forfeited_shares(uuid, bigint, jsonb, text, uuid[]) to authenticated;

alter table public.payout_lines add column reason text;

create function private.fill_payout_line_reasons() returns int
language plpgsql security definer set search_path = ''
as $$
declare
  filled int;
begin
  alter table public.payout_lines disable trigger keep_fixed;
  update public.payout_lines l set reason = (select i.distributor_reason from public.sm_invoices i join public.distributor_payouts p on p.id = l.payout_id
      where i.order_id = l.order_id and i.distributor_reason is not null and i.issued_at <= p.recorded_at order by i.version_no desc limit 1)
  where l.amount_kobo < 0 and l.reason is null;
  get diagnostics filled = row_count;
  alter table public.payout_lines enable trigger keep_fixed;
  return filled;
end
$$;
revoke all on function private.fill_payout_line_reasons() from public, anon, authenticated, service_role;

select private.fill_payout_line_reasons();

create or replace function private.save_payout(d public.distributors, key uuid, hash text, lines jsonb, phone_called text, phone_confirmed boolean,
  account jsonb, changed boolean, paid_on date, method text, reference text, corrects uuid, correct_reason text, me uuid, now_at timestamptz, allowed jsonb default null) returns public.distributor_payouts
language plpgsql security definer set search_path = ''
as $$
declare
  p public.distributor_payouts;
  r record;
  o public.sm_orders;
  total bigint := 0;
begin
  if paid_on is null or paid_on > private.lagos_day(now_at) then perform private.refuse('paid_on', 'invalid'); end if;
  if method is null or method not in ('transfer', 'cash', 'cheque') then perform private.refuse('method', 'invalid'); end if;
  perform 1 from public.sm_orders x where x.id in (select (y ->> 'order_id')::uuid from jsonb_array_elements(lines) y
    where (y ->> 'order_id') ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$') order by x.id for update;
  for r in select * from private.read_payout_lines(lines) loop
    select * into o from public.sm_orders x where x.id = r.order_id;
    if o.id is null or o.distributor_id is distinct from d.id then perform private.refuse('lines', 'not_theirs'); end if;
    if r.amount > 0 and o.written_off_at is not null and r.amount > coalesce((allowed ->> o.id::text)::bigint, 0) then perform private.refuse('lines', 'written_off'); end if;
    if r.amount > 0 and r.amount > greatest(private.sm_share(o) - private.sm_paid_out(o.id) - private.sm_settled(o.id), coalesce((allowed ->> o.id::text)::bigint, 0)) then
      perform private.refuse('lines', 'above_share');
    end if;
    if r.amount < 0 and -r.amount > -least(private.sm_owed(o), 0) then perform private.refuse('lines', 'above_adjustment'); end if;
    total := total + r.amount;
  end loop;
  if total <= 0 then perform private.refuse('lines', 'total_not_positive'); end if;
  insert into public.distributor_payouts (distributor_id, idempotency_key, request_hash, paid_on, method, reference, account_snapshot, phone_number_called,
    trusted_phone_at_record, account_changed_after_call, phone_confirmed, total_kobo, corrects, correct_reason, recorded_by, recorded_at)
  values (d.id, key, hash, paid_on, method, nullif(btrim(coalesce(reference, '')), ''), account, nullif(btrim(coalesce(phone_called, '')), ''),
    d.trusted_phone, changed, coalesce(phone_confirmed, false), total, corrects, correct_reason, me, now_at)
  returning * into p;
  insert into public.payout_lines (payout_id, order_id, amount_kobo, reason)
  select p.id, x.order_id, x.amount,
    case when x.amount < 0 then (select i.distributor_reason from public.sm_invoices i where i.order_id = x.order_id and i.distributor_reason is not null order by i.version_no desc limit 1) end
  from private.read_payout_lines(lines) x;
  update public.sm_orders x set version = x.version + 1, updated_at = now_at where x.id in (select l.order_id from public.payout_lines l where l.payout_id = p.id);
  return p;
end
$$;

create or replace view public.my_payout_lines with (security_barrier = true) as
  select l.payout_id, l.order_id, o.invoice_number, o.branch_snapshot ->> 'name' as branch_name, l.amount_kobo,
    case when l.amount_kobo < 0 then l.reason end as reason
  from public.payout_lines l join public.distributor_payouts p on p.id = l.payout_id join public.sm_orders o on o.id = l.order_id
  where p.distributor_id = public.approved_distributor_id() and p.voided_at is null;

create or replace view public.admin_sm_payout_history with (security_invoker = true) as
  select p.*, (select coalesce(jsonb_agg(jsonb_build_object('order_id', l.order_id, 'invoice_number', o.invoice_number, 'amount_kobo', l.amount_kobo, 'reason', l.reason)), '[]')
    from public.payout_lines l join public.sm_orders o on o.id = l.order_id where l.payout_id = p.id) as lines,
    exists (select 1 from public.payout_lines l join public.sm_adjustment_settlements s on s.order_id = l.order_id where l.payout_id = p.id and s.undone_at is null) as has_settlement,
    exists (select 1 from public.sm_adjustment_settlements s where s.payout_id = p.id and s.undone_at is null) as kept_money,
    exists (select 1 from public.sm_adjustment_settlements s where s.payout_id = p.id and s.undone_at is not null) as kept_part_undone
  from public.distributor_payouts p where (select public.is_admin());

create or replace view public.admin_sm_payouts with (security_invoker = true) as
  select d.id as distributor_id, d.business_name, d.dealer_ref, d.approval_status, d.phone, d.trusted_phone, d.trusted_phone_set_at, d.version as distributor_version,
    coalesce(sum(greatest(m.owed, 0)) filter (where m.share_status = 'due'), 0)::bigint as due_kobo,
    count(*) filter (where m.share_status = 'due') as due_count,
    coalesce(sum(m.share) filter (where m.share_status = 'pending'), 0)::bigint as pending_kobo,
    coalesce(sum(m.owed) filter (where m.owed < 0), 0)::bigint as adjustments_kobo,
    greatest(coalesce(sum(m.owed) filter (where m.share_status = 'due' or m.owed < 0), 0), 0)::bigint as payable_kobo,
    (select p.paid_on from public.distributor_payouts p where p.distributor_id = d.id and p.voided_at is null order by p.paid_on desc, p.recorded_at desc, p.id desc limit 1) as last_paid_on,
    (select p.total_kobo from public.distributor_payouts p where p.distributor_id = d.id and p.voided_at is null order by p.paid_on desc, p.recorded_at desc, p.id desc limit 1) as last_total_kobo,
    (select pa.changed_at from public.payout_accounts pa where pa.distributor_id = d.id) as account_changed_at,
    (select max(e.at) from public.distributor_events e where e.distributor_id = d.id and e.type = 'phone_changed') as phone_changed_at,
    (select max(p.recorded_at) from public.distributor_payouts p where p.distributor_id = d.id and p.voided_at is null) as last_recorded_at
  from public.distributors d join public.sm_orders o on o.distributor_id = d.id cross join lateral public.sm_money(o.id) m
  where (select public.is_admin())
  group by d.id;

create or replace view public.admin_sm_unlinks with (security_invoker = true) as
  select e.id as event_id, e.outlet_id, e.account_id, e.distributor_id, d.business_name as distributor_name, e.at, e.data ->> 'reason' as reason,
    (select count(*) from (select x.id, coalesce((select sum(case s.kind when 'share' then s.amount_kobo else -s.amount_kobo end) from public.sm_adjustment_settlements s where s.order_id = x.id and s.undone_at is null), 0) as settled from public.sm_orders x where x.forfeited_unlink_event = e.id) o cross join lateral public.sm_money(o.id) m where m.share - m.paid_out - o.settled > 0) as forfeited_count,
    coalesce((select sum(greatest(m.share - m.paid_out - o.settled, 0)) from (select x.*, coalesce((select sum(case s.kind when 'share' then s.amount_kobo else -s.amount_kobo end) from public.sm_adjustment_settlements s where s.order_id = x.id and s.undone_at is null), 0) as settled from public.sm_orders x where x.forfeited_unlink_event = e.id) o cross join lateral public.sm_money(o.id) m), 0)::bigint as forfeited_kobo
  from public.sm_events e join public.distributors d on d.id = e.distributor_id
  where (select public.is_admin()) and e.type = 'branch_link_changed';

create or replace view public.admin_sm_closes with (security_invoker = true) as
  select e.id as event_id, e.distributor_id, e.at,
    (select min(r.at) from public.distributor_events r where r.distributor_id = e.distributor_id and r.type = 'reopened' and r.at >= e.at) as reopened_at,
    (select count(*) from (select x.id, coalesce((select sum(case s.kind when 'share' then s.amount_kobo else -s.amount_kobo end) from public.sm_adjustment_settlements s where s.order_id = x.id and s.undone_at is null), 0) as settled from public.sm_orders x where x.forfeited_close_event = e.id) o cross join lateral public.sm_money(o.id) m where m.share - m.paid_out - o.settled > 0) as forfeited_count,
    coalesce((select sum(greatest(m.share - m.paid_out - o.settled, 0)) from (select x.*, coalesce((select sum(case s.kind when 'share' then s.amount_kobo else -s.amount_kobo end) from public.sm_adjustment_settlements s where s.order_id = x.id and s.undone_at is null), 0) as settled from public.sm_orders x where x.forfeited_close_event = e.id) o cross join lateral public.sm_money(o.id) m), 0)::bigint as forfeited_kobo,
    (select count(*) from public.admin_sm_restore_candidates c where c.close_event_id = e.id) as orders_meanwhile
  from public.sm_events e
  where (select public.is_admin()) and e.type = 'shares_forfeited';

create or replace view public.admin_sm_orders with (security_invoker = true) as
  select o.id, o.order_number, o.invoice_number, o.account_id, a.name as account_name, a.account_ref, a.state as account_state, o.outlet_id,
    o.branch_snapshot ->> 'name' as branch_name, o.branch_snapshot ->> 'branch_label' as branch_label, o.branch_snapshot ->> 'town' as branch_town,
    o.branch_snapshot ->> 'address' as branch_address, o.branch_snapshot ->> 'phone' as branch_phone,
    o.distributor_id, d.business_name as distributor_name, d.dealer_ref, d.approval_status as distributor_status,
    o.status, o.delivery_date, o.delivered_on, o.received_by, o.delivery_charge_kobo, o.distributor_part_kobo,
    o.written_off_at, o.written_off_kobo, o.write_off_reason, o.forfeited_closed_at, o.forfeited_unlinked_at,
    m.total as invoice_total_kobo, m.margin as margin_kobo, m.received as received_kobo, m.balance as balance_kobo, m.payment_status,
    m.share as share_kobo, m.paid_out as paid_out_kobo, m.owed as share_owed_kobo, m.share_status, m.cause as forfeit_cause, m.complete,
    m.money_recorded, m.days_since as days_since_delivery, m.bank_ok, m.distributor_reason,
    (select i.pdf_status = 'pending' from public.sm_invoices i where i.order_id = o.id and i.superseded_at is null) as pdf_pending,
    exists (select 1 from public.admin_sm_stale_copies s where s.order_id = o.id) as needs_new_version,
    (select a2.display_name from public.admins a2 where a2.user_id = o.entered_by) as entered_by_name,
    o.delivery_date < public.sm_today() and o.status = 'scheduled' as late,
    o.entered_by, o.created_at, o.updated_at, o.version,
    coalesce((select sum(case s.kind when 'share' then s.amount_kobo else -s.amount_kobo end) from public.sm_adjustment_settlements s
      where s.order_id = o.id and s.undone_at is null), 0)::bigint as settled_kobo
  from public.sm_orders o join public.sm_accounts a on a.id = o.account_id left join public.distributors d on d.id = o.distributor_id
    cross join lateral public.sm_money(o.id) m
  where (select public.is_admin());

create view public.admin_sm_outlet_choices with (security_invoker = true) as
  select o.id, o.name, o.branch_label, o.address, t.name as town_name, o.phone_e164
  from public.outlets o left join public.outlet_towns t on t.id = o.town_id
  where (select public.is_admin()) and not exists (select 1 from public.sm_branches b where b.outlet_id = o.id);

grant select on public.admin_sm_outlet_choices to authenticated;
