create function public.schedule_delivery(order_id uuid, expected_version int, date date, customer_note text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  o public.orders := private.order_for_update(schedule_delivery.order_id);
  s public.delivery_schedules;
  now_at timestamptz;
  note text;
begin
  if o.version is distinct from expected_version or o.status <> 'payment_confirmed' then return private.stale_order(o); end if;
  now_at := private.clock_now();
  if date is null or date < greatest(o.earliest_delivery_date, private.lagos_day(now_at)) then perform private.refuse('date', 'invalid'); end if;
  note := private.optional_text(customer_note, 'customer_note', 1000);
  insert into public.delivery_schedules (order_id, delivery_date, customer_note, set_by, set_at)
  values (o.id, date, note, a.user_id, now_at) returning * into s;
  o.delivery_date := date;
  o := private.move_order(o, 'ready_for_delivery', now_at);
  perform private.add_event(o.id, 'delivery_scheduled', 'admin', 'customer', jsonb_build_object('date', date, 'message', note), now_at);
  perform private.order_email(o, 'delivery_date', s.id::text, 'Delivery date for ' || o.order_number,
    'Order ' || o.order_number || ' will be delivered on ' || to_char(date, 'FMDay FMDD FMMonth YYYY') || '.' || coalesce(E'\n\nFrom Charis: ' || note, ''), '/orders/' || o.id, now_at);
  return private.order_done(o.id);
end
$$;

create function public.reschedule_delivery(order_id uuid, expected_version int, date date, customer_note text, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  o public.orders := private.order_for_update(reschedule_delivery.order_id);
  s public.delivery_schedules;
  now_at timestamptz;
  note text;
  why text;
begin
  if o.version is distinct from expected_version or o.status <> 'ready_for_delivery' then return private.stale_order(o); end if;
  now_at := private.clock_now();
  if date is null or date < greatest(o.earliest_delivery_date, private.lagos_day(now_at)) then perform private.refuse('date', 'invalid'); end if;
  note := private.require_text(customer_note, 'customer_note', 1000);
  why := private.require_text(reason, 'reason', 500);
  update public.delivery_schedules x set voided_at = now_at where x.order_id = o.id and x.voided_at is null;
  insert into public.delivery_schedules (order_id, delivery_date, customer_note, reason, set_by, set_at)
  values (o.id, date, note, why, a.user_id, now_at) returning * into s;
  o.delivery_date := date;
  o := private.move_order(o, 'ready_for_delivery', now_at);
  perform private.add_event(o.id, 'delivery_rescheduled', 'admin', 'customer', jsonb_build_object('date', date, 'message', note), now_at);
  perform private.add_event(o.id, 'reschedule_reason', 'admin', 'internal', jsonb_build_object('reason', why), now_at);
  perform private.order_email(o, 'delivery_date', s.id::text, 'New delivery date for ' || o.order_number,
    'Order ' || o.order_number || ' will now be delivered on ' || to_char(date, 'FMDay FMDD FMMonth YYYY') || E'.\n\nFrom Charis: ' || note, '/orders/' || o.id, now_at);
  return private.order_done(o.id);
end
$$;

create function public.complete_order(order_id uuid, expected_version int, delivered_on date, received_by text, internal_note text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  o public.orders := private.order_for_update(complete_order.order_id);
  c public.delivery_completions;
  now_at timestamptz;
  who text;
  note text;
begin
  if o.version is distinct from expected_version or o.status <> 'ready_for_delivery' then return private.stale_order(o); end if;
  now_at := private.clock_now();
  if delivered_on is null or delivered_on > private.lagos_day(now_at) or delivered_on < private.lagos_day(o.issued_at) then perform private.refuse('delivered_on', 'invalid'); end if;
  who := private.optional_text(received_by, 'received_by', 120);
  note := private.optional_text(internal_note, 'internal_note', 2000);
  insert into public.delivery_completions (order_id, delivered_on, received_by, completed_by, completed_at)
  values (o.id, complete_order.delivered_on, who, a.user_id, now_at) returning * into c;
  o.delivered_on := complete_order.delivered_on;
  o := private.move_order(o, 'delivered', now_at);
  perform private.add_event(o.id, 'delivered', 'admin', 'customer', jsonb_build_object('date', c.delivered_on), now_at);
  if note is not null or who is not null then
    perform private.add_event(o.id, 'delivery_note', 'admin', 'internal', jsonb_build_object('note', note, 'received_by', who), now_at);
  end if;
  perform private.order_email(o, 'delivered', c.id::text, 'Delivered: ' || o.order_number,
    'Order ' || o.order_number || ' was delivered on ' || to_char(c.delivered_on, 'FMDay FMDD FMMonth YYYY') || '.', '/orders/' || o.id, now_at);
  return private.order_done(o.id);
end
$$;

create function public.reopen_delivery(order_id uuid, expected_version int, customer_message text, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  o public.orders := private.order_for_update(reopen_delivery.order_id);
  c public.delivery_completions;
  now_at timestamptz;
  message text;
  why text;
begin
  if o.version is distinct from expected_version or o.status <> 'delivered' then return private.stale_order(o); end if;
  message := private.require_text(customer_message, 'customer_message', 1000);
  why := private.require_text(reason, 'reason', 500);
  now_at := private.clock_now();
  update public.delivery_completions x set voided_at = now_at, correction_reason = why where x.order_id = o.id and x.voided_at is null returning * into c;
  o := private.move_order(o, 'ready_for_delivery', now_at);
  perform private.add_event(o.id, 'delivery_reopened', 'admin', 'customer', jsonb_build_object('message', message), now_at);
  perform private.add_event(o.id, 'delivery_reopen_reason', 'admin', 'internal', jsonb_build_object('reason', why), now_at);
  perform private.order_email(o, 'delivery_corrected', c.id::text, 'Delivery record corrected for ' || o.order_number,
    'Charis has corrected the delivery record of order ' || o.order_number || E'. It is not marked delivered.\n\nFrom Charis: ' || message, '/orders/' || o.id, now_at);
  return private.order_done(o.id);
end
$$;

create or replace function private.job_still_true(j public.notification_jobs) returns boolean
language plpgsql stable security definer set search_path = ''
as $$
declare
  o public.orders;
  i public.invoices;
begin
  if j.template in ('owner_notice', 'test') then return true; end if;
  if j.template = 'new_application' then
    return exists (select 1 from public.distributors d where d.id = j.distributor_id and d.approval_status = 'pending');
  end if;
  if j.template in ('application_approved', 'application_declined', 'account_closed', 'account_reopened') then
    return j.source_id = (select max(r.id)::text from public.distributor_reviews r where r.distributor_id = j.distributor_id);
  end if;
  select * into o from public.orders x where x.id = j.order_id;
  if o.id is null then return false; end if;
  i := private.current_invoice(o.id);
  if j.template in ('order_cancelled', 'order_refunded') then
    return exists (select 1 from public.order_closures c where c.id::text = j.source_id and c.reopened_at is null);
  end if;
  if j.template = 'cancelled_receipt' then
    return o.status = 'cancelled' and j.source_id = (select s.id::text from public.payment_submissions s where s.order_id = o.id order by s.submitted_at desc limit 1);
  end if;
  if o.status = 'cancelled' then return false; end if;
  return case j.template
    when 'invoice_ready' then i.id::text = j.source_id and private.payable(o) and private.account_allowed(i.bank_snapshot)
      and not exists (select 1 from public.payment_submissions s where s.order_id = o.id and s.submitted_at > coalesce(j.original_at, j.created_at))
      and not exists (select 1 from public.payment_reviews r where r.order_id = o.id and r.at > coalesce(j.original_at, j.created_at))
    when 'invoice_settled' then i.id::text = j.source_id and o.payment_confirmed_at is not null
    when 'do_not_pay' then private.payable(o) and not private.account_allowed(i.bank_snapshot)
    when 'payment_submitted' then o.status = 'payment_under_review'
      and j.source_id = (select s.id::text from public.payment_submissions s where s.order_id = o.id order by s.submitted_at desc limit 1)
    when 'receipt_requested' then o.status = 'payment_needs_attention' and o.attention_category in ('wrong_receipt', 'other') and private.latest_review(o.id) = j.source_id
    when 'money_requested' then o.status = 'payment_needs_attention' and o.attention_category = 'no_payment_found' and private.latest_review(o.id) = j.source_id
    when 'balance_pending' then o.status = 'payment_needs_attention' and o.attention_category = 'short_payment' and private.latest_review(o.id) = j.source_id
    when 'payment_confirmed' then exists (select 1 from public.payment_confirmations c where c.id::text = j.source_id and c.voided_at is null)
    when 'confirmation_withdrawn' then not exists (select 1 from public.payment_confirmations c where c.order_id = o.id and c.voided_at is null)
    when 'refund_recorded' then true
    when 'delivery_date' then exists (select 1 from public.delivery_schedules s where s.id::text = j.source_id and s.voided_at is null)
    when 'delivered' then exists (select 1 from public.delivery_completions c where c.id::text = j.source_id and c.voided_at is null)
    when 'delivery_corrected' then not exists (select 1 from public.delivery_completions c where c.order_id = o.id and c.voided_at is null)
    when 'order_reopened' then o.status = split_part(j.source_id, ':', 2)
      and not exists (select 1 from public.order_closures c where c.order_id = o.id and c.at > (select x.at from public.order_closures x where x.id::text = split_part(j.source_id, ':', 1)))
    else false
  end;
end
$$;

create function private.latest_review(target uuid) returns text
language sql stable security definer set search_path = ''
as $$ select max(r.id)::text from public.payment_reviews r where r.order_id = target $$;

create or replace function public.resend_notification(job_id uuid, confirm_possible_duplicate boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  j public.notification_jobs;
  o public.orders;
  now_at timestamptz;
  to_send text[];
  recipients text[];
  new_id uuid;
  first_id uuid;
  r text;
begin
  perform 1 from public.orders x where x.id = (select y.order_id from public.notification_jobs y where y.id = job_id) for update;
  select * into j from public.notification_jobs where id = job_id for update;
  if j.id is null then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  if j.replaced_by is not null then
    return jsonb_build_object('result', 'replaced');
  end if;
  if j.status = 'skipped' then
    return jsonb_build_object('result', 'skipped', 'reason', j.last_error);
  end if;
  now_at := private.clock_now();
  if j.status in ('pending', 'sending') and not private.job_is_stuck(j, now_at) then
    return jsonb_build_object('result', 'in_progress');
  end if;
  if j.status in ('unknown', 'sending', 'sent') and confirm_possible_duplicate is not true then
    return jsonb_build_object('result', 'confirm');
  end if;
  select * into o from public.orders x where x.id = j.order_id;
  if o.status = 'cancelled' and j.audience = 'distributor' and not (j.template in ('order_cancelled', 'order_refunded', 'order_reopened', 'cancelled_receipt') and private.job_still_true(j)) then
    first_id := private.closing_email(o, now_at);
    if j.status = 'pending' then
      update public.notification_jobs set status = 'failed', last_error = 'It was never picked up' where id = j.id;
    end if;
    update public.notification_jobs set replaced_by = first_id where id = j.id;
    return jsonb_build_object('result', 'closing', 'id', first_id);
  end if;
  if j.audience = 'owner' or j.template = 'test' then
    to_send := array[j.recipient];
  elsif j.audience = 'distributor' then
    to_send := array[(select d.email from public.distributors d where d.id = j.distributor_id)];
  else
    select s.notification_recipients into recipients from public.settings s;
    to_send := case when j.recipient = any (recipients) then array[j.recipient] when j.recipient = '' then recipients else recipients[1:1] end;
  end if;
  if coalesce(cardinality(to_send), 0) = 0 then
    return jsonb_build_object('result', 'no_recipient');
  end if;
  if j.status = 'pending' then
    update public.notification_jobs set status = 'failed', last_error = 'It was never picked up' where id = j.id;
  end if;
  foreach r in array to_send loop
    insert into public.notification_jobs (distributor_id, order_id, audience, recipient, template, payload, source_id, original_at, created_at)
    values (j.distributor_id, j.order_id, j.audience, r, j.template, j.payload, j.source_id, coalesce(j.original_at, j.created_at), now_at)
    returning id into new_id;
    first_id := coalesce(first_id, new_id);
  end loop;
  update public.notification_jobs set replaced_by = first_id where id = j.id;
  return jsonb_build_object('result', 'done', 'id', first_id);
end
$$;

create function public.admin_account_allowed(id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select public.is_admin() and private.account_allowed((select i.bank_snapshot from public.invoices i where i.id = admin_account_allowed.id)) $$;
grant execute on function public.admin_account_allowed(uuid) to authenticated;

create view public.admin_order_list with (security_invoker = true) as
  select o.id, o.order_number, o.invoice_number, o.version, o.status, o.status_changed_at, o.issued_at, o.distributor_id,
    o.buyer_snapshot ->> 'dealer_ref' as dealer_ref, o.buyer_snapshot ->> 'business_name' as business_name,
    o.delivery_address_snapshot ->> 'state' as state, o.delivery_address_snapshot ->> 'city_lga' as city_lga,
    i.id as invoice_id, i.version_no, i.total_kobo, i.pdf_status, i.issued_at as invoice_issued_at,
    coalesce((select sum(c.amount_kobo) from public.payment_credits c where c.order_id = o.id and c.voided_at is null), 0)::bigint as received_kobo,
    coalesce((select sum(r.amount_kobo) from public.refunds r where r.order_id = o.id), 0)::bigint as refunded_kobo,
    o.attention_category, o.payment_confirmed_at, o.earliest_delivery_date, o.delivery_date, o.delivered_on,
    s.submitted_at, s.reported_amount_kobo, s.payer_name,
    o.status = 'ready_for_delivery' and o.delivery_date < (now() at time zone 'Africa/Lagos')::date as overdue,
    c.kind as closure_kind,
    exists (select 1 from public.admin_notifications n where n.order_id = o.id and n.type = 'receipt_after_cancel' and n.read_at is null) as unseen_receipt,
    (o.status = 'awaiting_payment' or (o.status = 'payment_needs_attention' and o.attention_category in ('no_payment_found', 'short_payment'))) as payable,
    public.admin_account_allowed(i.id) as account_allowed,
    exists (select 1 from public.notification_jobs j where j.order_id = o.id and j.template = 'do_not_pay'
      and not exists (select 1 from public.notification_jobs k where k.order_id = o.id and k.template = 'invoice_ready' and k.created_at > j.created_at)) as told_not_to_pay
  from public.orders o
  join public.invoices i on i.order_id = o.id and i.superseded_at is null
  left join lateral (select x.* from public.payment_submissions x where x.order_id = o.id order by x.submitted_at desc limit 1) s on true
  left join public.order_closures c on c.order_id = o.id and c.reopened_at is null
  where (select public.is_admin());

create view public.admin_queue_counts with (security_invoker = true) as
  select q.queue, count(*)::int as count, case when q.queue not in ('upcoming', 'completed') then min(q.since) end as oldest
  from (
    select 'applications' as queue, d.created_at as since from public.distributors d where d.approval_status = 'pending'
    union all select 'review', l.status_changed_at from public.admin_order_list l where l.status = 'payment_under_review'
    union all select 'attention', case when l.unseen_receipt then l.submitted_at else l.status_changed_at end from public.admin_order_list l
      where l.status = 'payment_needs_attention' or (l.status = 'cancelled' and l.unseen_receipt)
    union all select 'new_version', l.invoice_issued_at from public.admin_order_list l where l.payable and (not l.account_allowed or (l.told_not_to_pay and l.pdf_status = 'ready'))
    union all select 'pdf', i.issued_at from public.invoices i where i.pdf_status = 'pending' and i.issued_at <= now() - interval '5 minutes'
    union all select 'to_schedule', l.status_changed_at from public.admin_order_list l where l.status = 'payment_confirmed'
    union all select 'upcoming', l.status_changed_at from public.admin_order_list l where l.status = 'ready_for_delivery' and not l.overdue
    union all select 'overdue', (l.delivery_date + 1)::timestamp at time zone 'Africa/Lagos' from public.admin_order_list l where l.overdue
    union all select 'completed', l.status_changed_at from public.admin_order_list l where l.status = 'delivered' and l.status_changed_at > now() - interval '30 days'
    union all select 'unsent', j.created_at from public.admin_unsent_jobs j
  ) q
  group by q.queue
  having (select public.is_admin());

create view public.admin_money_totals with (security_invoker = true) as
  select
    coalesce(sum(i.total_kobo) filter (where o.status <> 'cancelled' and date_trunc('month', o.issued_at at time zone 'Africa/Lagos') = m.month), 0)::bigint as placed_kobo,
    coalesce(sum(i.total_kobo) filter (where o.status = 'cancelled' and date_trunc('month', o.issued_at at time zone 'Africa/Lagos') = m.month), 0)::bigint as cancelled_kobo,
    (select coalesce(sum(r.amount_kobo), 0)::bigint from public.refunds r, (select date_trunc('month', now() at time zone 'Africa/Lagos') as month) x
      where date_trunc('month', r.at at time zone 'Africa/Lagos') = x.month) as refunded_kobo,
    (select coalesce(sum(c.amount_kobo), 0)::bigint from public.payment_credits c, (select date_trunc('month', now() at time zone 'Africa/Lagos') as month) x
      where c.voided_at is null and date_trunc('month', c.at at time zone 'Africa/Lagos') = x.month) as confirmed_kobo
  from (select date_trunc('month', now() at time zone 'Africa/Lagos') as month) m
  left join public.orders o on true
  left join public.invoices i on i.order_id = o.id and i.superseded_at is null
  having (select public.is_admin());

grant select on public.admin_order_list, public.admin_queue_counts, public.admin_money_totals to authenticated;
grant execute on function
  public.schedule_delivery(uuid, int, date, text), public.reschedule_delivery(uuid, int, date, text, text),
  public.complete_order(uuid, int, date, text, text), public.reopen_delivery(uuid, int, text, text)
to authenticated;
