alter table public.sm_invoices add column delivered_on_at_issue date, add column written_off_at_issue_kobo bigint;

create or replace function private.sm_issue(o public.sm_orders, reason text, distributor_reason text, cancelled boolean, by_admin uuid, now_at timestamptz) returns public.sm_invoices
language plpgsql security definer set search_path = ''
as $$
declare
  before public.sm_invoices;
  i public.sm_invoices;
  lines jsonb := case when cancelled then '[]'::jsonb else private.sm_lines_now(o.id, o.status = 'delivered') end;
  total bigint;
  margin bigint;
  received bigint := private.sm_received(o.id);
  bank jsonb;
begin
  select coalesce(sum((x ->> 'line_total_kobo')::bigint), 0), coalesce(sum((x ->> 'margin_kobo')::bigint), 0) into total, margin
  from jsonb_array_elements(lines) x;
  if received + coalesce(o.written_off_kobo, 0) < total then
    perform 1 from private.bank_account_lock for share;
    perform 1 from public.settings where id = 1 for share;
    bank := private.ready_account();
    if bank is null then raise exception 'bank_not_ready' using errcode = 'P0001'; end if;
  end if;
  select * into before from public.sm_invoices x where x.order_id = o.id and x.superseded_at is null;
  if before.id is not null then
    update public.sm_invoices set superseded_at = now_at where id = before.id;
  end if;
  insert into public.sm_invoices (order_id, version_no, issued_at, issued_by, reason, distributor_reason, cancelled, lines, total_kobo, margin_kobo, received_at_issue_kobo, bank_snapshot,
    delivered_on_at_issue, written_off_at_issue_kobo)
  values (o.id, coalesce(before.version_no, 0) + 1, now_at, by_admin, reason, distributor_reason, cancelled, lines, total, margin, received, bank,
    o.delivered_on, coalesce(o.written_off_kobo, 0))
  returning * into i;
  perform private.sm_event(o.account_id, o.id, null, null, null, 'invoice_issued', 'distributor', jsonb_build_object('version_no', i.version_no, 'total_kobo', i.total_kobo,
    'distributor_reason', distributor_reason), now_at);
  return i;
end
$$;

create function private.sm_delivered_at_issue(i public.sm_invoices) returns date
language sql stable security definer set search_path = ''
as $$
  select case when i.written_off_at_issue_kobo is not null then i.delivered_on_at_issue
    else (select case when e.type = 'delivered' then (e.data ->> 'delivered_on')::date end from public.sm_events e
      where e.order_id = i.order_id and e.type in ('delivered', 'delivery_undone') and e.at <= i.issued_at order by e.at desc, e.id desc limit 1) end
$$;

create view public.admin_sm_late_pdfs with (security_invoker = true) as
  select i.order_id, i.id as invoice_id, i.issued_at from public.sm_invoices i
  where (select public.is_admin()) and i.pdf_status = 'pending' and i.superseded_at is null and i.issued_at <= public.sm_clock() - interval '5 minutes';

grant select on public.admin_sm_late_pdfs to authenticated;

create view public.admin_sm_stale_copies with (security_invoker = true) as
  select o.id as order_id, i.id as invoice_id, i.version_no, i.issued_at, i.received_at_issue_kobo, m.received as received_kobo,
    case when i.received_at_issue_kobo <> m.received then 'money' else 'bank' end as cause
  from public.sm_orders o join public.sm_invoices i on i.order_id = o.id and i.superseded_at is null
    cross join lateral public.sm_money(o.id) m
  where (select public.is_admin()) and o.status <> 'cancelled' and o.written_off_at is null and not i.cancelled
    and (i.received_at_issue_kobo <> m.received or (m.balance < 0 and not m.bank_ok));

grant select on public.admin_sm_stale_copies to authenticated;

