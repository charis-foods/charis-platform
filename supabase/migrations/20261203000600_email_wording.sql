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
      'Charis recorded a payment for ' || o.invoice_number, 'Charis has recorded a further payment for order ' || o.order_number || '.' || case when private.balance_words(o) = '' then ' Check the portal for your balance.' else '' end || private.position_words(o), '/orders/' || o.id, now_at);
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

create function public.can_resend(j public.notification_jobs) returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select public.is_admin()) and j.replaced_by is null and j.status not in ('skipped', 'sent') and private.job_still_true(j), false)
$$;
revoke all on function public.can_resend(public.notification_jobs) from public, anon, service_role;
grant execute on function public.can_resend(public.notification_jobs) to authenticated;

create or replace view public.admin_unsent_jobs with (security_invoker = true) as
  select j.*, public.can_resend(j) as can_resend from public.notification_jobs j
  where (select public.is_admin()) and public.can_resend(j)
    and (j.status in ('failed', 'unknown')
      or (j.status = 'pending' and j.created_at <= now() - interval '5 minutes')
      or (j.status = 'sending' and j.claimed_at <= now() - interval '10 minutes'));

create or replace function public.resend_notification(job_id uuid, confirm_possible_duplicate boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  j public.notification_jobs;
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
  if j.status = 'sent' then
    return jsonb_build_object('result', 'sent');
  end if;
  now_at := private.clock_now();
  if j.status in ('pending', 'sending') and not private.job_is_stuck(j, now_at) then
    return jsonb_build_object('result', 'in_progress');
  end if;
  if j.audience = 'distributor' and not private.job_still_true(j) then
    update public.notification_jobs set status = 'skipped', last_error = 'The order changed' where id = j.id and status <> 'sent';
    return jsonb_build_object('result', 'out_of_date');
  end if;
  if j.status in ('unknown', 'sending', 'sent') and confirm_possible_duplicate is not true then
    return jsonb_build_object('result', 'confirm');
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
