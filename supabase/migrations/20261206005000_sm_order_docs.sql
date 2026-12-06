alter table public.sm_orders add column lpo_number text check (lpo_number is null or (lpo_number = btrim(lpo_number) and length(lpo_number) between 1 and 60));
alter table public.sm_invoices add column lpo_number text, add column charis_tin text;
alter table public.settings add column charis_tin text check (charis_tin is null or (charis_tin = btrim(charis_tin) and length(charis_tin) between 1 and 40));

drop trigger keep_fixed on public.sm_orders;
create trigger keep_fixed before update or delete on public.sm_orders for each row execute function private.keep_fixed(
  'status,delivery_date,delivered_on,received_by,delivery_charge_kobo,distributor_part_kobo,distributor_id,forfeited_closed_at,forfeited_close_event,forfeited_unlinked_at,forfeited_unlink_event,written_off_at,written_off_kobo,write_off_reason,version,updated_at,lpo_number');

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
    delivered_on_at_issue, written_off_at_issue_kobo, lpo_number, charis_tin)
  values (o.id, coalesce(before.version_no, 0) + 1, now_at, by_admin, reason, distributor_reason, cancelled, lines, total, margin, received, bank,
    o.delivered_on, coalesce(o.written_off_kobo, 0), o.lpo_number, (select s.charis_tin from public.settings s where s.id = 1))
  returning * into i;
  perform private.sm_event(o.account_id, o.id, null, null, null, 'invoice_issued', 'distributor', jsonb_build_object('version_no', i.version_no, 'total_kobo', i.total_kobo,
    'distributor_reason', distributor_reason), now_at);
  return i;
end
$$;

create or replace view public.admin_sm_stale_copies with (security_invoker = true) as
  select o.id as order_id, i.id as invoice_id, i.version_no, i.issued_at, i.received_at_issue_kobo, m.received as received_kobo,
    case when i.received_at_issue_kobo <> m.received then 'money' when i.lpo_number is distinct from o.lpo_number then 'lpo' else 'bank' end as cause
  from public.sm_orders o join public.sm_invoices i on i.order_id = o.id and i.superseded_at is null
    cross join lateral public.sm_money(o.id) m
  where (select public.is_admin()) and o.status <> 'cancelled' and o.written_off_at is null and not i.cancelled
    and (i.received_at_issue_kobo <> m.received or i.lpo_number is distinct from o.lpo_number or (m.balance < 0 and not m.bank_ok));