create or replace view public.admin_sm_queue_counts with (security_invoker = true) as
  select q.queue, q.n, q.oldest from (
    select 'sm_pdf' as queue, count(*) as n, min(p.issued_at) as oldest from public.admin_sm_late_pdfs p
    union all
    select 'sm_new_version', count(*), min(s.issued_at) from public.admin_sm_stale_copies s
    union all
    select 'sm_late_delivery', count(*), min(o.delivery_date::timestamptz) from public.sm_orders o
      where o.status = 'scheduled' and o.delivery_date < public.sm_today()
    union all
    select 'sm_credit', count(*), min(o.updated_at) from public.sm_orders o cross join lateral public.sm_money(o.id) m where o.status <> 'cancelled' and m.balance > 0
    union all
    select 'payout_changed', count(*), min(x.at) from (
      select d.id, greatest(pa.changed_at, (select max(e.at) from public.distributor_events e where e.distributor_id = d.id and e.type = 'phone_changed')) as at
      from public.distributors d left join public.payout_accounts pa on pa.distributor_id = d.id
      where exists (select 1 from public.sm_orders o cross join lateral public.sm_money(o.id) m where o.distributor_id = d.id and m.share_status = 'due')) x
      where x.at > coalesce((select max(p.recorded_at) from public.distributor_payouts p where p.distributor_id = x.id and p.voided_at is null), '-infinity')
    union all
    select 'trusted_phone_missing', count(*), min(d.updated_at) from public.distributors d
      where d.trusted_phone is null and d.approval_status = 'approved'
        and exists (select 1 from public.sm_orders o cross join lateral public.sm_money(o.id) m where o.distributor_id = d.id and m.share_status = 'due')
    union all
    select 'payout_check_overdue', case when exists (select 1 from public.distributor_payouts) and coalesce((select max(c.done_at) from public.payout_checks c), '-infinity') < public.sm_clock() - interval '7 days' then 1 else 0 end,
      (select max(c.done_at) from public.payout_checks c)
  ) q where (select public.is_admin());

