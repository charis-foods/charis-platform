create or replace function private.order_done(target uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$ select jsonb_strip_nulls(jsonb_build_object('result', 'done', 'status', o.status, 'category', o.attention_category, 'version', o.version)) from public.orders o where o.id = target $$;

create or replace view public.admin_order_list with (security_invoker = true) as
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
      and not exists (select 1 from public.notification_jobs k where k.order_id = o.id and k.template = 'invoice_ready' and k.created_at > j.created_at)) as told_not_to_pay,
    case
      when m.net > (case when o.status = 'cancelled' then 0 else i.total_kobo end) then 'charis'
      when o.status <> 'cancelled' and m.net < i.total_kobo then 'customer'
      else 'nobody'
    end as owes
  from public.orders o
  join public.invoices i on i.order_id = o.id and i.superseded_at is null
  cross join lateral (select
    coalesce((select sum(x.amount_kobo) from public.payment_credits x where x.order_id = o.id and x.voided_at is null), 0)
      - coalesce((select sum(r.amount_kobo) from public.refunds r where r.order_id = o.id), 0) as net) m
  left join lateral (select x.* from public.payment_submissions x where x.order_id = o.id order by x.submitted_at desc limit 1) s on true
  left join public.order_closures c on c.order_id = o.id and c.reopened_at is null
  where (select public.is_admin());

create or replace view public.my_closures with (security_barrier = true) as
  select c.order_id, c.kind, c.at, c.customer_message,
    case when c.kind = 'refunded' then (select coalesce(sum(r.amount_kobo), 0)::bigint from public.refunds r where r.order_id = c.order_id) end as refunded_kobo,
    exists (select 1 from public.payment_submissions s where s.order_id = c.order_id and s.submitted_at > c.at) as receipt_since,
    exists (select 1 from public.payment_confirmations p where p.order_id = c.order_id and p.voided_at is null) as confirmed
  from public.order_closures c join public.orders o on o.id = c.order_id
  where o.distributor_id = public.approved_distributor_id() and c.reopened_at is null;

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
  perform private.order_email(o, case when was_cancelled then 'cancelled_receipt' else 'payment_submitted' end, s.id::text,
    'We received your receipt for ' || o.invoice_number,
    case when was_cancelled then 'Received. This order was cancelled. Do not pay. Charis will check.'
      else 'Receipt received, under review. Charis is checking its bank account. Do not pay again. Your payment is not confirmed until Charis finds it in its bank.' end,
    '/orders/' || o.id, now_at);
  return jsonb_build_object('result', 'submitted', 'status', o.status);
end
$$;
