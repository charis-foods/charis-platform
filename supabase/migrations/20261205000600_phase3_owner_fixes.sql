create function private.payout_method_words(p public.distributor_payouts) returns text
language sql immutable set search_path = ''
as $$
  select case p.method
    when 'transfer' then 'by bank transfer to the account ending ' || right(p.account_snapshot ->> 'account_number', 4)
    when 'cash' then 'in cash'
    else 'by cheque' end
$$;

create or replace function private.payout_email(d public.distributors, p public.distributor_payouts, template text, now_at timestamptz) returns void
language sql security definer set search_path = ''
as $$
  select private.distributor_email(d, template, 'payout', p.id,
    case template when 'payout_voided' then 'A Charis payout was withdrawn' when 'payout_corrected' then 'A Charis payout was corrected' else 'Charis has paid you' end,
    case template
      when 'payout_voided' then 'Charis withdrew the payout of ' || private.naira(p.total_kobo) || ' ' || private.payout_method_words(p)
        || ', dated ' || to_char(p.paid_on, 'FMDD FMMonth YYYY') || '. See Payouts in your account for the reason.'
      when 'payout_corrected' then 'Charis corrected a payout. The payout is now ' || private.naira(p.total_kobo) || ' ' || private.payout_method_words(p)
        || ', dated ' || to_char(p.paid_on, 'FMDD FMMonth YYYY') || '.'
      else 'Charis has paid you ' || private.naira(p.total_kobo) || ' ' || private.payout_method_words(p)
        || ' on ' || to_char(p.paid_on, 'FMDD FMMonth YYYY') || '.' end
    || case when template = 'payout_voided' then '' else E'\n\nSee the details in the portal under Payouts.' end, '/supermarkets/payouts', now_at)
$$;