create or replace function public.can_read_sm_invoice(id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_admin() and exists (
    select 1 from public.sm_invoices i join public.sm_orders o on o.id = i.order_id
    where i.id = can_read_sm_invoice.id and i.superseded_at is null and i.pdf_status = 'ready'
      and (private.sm_balance(o) >= 0 or (i.bank_snapshot is not null and private.account_allowed(i.bank_snapshot)))
      and o.written_off_at is null
      and (o.status = 'cancelled' or i.cancelled or (i.received_at_issue_kobo = private.sm_received(o.id) and i.lpo_number is not distinct from o.lpo_number)))
$$;

create or replace function public.sm_invoice_for_pdf(id uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('id', i.id, 'kind', 'supermarket', 'order_number', o.order_number, 'invoice_number', o.invoice_number, 'version_no', i.version_no,
    'issued_at', i.issued_at, 'cancelled', i.cancelled, 'account', o.account_snapshot, 'branch', o.branch_snapshot, 'seller', o.seller_snapshot,
    'lines', i.lines, 'total_kobo', i.total_kobo, 'received_kobo', i.received_at_issue_kobo, 'due_kobo', greatest(i.total_kobo - i.received_at_issue_kobo - coalesce(i.written_off_at_issue_kobo, 0), 0),
    'bank', i.bank_snapshot, 'delivered_on', private.sm_delivered_at_issue(i), 'pdf_status', i.pdf_status, 'lpo_number', i.lpo_number, 'charis_tin', i.charis_tin,
    'first_issued_at', (select f.issued_at from public.sm_invoices f where f.order_id = o.id and f.version_no = 1),
    'previous', (select jsonb_build_object('version_no', p.version_no, 'issued_at', p.issued_at, 'cancelled', p.cancelled, 'total_kobo', p.total_kobo,
        'received_kobo', p.received_at_issue_kobo, 'lpo_number', p.lpo_number,
        'lines', (select coalesce(jsonb_agg(jsonb_build_object('product_name', x ->> 'product_name', 'variant_label', x ->> 'variant_label', 'ordering_unit', x ->> 'ordering_unit',
          'units_per_ordering_unit', (x ->> 'units_per_ordering_unit')::int, 'qty', (x ->> 'qty')::int, 'sm_unit_price_kobo', (x ->> 'sm_unit_price_kobo')::bigint)), '[]')
          from jsonb_array_elements(p.lines) x))
      from public.sm_invoices p where p.order_id = o.id and p.version_no = i.version_no - 1))
  from public.sm_invoices i join public.sm_orders o on o.id = i.order_id where i.id = sm_invoice_for_pdf.id
$$;
revoke all on function public.sm_invoice_for_pdf(uuid) from public, anon, authenticated;
grant execute on function public.sm_invoice_for_pdf(uuid) to service_role;

drop function public.create_sm_order(uuid, uuid, uuid, jsonb, bigint, bigint, jsonb, uuid, int);

create function public.create_sm_order(idem_key uuid, account_id uuid, outlet_id uuid, lines jsonb, delivery_charge bigint, distributor_part bigint,
  shown_prices jsonb, shown_distributor uuid, shown_branch_version int, lpo_number text default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  lpo text := private.optional_text(lpo_number, 'lpo_number', 60);
  hash text := md5((jsonb_build_object('account_id', account_id, 'outlet_id', outlet_id, 'lines', lines, 'charge', delivery_charge, 'part', distributor_part)
    || case when lpo is null then '{}'::jsonb else jsonb_build_object('lpo_number', lpo) end)::text);
  found public.sm_orders;
  a public.sm_accounts;
  b public.sm_branches;
  ol public.outlets;
  d public.distributors;
  o public.sm_orders;
  r record;
  n int := 0;
  seen jsonb;
  sp bigint;
  dp bigint;
  seller jsonb := private.sm_seller();
  now_at timestamptz := private.clock_now();
begin
  if idem_key is null then perform private.refuse('idem_key', 'required'); end if;
  perform pg_advisory_xact_lock(hashtextextended('sm_order:' || idem_key::text, 0));
  select * into found from public.sm_orders x where x.idempotency_key = idem_key;
  if found.id is not null then
    if found.request_hash <> hash then return jsonb_build_object('result', 'key_reused'); end if;
    return private.sm_done(found) || jsonb_build_object('invoice_number', found.invoice_number, 'replayed', true, 'entered_at', found.created_at);
  end if;
  if jsonb_typeof(shown_prices) is distinct from 'object' then perform private.refuse('shown_prices', 'required'); end if;
  select * into b from public.sm_branches x where x.outlet_id = create_sm_order.outlet_id;
  d := private.sm_lock_distributor(b.distributor_id, false);
  select * into a from public.sm_accounts x where x.id = create_sm_order.account_id for share;
  if a.id is null or a.status <> 'active' then perform private.refuse('account_id', 'not_active'); end if;
  select * into b from public.sm_branches x where x.outlet_id = create_sm_order.outlet_id for share;
  if b.outlet_id is null or b.account_id <> a.id then perform private.refuse('outlet_id', 'not_a_branch'); end if;
  if b.distributor_id is distinct from d.id or b.version is distinct from shown_branch_version or (case when d.approval_status = 'approved' then d.id end) is distinct from shown_distributor then
    return jsonb_build_object('result', 'changed', 'what', 'branch');
  end if;
  for r in select * from private.sm_read_lines(lines) loop
    seen := shown_prices -> r.variant_id::text;
    select x.price_kobo into sp from public.variant_sm_prices x where x.variant_id = r.variant_id for share;
    select x.price_kobo into dp from public.variant_prices x where x.variant_id = r.variant_id for share;
    if seen is null or jsonb_typeof(seen) <> 'object' or (seen ->> 'sm')::bigint is distinct from sp or (seen ->> 'dist')::bigint is distinct from dp then
      return jsonb_build_object('result', 'changed', 'what', 'price');
    end if;
  end loop;
  select * into ol from public.outlets x where x.id = b.outlet_id;
  if private.sm_branch_problem(ol) is not null then perform private.refuse('outlet_id', 'branch_incomplete'); end if;
  if seller ->> 'legal_name' is null then raise exception 'seller_not_ready' using errcode = 'P0001'; end if;
  insert into public.sm_orders (account_id, outlet_id, idempotency_key, request_hash, distributor_id, delivery_charge_kobo, distributor_part_kobo,
    account_snapshot, branch_snapshot, seller_snapshot, entered_by, created_at, updated_at, lpo_number)
  values (a.id, b.outlet_id, idem_key, hash, case when d.approval_status = 'approved' then d.id end, 0, 0,
    jsonb_build_object('account_ref', a.account_ref, 'name', a.name, 'billing_mode', a.billing_mode, 'contact_name', a.contact_name,
      'phone', a.phone_e164, 'email', a.email, 'billing_address', a.billing_address, 'state', a.state),
    jsonb_build_object('name', ol.name, 'branch_label', ol.branch_label, 'address', ol.address, 'area', ol.area, 'phone', ol.phone_e164,
      'town', (select t.name from public.outlet_towns t where t.id = ol.town_id), 'state', (select t.state from public.outlet_towns t where t.id = ol.town_id)),
    seller, me.user_id, now_at, now_at, lpo)
  returning * into o;
  for r in select * from private.sm_read_lines(lines) loop
    n := n + 1;
    perform private.sm_add_line(o.id, n, r.variant_id, r.qty);
  end loop;
  perform private.sm_issue(o, null, null, false, me.user_id, now_at);
  perform private.sm_check_part(o, delivery_charge, distributor_part);
  update public.sm_orders x set delivery_charge_kobo = delivery_charge, distributor_part_kobo = distributor_part where x.id = o.id returning * into o;
  perform private.sm_event(a.id, o.id, b.outlet_id, o.distributor_id, null, 'order_entered', 'internal',
    jsonb_build_object('delivery_charge_kobo', delivery_charge, 'distributor_part_kobo', distributor_part, 'lpo_number', lpo), now_at);
  return private.sm_done(o) || jsonb_build_object('invoice_number', o.invoice_number);
end
$$;

revoke all on function public.create_sm_order(uuid, uuid, uuid, jsonb, bigint, bigint, jsonb, uuid, int, text) from public, anon, authenticated, service_role;
grant execute on function public.create_sm_order(uuid, uuid, uuid, jsonb, bigint, bigint, jsonb, uuid, int, text) to authenticated;

create function public.set_sm_lpo_number(id uuid, expected_version int, lpo_number text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  o public.sm_orders := private.sm_order_for_update(set_sm_lpo_number.id);
  lpo text := private.optional_text(lpo_number, 'lpo_number', 60);
  was text;
  now_at timestamptz := private.clock_now();
begin
  if o.version is distinct from expected_version then return private.sm_stale(o); end if;
  perform private.sm_no_money_changes(o);
  if o.lpo_number is not distinct from lpo then return private.sm_done(o); end if;
  was := o.lpo_number;
  update public.sm_orders x set lpo_number = lpo, version = x.version + 1, updated_at = now_at where x.id = o.id returning * into o;
  perform private.sm_event(o.account_id, o.id, null, null, null, 'lpo_number_set', 'internal', jsonb_build_object('lpo_number', lpo, 'was', was), now_at);
  return private.sm_done(o);
end
$$;

revoke all on function public.set_sm_lpo_number(uuid, int, text) from public, anon, authenticated, service_role;
grant execute on function public.set_sm_lpo_number(uuid, int, text) to authenticated;

create function private.sm_receipt_ok(o public.sm_orders) returns boolean
language sql stable security definer set search_path = ''
as $$
  select o.status <> 'cancelled' and o.written_off_at is null and private.sm_total(o.id) > 0 and private.sm_balance(o) = 0
    and exists (select 1 from public.sm_invoices i where i.order_id = o.id and i.superseded_at is null and not i.cancelled and i.lpo_number is not distinct from o.lpo_number)
    and not exists (select 1 from public.sm_refunds r where r.order_id = o.id and r.voided_at is null)
    and not exists (select 1 from public.sm_credit_moves m where m.from_order_id = o.id and m.voided_at is null)
$$;

create function public.can_read_sm_receipt(id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select public.is_admin() and coalesce((select private.sm_receipt_ok(o) from public.sm_orders o where o.id = can_read_sm_receipt.id), false) $$;

revoke all on function public.can_read_sm_receipt(uuid) from public, anon, authenticated, service_role;
grant execute on function public.can_read_sm_receipt(uuid) to authenticated;

create function public.sm_receipt_for_pdf(id uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('id', o.id, 'kind', 'supermarket_receipt', 'order_number', o.order_number, 'invoice_number', o.invoice_number, 'version_no', i.version_no,
    'lpo_number', i.lpo_number, 'charis_tin', (select s.charis_tin from public.settings s where s.id = 1),
    'account', o.account_snapshot, 'branch', o.branch_snapshot, 'seller', o.seller_snapshot,
    'total_kobo', i.total_kobo, 'paid_kobo', private.sm_received(o.id), 'payments', p.rows, 'paid_in_full_on', p.last, 'made_at', private.clock_now())
  from public.sm_orders o join public.sm_invoices i on i.order_id = o.id and i.superseded_at is null
    cross join lateral (
      select coalesce(jsonb_agg(jsonb_build_object('on', x.on_day, 'method', x.method, 'reference', x.reference, 'amount_kobo', x.amount) order by x.on_day, x.at), '[]') as rows, max(x.on_day) as last
      from (
        select y.received_on as on_day, y.at, y.method,
          case y.method when 'transfer' then nullif(btrim(y.bank_txn_ref), '') when 'cheque' then nullif(btrim(coalesce(y.cheque_bank, '') || ' ' || coalesce(y.cheque_number, '')), '') end as reference,
          y.amount_kobo as amount
        from public.sm_payments y where y.order_id = o.id and y.voided_at is null
        union all
        select private.lagos_day(m.at), m.at, 'credit', (select f.invoice_number from public.sm_orders f where f.id = m.from_order_id), m.amount_kobo
        from public.sm_credit_moves m where m.to_order_id = o.id and m.voided_at is null) x) p
  where o.id = sm_receipt_for_pdf.id and private.sm_receipt_ok(o)
$$;

revoke all on function public.sm_receipt_for_pdf(uuid) from public, anon, authenticated, service_role;
grant execute on function public.sm_receipt_for_pdf(uuid) to service_role;

create or replace view public.admin_sm_orders with (security_invoker = true) as
  select o.id, o.order_number, o.invoice_number, o.account_id, a.name as account_name, a.account_ref, a.state as account_state, o.outlet_id,
    o.branch_snapshot ->> 'name' as branch_name, o.branch_snapshot ->> 'branch_label' as branch_label, o.branch_snapshot ->> 'town' as branch_town,
    o.branch_snapshot ->> 'address' as branch_address, o.branch_snapshot ->> 'phone' as branch_phone,
    o.distributor_id, d.business_name as distributor_name, d.dealer_ref, d.approval_status as distributor_status,
    o.status, o.delivery_date, o.delivered_on, o.received_by, o.delivery_charge_kobo, o.distributor_part_kobo,
    o.written_off_at, o.written_off_kobo, o.write_off_reason, o.forfeited_closed_at, o.forfeited_unlinked_at,
    m.total as invoice_total_kobo, m.margin as margin_kobo, m.received as received_kobo, m.balance as balance_kobo, m.payment_status,
    m.share as share_kobo, m.paid_out as paid_out_kobo, m.owed as share_owed_kobo, m.share_status, m.cause as forfeit_cause, m.complete,
    m.money_recorded, m.days_since as days_since_delivery, m.bank_ok, m.distributor_reason,
    (select i.pdf_status = 'pending' from public.sm_invoices i where i.order_id = o.id and i.superseded_at is null) as pdf_pending,
    exists (select 1 from public.admin_sm_stale_copies s where s.order_id = o.id) as needs_new_version,
    (select a2.display_name from public.admins a2 where a2.user_id = o.entered_by) as entered_by_name,
    o.delivery_date < public.sm_today() and o.status = 'scheduled' as late,
    o.entered_by, o.created_at, o.updated_at, o.version,
    coalesce((select sum(case s.kind when 'share' then s.amount_kobo else -s.amount_kobo end) from public.sm_adjustment_settlements s
      where s.order_id = o.id and s.undone_at is null), 0)::bigint as settled_kobo,
    o.lpo_number, public.can_read_sm_receipt(o.id) as receipt_ok
  from public.sm_orders o join public.sm_accounts a on a.id = o.account_id left join public.distributors d on d.id = o.distributor_id
    cross join lateral public.sm_money(o.id) m
  where (select public.is_admin());

create or replace function public.update_settings(fields jsonb, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  s public.settings;
  recipients text[];
  r text;
  days int;
begin
  select * into s from public.settings where id = 1 for update;
  if s.version is distinct from expected_version then
    return jsonb_build_object('result', 'stale', 'version', s.version);
  end if;
  if jsonb_typeof(fields -> 'lead_time_days') is distinct from 'number' or (fields ->> 'lead_time_days') !~ '^[0-9]{1,3}$' then
    raise exception 'invalid_fields' using errcode = 'P0001', detail = '{"lead_time_days": "invalid"}';
  end if;
  days := (fields ->> 'lead_time_days')::int;
  if days < 7 then
    raise exception 'invalid_fields' using errcode = 'P0001', detail = '{"lead_time_days": "invalid"}';
  end if;
  if jsonb_typeof(fields -> 'notification_recipients') is distinct from 'array' then
    raise exception 'invalid_fields' using errcode = 'P0001', detail = '{"notification_recipients": "invalid"}';
  end if;
  select array_agg(distinct lower(btrim(x))) into recipients from jsonb_array_elements_text(fields -> 'notification_recipients') x;
  if recipients is null or cardinality(recipients) > 20 then
    raise exception 'invalid_fields' using errcode = 'P0001', detail = '{"notification_recipients": "invalid"}';
  end if;
  foreach r in array recipients loop
    if r is null or r !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' or length(r) > 254 then
      raise exception 'invalid_fields' using errcode = 'P0001', detail = '{"notification_recipients": "invalid"}';
    end if;
  end loop;
  if fields ? 'charis_tin' and jsonb_typeof(fields -> 'charis_tin') not in ('string', 'null') then
    raise exception 'invalid_fields' using errcode = 'P0001', detail = '{"charis_tin": "invalid"}';
  end if;
  update public.settings set
    lead_time_days = days,
    notification_recipients = recipients,
    contact_phone = private.require_text(fields ->> 'contact_phone', 'contact_phone', 60),
    contact_email = private.require_text(fields ->> 'contact_email', 'contact_email', 254),
    seller_legal_name = private.require_text(fields ->> 'seller_legal_name', 'seller_legal_name', 200),
    seller_rc_number = private.require_text(fields ->> 'seller_rc_number', 'seller_rc_number', 60),
    seller_address = private.require_text(fields ->> 'seller_address', 'seller_address', 300),
    charis_tin = case when fields ? 'charis_tin' then private.optional_text(fields ->> 'charis_tin', 'charis_tin', 40) else s.charis_tin end,
    version = version + 1
  where id = 1 returning * into s;
  return jsonb_build_object('result', 'done', 'version', s.version);
end
$$;