create or replace function public.can_read_sm_invoice(id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_admin() and exists (
    select 1 from public.sm_invoices i join public.sm_orders o on o.id = i.order_id
    where i.id = can_read_sm_invoice.id and i.superseded_at is null and i.pdf_status = 'ready'
      and (private.sm_balance(o) >= 0 or (i.bank_snapshot is not null and private.account_allowed(i.bank_snapshot)))
      and o.written_off_at is null
      and (o.status = 'cancelled' or i.cancelled or i.received_at_issue_kobo = private.sm_received(o.id)))
$$;

create or replace function public.sm_invoice_for_pdf(id uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('id', i.id, 'kind', 'supermarket', 'order_number', o.order_number, 'invoice_number', o.invoice_number, 'version_no', i.version_no,
    'issued_at', i.issued_at, 'cancelled', i.cancelled, 'account', o.account_snapshot, 'branch', o.branch_snapshot, 'seller', o.seller_snapshot,
    'lines', i.lines, 'total_kobo', i.total_kobo, 'received_kobo', i.received_at_issue_kobo, 'due_kobo', greatest(i.total_kobo - i.received_at_issue_kobo - coalesce(i.written_off_at_issue_kobo, 0), 0),
    'bank', i.bank_snapshot, 'delivered_on', private.sm_delivered_at_issue(i), 'pdf_status', i.pdf_status,
    'first_issued_at', (select f.issued_at from public.sm_invoices f where f.order_id = o.id and f.version_no = 1),
    'previous', (select jsonb_build_object('version_no', p.version_no, 'issued_at', p.issued_at, 'cancelled', p.cancelled, 'total_kobo', p.total_kobo,
        'received_kobo', p.received_at_issue_kobo,
        'lines', (select coalesce(jsonb_agg(jsonb_build_object('product_name', x ->> 'product_name', 'variant_label', x ->> 'variant_label', 'ordering_unit', x ->> 'ordering_unit',
          'units_per_ordering_unit', (x ->> 'units_per_ordering_unit')::int, 'qty', (x ->> 'qty')::int, 'sm_unit_price_kobo', (x ->> 'sm_unit_price_kobo')::bigint)), '[]')
          from jsonb_array_elements(p.lines) x))
      from public.sm_invoices p where p.order_id = o.id and p.version_no = i.version_no - 1))
  from public.sm_invoices i join public.sm_orders o on o.id = i.order_id where i.id = sm_invoice_for_pdf.id
$$;
revoke all on function public.sm_invoice_for_pdf(uuid) from public, anon, authenticated;
grant execute on function public.sm_invoice_for_pdf(uuid) to service_role;

create function private.sm_payment_reference(p public.sm_payments) returns text
language sql immutable set search_path = ''
as $$
  select case p.method
    when 'cash' then 'Cash'
    when 'cheque' then btrim('Cheque ' || coalesce(p.cheque_number, ''))
    else coalesce('Transfer ' || nullif(btrim(p.bank_txn_ref), ''), 'Transfer, no reference') end
$$;

create or replace function public.admin_sm_statement(account uuid, date_from date default null, date_to date default null) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  rows jsonb;
  opening bigint;
begin
  if not public.is_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  with ev as (
    select i.issued_at as at, o.invoice_number, o.branch_snapshot ->> 'name' as branch, o.branch_snapshot ->> 'branch_label' as branch_label,
      case when i.cancelled then 'Invoice ' || o.invoice_number || ' cancelled, nothing owed' when i.version_no = 1 then 'Invoice ' || o.invoice_number
        else 'Invoice ' || o.invoice_number || ' revised (version ' || i.version_no || ')' end as what,
      null::text as reference,
      i.total_kobo - coalesce(lag(i.total_kobo) over (partition by i.order_id order by i.version_no), 0) as charge, 0::bigint as paid
    from public.sm_invoices i join public.sm_orders o on o.id = i.order_id where o.account_id = account
    union all
    select p.at, o.invoice_number, o.branch_snapshot ->> 'name', o.branch_snapshot ->> 'branch_label', case when p.corrects is not null then 'Payment (corrected)' else 'Payment' end,
      private.sm_payment_reference(p), 0, p.amount_kobo
    from public.sm_payments p join public.sm_orders o on o.id = p.order_id where o.account_id = account
    union all
    select p.voided_at, o.invoice_number, o.branch_snapshot ->> 'name', o.branch_snapshot ->> 'branch_label', 'Payment removed', private.sm_payment_reference(p), 0, -p.amount_kobo
    from public.sm_payments p join public.sm_orders o on o.id = p.order_id where o.account_id = account and p.voided_at is not null
    union all
    select r.at, o.invoice_number, o.branch_snapshot ->> 'name', o.branch_snapshot ->> 'branch_label', 'Refund', null, 0, -r.amount_kobo
    from public.sm_refunds r join public.sm_orders o on o.id = r.order_id where o.account_id = account
    union all
    select r.voided_at, o.invoice_number, o.branch_snapshot ->> 'name', o.branch_snapshot ->> 'branch_label', 'Refund removed', null, 0, r.amount_kobo
    from public.sm_refunds r join public.sm_orders o on o.id = r.order_id where o.account_id = account and r.voided_at is not null
    union all
    select m.at, o.invoice_number, o.branch_snapshot ->> 'name', o.branch_snapshot ->> 'branch_label', 'Credit applied', null, 0, m.amount_kobo
    from public.sm_credit_moves m join public.sm_orders o on o.id = m.to_order_id where o.account_id = account
    union all
    select m.at, o.invoice_number, o.branch_snapshot ->> 'name', o.branch_snapshot ->> 'branch_label', 'Credit moved out', null, 0, -m.amount_kobo
    from public.sm_credit_moves m join public.sm_orders o on o.id = m.from_order_id where o.account_id = account
    union all
    select m.voided_at, o.invoice_number, o.branch_snapshot ->> 'name', o.branch_snapshot ->> 'branch_label', 'Credit move undone', null, 0, -m.amount_kobo
    from public.sm_credit_moves m join public.sm_orders o on o.id = m.to_order_id where o.account_id = account and m.voided_at is not null
    union all
    select m.voided_at, o.invoice_number, o.branch_snapshot ->> 'name', o.branch_snapshot ->> 'branch_label', 'Credit move undone', null, 0, m.amount_kobo
    from public.sm_credit_moves m join public.sm_orders o on o.id = m.from_order_id where o.account_id = account and m.voided_at is not null
    union all
    select e.at, o.invoice_number, o.branch_snapshot ->> 'name', o.branch_snapshot ->> 'branch_label', case when e.type = 'written_off' then 'Written off' else 'Write-off undone' end, null, 0,
      case when e.type = 'written_off' then (e.data ->> 'amount_kobo')::bigint else -(e.data ->> 'amount_kobo')::bigint end
    from public.sm_events e join public.sm_orders o on o.id = e.order_id where o.account_id = account and e.type in ('written_off', 'write_off_undone')
  ), ordered as (
    select ev.*, sum(paid - charge) over (order by at, what, invoice_number, charge, paid rows unbounded preceding)::bigint as running from ev
  )
  select coalesce(jsonb_agg(jsonb_build_object('at', at, 'invoice_number', invoice_number, 'branch', branch, 'branch_label', branch_label, 'what', what, 'reference', reference,
    'charge_kobo', charge, 'payment_kobo', paid, 'balance_kobo', running) order by at, what, invoice_number, charge, paid), '[]'),
    coalesce((select x.running from ordered x where date_from is not null and private.lagos_day(x.at) < date_from order by x.at desc, x.what desc, x.invoice_number desc, x.charge desc, x.paid desc limit 1), 0)
  into rows, opening
  from ordered where (date_from is null or private.lagos_day(at) >= date_from) and (date_to is null or private.lagos_day(at) <= date_to);
  return jsonb_build_object('opening_kobo', case when date_from is not null then opening end, 'rows', rows,
    'closing_kobo', coalesce((select sum(private.sm_balance(o)) from public.sm_orders o where o.account_id = account), 0)::bigint);
end
$$;

create function public.remake_sm_invoice_pdf(id uuid, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  why text := private.sm_reason(reason, 'reason');
  i public.sm_invoices;
  o public.sm_orders;
  now_at timestamptz := private.clock_now();
begin
  select * into i from public.sm_invoices x where x.id = remake_sm_invoice_pdf.id for update;
  if i.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if i.superseded_at is not null or i.pdf_status <> 'ready' then raise exception 'wrong_status' using errcode = 'P0001', detail = jsonb_build_object('pdf_status', case when i.superseded_at is not null then 'replaced' else i.pdf_status end)::text; end if;
  select * into o from public.sm_orders x where x.id = i.order_id;
  if o.written_off_at is not null then raise exception 'written_off' using errcode = 'P0001'; end if;
  perform private.sm_event(o.account_id, o.id, null, null, null, 'invoice_pdf_remake_asked', 'internal', jsonb_build_object('reason', why, 'version_no', i.version_no, 'sha256', i.pdf_sha256), now_at);
  perform private.call_function('invoice_pdf_url', jsonb_build_object('kind', 'supermarket', 'id', i.id, 'action', 'remake'));
  return jsonb_build_object('result', 'done', 'id', i.id);
end
$$;

create function public.finish_sm_invoice_remake(id uuid, sha256 text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  i public.sm_invoices;
  o public.sm_orders;
begin
  select * into i from public.sm_invoices x where x.id = finish_sm_invoice_remake.id for update;
  if i.id is null or i.pdf_status <> 'ready' or sha256 !~ '^[0-9a-f]{64}$' then return false; end if;
  select * into o from public.sm_orders x where x.id = i.order_id;
  if i.pdf_sha256 is distinct from sha256 then
    update public.sm_invoices x set pdf_sha256 = finish_sm_invoice_remake.sha256 where x.id = i.id;
  end if;
  perform private.sm_event(o.account_id, o.id, null, null, null, 'invoice_pdf_remade', 'internal',
    jsonb_build_object('version_no', i.version_no, 'old_sha256', i.pdf_sha256, 'sha256', sha256, 'same_file', i.pdf_sha256 = sha256), private.clock_now());
  return true;
end
$$;

revoke all on function public.remake_sm_invoice_pdf(uuid, text), public.finish_sm_invoice_remake(uuid, text) from public, anon, authenticated;
grant execute on function public.remake_sm_invoice_pdf(uuid, text) to authenticated;
grant execute on function public.finish_sm_invoice_remake(uuid, text) to service_role;