create or replace function public.correct_payout(id uuid, expected_version int, lines jsonb, paid_on date, method text, reference text, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  old public.distributor_payouts;
  d public.distributors;
  why text := private.sm_reason(reason, 'reason');
  p public.distributor_payouts;
  now_at timestamptz := private.clock_now();
begin
  select * into old from public.distributor_payouts x where x.id = correct_payout.id;
  if old.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  d := private.sm_lock_distributor(old.distributor_id, false);
  perform 1 from public.sm_orders x where x.id in (select l.order_id from public.payout_lines l where l.payout_id = old.id
    union select (y ->> 'order_id')::uuid from jsonb_array_elements(case when jsonb_typeof(lines) = 'array' then lines else '[]' end) y
      where (y ->> 'order_id') ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$') order by x.id for update;
  select * into old from public.distributor_payouts x where x.id = correct_payout.id for update;
  if old.version is distinct from expected_version or old.voided_at is not null then return jsonb_build_object('result', 'stale', 'version', old.version); end if;
  perform private.sm_refuse_if_settled(array(select l.order_id from public.payout_lines l where l.payout_id = old.id));
  if jsonb_typeof(lines) is not distinct from 'array' and not exists (select 1 from jsonb_array_elements(lines) y
      where jsonb_typeof(y -> 'amount') = 'number' and (y ->> 'amount') ~ '^[0-9]{1,12}$' and (y ->> 'amount')::bigint > 0) then
    perform private.refuse('lines', 'no_shares');
  end if;
  update public.distributor_payouts x set voided_at = now_at, voided_by = me.user_id, void_reason = 'Corrected: ' || why, version = x.version + 1 where x.id = old.id;
  update public.sm_orders x set version = x.version + 1, updated_at = now_at where x.id in (select l.order_id from public.payout_lines l where l.payout_id = old.id);
  p := private.save_payout(d, gen_random_uuid(), 'correction:' || old.id, lines, old.phone_number_called, old.phone_confirmed, old.account_snapshot,
    old.account_changed_after_call, paid_on, method, reference, old.id, why, me.user_id, now_at,
    (select jsonb_object_agg(l.order_id::text, l.amount_kobo) from public.payout_lines l where l.payout_id = old.id and l.amount_kobo > 0));
  perform private.sm_event(null, null, null, d.id, p.id, 'payout_corrected', 'internal', jsonb_build_object('corrects', old.id, 'reason', why,
    'before_kobo', old.total_kobo, 'after_kobo', p.total_kobo), now_at);
  perform private.payout_email(d, p, 'payout_corrected', now_at);
  return jsonb_build_object('result', 'done', 'id', p.id, 'total_kobo', p.total_kobo);
end
$$;

create or replace function public.void_payout(id uuid, expected_version int, reason text, money_not_sent boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  p public.distributor_payouts;
  d public.distributors;
  why text := private.sm_reason(reason, 'reason');
  now_at timestamptz := private.clock_now();
begin
  select * into p from public.distributor_payouts x where x.id = void_payout.id;
  if p.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  d := private.sm_lock_distributor(p.distributor_id, false);
  perform 1 from public.sm_orders x where x.id in (select l.order_id from public.payout_lines l where l.payout_id = p.id) order by x.id for update;
  select * into p from public.distributor_payouts x where x.id = void_payout.id for update;
  if p.version is distinct from expected_version or p.voided_at is not null then return jsonb_build_object('result', 'stale', 'version', p.version); end if;
  perform private.sm_refuse_if_settled(array(select l.order_id from public.payout_lines l where l.payout_id = p.id));
  if money_not_sent is not true then perform private.refuse('money_not_sent', 'required'); end if;
  update public.distributor_payouts x set voided_at = now_at, voided_by = me.user_id, void_reason = why, version = x.version + 1 where x.id = p.id returning * into p;
  update public.sm_orders x set version = x.version + 1, updated_at = now_at where x.id in (select l.order_id from public.payout_lines l where l.payout_id = p.id);
  perform private.sm_event(null, null, null, d.id, p.id, 'payout_voided', 'internal', jsonb_build_object('reason', why), now_at);
  perform private.payout_email(d, p, 'payout_voided', now_at);
  return jsonb_build_object('result', 'done', 'id', p.id);
end
$$;

create table public.sm_adjustment_settlements (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.sm_orders,
  amount_kobo bigint not null check (amount_kobo > 0),
  note text not null,
  by uuid not null,
  at timestamptz not null
);
create index on public.sm_adjustment_settlements (order_id);
alter table public.sm_adjustment_settlements enable row level security;
create policy admin_read on public.sm_adjustment_settlements for select to authenticated using ((select public.is_admin()));
grant select on public.sm_adjustment_settlements to authenticated;
create trigger keep_fixed before update or delete on public.sm_adjustment_settlements for each row execute function private.keep_fixed('');

create function private.sm_settled(target uuid) returns bigint
language sql stable security definer set search_path = ''
as $$ select coalesce((select sum(s.amount_kobo) from public.sm_adjustment_settlements s where s.order_id = target), 0)::bigint $$;

create function private.sm_refuse_if_settled(orders uuid[]) returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.sm_adjustment_settlements s where s.order_id = any (orders)) then
    raise exception 'settled_by_hand' using errcode = 'P0001';
  end if;
end
$$;

create or replace function public.void_sm_return(return_id uuid, expected_version int, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  r public.sm_returns;
  o public.sm_orders;
  why text := private.sm_reason(reason, 'reason');
  now_at timestamptz := private.clock_now();
begin
  select * into r from public.sm_returns x where x.id = return_id;
  if r.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  o := private.sm_order_for_update(r.order_id);
  select * into r from public.sm_returns x where x.id = return_id for update;
  if o.version is distinct from expected_version or r.voided_at is not null then return private.sm_stale(o); end if;
  perform private.sm_no_money_changes(o);
  perform private.sm_refuse_if_settled(array[o.id]);
  update public.sm_returns x set voided_at = now_at, voided_by = me.user_id, void_reason = why where x.id = r.id;
  update public.sm_order_lines x set qty_returned = x.qty_returned - r.qty where x.order_id = o.id and x.line_no = r.line_no;
  update public.sm_orders x set version = x.version + 1, updated_at = now_at where x.id = o.id returning * into o;
  perform private.sm_issue(o, why, null, false, me.user_id, now_at);
  perform private.sm_event(o.account_id, o.id, null, o.distributor_id, null, 'return_voided', 'internal', jsonb_build_object('reason', why), now_at);
  return private.sm_done(o);
end
$$;

create or replace function private.sm_owed(o public.sm_orders) returns bigint
language sql stable security definer set search_path = ''
as $$ select private.sm_earned(o) - private.sm_paid_out(o.id) + private.sm_settled(o.id) $$;

create function public.settle_sm_adjustment(id uuid, expected_version int, note text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  peek public.sm_orders;
  o public.sm_orders;
  d public.distributors;
  why text := private.sm_reason(note, 'note');
  held bigint;
  now_at timestamptz := private.clock_now();
begin
  select * into peek from public.sm_orders x where x.id = settle_sm_adjustment.id;
  if peek.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  d := private.sm_lock_distributor(peek.distributor_id, false);
  o := private.sm_order_for_update(peek.id);
  if o.version is distinct from expected_version then return private.sm_stale(o); end if;
  held := -least(private.sm_owed(o), 0);
  if held = 0 then raise exception 'nothing_held' using errcode = 'P0001'; end if;
  insert into public.sm_adjustment_settlements (order_id, amount_kobo, note, by, at) values (o.id, held, why, me.user_id, now_at);
  update public.sm_orders x set version = x.version + 1, updated_at = now_at where x.id = o.id returning * into o;
  perform private.sm_event(o.account_id, o.id, null, o.distributor_id, null, 'adjustment_settled', 'internal', jsonb_build_object('amount_kobo', held, 'reason', why), now_at);
  return private.sm_done(o);
end
$$;
grant execute on function public.settle_sm_adjustment(uuid, int, text) to authenticated;

create or replace view public.my_sm_shares with (security_barrier = true) as
  select o.id as order_id, o.invoice_number, a.name as account_name, o.branch_snapshot ->> 'name' as branch_name, o.branch_snapshot ->> 'branch_label' as branch_label,
    o.branch_snapshot ->> 'town' as town, o.branch_snapshot ->> 'state' as state, o.status as delivery_status, o.delivery_date, o.delivered_on,
    m.payment_status, m.total as invoice_total_kobo, m.margin as margin_kobo, least(o.distributor_part_kobo, m.margin) as delivery_part_kobo, o.distributor_part_kobo > m.margin as part_limited,
    m.share as share_kobo, m.owed as owed_kobo, m.paid_out as paid_out_kobo, m.share_status, m.cause as forfeit_cause, m.distributor_reason, m.paid_on, o.outlet_id,
    coalesce((select sum(s.amount_kobo) from public.sm_adjustment_settlements s where s.order_id = o.id), 0)::bigint as settled_kobo
  from public.sm_orders o join public.sm_accounts a on a.id = o.account_id cross join lateral public.my_sm_share(o.id) m
  where o.distributor_id = public.approved_distributor_id();

create or replace view public.my_payouts with (security_barrier = true) as
  select p.id, p.paid_on, p.total_kobo, p.reference, p.account_snapshot ->> 'bank_name' as bank_name, right(p.account_snapshot ->> 'account_number', 4) as account_last4,
    p.recorded_at, p.method
  from public.distributor_payouts p
  where p.distributor_id = public.approved_distributor_id() and p.voided_at is null;

create view public.my_voided_payouts with (security_barrier = true) as
  select p.id, p.paid_on, p.total_kobo, p.method, p.reference,
    case when p.method = 'transfer' then p.account_snapshot ->> 'bank_name' end as bank_name,
    case when p.method = 'transfer' then right(p.account_snapshot ->> 'account_number', 4) end as account_last4,
    p.voided_at, p.void_reason
  from public.distributor_payouts p
  where p.distributor_id = public.approved_distributor_id() and p.voided_at is not null
    and not exists (select 1 from public.distributor_payouts c where c.corrects = p.id);
grant select on public.my_voided_payouts to authenticated;

create or replace view public.admin_sm_payout_history with (security_invoker = true) as
  select p.*, (select coalesce(jsonb_agg(jsonb_build_object('order_id', l.order_id, 'invoice_number', o.invoice_number, 'amount_kobo', l.amount_kobo)), '[]')
    from public.payout_lines l join public.sm_orders o on o.id = l.order_id where l.payout_id = p.id) as lines,
    exists (select 1 from public.payout_lines l join public.sm_adjustment_settlements s on s.order_id = l.order_id where l.payout_id = p.id) as has_settlement
  from public.distributor_payouts p where (select public.is_admin());
