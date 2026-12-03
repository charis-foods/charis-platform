create function private.balance_words(o public.orders) returns text
language sql stable set search_path = ''
as $$
  select case when o.status in ('payment_confirmed', 'ready_for_delivery', 'delivered') and (select m.due > 0 from private.money(o.id) m)
    then ' You still owe Charis money. Check the portal for your balance.' else '' end
$$;

create function private.position_words(o public.orders) returns text
language sql stable set search_path = ''
as $$
  select case o.status
    when 'payment_confirmed' then ' Your payment is confirmed. Delivery is from ' || to_char(o.earliest_delivery_date, 'FMDD FMMonth YYYY') || '. Charis will set your date.'
    when 'ready_for_delivery' then ' Your payment is confirmed. Delivery is set for ' || to_char(o.delivery_date, 'FMDay FMDD FMMonth YYYY') || '.'
    when 'delivered' then ' Your payment is confirmed. The order was delivered on ' || to_char(o.delivered_on, 'FMDay FMDD FMMonth YYYY') || '.'
    when 'payment_under_review' then ' Charis is checking your payment.'
    when 'payment_needs_attention' then ' Check the portal for what Charis needs from you.'
    else ''
  end || private.balance_words(o)
$$;

create function private.pay_words(o public.orders) returns text
language sql immutable set search_path = ''
as $$
  select case o.attention_category
    when 'no_payment_found' then ' If you have already paid, do not pay again: send another receipt.'
    when 'short_payment' then ' Check the portal for what is pending before you pay.'
    else ''
  end
$$;

