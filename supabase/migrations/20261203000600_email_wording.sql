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
  select coalesce((select public.is_admin()) and j.replaced_by is null
    and (j.status in ('failed', 'unknown') or private.job_is_stuck(j, private.clock_now())) and private.job_still_true(j), false)
$$;
revoke all on function public.can_resend(public.notification_jobs) from public, anon, service_role;
grant execute on function public.can_resend(public.notification_jobs) to authenticated;

create or replace view public.admin_unsent_jobs with (security_invoker = true) as
  select j.* from public.notification_jobs j
  where public.can_resend(j);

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
  if not private.job_still_true(j) then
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

create or replace function public.finish_invoice_pdf(id uuid, sha256 text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  i public.invoices;
  o public.orders;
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
      if i.version_no > 1 and private.payable(o) and private.account_allowed(i.bank_snapshot) then
        perform private.order_email(o, 'invoice_ready', i.id::text, 'Invoice ' || o.invoice_number || ' is ready',
          'Your invoice ' || o.invoice_number || ' for order ' || o.order_number || ' is ready. Sign in to the portal to download it and see how to pay.' || private.pay_words(o) || ' Always check the portal before paying. Charis never sends account details by email.',
          '/orders/' || o.id || '/invoice', now_at);
      end if;
    end if;
  end if;
  return true;
end
$$;

create or replace function public.submit_payment(order_id uuid, idem_key uuid, amount_kobo bigint, payment_date date, payer text, bank_ref text, note text, file_paths text[]) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  mine uuid;
  o public.orders;
  s public.payment_submissions;
  m record;
  hash text;
  now_at timestamptz;
  today date;
  payer_text text;
  ref_text text;
  note_text text;
  path text;
  errors jsonb := '{}';
  was_cancelled boolean;
begin
  perform 1 from public.distributors d where d.user_id = auth.uid() for share;
  select * into o from public.orders x where x.id = submit_payment.order_id and x.distributor_id = public.approved_distributor_id() for update;
  mine := public.approved_distributor_id();
  if o.id is null or o.distributor_id is distinct from mine then raise exception 'not_allowed' using errcode = '42501'; end if;
  if idem_key is null then raise exception 'invalid_request' using errcode = 'P0001'; end if;
  hash := encode(sha256(convert_to(jsonb_build_array(amount_kobo, payment_date, btrim(payer), coalesce(btrim(bank_ref), ''), coalesce(btrim(note), ''), file_paths)::text, 'utf8')), 'hex');
  select * into s from public.payment_submissions x where x.order_id = o.id and x.idempotency_key = idem_key;
  if s.id is not null then
    return jsonb_build_object('result', case when s.request_hash = hash then 'submitted' else 'different' end, 'status', o.status)
      || case when s.request_hash = hash then '{}'::jsonb else jsonb_build_object('reported_amount_kobo', s.reported_amount_kobo, 'payment_date', s.payment_date) end;
  end if;
  if o.status not in ('awaiting_payment', 'payment_needs_attention', 'cancelled')
    or not exists (select 1 from public.invoices i where i.order_id = o.id and i.pdf_ready_at is not null) then
    return jsonb_build_object('result', 'not_now', 'status', o.status);
  end if;
  now_at := private.clock_now();
  today := private.lagos_day(now_at);
  select * into m from private.money(o.id);
  if amount_kobo is null or amount_kobo <= 0 or amount_kobo > m.total * 10 then errors := errors || '{"amount": "invalid"}'; end if;
  if payment_date is null or payment_date > today or payment_date < private.lagos_day(o.issued_at) - 90 then errors := errors || '{"payment_date": "invalid"}'; end if;
  payer_text := btrim(coalesce(payer, ''), E' \t\r\n');
  if payer_text !~ '[[:alnum:]]' or length(payer_text) > 120 then errors := errors || '{"payer": "invalid"}'; end if;
  ref_text := nullif(btrim(coalesce(bank_ref, ''), E' \t\r\n'), '');
  if length(ref_text) > 60 then errors := errors || '{"bank_ref": "invalid"}'; end if;
  note_text := nullif(btrim(coalesce(note, ''), E' \t\r\n'), '');
  if length(note_text) > 500 then errors := errors || '{"note": "invalid"}'; end if;
  if file_paths is null or cardinality(file_paths) not between 1 and 3 or array_position(file_paths, null) is not null
    or (select count(distinct p) from unnest(file_paths) p) <> cardinality(file_paths) then
    errors := errors || '{"files": "invalid"}';
  else
    foreach path in array file_paths loop
      if path not like mine::text || '/' || idem_key::text || '/%'
        or exists (select 1 from public.submission_files f where f.storage_path = path)
        or not exists (select 1 from storage.objects b where b.bucket_id = 'receipts' and b.name = path
          and (b.metadata ->> 'size')::bigint between 1 and 10485760
          and b.metadata ->> 'mimetype' in ('application/pdf', 'image/jpeg', 'image/png')) then
        errors := errors || '{"files": "invalid"}';
      end if;
    end loop;
  end if;
  perform private.refuse_fields(errors);
  was_cancelled := o.status = 'cancelled';
  insert into public.payment_submissions (order_id, idempotency_key, request_hash, reported_amount_kobo, payment_date, payer_name, bank_txn_ref, note, submitted_at)
  values (o.id, idem_key, hash, amount_kobo, submit_payment.payment_date, payer_text, ref_text, note_text, now_at) returning * into s;
  insert into public.submission_files (submission_id, storage_path, mime_type, size_bytes)
  select s.id, b.name, b.metadata ->> 'mimetype', (b.metadata ->> 'size')::bigint
  from unnest(file_paths) with ordinality p(name, n) join storage.objects b on b.bucket_id = 'receipts' and b.name = p.name order by p.n;
  o := private.move_order(o, case when was_cancelled then 'cancelled' else 'payment_under_review' end, now_at);
  perform private.add_event(o.id, 'payment_submitted', 'distributor', 'customer', jsonb_build_object('reported_amount_kobo', amount_kobo, 'cancelled', was_cancelled), now_at);
  insert into public.admin_notifications (type, order_id, title, created_at)
  values (case when was_cancelled then 'receipt_after_cancel' else 'payment_submitted' end, o.id,
    case when was_cancelled then 'Receipt for a cancelled order: ' else 'Payment submitted: ' end || o.invoice_number, now_at);
  perform private.queue_order_admin_emails(o, case when was_cancelled then 'cancelled_receipt' else 'payment_submitted' end, s.id::text,
    case when was_cancelled then 'Receipt for a cancelled order ' else 'Payment submitted for ' end || o.invoice_number,
    'Dealer ' || (o.buyer_snapshot ->> 'dealer_ref') || ', ' || (o.buyer_snapshot ->> 'business_name') || ', sent a receipt for invoice ' || o.invoice_number
      || '. Reported amount (not confirmed): ' || private.naira(amount_kobo) || '.' || case when was_cancelled then ' The order is cancelled.' else '' end,
    case when was_cancelled then '/orders/' || o.id else '/orders/' || o.id || '/review' end, now_at);
  if was_cancelled then
    perform private.order_email(o, 'cancelled_receipt', s.id::text, 'We received your receipt for ' || o.invoice_number,
      'Received. This order was cancelled. Do not pay. Charis will check.', '/orders/' || o.id, now_at);
  end if;
  return jsonb_build_object('result', 'submitted', 'status', o.status);
end
$$;
