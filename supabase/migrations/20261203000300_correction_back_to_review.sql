create or replace function public.correct_payment(credit_id uuid, expected_version int, details jsonb, shared_with uuid[], shared_reason text, similar_to uuid[], similar_reason text,
  manual_reason text, reason text, bank_checked boolean, customer_message text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  o public.orders;
  old public.payment_credits;
  list private.credit[];
  refusal jsonb;
  why text;
  message text;
  waiting boolean;
  covered boolean;
  review bigint;
  now_at timestamptz;
begin
  o := private.order_for_update((select c.order_id from public.payment_credits c where c.id = correct_payment.credit_id));
  select * into old from public.payment_credits c where c.id = correct_payment.credit_id for update;
  if o.version is distinct from expected_version or old.voided_at is not null or o.status = 'cancelled' then return private.stale_order(o); end if;
  if bank_checked is not true then perform private.refuse('bank_checked', 'required'); end if;
  why := private.require_text(reason, 'reason', 500);
  waiting := o.status = 'payment_needs_attention';
  if waiting then message := private.require_text(customer_message, 'customer_message', 1000); end if;
  now_at := private.clock_now();
  list := private.read_credits(jsonb_build_array(details), manual_reason, private.lagos_day(now_at));
  perform private.lock_credits(private.credit_keys(list[1]) || private.credit_keys(row(old.bank_txn_ref, old.ref_key, old.manual, old.credit_date, old.bank_amount_kobo, old.amount_kobo, old.payer, old.statement_line)::private.credit));
  refusal := private.check_credits(o.id, list, old.id, shared_with, shared_reason, similar_to, similar_reason);
  if refusal is not null then return refusal || jsonb_build_object('version', o.version); end if;
  if (select m.received - old.amount_kobo + list[1].amount_kobo < m.refunded from private.money(o.id) m) then perform private.refuse('credits.0.amount_kobo', 'invalid'); end if;
  update public.payment_credits c set voided_at = now_at, correction_reason = why where c.id = old.id;
  perform private.save_credits(o.id, list, manual_reason, shared_with, shared_reason, similar_to, similar_reason, a.user_id, old.id, now_at);
  insert into public.payment_reviews (order_id, outcome, reason, customer_message, by, at) values (o.id, 'corrected', why, message, a.user_id, now_at) returning id into review;
  covered := waiting and (select x.due <= 0 from private.money(o.id) x);
  if covered then
    o := private.move_order(o, 'payment_under_review', now_at);
  else
    if waiting then o.attention_message := message; end if;
    o := private.move_order(o, o.status, now_at);
  end if;
  perform private.add_event(o.id, 'payment_corrected', 'admin', 'internal', jsonb_build_object('reason', why, 'from_kobo', old.amount_kobo, 'to_kobo', list[1].amount_kobo), now_at);
  if waiting then
    perform private.add_event(o.id, 'correction_message', 'admin', 'customer', jsonb_build_object('message', message), now_at);
    perform private.order_email(o, 'payment_corrected', review::text, 'Payment corrected for ' || o.invoice_number,
      'Charis has corrected the payment recorded for order ' || o.order_number
        || case when covered then E' and is checking it again. You do not need to do anything now.\n\nFrom Charis: '
          else E'. Check the portal for what is pending before you pay.\n\nFrom Charis: ' end || message,
      '/orders/' || o.id, now_at);
  end if;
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
      'Charis recorded a payment for ' || o.invoice_number, 'Charis has recorded a further payment for order ' || o.order_number || '. Check the portal for your balance.', '/orders/' || o.id, now_at);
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
