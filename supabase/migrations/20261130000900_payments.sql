insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', false, 10485760, '{application/pdf,image/jpeg,image/png}');
create policy receipts_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select public.approved_distributor_id())::text
    and array_length(storage.foldername(name), 1) = 2
    and (storage.foldername(name))[2] ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
    and storage.filename(name) ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$');

create function public.can_read_receipt(file_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.submission_files f join public.payment_submissions s on s.id = f.submission_id join public.orders o on o.id = s.order_id
    where f.id = file_id and (public.is_admin() or o.distributor_id = public.approved_distributor_id()))
$$;

create function public.receipt_file(file_id uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$ select jsonb_build_object('storage_path', f.storage_path, 'mime_type', f.mime_type) from public.submission_files f where f.id = file_id $$;

create function private.move_order(o public.orders, new_status text, now_at timestamptz) returns public.orders
language plpgsql security definer set search_path = ''
as $$
declare
  confirmed boolean := new_status in ('payment_confirmed', 'ready_for_delivery', 'delivered');
begin
  update public.orders x set
    status = new_status,
    status_changed_at = case when x.status <> new_status then now_at else x.status_changed_at end,
    version = x.version + 1,
    attention_category = case when new_status = 'payment_needs_attention' then o.attention_category end,
    attention_message = case when new_status = 'payment_needs_attention' then o.attention_message end,
    payment_confirmed_at = case when confirmed then o.payment_confirmed_at end,
    lead_time_days_applied = case when confirmed then o.lead_time_days_applied end,
    lead_time_basis_applied = case when confirmed then o.lead_time_basis_applied end,
    earliest_delivery_date = case when confirmed then o.earliest_delivery_date end,
    delivery_date = case when new_status in ('ready_for_delivery', 'delivered') then o.delivery_date end,
    delivered_on = case when new_status = 'delivered' then o.delivered_on end
  where x.id = o.id returning * into o;
  return o;
end
$$;

create function private.stale_order(o public.orders) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('result', 'stale', 'status', o.status, 'version', o.version, 'last', (
    select jsonb_build_object('type', e.type, 'at', e.at, 'by', case e.actor_role when 'admin' then (select a.display_name from public.admins a where a.user_id = e.actor_id)
      when 'distributor' then 'the distributor' else 'the system' end)
    from public.order_events e where e.order_id = o.id order by e.id desc limit 1))
$$;

create function private.order_for_update(target uuid) returns public.orders
language plpgsql security definer set search_path = ''
as $$
declare
  o public.orders;
begin
  select * into o from public.orders where id = target for update;
  if o.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  return o;
end
$$;

create function private.order_done(target uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$ select jsonb_build_object('result', 'done', 'status', o.status, 'version', o.version) from public.orders o where o.id = target $$;

create function private.naira(kobo bigint) returns text
language sql immutable set search_path = ''
as $$ select '₦' || to_char(kobo / 100, 'FM999,999,999,999,999,990') || '.' || lpad((kobo % 100)::text, 2, '0') $$;

create function public.submit_payment(order_id uuid, idem_key uuid, amount_kobo bigint, payment_date date, payer text, bank_ref text, note text, file_paths text[]) returns jsonb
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
    return jsonb_build_object('result', case when s.request_hash = hash then 'submitted' else 'different' end, 'status', o.status);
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
    (o.buyer_snapshot ->> 'business_name') || ' sent a receipt for invoice ' || o.invoice_number || case when was_cancelled then '. The order is cancelled.' else '.' end,
    case when was_cancelled then '/orders/' || o.id else '/orders/' || o.id || '/review' end, now_at);
  perform private.order_email(o, case when was_cancelled then 'cancelled_receipt' else 'payment_submitted' end, s.id::text,
    'We received your receipt for ' || o.invoice_number,
    case when was_cancelled then 'Received. This order was cancelled. Do not pay. Charis will check.'
      else 'Receipt received, under review. Charis is checking its bank account. Do not pay again. Your payment is not confirmed until Charis finds it in its bank.' end,
    '/orders/' || o.id, now_at);
  return jsonb_build_object('result', 'submitted', 'status', o.status);
end
$$;

create function private.queue_order_admin_emails(o public.orders, template text, source text, subject text, body text, path text, now_at timestamptz) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  recipients text[];
  payload jsonb := jsonb_build_object('app', 'admin', 'path', path, 'subject', subject, 'text', body);
begin
  select s.notification_recipients into recipients from public.settings s;
  if cardinality(recipients) = 0 then
    insert into public.notification_jobs (distributor_id, order_id, audience, recipient, template, payload, source_id, status, created_at, last_error)
    values (o.distributor_id, o.id, 'admin', '', template, payload, source, 'failed', now_at, 'No notification recipients are set');
  else
    insert into public.notification_jobs (distributor_id, order_id, audience, recipient, template, payload, source_id, created_at)
    select o.distributor_id, o.id, 'admin', r, template, payload, source, now_at from unnest(recipients) r;
  end if;
end
$$;

create function private.confirm_order(o public.orders, by_admin uuid, short text, now_at timestamptz) returns public.orders
language plpgsql security definer set search_path = ''
as $$
declare
  s public.settings;
  i public.invoices := private.current_invoice(o.id);
  c public.payment_confirmations;
begin
  select * into s from public.settings where id = 1;
  insert into public.payment_confirmations (order_id, invoice_id, short_reason, confirmed_by, confirmed_at, lead_time_days, lead_time_basis)
  values (o.id, i.id, short, by_admin, now_at, s.lead_time_days, s.lead_time_basis) returning * into c;
  o.payment_confirmed_at := now_at;
  o.lead_time_days_applied := s.lead_time_days;
  o.lead_time_basis_applied := s.lead_time_basis;
  o.earliest_delivery_date := private.lagos_day(now_at) + s.lead_time_days;
  o := private.move_order(o, 'payment_confirmed', now_at);
  perform private.add_event(o.id, 'payment_confirmed', 'admin', 'customer', jsonb_build_object('earliest_delivery_date', o.earliest_delivery_date, 'lead_time_days', s.lead_time_days), now_at);
  perform private.order_email(o, 'payment_confirmed', c.id::text, 'Payment confirmed for ' || o.invoice_number,
    'Charis has confirmed your payment for order ' || o.order_number || '. Delivery is at least ' || s.lead_time_days || ' days after Charis confirms payment, from '
      || to_char(o.earliest_delivery_date, 'FMDD FMMonth YYYY') || '. Charis will set your date.', '/orders/' || o.id, now_at);
  return o;
end
$$;

create function private.new_invoice(o public.orders, new_total bigint, received bigint, reason text, adjustment_reason text, by_admin uuid, now_at timestamptz) returns public.invoices
language plpgsql security definer set search_path = ''
as $$
declare
  before public.invoices := private.current_invoice(o.id);
  i public.invoices;
  adjustment bigint := new_total - o.total_kobo;
begin
  update public.invoices set superseded_at = now_at where id = before.id;
  insert into public.invoices (order_id, version_no, issued_at, issued_by, reason, total_kobo, adjustment_kobo, adjustment_reason, received_at_issue_kobo, bank_snapshot)
  values (o.id, before.version_no + 1, now_at, by_admin, reason, new_total, adjustment, case when adjustment <> 0 then coalesce(adjustment_reason, before.adjustment_reason) end, received, private.ready_account())
  returning * into i;
  perform private.add_event(o.id, 'new_invoice', 'admin', 'customer', jsonb_build_object('version_no', i.version_no, 'total_kobo', i.total_kobo), now_at);
  return i;
end
$$;

create function private.ref_key(value text) returns text
language sql immutable set search_path = ''
as $$ select regexp_replace(upper(value), '[^A-Z0-9]', '', 'g') $$;

create type private.credit as (
  bank_txn_ref text, ref_key text, manual boolean, credit_date date, bank_amount_kobo bigint, amount_kobo bigint, payer text, statement_line text
);

create function private.read_credits(credits jsonb, manual_reason text, today date) returns private.credit[]
language plpgsql volatile set search_path = ''
as $$
declare
  list private.credit[] := '{}';
  c private.credit;
  x jsonb;
  n int := 0;
begin
  if jsonb_typeof(credits) is distinct from 'array' or jsonb_array_length(credits) not between 1 and 20 then perform private.refuse('credits', 'required'); end if;
  for x in select value from jsonb_array_elements(credits) loop
    c := null;
    c.bank_txn_ref := nullif(btrim(coalesce(x ->> 'bank_txn_ref', ''), E' \t\r\n'), '');
    c.manual := c.bank_txn_ref is null;
    if not c.manual then
      c.ref_key := private.ref_key(c.bank_txn_ref);
      if c.ref_key = '' or length(c.bank_txn_ref) > 60 then perform private.refuse('credits.' || n || '.bank_txn_ref', 'invalid'); end if;
    end if;
    if coalesce(x ->> 'credit_date', '') !~ '^\d{4}-\d{2}-\d{2}$' then perform private.refuse('credits.' || n || '.credit_date', 'required'); end if;
    begin
      c.credit_date := (x ->> 'credit_date')::date;
    exception when others then
      perform private.refuse('credits.' || n || '.credit_date', 'invalid');
    end;
    if c.credit_date > today then perform private.refuse('credits.' || n || '.credit_date', 'invalid'); end if;
    c.bank_amount_kobo := private.whole_number(x, 'bank_amount_kobo', 1, 100000000000000, true);
    c.amount_kobo := private.whole_number(x, 'amount_kobo', 1, 100000000000000, true);
    if c.amount_kobo > c.bank_amount_kobo then perform private.refuse('credits.' || n || '.amount_kobo', 'invalid'); end if;
    if c.manual then
      c.payer := private.require_text(x ->> 'payer', 'credits.' || n || '.payer', 120);
      c.statement_line := private.require_text(x ->> 'statement_line', 'credits.' || n || '.statement_line', 300);
      perform private.require_text(manual_reason, 'manual_reason', 500);
    end if;
    list := list || c;
    n := n + 1;
  end loop;
  return list;
end
$$;

create function private.lock_credits(keys text[]) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  k text;
begin
  for k in select distinct x from unnest(keys) x order by x loop
    perform pg_advisory_xact_lock(hashtextextended(k, 0));
  end loop;
end
$$;

create function private.credit_keys(c private.credit) returns text[]
language sql immutable set search_path = ''
as $$
  select array_remove(array['ref:' || c.ref_key, 'day:' || c.credit_date || ':' || c.bank_amount_kobo], null)
$$;

create function private.check_credits(target uuid, list private.credit[], without uuid, shared_with uuid[], shared_reason text, similar_to uuid[], similar_reason text) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  c private.credit;
  others jsonb;
  used bigint;
  whole bigint;
begin
  for n in 1 .. cardinality(list) loop
    c := list[n];
    if not c.manual then
      if exists (select 1 from public.payment_credits x where x.order_id = target and x.voided_at is null and x.id is distinct from without and x.ref_key = c.ref_key)
        or exists (select 1 from unnest(list) with ordinality l(a, b, d, e, f, g, h, i, k) where l.k <> n and l.b = c.ref_key) then
        return jsonb_build_object('result', 'reference_twice', 'credit', n - 1);
      end if;
      select jsonb_agg(jsonb_build_object('order_id', o.id, 'invoice_number', o.invoice_number, 'used_kobo', x.amount_kobo, 'whole_kobo', x.bank_amount_kobo) order by o.invoice_number) into others
      from public.payment_credits x join public.orders o on o.id = x.order_id
      where x.voided_at is null and x.ref_key = c.ref_key and x.order_id <> target;
      if others is not null then
        select sum(x.amount_kobo), min(x.bank_amount_kobo) into used, whole
        from public.payment_credits x where x.voided_at is null and x.ref_key = c.ref_key and x.order_id <> target
          and not exists (select 1 from public.order_closures k where k.order_id = x.order_id and k.kind = 'refunded' and k.reopened_at is null);
        if exists (select 1 from jsonb_array_elements(others) y where not (y ->> 'order_id')::uuid = any (coalesce(shared_with, '{}')))
          or coalesce(btrim(shared_reason), '') = '' then
          return jsonb_build_object('result', 'reference_used', 'credit', n - 1, 'orders', others, 'left_kobo', greatest(least(coalesce(whole, c.bank_amount_kobo), c.bank_amount_kobo) - coalesce(used, 0), 0));
        end if;
        if coalesce(used, 0) + c.amount_kobo > least(coalesce(whole, c.bank_amount_kobo), c.bank_amount_kobo) then
          return jsonb_build_object('result', 'over_credit', 'credit', n - 1, 'orders', others, 'left_kobo', greatest(least(coalesce(whole, c.bank_amount_kobo), c.bank_amount_kobo) - coalesce(used, 0), 0));
        end if;
      end if;
    end if;
    if c.manual and coalesce(btrim(similar_reason), '') = '' and (
      exists (select 1 from public.payment_credits x where x.order_id = target and x.voided_at is null and x.id is distinct from without and x.manual
        and x.credit_date = c.credit_date and x.bank_amount_kobo = c.bank_amount_kobo)
      or exists (select 1 from unnest(list) with ordinality l(a, b, d, e, f, g, h, i, k) where l.k <> n and l.d and l.e = c.credit_date and l.f = c.bank_amount_kobo)) then
      return jsonb_build_object('result', 'similar_here', 'credit', n - 1);
    end if;
    select jsonb_agg(distinct jsonb_build_object('order_id', o.id, 'invoice_number', o.invoice_number)) into others
    from public.payment_credits x join public.orders o on o.id = x.order_id
    where x.voided_at is null and x.order_id <> target and x.credit_date = c.credit_date and x.bank_amount_kobo = c.bank_amount_kobo and (x.manual or c.manual);
    if others is not null and (exists (select 1 from jsonb_array_elements(others) y where not (y ->> 'order_id')::uuid = any (coalesce(similar_to, '{}')))
      or coalesce(btrim(similar_reason), '') = '') then
      return jsonb_build_object('result', 'similar', 'credit', n - 1, 'orders', others);
    end if;
  end loop;
  return null;
end
$$;

create function private.save_credits(target uuid, list private.credit[], manual_reason text, shared_with uuid[], shared_reason text, similar_to uuid[], similar_reason text, by_admin uuid, corrects uuid, now_at timestamptz) returns void
language sql security definer set search_path = ''
as $$
  insert into public.payment_credits (order_id, bank_txn_ref, ref_key, manual, manual_reason, credit_date, bank_amount_kobo, amount_kobo, payer, statement_line,
    shared_with, shared_reason, similar_to, similar_reason, bank_checked, by, at, corrects)
  select target, c.bank_txn_ref, c.ref_key, c.manual, case when c.manual then btrim(manual_reason) end, c.credit_date, c.bank_amount_kobo, c.amount_kobo, c.payer, c.statement_line,
    coalesce(shared_with, '{}'), nullif(btrim(shared_reason), ''), coalesce(similar_to, '{}'), nullif(btrim(similar_reason), ''), true, by_admin, now_at, corrects
  from unnest(list) c
$$;

create function public.record_payment(order_id uuid, expected_version int, invoice_id uuid, credits jsonb, decision text, adjustment_reason text,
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
  list := private.read_credits(credits, manual_reason, private.lagos_day(now_at));
  message := private.optional_text(customer_message, 'customer_message', 1000);
  note := private.optional_text(internal_note, 'internal_note', 2000);
  select array_agg(k) into keys from unnest(list) c, unnest(private.credit_keys(c)) k;
  perform private.lock_credits(keys);
  refusal := private.check_credits(o.id, list, null, shared_with, shared_reason, similar_to, similar_reason);
  if refusal is not null then return refusal || jsonb_build_object('version', o.version); end if;
  select * into m from private.money(o.id);
  net := m.received - m.refunded + (select sum(c.amount_kobo) from unnest(list) c)::bigint;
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
  perform private.add_event(o.id, 'money_recorded', 'admin', 'internal', jsonb_build_object('amount_kobo', (select sum(c.amount_kobo) from unnest(list) c), 'decision', decision,
    'manual', (select bool_or(c.manual) from unnest(list) c)), now_at);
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

create function public.flag_payment(order_id uuid, expected_version int, reason_category text, customer_message text, internal_note text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  o public.orders := private.order_for_update(flag_payment.order_id);
  s public.payment_submissions;
  now_at timestamptz;
  message text;
  note text;
  review bigint;
begin
  if o.version is distinct from expected_version or o.status <> 'payment_under_review' then return private.stale_order(o); end if;
  if reason_category is null or reason_category not in ('no_payment_found', 'wrong_receipt', 'other') then perform private.refuse('reason_category', 'required'); end if;
  message := private.require_text(customer_message, 'customer_message', 1000);
  note := private.optional_text(internal_note, 'internal_note', 2000);
  now_at := private.clock_now();
  select * into s from public.payment_submissions x where x.order_id = o.id order by x.submitted_at desc limit 1;
  insert into public.payment_reviews (order_id, submission_id, outcome, reason_category, reason, customer_message, by, at)
  values (o.id, s.id, 'flagged', flag_payment.reason_category, note, message, a.user_id, now_at) returning id into review;
  o.attention_category := flag_payment.reason_category;
  o.attention_message := message;
  o := private.move_order(o, 'payment_needs_attention', now_at);
  perform private.add_event(o.id, 'payment_flagged', 'admin', 'customer', jsonb_build_object('category', flag_payment.reason_category, 'message', message), now_at);
  perform private.order_email(o, case when flag_payment.reason_category = 'no_payment_found' then 'money_requested' else 'receipt_requested' end, review::text,
    'Payment needs attention for ' || o.invoice_number,
    case flag_payment.reason_category when 'no_payment_found' then 'We can''t find your payment for order ' || o.order_number || '. If you have paid, do not pay again: send another receipt. Check the portal before paying.'
      when 'wrong_receipt' then 'Charis needs another receipt for order ' || o.order_number || '. Do not pay again.'
      else 'Charis needs to speak to you about the payment for order ' || o.order_number || '. Do not pay again.' end
    || E'\n\nFrom Charis: ' || message, '/orders/' || o.id, now_at);
  return private.order_done(o.id);
end
$$;

create function public.go_ahead_short(order_id uuid, expected_version int, reason text, customer_message text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  o public.orders;
  now_at timestamptz;
  why text;
  message text;
begin
  perform 1 from public.settings where id = 1 for share;
  o := private.order_for_update(go_ahead_short.order_id);
  if o.version is distinct from expected_version or o.status <> 'payment_needs_attention' or o.attention_category <> 'short_payment' then return private.stale_order(o); end if;
  why := private.require_text(reason, 'reason', 500);
  message := private.require_text(customer_message, 'customer_message', 1000);
  now_at := private.clock_now();
  insert into public.payment_reviews (order_id, outcome, reason, customer_message, by, at) values (o.id, 'went_ahead', why, message, a.user_id, now_at);
  o := private.confirm_order(o, a.user_id, why, now_at);
  perform private.add_event(o.id, 'went_ahead', 'admin', 'customer', jsonb_build_object('message', message), now_at);
  return private.order_done(o.id);
end
$$;

create function public.correct_payment(credit_id uuid, expected_version int, details jsonb, shared_with uuid[], shared_reason text, similar_to uuid[], similar_reason text,
  manual_reason text, reason text, bank_checked boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  o public.orders;
  old public.payment_credits;
  list private.credit[];
  refusal jsonb;
  why text;
  now_at timestamptz;
begin
  o := private.order_for_update((select c.order_id from public.payment_credits c where c.id = correct_payment.credit_id));
  select * into old from public.payment_credits c where c.id = correct_payment.credit_id for update;
  if o.version is distinct from expected_version or old.voided_at is not null or o.status = 'cancelled' then return private.stale_order(o); end if;
  if bank_checked is not true then perform private.refuse('bank_checked', 'required'); end if;
  why := private.require_text(reason, 'reason', 500);
  now_at := private.clock_now();
  list := private.read_credits(jsonb_build_array(details), manual_reason, private.lagos_day(now_at));
  perform private.lock_credits(private.credit_keys(list[1]) || private.credit_keys(row(old.bank_txn_ref, old.ref_key, old.manual, old.credit_date, old.bank_amount_kobo, old.amount_kobo, old.payer, old.statement_line)::private.credit));
  refusal := private.check_credits(o.id, list, old.id, shared_with, shared_reason, similar_to, similar_reason);
  if refusal is not null then return refusal || jsonb_build_object('version', o.version); end if;
  if (select m.received - old.amount_kobo + list[1].amount_kobo < m.refunded from private.money(o.id) m) then perform private.refuse('credits.0.amount_kobo', 'invalid'); end if;
  update public.payment_credits c set voided_at = now_at, correction_reason = why where c.id = old.id;
  perform private.save_credits(o.id, list, manual_reason, shared_with, shared_reason, similar_to, similar_reason, a.user_id, old.id, now_at);
  insert into public.payment_reviews (order_id, outcome, reason, by, at) values (o.id, 'corrected', why, a.user_id, now_at);
  o := private.move_order(o, o.status, now_at);
  perform private.add_event(o.id, 'payment_corrected', 'admin', 'internal', jsonb_build_object('reason', why, 'from_kobo', old.amount_kobo, 'to_kobo', list[1].amount_kobo), now_at);
  return private.order_done(o.id);
end
$$;

create function public.void_payment(credit_id uuid, expected_version int, reason text, customer_message text) returns jsonb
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
  perform private.order_email(o, 'confirmation_withdrawn', review::text, 'Charis is checking your payment for ' || o.invoice_number,
    'Charis is checking the payment for order ' || o.order_number || E' again. You do not need to do anything now.\n\nFrom Charis: ' || message, '/orders/' || o.id, now_at);
  return private.order_done(o.id);
end
$$;

create function private.closing_email(o public.orders, now_at timestamptz) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  c public.order_closures;
  m record;
  job uuid;
begin
  select * into c from public.order_closures x where x.order_id = o.id and x.reopened_at is null;
  select * into m from private.money(o.id);
  insert into public.notification_jobs (distributor_id, order_id, audience, recipient, template, payload, source_id, created_at)
  select d.id, o.id, 'distributor', d.email, case c.kind when 'unpaid' then 'order_cancelled' else 'order_refunded' end,
    jsonb_build_object('app', 'portal', 'path', '/orders/' || o.id,
      'subject', case c.kind when 'unpaid' then 'Order cancelled: ' else 'Order cancelled and refunded: ' end || o.order_number,
      'text', 'Dear ' || d.contact_name || E',\n\n' || case c.kind when 'unpaid' then 'Order ' || o.order_number || ' is cancelled. Do not pay.'
        else 'Order ' || o.order_number || ' is cancelled and refunded. Do not pay. Amount refunded: ' || private.naira(m.refunded) || '.' end || E'\n\nFrom Charis: ' || c.customer_message),
    c.id::text, now_at
  from public.distributors d where d.id = o.distributor_id
  returning id into job;
  return job;
end
$$;

create function public.cancel_order(order_id uuid, expected_version int, reason text, customer_message text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  o public.orders := private.order_for_update(cancel_order.order_id);
  why text;
  message text;
  now_at timestamptz;
begin
  if o.version is distinct from expected_version or o.status not in ('awaiting_payment', 'payment_needs_attention')
    or (select m.received from private.money(o.id) m) > 0 then
    return private.stale_order(o);
  end if;
  why := private.require_text(reason, 'reason', 500);
  message := private.require_text(customer_message, 'customer_message', 1000);
  now_at := private.clock_now();
  insert into public.order_closures (order_id, kind, reason, customer_message, by, at) values (o.id, 'unpaid', why, message, a.user_id, now_at);
  o := private.move_order(o, 'cancelled', now_at);
  perform private.add_event(o.id, 'cancelled', 'admin', 'customer', jsonb_build_object('message', message), now_at);
  perform private.add_event(o.id, 'cancel_reason', 'admin', 'internal', jsonb_build_object('reason', why), now_at);
  perform private.closing_email(o, now_at);
  return private.order_done(o.id);
end
$$;

create function public.record_refund(order_id uuid, expected_version int, amount_kobo bigint, refund_date date, note text, close boolean, reason text, customer_message text) returns jsonb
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
      'Charis has recorded a refund of ' || private.naira(r.amount_kobo) || ' for order ' || o.order_number || E'.\n\nFrom Charis: ' || message, '/orders/' || o.id, now_at);
  end if;
  return private.order_done(o.id);
end
$$;

create function public.reopen_order(order_id uuid, expected_version int, reason text, customer_message text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  o public.orders := private.order_for_update(reopen_order.order_id);
  c public.order_closures;
  why text;
  message text;
  now_at timestamptz;
  to_status text;
begin
  select * into c from public.order_closures x where x.order_id = o.id and x.reopened_at is null;
  if o.version is distinct from expected_version or o.status <> 'cancelled' or c.kind <> 'unpaid' then return private.stale_order(o); end if;
  why := private.require_text(reason, 'reason', 500);
  message := private.require_text(customer_message, 'customer_message', 1000);
  now_at := private.clock_now();
  to_status := case when exists (select 1 from public.payment_submissions s where s.order_id = o.id) then 'payment_under_review' else 'awaiting_payment' end;
  update public.order_closures x set reopened_by = a.user_id, reopened_at = now_at where x.id = c.id;
  insert into public.payment_reviews (order_id, outcome, reason, customer_message, by, at) values (o.id, 'reopened', why, message, a.user_id, now_at);
  o := private.move_order(o, to_status, now_at);
  perform private.add_event(o.id, 'reopened', 'admin', 'customer', jsonb_build_object('message', message), now_at);
  perform private.add_event(o.id, 'reopen_reason', 'admin', 'internal', jsonb_build_object('reason', why), now_at);
  perform private.order_email(o, 'order_reopened', c.id::text || ':' || to_status, 'Order reopened: ' || o.order_number,
    'Charis has reopened order ' || o.order_number || case when to_status = 'payment_under_review' then '. Charis is checking your receipt. Do not pay again.' else '. Check the portal before paying.' end
      || E'\n\nFrom Charis: ' || message, '/orders/' || o.id, now_at);
  return private.order_done(o.id);
end
$$;

create function public.issue_revised_invoice(order_id uuid, expected_version int, reason text, customer_message text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  o public.orders;
  i public.invoices;
  m record;
  why text;
  message text;
  now_at timestamptz;
begin
  perform 1 from private.bank_account_lock for share;
  perform 1 from public.settings where id = 1 for share;
  o := private.order_for_update(issue_revised_invoice.order_id);
  i := private.current_invoice(o.id);
  if o.version is distinct from expected_version or not private.payable(o) then return private.stale_order(o); end if;
  if not private.bank_ready() then return jsonb_build_object('result', 'bank_not_ready', 'version', o.version); end if;
  if private.account_allowed(i.bank_snapshot) then return private.stale_order(o); end if;
  why := private.require_text(reason, 'reason', 500);
  message := private.require_text(customer_message, 'customer_message', 1000);
  now_at := private.clock_now();
  select * into m from private.money(o.id);
  i := private.new_invoice(o, i.total_kobo, m.received - m.refunded, why, i.adjustment_reason, a.user_id, now_at);
  if o.status = 'payment_needs_attention' then o.attention_message := message; end if;
  o := private.move_order(o, o.status, now_at);
  perform private.add_event(o.id, 'invoice_revised', 'admin', 'customer', jsonb_build_object('message', message), now_at);
  return private.order_done(o.id);
end
$$;

create function public.notify_can_pay(order_id uuid, expected_version int) returns jsonb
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
    'Your invoice ' || o.invoice_number || ' for order ' || o.order_number || ' is ready to pay. Sign in to the portal to see how. Always check the portal before paying. Charis never sends account details by email.',
    '/orders/' || o.id || '/invoice', now_at);
  return private.order_done(o.id);
end
$$;

create function public.add_staff_note(note_id uuid, order_id uuid, note text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  now_at timestamptz;
begin
  if note_id is null or not exists (select 1 from public.orders o where o.id = add_staff_note.order_id) then raise exception 'not_found' using errcode = 'P0001'; end if;
  now_at := private.clock_now();
  insert into public.staff_notes (id, order_id, note, by, at)
  values (note_id, add_staff_note.order_id, private.require_text(add_staff_note.note, 'note', 2000), a.user_id, now_at) on conflict do nothing;
  if found then perform private.add_event(add_staff_note.order_id, 'staff_note', 'admin', 'internal', jsonb_build_object('note', btrim(add_staff_note.note)), now_at); end if;
  return found;
end
$$;

create or replace function private.after_bank_change(now_at timestamptz) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  o public.orders;
begin
  for o in select x.* from public.orders x join public.invoices i on i.order_id = x.id and i.superseded_at is null
    where private.payable(x) and not private.account_allowed(i.bank_snapshot) order by x.id loop
    perform private.order_email(o, 'do_not_pay', (private.current_invoice(o.id)).id::text, 'Do not pay invoice ' || o.invoice_number || ' yet',
      'Charis is updating its bank details. Do not pay invoice ' || o.invoice_number || ' until you receive a new invoice.', '/orders/' || o.id, now_at);
  end loop;
end
$$;

grant execute on function public.receipt_file(uuid) to service_role;
grant execute on function
  public.can_read_receipt(uuid),
  public.submit_payment(uuid, uuid, bigint, date, text, text, text, text[]),
  public.record_payment(uuid, int, uuid, jsonb, text, text, uuid[], text, uuid[], text, text, text, text, boolean),
  public.flag_payment(uuid, int, text, text, text),
  public.go_ahead_short(uuid, int, text, text),
  public.correct_payment(uuid, int, jsonb, uuid[], text, uuid[], text, text, text, boolean),
  public.void_payment(uuid, int, text, text),
  public.cancel_order(uuid, int, text, text),
  public.record_refund(uuid, int, bigint, date, text, boolean, text, text),
  public.reopen_order(uuid, int, text, text),
  public.issue_revised_invoice(uuid, int, text, text),
  public.notify_can_pay(uuid, int),
  public.add_staff_note(uuid, uuid, text)
to authenticated;