create or replace function public.finish_invoice_pdf(id uuid, sha256 text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  i public.invoices;
  o public.orders;
  m record;
  first_time boolean;
  now_at timestamptz;
begin
  select * into o from public.orders x where x.id = (select y.order_id from public.invoices y where y.id = finish_invoice_pdf.id) for update;
  select * into i from public.invoices x where x.id = finish_invoice_pdf.id for update;
  if i.id is null or i.pdf_status = 'ready' then return false; end if;
  first_time := i.pdf_ready_at is null;
  now_at := private.clock_now();
  update public.invoices x set pdf_status = 'ready', pdf_sha256 = finish_invoice_pdf.sha256, pdf_ready_at = coalesce(x.pdf_ready_at, now_at) where x.id = i.id;
  if first_time then
    perform private.add_event(o.id, 'invoice_ready', 'system', 'customer', jsonb_build_object('version_no', i.version_no), now_at);
    if i.superseded_at is null then
      select * into m from private.money(o.id);
      if private.payable(o) and private.account_allowed(i.bank_snapshot) then
        perform private.order_email(o, 'invoice_ready', i.id::text, 'Invoice ' || o.invoice_number || ' is ready',
          'Your invoice ' || o.invoice_number || ' for order ' || o.order_number || ' is ready. Sign in to the portal to download it and see how to pay.' || private.pay_words(o) || ' Always check the portal before paying. Charis never sends account details by email.',
          '/orders/' || o.id || '/invoice', now_at);
      elsif o.payment_confirmed_at is not null and i.version_no > 1 and m.received - m.refunded >= m.total then
        perform private.order_email(o, 'invoice_settled', i.id::text, 'New invoice ' || o.invoice_number,
          'A new version of invoice ' || o.invoice_number || ' for order ' || o.order_number || ' replaces the earlier one. You have nothing more to pay.' || private.position_words(o),
          '/orders/' || o.id || '/invoice', now_at);
      end if;
    end if;
  end if;
  return true;
end
$$;

create or replace function public.notify_can_pay(order_id uuid, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  o public.orders := private.order_for_update(notify_can_pay.order_id);
  i public.invoices := private.current_invoice(o.id);
  now_at timestamptz;
begin
  if o.version is distinct from expected_version or not private.payable(o) or i.pdf_status <> 'ready' or not private.account_allowed(i.bank_snapshot) then return private.stale_order(o); end if;
  now_at := private.clock_now();
  o := private.move_order(o, o.status, now_at);
  perform private.add_event(o.id, 'told_can_pay', 'admin', 'internal', '{}', now_at);
  perform private.order_email(o, 'invoice_ready', i.id::text, 'You can pay invoice ' || o.invoice_number,
    'Your invoice ' || o.invoice_number || ' for order ' || o.order_number || ' is ready to pay. Sign in to the portal to see how.' || private.pay_words(o) || ' Always check the portal before paying. Charis never sends account details by email.',
    '/orders/' || o.id || '/invoice', now_at);
  return private.order_done(o.id);
end
$$;

create or replace function public.record_payment(order_id uuid, expected_version int, invoice_id uuid, credits jsonb, decision text, adjustment_reason text,
  shared_with uuid[], shared_reason text, similar_to uuid[], similar_reason text, manual_reason text, customer_message text, internal_note text, bank_checked boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  o public.orders;
  i public.invoices;
  s public.payment_submissions;
  list private.credit[];
  refusal jsonb;
  m record;
  net bigint;
  now_at timestamptz;
  message text;
  note text;
  why text;
  review bigint;
  keys text[];
begin
  perform 1 from private.bank_account_lock for share;
  perform 1 from public.settings where id = 1 for share;
  o := private.order_for_update(record_payment.order_id);
  i := private.current_invoice(o.id);
  if o.version is distinct from expected_version or i.id is distinct from record_payment.invoice_id
    or o.status not in ('payment_under_review', 'payment_needs_attention', 'payment_confirmed', 'ready_for_delivery', 'delivered') then
    return private.stale_order(o);
  end if;
  if bank_checked is not true then perform private.refuse('bank_checked', 'required'); end if;
  if decision is not null and decision not in ('exact', 'new_invoice', 'wait', 'refund_due') then perform private.refuse('decision', 'invalid'); end if;
  now_at := private.clock_now();
  if jsonb_typeof(credits) = 'array' and jsonb_array_length(credits) = 0 and o.status = 'payment_under_review'
    and (select x.received - x.refunded from private.money(o.id) x) > 0 then
    list := '{}';
  else
    list := private.read_credits(credits, manual_reason, private.lagos_day(now_at));
  end if;
  message := private.optional_text(customer_message, 'customer_message', 1000);
  note := private.optional_text(internal_note, 'internal_note', 2000);
  select array_agg(k) into keys from unnest(list) c, unnest(private.credit_keys(c)) k;
  perform private.lock_credits(keys);
  refusal := private.check_credits(o.id, list, null, shared_with, shared_reason, similar_to, similar_reason);
  if refusal is not null then return refusal || jsonb_build_object('version', o.version); end if;
  select * into m from private.money(o.id);
  net := m.received - m.refunded + coalesce((select sum(c.amount_kobo) from unnest(list) c), 0)::bigint;
  select * into s from public.payment_submissions x where x.order_id = o.id order by x.submitted_at desc limit 1;
  if o.status in ('payment_under_review', 'payment_needs_attention') then
    if net = m.total then
      if coalesce(decision, 'exact') <> 'exact' then perform private.refuse('decision', 'invalid'); end if;
    elsif decision is null then
      return jsonb_build_object('result', 'decide', 'net_kobo', net, 'total_kobo', m.total, 'version', o.version);
    elsif not (decision = 'new_invoice' or (decision = 'wait' and net < m.total) or (decision = 'refund_due' and net > m.total)) then
      perform private.refuse('decision', 'invalid');
    end if;
    if decision = 'new_invoice' then
      why := private.require_text(adjustment_reason, 'adjustment_reason', 300);
      if net <= 0 then perform private.refuse('decision', 'invalid'); end if;
      if not private.bank_ready() then return jsonb_build_object('result', 'bank_not_ready', 'version', o.version); end if;
    elsif decision = 'wait' then
      message := private.require_text(customer_message, 'customer_message', 1000);
    end if;
  elsif decision is not null then
    perform private.refuse('decision', 'invalid');
  end if;
  perform private.save_credits(o.id, list, manual_reason, shared_with, shared_reason, similar_to, similar_reason, a.user_id, null, now_at);
  insert into public.payment_reviews (order_id, submission_id, outcome, decision, reason, customer_message, by, at)
  values (o.id, s.id, 'recorded', case when o.status in ('payment_under_review', 'payment_needs_attention') then coalesce(decision, 'exact') end, coalesce(note, why), message, a.user_id, now_at)
  returning id into review;
  perform private.add_event(o.id, 'money_recorded', 'admin', 'internal', jsonb_build_object('amount_kobo', coalesce((select sum(c.amount_kobo) from unnest(list) c), 0), 'decision', decision,
    'manual', coalesce((select bool_or(c.manual) from unnest(list) c), false)), now_at);
  if o.status in ('payment_confirmed', 'ready_for_delivery', 'delivered') then
    o := private.move_order(o, o.status, now_at);
    perform private.add_event(o.id, 'more_money', 'admin', 'customer', '{}', now_at);
    perform private.order_email(o, 'payment_confirmed', (select c.id::text from public.payment_confirmations c where c.order_id = o.id and c.voided_at is null),
      'Charis recorded a payment for ' || o.invoice_number, 'Charis has recorded a further payment for order ' || o.order_number || '. Check the portal for your balance.' || private.position_words(o), '/orders/' || o.id, now_at);
  elsif decision = 'wait' then
    o.attention_category := 'short_payment';
    o.attention_message := message;
    o := private.move_order(o, 'payment_needs_attention', now_at);
    perform private.add_event(o.id, 'balance_pending', 'admin', 'customer', jsonb_build_object('message', message), now_at);
    perform private.order_email(o, 'balance_pending', review::text, 'Balance pending for ' || o.invoice_number,
      'Charis has received part of the payment for order ' || o.order_number || E'. Check the portal for what is pending before you pay.\n\nFrom Charis: ' || message, '/orders/' || o.id || '/invoice', now_at);
  else
    if decision = 'new_invoice' then
      i := private.new_invoice(o, net, net, 'Agreed with the distributor', why, a.user_id, now_at);
    end if;
    o := private.confirm_order(o, a.user_id, null, now_at);
  end if;
  return private.order_done(o.id);
end
$$;

create or replace function public.record_refund(order_id uuid, expected_version int, amount_kobo bigint, refund_date date, note text, close boolean, reason text, customer_message text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  o public.orders := private.order_for_update(record_refund.order_id);
  m record;
  r public.refunds;
  why text;
  message text;
  note_text text;
  now_at timestamptz;
begin
  select * into m from private.money(o.id);
  if o.version is distinct from expected_version or o.status in ('awaiting_payment', 'cancelled') or m.received = 0
    or (close is true and o.status not in ('payment_confirmed', 'ready_for_delivery', 'payment_needs_attention')) then
    return private.stale_order(o);
  end if;
  if close is null then perform private.refuse('close', 'required'); end if;
  if amount_kobo is null or amount_kobo <= 0 or amount_kobo > m.received - m.refunded then perform private.refuse('amount_kobo', 'invalid'); end if;
  now_at := private.clock_now();
  if refund_date is null or refund_date > private.lagos_day(now_at) then perform private.refuse('refund_date', 'invalid'); end if;
  note_text := private.require_text(note, 'note', 500);
  why := private.require_text(reason, 'reason', 500);
  message := private.require_text(customer_message, 'customer_message', 1000);
  insert into public.refunds (order_id, amount_kobo, refund_date, note, by, at)
  values (o.id, record_refund.amount_kobo, record_refund.refund_date, note_text, a.user_id, now_at) returning * into r;
  perform private.add_event(o.id, 'refund_recorded', 'admin', 'customer', jsonb_build_object('amount_kobo', r.amount_kobo, 'message', message), now_at);
  perform private.add_event(o.id, 'refund_reason', 'admin', 'internal', jsonb_build_object('reason', why, 'note', note_text), now_at);
  if close then
    insert into public.order_closures (order_id, kind, reason, customer_message, by, at) values (o.id, 'refunded', why, message, a.user_id, now_at);
    update public.delivery_schedules x set voided_at = now_at where x.order_id = o.id and x.voided_at is null;
    o := private.move_order(o, 'cancelled', now_at);
    perform private.add_event(o.id, 'cancelled_refunded', 'admin', 'customer', jsonb_build_object('message', message), now_at);
    perform private.closing_email(o, now_at);
  else
    if o.status = 'payment_needs_attention' then o.attention_message := message; end if;
    o := private.move_order(o, o.status, now_at);
    perform private.order_email(o, 'refund_recorded', r.id::text, 'Refund recorded for ' || o.order_number,
      'Charis has recorded a refund of ' || private.naira(r.amount_kobo) || ' for order ' || o.order_number || '.' || private.position_words(o) || E'\n\nFrom Charis: ' || message, '/orders/' || o.id, now_at);
  end if;
  return private.order_done(o.id);
end
$$;

create or replace function public.schedule_delivery(order_id uuid, expected_version int, date date, customer_note text) returns jsonb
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
    'Order ' || o.order_number || ' will be delivered on ' || to_char(date, 'FMDay FMDD FMMonth YYYY') || '. Your payment is confirmed.' || private.balance_words(o) || coalesce(E'\n\nFrom Charis: ' || note, ''), '/orders/' || o.id, now_at);
  return private.order_done(o.id);
end
$$;

create or replace function public.reschedule_delivery(order_id uuid, expected_version int, date date, customer_note text, reason text) returns jsonb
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
    'Order ' || o.order_number || ' will now be delivered on ' || to_char(date, 'FMDay FMDD FMMonth YYYY') || '. Your payment is confirmed.' || private.balance_words(o) || E'\n\nFrom Charis: ' || note, '/orders/' || o.id, now_at);
  return private.order_done(o.id);
end
$$;

create or replace function public.complete_order(order_id uuid, expected_version int, delivered_on date, received_by text, internal_note text) returns jsonb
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
    'Order ' || o.order_number || ' was delivered on ' || to_char(c.delivered_on, 'FMDay FMDD FMMonth YYYY') || '. Your payment is confirmed.' || private.balance_words(o), '/orders/' || o.id, now_at);
  return private.order_done(o.id);
end
$$;

create or replace function public.reopen_delivery(order_id uuid, expected_version int, customer_message text, reason text) returns jsonb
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
    'Charis has corrected the delivery record of order ' || o.order_number || '. It is not marked delivered. Your payment is confirmed.' || private.balance_words(o) || E'\n\nFrom Charis: ' || message, '/orders/' || o.id, now_at);
  return private.order_done(o.id);
