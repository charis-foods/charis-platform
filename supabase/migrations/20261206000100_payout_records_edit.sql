alter table public.sm_adjustment_settlements
  add column kind text not null default 'adjustment' check (kind in ('adjustment', 'share')),
  add column payout_id uuid references public.distributor_payouts,
  add column undone_at timestamptz,
  add column undone_by uuid,
  add column undo_reason text,
  add check ((undone_at is null) = (undone_by is null) and (undone_at is null) = (undo_reason is null));
create index on public.sm_adjustment_settlements (payout_id);
drop trigger keep_fixed on public.sm_adjustment_settlements;
create trigger keep_fixed before update or delete on public.sm_adjustment_settlements for each row execute function private.keep_fixed('undone_at,undone_by,undo_reason');

create or replace function private.sm_settled(target uuid) returns bigint
language sql stable security definer set search_path = ''
as $$
  select coalesce((select sum(case s.kind when 'share' then s.amount_kobo else -s.amount_kobo end) from public.sm_adjustment_settlements s
    where s.order_id = target and s.undone_at is null), 0)::bigint
$$;

create or replace function private.sm_earned(o public.sm_orders) returns bigint
language sql stable security definer set search_path = ''
as $$
  select case
    when private.sm_forfeited(o) then least(private.sm_share(o), private.sm_paid_out(o.id) + private.sm_settled(o.id))
    when private.sm_received(o.id) >= private.sm_total(o.id) then private.sm_share(o)
    else least(private.sm_share(o), private.sm_paid_out(o.id) + private.sm_settled(o.id)) end
$$;

create or replace function private.sm_owed(o public.sm_orders) returns bigint
language sql stable security definer set search_path = ''
as $$ select private.sm_earned(o) - private.sm_paid_out(o.id) - private.sm_settled(o.id) $$;

create or replace function private.sm_share_status(o public.sm_orders) returns text
language sql stable security definer set search_path = ''
as $$
  select case
    when o.distributor_id is null then 'none'
    when (private.sm_paid_out(o.id) > 0 or private.sm_settled(o.id) > 0) and private.sm_owed(o) = 0 then 'paid_out'
    when private.sm_owed(o) < 0 then 'adjusted'
    when private.sm_forfeited(o) then 'forfeited'
    when private.sm_share(o) = 0 and private.sm_paid_out(o.id) = 0 then 'nothing'
    when private.sm_owed(o) > 0 then 'due'
    else 'pending' end
$$;

create or replace function private.sm_refuse_if_settled(orders uuid[]) returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.sm_adjustment_settlements s where s.order_id = any (orders) and s.undone_at is null) then
    raise exception 'settled_by_hand' using errcode = 'P0001';
  end if;
end
$$;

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
  insert into public.payout_lines (payout_id, order_id, amount_kobo) select p.id, x.order_id, x.amount from private.read_payout_lines(lines) x;
  update public.sm_orders x set version = x.version + 1, updated_at = now_at where x.id in (select l.order_id from public.payout_lines l where l.payout_id = p.id);
  return p;
end
$$;

create function private.sm_add_settlement(o public.sm_orders, amount bigint, note text, payout uuid, me uuid, now_at timestamptz) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.sm_adjustment_settlements (order_id, kind, amount_kobo, note, by, at, payout_id)
  values (o.id, case when amount > 0 then 'share' else 'adjustment' end, abs(amount), note, me, now_at, payout);
  perform private.sm_event(o.account_id, o.id, null, o.distributor_id, payout, case when amount > 0 then 'share_settled' else 'adjustment_settled' end, 'internal',
    jsonb_build_object('amount_kobo', abs(amount), 'reason', note), now_at);
end
$$;

