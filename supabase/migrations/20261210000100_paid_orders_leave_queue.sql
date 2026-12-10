create or replace view public.admin_sm_stale_copies with (security_invoker = true) as
  select o.id as order_id, i.id as invoice_id, i.version_no, i.issued_at, i.received_at_issue_kobo, m.received as received_kobo,
    case when i.received_at_issue_kobo <> m.received then 'money' when i.lpo_number is distinct from o.lpo_number then 'lpo' else 'bank' end as cause,
    (i.lpo_number is distinct from o.lpo_number or m.balance < 0) as in_queue,
    greatest(i.issued_at, case when m.balance >= 0
      then (select min(e.at) from public.sm_events e where e.order_id = o.id and e.at > i.issued_at and e.type = 'lpo_number_set')
      else least(
        (select min(e.at) from public.sm_events e where e.order_id = o.id and e.at > i.issued_at
          and e.type in ('payment_recorded', 'payment_corrected', 'payment_removed', 'refund_recorded', 'refund_voided',
            'credit_moved_in', 'credit_moved_out', 'credit_move_voided', 'lpo_number_set')),
        case when not m.bank_ok then (select min(h.at) from public.settings_history h where h.table_name = 'settings' and h.at > i.issued_at
          and (h.old_value ->> 'bank_account_number') is distinct from (h.new_value ->> 'bank_account_number')) end)
      end) as stale_since
  from public.sm_orders o join public.sm_invoices i on i.order_id = o.id and i.superseded_at is null
    cross join lateral public.sm_money(o.id) m
  where (select public.is_admin()) and o.status <> 'cancelled' and o.written_off_at is null and not i.cancelled
    and (i.received_at_issue_kobo <> m.received or i.lpo_number is distinct from o.lpo_number or (m.balance < 0 and not m.bank_ok));

create or replace view public.admin_sm_queue_counts with (security_invoker = true) as
  select q.queue, q.n, q.oldest from (
    select 'sm_pdf' as queue, count(*) as n, min(p.issued_at) as oldest from public.admin_sm_late_pdfs p
    union all
    select 'sm_new_version', count(*), min(s.stale_since) from public.admin_sm_stale_copies s where s.in_queue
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