end
$$;

create or replace function public.void_payment(credit_id uuid, expected_version int, reason text, customer_message text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  o public.orders;
  c public.payment_credits;
  why text;
  message text;
  review bigint;
  now_at timestamptz;
  was_confirmed boolean;
begin
  o := private.order_for_update((select x.order_id from public.payment_credits x where x.id = void_payment.credit_id));
  select * into c from public.payment_credits x where x.id = void_payment.credit_id for update;
  if o.version is distinct from expected_version or c.voided_at is not null or o.status in ('delivered', 'cancelled') then return private.stale_order(o); end if;
  why := private.require_text(reason, 'reason', 500);
  message := private.require_text(customer_message, 'customer_message', 1000);
  if (select m.received - c.amount_kobo < m.refunded from private.money(o.id) m) then perform private.refuse('credit', 'refunded'); end if;
  now_at := private.clock_now();
  was_confirmed := o.status in ('payment_confirmed', 'ready_for_delivery');
  update public.payment_credits x set voided_at = now_at, correction_reason = why where x.id = c.id;
  insert into public.payment_reviews (order_id, outcome, reason, customer_message, by, at) values (o.id, 'voided', why, message, a.user_id, now_at) returning id into review;
  if was_confirmed then
    update public.payment_confirmations x set voided_at = now_at where x.order_id = o.id and x.voided_at is null;
    update public.delivery_schedules x set voided_at = now_at where x.order_id = o.id and x.voided_at is null;
    o := private.move_order(o, 'payment_under_review', now_at);
  else
    if o.status = 'payment_needs_attention' then o.attention_message := message; end if;
    o := private.move_order(o, o.status, now_at);
  end if;
  perform private.add_event(o.id, 'confirmation_withdrawn', 'admin', 'customer', jsonb_build_object('message', message), now_at);
  perform private.order_email(o, 'confirmation_withdrawn', review::text,
    case when o.status = 'payment_needs_attention' then 'Payment removed for ' else 'Charis is checking your payment for ' end || o.invoice_number,
    case when o.status = 'payment_needs_attention' then 'Charis has removed a payment recorded for order ' || o.order_number || '.' || coalesce(nullif(private.pay_words(o), ''), private.position_words(o))
      else 'Charis is checking the payment for order ' || o.order_number || ' again. You do not need to do anything now.' end || E'\n\nFrom Charis: ' || message, '/orders/' || o.id, now_at);
  return private.order_done(o.id);
end
$$;

revoke all on function private.balance_words(public.orders), private.position_words(public.orders), private.pay_words(public.orders) from public, anon, authenticated, service_role;