create function private.sm_settle(id uuid, expected_version int, note text, adjustments_only boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  peek public.sm_orders;
  o public.sm_orders;
  d public.distributors;
  why text := private.sm_reason(note, 'note');
  owed bigint;
  now_at timestamptz := private.clock_now();
begin
  select * into peek from public.sm_orders x where x.id = sm_settle.id;
  if peek.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  d := private.sm_lock_distributor(peek.distributor_id, false);
  o := private.sm_order_for_update(peek.id);
  if o.version is distinct from expected_version then return private.sm_stale(o); end if;
  owed := private.sm_owed(o);
  if adjustments_only and owed >= 0 then raise exception 'nothing_held' using errcode = 'P0001'; end if;
  if owed = 0 then raise exception 'nothing_to_settle' using errcode = 'P0001'; end if;
  perform private.sm_add_settlement(o, owed, why, null, me.user_id, now_at);
  update public.sm_orders x set version = x.version + 1, updated_at = now_at where x.id = o.id returning * into o;
  return private.sm_done(o);
end
$$;

create or replace function public.settle_sm_adjustment(id uuid, expected_version int, note text) returns jsonb
language sql security definer set search_path = ''
as $$ select private.sm_settle(id, expected_version, note, true) $$;

create function public.settle_sm_order(id uuid, expected_version int, note text) returns jsonb
language sql security definer set search_path = ''
as $$ select private.sm_settle(id, expected_version, note, false) $$;

create function public.undo_sm_settlement(settlement_id uuid, expected_version int, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  s public.sm_adjustment_settlements;
  peek public.sm_orders;
  o public.sm_orders;
  d public.distributors;
  why text := private.sm_reason(reason, 'reason');
  owed bigint;
  now_at timestamptz := private.clock_now();
begin
  select * into s from public.sm_adjustment_settlements x where x.id = settlement_id;
  if s.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  select * into peek from public.sm_orders x where x.id = s.order_id;
  d := private.sm_lock_distributor(peek.distributor_id, false);
  o := private.sm_order_for_update(peek.id);
  select * into s from public.sm_adjustment_settlements x where x.id = settlement_id for update;
  if o.version is distinct from expected_version or s.undone_at is not null then return private.sm_stale(o); end if;
  update public.sm_adjustment_settlements x set undone_at = now_at, undone_by = me.user_id, undo_reason = why where x.id = s.id;
  owed := private.sm_owed(o);
  if owed > 0 and (private.sm_forfeited(o) or d.approval_status is distinct from 'approved') then raise exception 'forfeited' using errcode = 'P0001'; end if;
  if owed > private.sm_share(o) then raise exception 'undo_later_first' using errcode = 'P0001'; end if;
  update public.sm_orders x set version = x.version + 1, updated_at = now_at where x.id = o.id returning * into o;
  perform private.sm_event(o.account_id, o.id, null, o.distributor_id, s.payout_id, 'settlement_undone', 'internal',
    jsonb_build_object('settlement', s.id, 'kind', s.kind, 'amount_kobo', s.amount_kobo, 'reason', why), now_at);
  return private.sm_done(o);
end
$$;

create function private.sm_void_payout(id uuid, expected_version int, reason text, kept boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  p public.distributor_payouts;
  d public.distributors;
  why text := private.sm_reason(reason, 'reason');
  l record;
  o public.sm_orders;
  now_at timestamptz := private.clock_now();
begin
  select * into p from public.distributor_payouts x where x.id = sm_void_payout.id;
  if p.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  d := private.sm_lock_distributor(p.distributor_id, false);
  perform 1 from public.sm_orders x where x.id in (select y.order_id from public.payout_lines y where y.payout_id = p.id) order by x.id for update;
  select * into p from public.distributor_payouts x where x.id = sm_void_payout.id for update;
  if p.version is distinct from expected_version or p.voided_at is not null then return jsonb_build_object('result', 'stale', 'version', p.version); end if;
  perform private.sm_refuse_if_settled(array(select y.order_id from public.payout_lines y where y.payout_id = p.id));
  if kept is null then perform private.refuse('outcome', 'required'); end if;
  update public.distributor_payouts x set voided_at = now_at, voided_by = me.user_id, void_reason = why, version = x.version + 1 where x.id = p.id returning * into p;
  if kept then
    for l in select y.order_id, y.amount_kobo from public.payout_lines y where y.payout_id = p.id order by y.order_id loop
      select * into o from public.sm_orders x where x.id = l.order_id;
      perform private.sm_add_settlement(o, l.amount_kobo, 'Settled outside the site: payout voided, they kept the money. ' || why, p.id, me.user_id, now_at);
    end loop;
  end if;
  update public.sm_orders x set version = x.version + 1, updated_at = now_at where x.id in (select y.order_id from public.payout_lines y where y.payout_id = p.id);
  perform private.sm_event(null, null, null, d.id, p.id, 'payout_voided', 'internal', jsonb_build_object('reason', why, 'kept_money', nullif(kept, false)), now_at);
  if not kept then perform private.payout_email(d, p, 'payout_voided', now_at); end if;
  return jsonb_build_object('result', 'done', 'id', p.id);
end
$$;

create or replace function public.void_payout(id uuid, expected_version int, reason text, money_not_sent boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  p public.distributor_payouts;
begin
  select * into p from public.distributor_payouts x where x.id = void_payout.id;
  if p.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if p.version is distinct from expected_version or p.voided_at is not null then return jsonb_build_object('result', 'stale', 'version', p.version); end if;
  perform private.sm_refuse_if_settled(array(select y.order_id from public.payout_lines y where y.payout_id = p.id));
  perform private.sm_reason(reason, 'reason');
  if money_not_sent is not true then perform private.refuse('money_not_sent', 'required'); end if;
  return private.sm_void_payout(id, expected_version, reason, false);
end
$$;

create function public.void_payout_outcome(id uuid, expected_version int, reason text, outcome text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
begin
  return private.sm_void_payout(id, expected_version, reason, case outcome when 'not_received' then false when 'received' then true end);
end
$$;

create or replace function public.set_sm_delivery_charge(id uuid, expected_version int, charge bigint, part bigint, reason text, distributor_reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  o public.sm_orders := private.sm_order_for_update(set_sm_delivery_charge.id);
  why text;
  now_at timestamptz := private.clock_now();
begin
  if o.version is distinct from expected_version then return private.sm_stale(o); end if;
  perform private.sm_no_money_changes(o);
  if exists (select 1 from public.payout_lines l join public.distributor_payouts p on p.id = l.payout_id where l.order_id = o.id and p.voided_at is null) then
    raise exception 'paid_out' using errcode = 'P0001';
  end if;
  perform private.sm_refuse_if_settled(array[o.id]);
  why := private.sm_reason(reason, 'reason');
  perform private.sm_check_part(o, charge, part);
  perform private.sm_event(o.account_id, o.id, null, o.distributor_id, null, 'delivery_charge_changed', 'distributor', jsonb_build_object(
    'reason', why, 'distributor_reason', nullif(btrim(coalesce(distributor_reason, '')), ''), 'charge_before', o.delivery_charge_kobo, 'part_before', o.distributor_part_kobo,
    'charge_after', charge, 'part_after', part), now_at);
  update public.sm_orders x set delivery_charge_kobo = charge, distributor_part_kobo = part, version = x.version + 1, updated_at = now_at
  where x.id = o.id returning * into o;
  return private.sm_done(o);
end
$$;

create or replace function public.cancel_sm_order(id uuid, expected_version int, reason text, refund_on date, refund_note text, money_sent_back boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  o public.sm_orders := private.sm_order_for_update(cancel_sm_order.id);
  why text := private.sm_reason(reason, 'reason');
  held bigint;
  now_at timestamptz := private.clock_now();
begin
  if o.version is distinct from expected_version then return private.sm_stale(o); end if;
  if o.status not in ('invoiced', 'scheduled') then raise exception 'wrong_status' using errcode = 'P0001', detail = jsonb_build_object('status', o.status)::text; end if;
  if exists (select 1 from public.sm_credit_moves m where m.to_order_id = o.id and m.voided_at is null) then raise exception 'credit_applied' using errcode = 'P0001'; end if;
  if exists (select 1 from public.sm_credit_moves m where m.from_order_id = o.id and m.voided_at is null) then raise exception 'credit_used' using errcode = 'P0001'; end if;
  if private.sm_paid_out(o.id) <> 0 then raise exception 'paid_out' using errcode = 'P0001'; end if;
  perform private.sm_refuse_if_settled(array[o.id]);
  held := private.sm_received(o.id);
  if held > 0 then
    if money_sent_back is not true then perform private.refuse('money_sent_back', 'required'); end if;
    if refund_on is null or refund_on > private.lagos_day(now_at) then perform private.refuse('refund_on', 'invalid'); end if;
    insert into public.sm_refunds (order_id, amount_kobo, refunded_on, note, reason, by, at)
    values (o.id, held, refund_on, private.optional_text(refund_note, 'refund_note', 500), why, me.user_id, now_at);
  end if;
  update public.sm_orders x set status = 'cancelled', version = x.version + 1, updated_at = now_at where x.id = o.id returning * into o;
  perform private.sm_issue(o, why, null, true, me.user_id, now_at);
  perform private.sm_event(o.account_id, o.id, null, o.distributor_id, null, 'cancelled', 'distributor', jsonb_build_object('reason', why, 'refunded_kobo', nullif(held, 0)), now_at);
  return private.sm_done(o);
end
$$;

create or replace function private.sm_unpaid_forfeitable(o public.sm_orders) returns boolean
language sql stable security definer set search_path = ''
as $$ select o.status <> 'cancelled' and o.forfeited_unlinked_at is null and o.written_off_at is null and private.sm_share(o) > private.sm_paid_out(o.id) + private.sm_settled(o.id) $$;

create or replace function public.admin_sm_forfeit_preview(distributor_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  return (select jsonb_build_object('count', count(*), 'total_kobo', coalesce(sum(private.sm_share(o) - private.sm_paid_out(o.id) - private.sm_settled(o.id)), 0))
    from public.sm_orders o where o.distributor_id = admin_sm_forfeit_preview.distributor_id and o.forfeited_closed_at is null and private.sm_unpaid_forfeitable(o));
end
$$;

create or replace function public.set_branch_distributor(outlet_id uuid, distributor_id uuid, reason text, expected_version int, shown_forfeit_kobo bigint default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  peek public.sm_branches;
  b public.sm_branches;
  old_d public.distributors;
  new_d public.distributors;
  why text := private.sm_reason(reason, 'reason');
  ev bigint;
  forfeited int := 0;
  forfeited_kobo bigint := 0;
  now_at timestamptz := private.clock_now();
begin
  select * into peek from public.sm_branches x where x.outlet_id = set_branch_distributor.outlet_id;
  if peek.outlet_id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if peek.distributor_id is not distinct from set_branch_distributor.distributor_id then
    return jsonb_build_object('result', 'done', 'version', peek.version, 'unchanged', true);
  end if;
  if peek.distributor_id is not null and set_branch_distributor.distributor_id is not null and peek.distributor_id > set_branch_distributor.distributor_id then
    new_d := private.sm_lock_distributor(set_branch_distributor.distributor_id, false);
    old_d := private.sm_lock_distributor(peek.distributor_id, true);
  else
    old_d := private.sm_lock_distributor(peek.distributor_id, true);
    new_d := private.sm_lock_distributor(set_branch_distributor.distributor_id, false);
  end if;
  select * into b from public.sm_branches x where x.outlet_id = set_branch_distributor.outlet_id for update;
  if b.version is distinct from expected_version or b.distributor_id is distinct from peek.distributor_id then
    return jsonb_build_object('result', 'stale', 'version', b.version);
  end if;
  if set_branch_distributor.distributor_id is not null and (new_d.id is null or new_d.approval_status <> 'approved') then
    perform private.refuse('distributor_id', 'not_approved');
  end if;
  if b.distributor_id is not null then
    perform 1 from public.sm_orders o where o.outlet_id = b.outlet_id and o.distributor_id = b.distributor_id order by o.id for update;
    select count(*), coalesce(sum(private.sm_share(o) - private.sm_paid_out(o.id) - private.sm_settled(o.id)), 0) into forfeited, forfeited_kobo from public.sm_orders o
    where o.outlet_id = b.outlet_id and o.distributor_id = b.distributor_id and o.status <> 'cancelled' and o.forfeited_unlinked_at is null
      and o.written_off_at is null and o.forfeited_closed_at is null and private.sm_share(o) > private.sm_paid_out(o.id) + private.sm_settled(o.id);
    if shown_forfeit_kobo is not null and shown_forfeit_kobo <> forfeited_kobo then
      return jsonb_build_object('result', 'forfeit_changed', 'forfeited', forfeited, 'forfeited_kobo', forfeited_kobo);
    end if;
  end if;
  ev := private.sm_event(b.account_id, null, b.outlet_id, b.distributor_id, null, 'branch_link_changed', 'internal',
    jsonb_build_object('from', b.distributor_id, 'to', new_d.id, 'reason', why, 'forfeited', forfeited, 'forfeited_kobo', forfeited_kobo), now_at);
  if b.distributor_id is not null then
    update public.sm_orders o set forfeited_unlinked_at = now_at, forfeited_unlink_event = ev, version = o.version + 1, updated_at = now_at
    where o.outlet_id = b.outlet_id and o.distributor_id = b.distributor_id and o.status <> 'cancelled' and o.forfeited_unlinked_at is null;
  end if;
  update public.sm_branches x set distributor_id = new_d.id, linked_since = case when new_d.id is not null then now_at end,
    version = x.version + 1, updated_at = now_at
  where x.outlet_id = b.outlet_id returning * into b;
  return jsonb_build_object('result', 'done', 'version', b.version, 'forfeited', forfeited, 'forfeited_kobo', forfeited_kobo);
end
$$;

create or replace view public.admin_sm_unlinks with (security_invoker = true) as
  select e.id as event_id, e.outlet_id, e.account_id, e.distributor_id, d.business_name as distributor_name, e.at, e.data ->> 'reason' as reason,
    (select count(*) from public.sm_orders o where o.forfeited_unlink_event = e.id) as forfeited_count,
    coalesce((select sum(greatest(m.share - m.paid_out - o.settled, 0)) from (select x.*, coalesce((select sum(case s.kind when 'share' then s.amount_kobo else -s.amount_kobo end) from public.sm_adjustment_settlements s where s.order_id = x.id and s.undone_at is null), 0) as settled from public.sm_orders x where x.forfeited_unlink_event = e.id) o cross join lateral public.sm_money(o.id) m), 0)::bigint as forfeited_kobo
  from public.sm_events e join public.distributors d on d.id = e.distributor_id
  where (select public.is_admin()) and e.type = 'branch_link_changed';

create or replace view public.admin_sm_closes with (security_invoker = true) as
  select e.id as event_id, e.distributor_id, e.at,
    (select min(r.at) from public.distributor_events r where r.distributor_id = e.distributor_id and r.type = 'reopened' and r.at >= e.at) as reopened_at,
    (select count(*) from public.sm_orders o where o.forfeited_close_event = e.id) as forfeited_count,
    coalesce((select sum(greatest(m.share - m.paid_out - o.settled, 0)) from (select x.*, coalesce((select sum(case s.kind when 'share' then s.amount_kobo else -s.amount_kobo end) from public.sm_adjustment_settlements s where s.order_id = x.id and s.undone_at is null), 0) as settled from public.sm_orders x where x.forfeited_close_event = e.id) o cross join lateral public.sm_money(o.id) m), 0)::bigint as forfeited_kobo,
    (select count(*) from public.sm_orders o join public.sm_branches b on b.outlet_id = o.outlet_id and b.distributor_id = e.distributor_id
      where o.distributor_id is null and o.status <> 'cancelled' and o.created_at >= e.at
        and o.created_at <= coalesce((select min(r.at) from public.distributor_events r where r.distributor_id = e.distributor_id and r.type = 'reopened' and r.at >= e.at), 'infinity') and not exists (select 1 from public.payout_lines l where l.order_id = o.id)) as orders_meanwhile
  from public.sm_events e
  where (select public.is_admin()) and e.type = 'shares_forfeited';

create or replace view public.my_sm_shares with (security_barrier = true) as
  select o.id as order_id, o.invoice_number, a.name as account_name, o.branch_snapshot ->> 'name' as branch_name, o.branch_snapshot ->> 'branch_label' as branch_label,
    o.branch_snapshot ->> 'town' as town, o.branch_snapshot ->> 'state' as state, o.status as delivery_status, o.delivery_date, o.delivered_on,
    m.payment_status, m.total as invoice_total_kobo, m.margin as margin_kobo, least(o.distributor_part_kobo, m.margin) as delivery_part_kobo, o.distributor_part_kobo > m.margin as part_limited,
    m.share as share_kobo, m.owed as owed_kobo, m.paid_out as paid_out_kobo, m.share_status, m.cause as forfeit_cause, m.distributor_reason, m.paid_on, o.outlet_id,
    coalesce((select sum(s.amount_kobo) from public.sm_adjustment_settlements s where s.order_id = o.id and s.kind = 'adjustment' and s.undone_at is null), 0)::bigint as settled_kobo,
    coalesce((select sum(s.amount_kobo) from public.sm_adjustment_settlements s where s.order_id = o.id and s.kind = 'share' and s.undone_at is null), 0)::bigint as settled_outside_kobo
  from public.sm_orders o join public.sm_accounts a on a.id = o.account_id cross join lateral public.my_sm_share(o.id) m
  where o.distributor_id = public.approved_distributor_id();

create or replace view public.my_voided_payouts with (security_barrier = true) as
  select p.id, p.paid_on, p.total_kobo, p.method, p.reference,
    case when p.method = 'transfer' then p.account_snapshot ->> 'bank_name' end as bank_name,
    case when p.method = 'transfer' then right(p.account_snapshot ->> 'account_number', 4) end as account_last4,
    p.voided_at, p.void_reason,
    exists (select 1 from public.sm_adjustment_settlements s where s.payout_id = p.id and s.undone_at is null) as part_settled
  from public.distributor_payouts p
  where p.distributor_id = public.approved_distributor_id() and p.voided_at is not null
    and not exists (select 1 from public.distributor_payouts c where c.corrects = p.id)
    and (not exists (select 1 from public.sm_adjustment_settlements s where s.payout_id = p.id and s.undone_at is null)
      or exists (select 1 from public.sm_adjustment_settlements s where s.payout_id = p.id and s.undone_at is not null));

create view public.my_settlements with (security_barrier = true) as
  select s.id, s.order_id, o.invoice_number, o.branch_snapshot ->> 'name' as branch_name,
    case s.kind when 'share' then s.amount_kobo else -s.amount_kobo end as amount_kobo, s.at as settled_at, p.paid_on as payout_paid_on
  from public.sm_adjustment_settlements s join public.sm_orders o on o.id = s.order_id left join public.distributor_payouts p on p.id = s.payout_id
  where o.distributor_id = public.approved_distributor_id() and s.undone_at is null;

create or replace view public.admin_sm_payout_history with (security_invoker = true) as
  select p.*, (select coalesce(jsonb_agg(jsonb_build_object('order_id', l.order_id, 'invoice_number', o.invoice_number, 'amount_kobo', l.amount_kobo)), '[]')
    from public.payout_lines l join public.sm_orders o on o.id = l.order_id where l.payout_id = p.id) as lines,
    exists (select 1 from public.payout_lines l join public.sm_adjustment_settlements s on s.order_id = l.order_id where l.payout_id = p.id and s.undone_at is null) as has_settlement,
    exists (select 1 from public.sm_adjustment_settlements s where s.payout_id = p.id and s.undone_at is null) as kept_money,
    exists (select 1 from public.sm_adjustment_settlements s where s.payout_id = p.id and s.undone_at is not null) as kept_part_undone
  from public.distributor_payouts p where (select public.is_admin());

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
    (o.status <> 'cancelled' and m.balance < 0 and not m.bank_ok) as needs_new_version,
    (select a2.display_name from public.admins a2 where a2.user_id = o.entered_by) as entered_by_name,
    o.delivery_date < public.sm_today() and o.status = 'scheduled' as late,
    o.entered_by, o.created_at, o.updated_at, o.version,
    coalesce((select sum(case s.kind when 'share' then s.amount_kobo else -s.amount_kobo end) from public.sm_adjustment_settlements s
      where s.order_id = o.id and s.undone_at is null), 0)::bigint as settled_kobo
  from public.sm_orders o join public.sm_accounts a on a.id = o.account_id left join public.distributors d on d.id = o.distributor_id
    cross join lateral public.sm_money(o.id) m
  where (select public.is_admin());

grant select on public.my_settlements to authenticated;
grant execute on function public.settle_sm_order(uuid, int, text), public.undo_sm_settlement(uuid, int, text), public.void_payout_outcome(uuid, int, text, text) to authenticated;
