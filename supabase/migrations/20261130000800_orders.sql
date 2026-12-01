create sequence private.order_number_seq;
create sequence private.invoice_number_seq;

create function private.next_number(prefix text, counter regclass) returns text
language plpgsql volatile set search_path = ''
as $$
declare
  n text := nextval(counter)::text;
begin
  return prefix || lpad(n, greatest(5, length(n)), '0');
end
$$;

create table public.carts (
  id uuid primary key default gen_random_uuid(),
  distributor_id uuid not null unique references public.distributors
);

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts,
  variant_id uuid not null references public.product_variants,
  qty int not null check (qty between 1 and 100000),
  unique (cart_id, variant_id)
);
create index on public.cart_items (variant_id);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default private.next_number('CHR-ORD-', 'private.order_number_seq'),
  invoice_number text not null unique default private.next_number('CHR-INV-', 'private.invoice_number_seq'),
  distributor_id uuid not null references public.distributors,
  issued_at timestamptz not null,
  idempotency_key uuid not null,
  request_hash text not null,
  version int not null default 1,
  status text not null default 'awaiting_payment' check (status in ('awaiting_payment', 'payment_under_review', 'payment_needs_attention',
    'payment_confirmed', 'ready_for_delivery', 'delivered', 'cancelled')),
  status_changed_at timestamptz not null,
  subtotal_kobo bigint not null check (subtotal_kobo > 0),
  delivery_charge_kobo bigint not null check (delivery_charge_kobo >= 0),
  total_kobo bigint not null,
  buyer_snapshot jsonb not null,
  seller_snapshot jsonb not null,
  delivery_address_snapshot jsonb not null,
  lead_time_snapshot jsonb not null,
  payment_confirmed_at timestamptz,
  lead_time_days_applied int,
  lead_time_basis_applied text,
  earliest_delivery_date date,
  delivery_date date,
  delivered_on date,
  attention_category text check (attention_category in ('no_payment_found', 'wrong_receipt', 'short_payment', 'other')),
  attention_message text,
  unique (distributor_id, idempotency_key),
  check (total_kobo = subtotal_kobo + delivery_charge_kobo),
  check ((status = 'payment_needs_attention') = (attention_category is not null)),
  check ((status in ('payment_confirmed', 'ready_for_delivery', 'delivered')) = (payment_confirmed_at is not null)),
  check ((status in ('ready_for_delivery', 'delivered')) = (delivery_date is not null)),
  check ((status = 'delivered') = (delivered_on is not null))
);
create index on public.orders (status);

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders,
  variant_id uuid not null references public.product_variants,
  product_name text not null,
  variant_label text not null,
  ordering_unit text not null,
  units_per_ordering_unit int not null,
  unit_price_kobo bigint not null check (unit_price_kobo > 0),
  qty int not null check (qty > 0),
  line_total_kobo bigint not null,
  check (line_total_kobo = unit_price_kobo * qty)
);
create index on public.order_items (order_id);
create index on public.order_items (variant_id);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders,
  version_no int not null check (version_no >= 1),
  issued_at timestamptz not null,
  issued_by uuid,
  reason text,
  total_kobo bigint not null check (total_kobo > 0),
  adjustment_kobo bigint not null default 0,
  adjustment_reason text,
  received_at_issue_kobo bigint not null default 0,
  bank_snapshot jsonb not null,
  pdf_status text not null default 'pending' check (pdf_status in ('pending', 'ready')),
  pdf_sha256 text check (pdf_sha256 ~ '^[0-9a-f]{64}$'),
  pdf_ready_at timestamptz,
  superseded_at timestamptz,
  unique (order_id, version_no),
  check (pdf_status = 'pending' or (pdf_sha256 is not null and pdf_ready_at is not null)),
  check ((adjustment_kobo = 0) or adjustment_reason is not null)
);
create unique index one_current_invoice on public.invoices (order_id) where superseded_at is null;

create table public.order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders,
  type text not null,
  actor_id uuid,
  actor_role text not null check (actor_role in ('distributor', 'admin', 'system')),
  at timestamptz not null,
  visibility text not null check (visibility in ('customer', 'internal')),
  data jsonb not null default '{}'
);
create index on public.order_events (order_id);

create table public.payment_submissions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders,
  idempotency_key uuid not null,
  request_hash text not null,
  reported_amount_kobo bigint not null check (reported_amount_kobo > 0),
  payment_date date not null,
  payer_name text not null,
  bank_txn_ref text,
  note text,
  submitted_at timestamptz not null,
  unique (order_id, idempotency_key)
);

create table public.submission_files (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.payment_submissions,
  storage_path text not null unique,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0)
);
create index on public.submission_files (submission_id);

create table public.payment_reviews (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders,
  submission_id uuid references public.payment_submissions,
  outcome text not null check (outcome in ('flagged', 'reopened', 'recorded', 'corrected', 'voided', 'went_ahead')),
  reason_category text,
  decision text check (decision in ('exact', 'new_invoice', 'wait', 'refund_due')),
  reason text,
  customer_message text,
  by uuid not null,
  at timestamptz not null
);
create index on public.payment_reviews (order_id);
create index on public.payment_reviews (submission_id);

create table public.staff_notes (
  id uuid primary key,
  order_id uuid not null references public.orders,
  context text,
  note text not null,
  by uuid not null,
  at timestamptz not null
);
create index on public.staff_notes (order_id);

create table public.payment_confirmations (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders,
  invoice_id uuid not null references public.invoices,
  short_reason text,
  confirmed_by uuid not null,
  confirmed_at timestamptz not null,
  lead_time_days int not null check (lead_time_days >= 7),
  lead_time_basis text not null,
  voided_at timestamptz
);
create unique index one_active_confirmation on public.payment_confirmations (order_id) where voided_at is null;
create index on public.payment_confirmations (invoice_id);

create table public.payment_credits (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders,
  bank_txn_ref text,
  ref_key text,
  manual boolean not null,
  manual_reason text,
  credit_date date not null,
  bank_amount_kobo bigint not null check (bank_amount_kobo > 0),
  amount_kobo bigint not null check (amount_kobo > 0),
  payer text,
  statement_line text,
  shared_with uuid[] not null default '{}',
  shared_reason text,
  similar_to uuid[] not null default '{}',
  similar_reason text,
  bank_checked boolean not null check (bank_checked),
  by uuid not null,
  at timestamptz not null,
  corrects uuid references public.payment_credits,
  voided_at timestamptz,
  correction_reason text,
  check (amount_kobo <= bank_amount_kobo),
  check (manual = (ref_key is null)),
  check (ref_key <> ''),
  check (not manual or (manual_reason is not null and payer is not null and statement_line is not null))
);
create index on public.payment_credits (order_id);
create index on public.payment_credits (ref_key);
create index on public.payment_credits (credit_date, bank_amount_kobo);
create index on public.payment_credits (corrects);

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders,
  amount_kobo bigint not null check (amount_kobo > 0),
  refund_date date not null,
  note text not null,
  by uuid not null,
  at timestamptz not null
);
create index on public.refunds (order_id);

create table public.order_closures (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders,
  kind text not null check (kind in ('unpaid', 'refunded')),
  reason text not null,
  customer_message text not null,
  by uuid not null,
  at timestamptz not null,
  reopened_by uuid,
  reopened_at timestamptz
);
create unique index one_active_closure on public.order_closures (order_id) where reopened_at is null;

create table public.delivery_schedules (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders,
  delivery_date date not null,
  customer_note text,
  reason text,
  set_by uuid not null,
  set_at timestamptz not null,
  voided_at timestamptz
);
create unique index one_active_schedule on public.delivery_schedules (order_id) where voided_at is null;

create table public.delivery_completions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders,
  delivered_on date not null,
  received_by text,
  completed_by uuid not null,
  completed_at timestamptz not null,
  voided_at timestamptz,
  correction_reason text
);
create unique index one_active_completion on public.delivery_completions (order_id) where voided_at is null;

do $$
declare
  t text;
begin
  foreach t in array array['carts', 'cart_items', 'orders', 'order_items', 'invoices', 'order_events', 'payment_submissions', 'submission_files',
    'payment_reviews', 'staff_notes', 'payment_confirmations', 'payment_credits', 'refunds', 'order_closures', 'delivery_schedules', 'delivery_completions'] loop
    execute format('alter table public.%I enable row level security', t);
    if t not in ('carts', 'cart_items') then
      execute format('create policy admin_read on public.%I for select to authenticated using ((select public.is_admin()))', t);
      execute format('grant select on public.%I to authenticated', t);
    end if;
  end loop;
end
$$;

create policy own on public.carts for all to authenticated
  using (distributor_id = (select public.current_distributor_id()))
  with check (distributor_id = (select public.current_distributor_id()));
create function private.item_allowed(cart uuid, variant uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.carts c where c.id = cart and c.distributor_id = public.current_distributor_id())
    and exists (select 1 from public.product_variants v join public.products p on p.id = v.product_id where v.id = variant and v.available and p.active)
$$;
create function public.cart_is_mine(cart uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.carts c where c.id = cart and c.distributor_id = public.current_distributor_id()) $$;
create function public.cart_item_allowed(cart uuid, variant uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select private.item_allowed(cart, variant) $$;
create policy own on public.cart_items for all to authenticated
  using (public.cart_is_mine(cart_id))
  with check (public.cart_item_allowed(cart_id, variant_id));
grant select, insert on public.carts to authenticated;
grant select, insert, update, delete on public.cart_items to authenticated;

create policy distributor_read on public.orders for select to authenticated
  using (distributor_id = (select public.approved_distributor_id()));
create policy distributor_read on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.distributor_id = (select public.approved_distributor_id())));
create policy distributor_read on public.payment_submissions for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.distributor_id = (select public.approved_distributor_id())));
create policy distributor_read on public.submission_files for select to authenticated
  using (exists (select 1 from public.payment_submissions s join public.orders o on o.id = s.order_id
    where s.id = submission_id and o.distributor_id = (select public.approved_distributor_id())));

create function private.keep_fixed() returns trigger
language plpgsql set search_path = ''
as $$
declare
  allowed text[] := string_to_array(tg_argv[0], ',');
begin
  if current_setting('charis.personal_data_removal', true) = 'on' and session_user = 'postgres' then
    return coalesce(new, old);
  end if;
  if tg_op = 'DELETE' or (to_jsonb(old) - allowed) is distinct from (to_jsonb(new) - allowed) then
    raise exception 'fixed_record' using errcode = 'P0001';
  end if;
  return new;
end
$$;
create trigger keep_fixed before update or delete on public.orders for each row execute function private.keep_fixed(
  'version,status,status_changed_at,payment_confirmed_at,lead_time_days_applied,lead_time_basis_applied,earliest_delivery_date,delivery_date,delivered_on,attention_category,attention_message');
create trigger keep_fixed before update or delete on public.order_items for each row execute function private.keep_fixed('');
create trigger keep_fixed before update or delete on public.invoices for each row execute function private.keep_fixed('pdf_status,pdf_sha256,pdf_ready_at,superseded_at');
create trigger keep_fixed before update or delete on public.order_events for each row execute function private.keep_fixed('');
create trigger keep_fixed before update or delete on public.payment_submissions for each row execute function private.keep_fixed('');
create trigger keep_fixed before update or delete on public.submission_files for each row execute function private.keep_fixed('');
create trigger keep_fixed before update or delete on public.payment_reviews for each row execute function private.keep_fixed('');
create trigger keep_fixed before update or delete on public.staff_notes for each row execute function private.keep_fixed('');
create trigger keep_fixed before update or delete on public.payment_confirmations for each row execute function private.keep_fixed('voided_at');
create trigger keep_fixed before update or delete on public.payment_credits for each row execute function private.keep_fixed('voided_at,correction_reason');
create trigger keep_fixed before update or delete on public.refunds for each row execute function private.keep_fixed('');
create trigger keep_fixed before update or delete on public.order_closures for each row execute function private.keep_fixed('reopened_by,reopened_at');
create trigger keep_fixed before update or delete on public.delivery_schedules for each row execute function private.keep_fixed('voided_at');
create trigger keep_fixed before update or delete on public.delivery_completions for each row execute function private.keep_fixed('voided_at,correction_reason');

alter table public.notification_jobs add column order_id uuid references public.orders;
create index on public.notification_jobs (order_id);
create or replace view public.admin_unsent_jobs with (security_invoker = true) as
  select j.* from public.notification_jobs j
  where (select public.is_admin()) and j.replaced_by is null
    and (j.status in ('failed', 'unknown')
      or (j.status = 'pending' and j.created_at <= now() - interval '5 minutes')
      or (j.status = 'sending' and j.claimed_at <= now() - interval '10 minutes'));
alter table public.admin_notifications add column order_id uuid references public.orders;
create index on public.admin_notifications (order_id);
alter table public.notification_jobs drop constraint notification_jobs_template_check;
alter table public.notification_jobs add constraint notification_jobs_template_check check (template in (
  'new_application', 'owner_notice', 'application_approved', 'application_declined', 'account_closed', 'account_reopened', 'test',
  'invoice_ready', 'invoice_settled', 'do_not_pay', 'payment_submitted', 'cancelled_receipt', 'receipt_requested', 'money_requested', 'balance_pending',
  'payment_confirmed', 'confirmation_withdrawn', 'refund_recorded', 'delivery_date', 'delivered', 'delivery_corrected',
  'order_cancelled', 'order_refunded', 'order_reopened'));
alter table public.admin_notifications drop constraint admin_notifications_type_check;
alter table public.admin_notifications add constraint admin_notifications_type_check
  check (type in ('new_application', 'bank_change_refused', 'payment_submitted', 'receipt_after_cancel'));

create function private.lagos_day(at timestamptz) returns date
language sql immutable set search_path = ''
as $$ select (at at time zone 'Africa/Lagos')::date $$;

create function private.add_event(target uuid, type text, role text, visibility text, data jsonb, now_at timestamptz) returns void
language sql security definer set search_path = ''
as $$
  insert into public.order_events (order_id, type, actor_id, actor_role, at, visibility, data)
  values (target, add_event.type, case when role = 'system' then null else auth.uid() end, role, now_at, add_event.visibility, jsonb_strip_nulls(data))
$$;

create function private.ready_account() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('bank_name', s.bank_name, 'account_name', s.bank_account_name, 'account_number', s.bank_account_number)
  from public.settings s where s.id = 1 and private.bank_ready()
$$;

create function private.account_allowed(snapshot jsonb) returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select private.plain(snapshot ->> 'bank_name') = private.plain(a ->> 'bank_name')
    and private.plain(snapshot ->> 'account_name') = private.plain(a ->> 'account_name')
    and snapshot ->> 'account_number' = a ->> 'account_number' from private.ready_account() a), false)
$$;

create function private.current_invoice(target uuid) returns public.invoices
language sql stable security definer set search_path = ''
as $$ select i from public.invoices i where i.order_id = target and i.superseded_at is null $$;

create function private.money(target uuid, out total bigint, out received bigint, out refunded bigint, out due bigint)
language sql stable security definer set search_path = ''
as $$
  select t.total, t.received, t.refunded, t.total - (t.received - t.refunded)
  from (select
    (select i.total_kobo from public.invoices i where i.order_id = target and i.superseded_at is null) as total,
    coalesce((select sum(c.amount_kobo) from public.payment_credits c where c.order_id = target and c.voided_at is null), 0)::bigint as received,
    coalesce((select sum(r.amount_kobo) from public.refunds r where r.order_id = target), 0)::bigint as refunded) t
$$;

create function private.payable(o public.orders) returns boolean
language sql immutable set search_path = ''
as $$
  select o.status = 'awaiting_payment' or (o.status = 'payment_needs_attention' and o.attention_category in ('no_payment_found', 'short_payment'))
$$;

create function private.wording(o public.orders) returns text
language plpgsql stable security definer set search_path = ''
as $$
declare
  i public.invoices := private.current_invoice(o.id);
  c public.order_closures;
begin
  if o.status = 'cancelled' then
    select * into c from public.order_closures x where x.order_id = o.id and x.reopened_at is null;
    if c.kind = 'refunded' then return 'refunded'; end if;
    return case when exists (select 1 from public.payment_submissions s where s.order_id = o.id and s.submitted_at > c.at) then 'cancelled_receipt' else 'cancelled' end;
  end if;
  return case o.status
    when 'delivered' then 'delivered'
    when 'ready_for_delivery' then case when o.delivery_date < private.lagos_day(private.clock_now()) then 'overdue' else 'ready' end
    when 'payment_confirmed' then 'confirmed'
    when 'payment_under_review' then 'under_review'
    else case
      when o.attention_category in ('wrong_receipt', 'other') then o.attention_category
      when i.pdf_status <> 'ready' then 'preparing'
      when not private.account_allowed(i.bank_snapshot) then 'bank_changing'
      else coalesce(o.attention_category, 'awaiting_payment')
    end
  end;
end
$$;

create function private.zone_for(place bigint) returns public.delivery_zones
language sql stable security definer set search_path = ''
as $$
  select z from public.delivery_zones z join public.locations l on l.id = place
  where z.state = l.state and (z.location_id = l.id or z.location_id is null)
  order by z.location_id nulls last limit 1
$$;

create function private.compute_quote(d public.distributors) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  s public.settings;
  z public.delivery_zones := private.zone_for(d.location_id);
  l public.locations;
  approved boolean := d.approval_status = 'approved';
  lines jsonb;
  blocks jsonb := '[]';
  subtotal bigint;
  quote jsonb;
begin
  select * into s from public.settings where id = 1;
  select * into l from public.locations x where x.id = d.location_id;
  select coalesce(jsonb_agg(x.line order by x.name, x.label, x.id), '[]') into lines from (
    select p.name, v.label, v.id, jsonb_build_object(
      'variant_id', v.id, 'product_name', p.name, 'variant_label', v.label, 'image_path', p.image_path, 'ordering_unit', v.ordering_unit,
      'units_per_ordering_unit', v.units_per_ordering_unit, 'min_qty', v.min_qty, 'qty_increment', v.qty_increment, 'qty', i.qty,
      'unit_price_kobo', case when approved then pr.price_kobo end,
      'line_total_kobo', case when approved then pr.price_kobo * i.qty end,
      'problem', case
        when not v.available or not p.active or pr.id is null then 'unavailable'
        when i.qty < v.min_qty or (i.qty - v.min_qty) % v.qty_increment <> 0 then 'quantity'
        when exists (select 1 from public.variant_restrictions r join public.delivery_zones rz on rz.id = r.zone_id
          where r.variant_id = v.id and rz.state = l.state and (rz.location_id is null or rz.location_id = l.id)) then 'restricted'
      end) as line
    from public.carts c
    join public.cart_items i on i.cart_id = c.id
    join public.product_variants v on v.id = i.variant_id
    join public.products p on p.id = v.product_id
    left join public.variant_prices pr on pr.variant_id = v.id
    where c.distributor_id = d.id) x;
  if not approved then blocks := blocks || '["not_approved"]'; end if;
  if lines = '[]' then blocks := blocks || '["empty"]'; end if;
  if z.id is null or not z.enabled or z.charge_kobo is null then blocks := blocks || '["no_delivery"]'; end if;
  if lines @? '$[*] ? (@.problem != null)' then blocks := blocks || '["lines"]'; end if;
  if not private.bank_ready() or s.seller_legal_name is null or s.seller_rc_number is null or s.seller_address is null or s.contact_phone is null or s.contact_email is null then
    blocks := blocks || '["paused"]';
  end if;
  if not approved then
    return jsonb_build_object('approved', false, 'lines', lines, 'blocks', blocks);
  end if;
  select sum((x ->> 'line_total_kobo')::bigint) into subtotal from jsonb_array_elements(lines) x;
  quote := jsonb_build_object('approved', true, 'lines', lines, 'blocks', blocks,
    'subtotal_kobo', subtotal, 'delivery_charge_kobo', z.charge_kobo, 'total_kobo', subtotal + z.charge_kobo,
    'lead_time_days', s.lead_time_days,
    'deliver_to', jsonb_build_object('contact_name', d.contact_name, 'business_name', d.business_name, 'phone', d.phone,
      'delivery_address', d.delivery_address, 'city_lga', l.city_lga, 'state', l.state));
  return quote || jsonb_build_object('quote_hash', encode(sha256(convert_to((quote || jsonb_build_object('account', private.ready_account()))::text, 'utf8')), 'hex'));
end
$$;

create function public.quote_cart() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  d public.distributors;
begin
  select * into d from public.distributors x where x.id = public.current_distributor_id();
  if d.id is null then raise exception 'not_allowed' using errcode = '42501'; end if;
  return private.compute_quote(d);
end
$$;

create function public.place_order(idem_key uuid, quote_hash text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  d public.distributors;
  c public.carts;
  o public.orders;
  s public.settings;
  quote jsonb;
  now_at timestamptz;
begin
  if idem_key is null or quote_hash is null then raise exception 'invalid_request' using errcode = 'P0001'; end if;
  perform 1 from private.bank_account_lock for share;
  select * into s from public.settings where id = 1 for share;
  select * into d from public.distributors x where x.user_id = auth.uid() for share;
  if d.id is null or d.id is distinct from public.approved_distributor_id()
    or not exists (select 1 from auth.users u where u.id = d.user_id and u.email_confirmed_at is not null) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  select * into c from public.carts x where x.distributor_id = d.id for update;
  select * into o from public.orders x where x.distributor_id = d.id and x.idempotency_key = idem_key;
  if o.id is not null then
    return jsonb_build_object('result', case when o.request_hash = place_order.quote_hash then 'placed' else 'different' end, 'order_id', o.id, 'order_number', o.order_number);
  end if;
  perform 1 from public.cart_items i where i.cart_id = c.id order by i.id for update;
  quote := private.compute_quote(d);
  if quote -> 'blocks' <> '[]' then
    return jsonb_build_object('result', 'blocked', 'quote', quote);
  end if;
  if quote ->> 'quote_hash' <> place_order.quote_hash then
    return jsonb_build_object('result', 'changed', 'quote', quote);
  end if;
  now_at := private.clock_now();
  insert into public.orders (distributor_id, issued_at, idempotency_key, request_hash, status_changed_at, subtotal_kobo, delivery_charge_kobo, total_kobo,
    buyer_snapshot, seller_snapshot, delivery_address_snapshot, lead_time_snapshot)
  values (d.id, now_at, idem_key, place_order.quote_hash, now_at, (quote ->> 'subtotal_kobo')::bigint, (quote ->> 'delivery_charge_kobo')::bigint, (quote ->> 'total_kobo')::bigint,
    jsonb_build_object('dealer_ref', d.dealer_ref, 'contact_name', d.contact_name, 'business_name', d.business_name, 'email', d.email, 'phone', d.phone),
    jsonb_build_object('legal_name', s.seller_legal_name, 'rc_number', s.seller_rc_number, 'address', s.seller_address, 'phone', s.contact_phone, 'email', s.contact_email),
    jsonb_build_object('delivery_address', d.delivery_address, 'city_lga', quote #>> '{deliver_to,city_lga}', 'state', quote #>> '{deliver_to,state}'),
    jsonb_build_object('days', s.lead_time_days, 'basis', s.lead_time_basis))
  returning * into o;
  insert into public.order_items (order_id, variant_id, product_name, variant_label, ordering_unit, units_per_ordering_unit, unit_price_kobo, qty, line_total_kobo)
  select o.id, (x ->> 'variant_id')::uuid, x ->> 'product_name', x ->> 'variant_label', x ->> 'ordering_unit', (x ->> 'units_per_ordering_unit')::int,
    (x ->> 'unit_price_kobo')::bigint, (x ->> 'qty')::int, (x ->> 'line_total_kobo')::bigint
  from jsonb_array_elements(quote -> 'lines') with ordinality t(x, n) order by n;
  insert into public.invoices (order_id, version_no, issued_at, total_kobo, bank_snapshot)
  values (o.id, 1, now_at, o.total_kobo, private.ready_account());
  perform private.add_event(o.id, 'order_placed', 'distributor', 'customer', '{}', now_at);
  delete from public.cart_items i where i.cart_id = c.id;
  return jsonb_build_object('result', 'placed', 'order_id', o.id, 'order_number', o.order_number);
end
$$;

create function public.my_attempt(kind text, order_id uuid, key uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  mine uuid := public.approved_distributor_id();
  found_id uuid;
begin
  if mine is null then raise exception 'not_allowed' using errcode = '42501'; end if;
  if kind = 'order' then
    select o.id into found_id from public.orders o where o.distributor_id = mine and o.idempotency_key = key;
  elsif kind = 'payment' then
    select o.id into found_id from public.payment_submissions s join public.orders o on o.id = s.order_id
    where o.distributor_id = mine and o.id = my_attempt.order_id and s.idempotency_key = key;
  end if;
  return jsonb_build_object('found', found_id is not null, 'order_id', found_id);
end
$$;

create function public.can_read_invoice(id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_admin() or exists (
    select 1 from public.invoices i join public.orders o on o.id = i.order_id
    where i.id = can_read_invoice.id and o.distributor_id = public.approved_distributor_id()
      and i.superseded_at is null and i.pdf_status = 'ready' and o.status <> 'cancelled'
      and (o.payment_confirmed_at is not null or private.account_allowed(i.bank_snapshot)))
$$;

create function public.can_make_invoice_pdf(id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.invoices i join public.orders o on o.id = i.order_id
    where i.id = can_make_invoice_pdf.id and i.pdf_status = 'pending'
      and (public.is_admin() or (o.distributor_id = public.approved_distributor_id() and i.superseded_at is null and o.status <> 'cancelled')))
$$;

create function public.my_payment_instructions(order_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  o public.orders;
  i public.invoices;
  code text;
  m record;
begin
  select * into o from public.orders x where x.id = my_payment_instructions.order_id and x.distributor_id = public.approved_distributor_id();
  if o.id is null then raise exception 'not_allowed' using errcode = '42501'; end if;
  code := private.wording(o);
  i := private.current_invoice(o.id);
  select * into m from private.money(o.id);
  return jsonb_build_object('code', code, 'amount_kobo', greatest(m.due, 0), 'received_kobo', m.received - m.refunded)
    || case when code in ('awaiting_payment', 'no_payment_found', 'short_payment') then jsonb_build_object('account', i.bank_snapshot) else '{}' end;
end
$$;

create function public.order_money(id uuid, out total bigint, out received bigint, out refunded bigint, out due bigint)
language sql stable security definer set search_path = ''
as $$
  select m.total, m.received, m.refunded, m.due from public.orders o cross join lateral private.money(o.id) m
  where o.id = order_money.id and (public.is_admin() or o.distributor_id = public.approved_distributor_id())
$$;

create function public.order_wording(id uuid) returns text
language sql stable security definer set search_path = ''
as $$
  select private.wording(o) from public.orders o
  where o.id = order_wording.id and (public.is_admin() or o.distributor_id = public.approved_distributor_id())
$$;
grant execute on function public.order_money(uuid), public.order_wording(uuid) to authenticated;

create view public.my_orders with (security_barrier = true) as
  select o.id, o.order_number, o.invoice_number, o.issued_at, o.status, o.version, public.order_wording(o.id) as wording, o.attention_message,
    m.total as invoice_total_kobo, m.received as received_kobo, m.refunded as refunded_kobo, m.due as due_kobo,
    o.earliest_delivery_date, o.delivery_date, o.delivered_on, o.lead_time_days_applied, o.payment_confirmed_at,
    exists (select 1 from public.invoices i where i.order_id = o.id and i.pdf_ready_at is not null) as may_report
  from public.orders o cross join lateral public.order_money(o.id) m
  where o.distributor_id = public.approved_distributor_id();

create view public.my_invoices with (security_barrier = true) as
  select i.id, i.order_id, i.version_no, i.issued_at, i.total_kobo, i.adjustment_kobo, i.adjustment_reason, i.received_at_issue_kobo, i.pdf_status,
    public.can_read_invoice(i.id) as can_download
  from public.invoices i join public.orders o on o.id = i.order_id
  where o.distributor_id = public.approved_distributor_id() and i.superseded_at is null;

create view public.my_order_events with (security_barrier = true) as
  select e.id, e.order_id, e.type, case when e.actor_role = 'distributor' then 'You' else 'Charis' end as actor, e.at, e.data
  from public.order_events e join public.orders o on o.id = e.order_id
  where o.distributor_id = public.approved_distributor_id() and e.visibility = 'customer';

create view public.my_payment_confirmations with (security_barrier = true) as
  select o.id as order_id, c.confirmed_at, o.earliest_delivery_date
  from public.payment_confirmations c join public.orders o on o.id = c.order_id
  where o.distributor_id = public.approved_distributor_id() and c.voided_at is null;

create view public.my_balances with (security_barrier = true) as
  select o.id as order_id, m.total as invoice_total_kobo, m.received as received_kobo, m.refunded as refunded_kobo, -m.due as balance_kobo
  from public.orders o cross join lateral public.order_money(o.id) m
  where o.distributor_id = public.approved_distributor_id();

create view public.my_closures with (security_barrier = true) as
  select c.order_id, c.kind, c.at, c.customer_message,
    case when c.kind = 'refunded' then (select coalesce(sum(r.amount_kobo), 0)::bigint from public.refunds r where r.order_id = c.order_id) end as refunded_kobo,
    exists (select 1 from public.payment_submissions s where s.order_id = c.order_id and s.submitted_at > c.at) as receipt_since
  from public.order_closures c join public.orders o on o.id = c.order_id
  where o.distributor_id = public.approved_distributor_id() and c.reopened_at is null;

create view public.my_deliveries with (security_barrier = true) as
  select o.id as order_id, s.delivery_date, s.customer_note, o.delivered_on
  from public.orders o left join public.delivery_schedules s on s.order_id = o.id and s.voided_at is null
  where o.distributor_id = public.approved_distributor_id();

grant select on public.my_orders, public.my_invoices, public.my_order_events, public.my_payment_confirmations, public.my_balances, public.my_closures, public.my_deliveries to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('invoices', 'invoices', false, 10485760, '{application/pdf}');

create function private.call_function(address_name text, body jsonb) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  address text;
  secret text;
begin
  select s.decrypted_secret into address from vault.decrypted_secrets s where s.name = address_name;
  select s.decrypted_secret into secret from vault.decrypted_secrets s where s.name = 'webhook_secret';
  if address is not null and secret is not null then
    perform net.http_post(url := address, body := body,
      headers := jsonb_build_object('content-type', 'application/json', 'x-webhook-secret', secret), timeout_milliseconds := 30000);
  end if;
exception when others then
  return;
end
$$;

create function private.make_pdf() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.call_function('invoice_pdf_url', jsonb_build_object('id', new.id));
  return null;
end
$$;
create trigger make_pdf after insert on public.invoices for each row execute function private.make_pdf();

create function public.invoice_for_pdf(id uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('id', i.id, 'order_number', o.order_number, 'invoice_number', o.invoice_number, 'version_no', i.version_no,
    'issued_at', i.issued_at, 'buyer', o.buyer_snapshot, 'seller', o.seller_snapshot, 'address', o.delivery_address_snapshot,
    'lead_time_days', o.lead_time_snapshot -> 'days', 'subtotal_kobo', o.subtotal_kobo, 'delivery_charge_kobo', o.delivery_charge_kobo,
    'total_kobo', i.total_kobo, 'adjustment_kobo', i.adjustment_kobo, 'adjustment_reason', i.adjustment_reason,
    'received_kobo', i.received_at_issue_kobo, 'bank', i.bank_snapshot, 'pdf_status', i.pdf_status,
    'items', (select jsonb_agg(jsonb_build_object('product_name', t.product_name, 'variant_label', t.variant_label, 'ordering_unit', t.ordering_unit,
      'units_per_ordering_unit', t.units_per_ordering_unit, 'unit_price_kobo', t.unit_price_kobo, 'qty', t.qty, 'line_total_kobo', t.line_total_kobo) order by t.id)
      from public.order_items t where t.order_id = o.id))
  from public.invoices i join public.orders o on o.id = i.order_id where i.id = invoice_for_pdf.id
$$;

create function private.order_email(o public.orders, template text, source text, subject text, body text, path text, now_at timestamptz) returns void
language sql security definer set search_path = ''
as $$
  insert into public.notification_jobs (distributor_id, order_id, audience, recipient, template, payload, source_id, created_at)
  select d.id, o.id, 'distributor', d.email, template, jsonb_build_object('app', 'portal', 'path', path, 'subject', subject,
    'text', 'Dear ' || d.contact_name || E',\n\n' || body), source, now_at
  from public.distributors d where d.id = o.distributor_id
$$;

create function public.finish_invoice_pdf(id uuid, sha256 text) returns boolean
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
      if private.payable(o) then
        perform private.order_email(o, 'invoice_ready', i.id::text, 'Invoice ' || o.invoice_number || ' is ready',
          'Your invoice ' || o.invoice_number || ' for order ' || o.order_number || ' is ready. Sign in to the portal to download it and see how to pay. Always check the portal before paying. Charis never sends account details by email.',
          '/orders/' || o.id || '/invoice', now_at);
      elsif o.payment_confirmed_at is not null and i.version_no > 1 then
        perform private.order_email(o, 'invoice_settled', i.id::text, 'New invoice ' || o.invoice_number,
          'A new version of invoice ' || o.invoice_number || ' for order ' || o.order_number || ' replaces the earlier one. You have nothing more to pay.',
          '/orders/' || o.id || '/invoice', now_at);
      end if;
    end if;
  end if;
  return true;
end
$$;

create function private.mark_pdf_missing(target uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  o public.orders;
begin
  select x.* into o from public.orders x join public.invoices i on i.order_id = x.id where i.id = target;
  if o.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  update public.invoices set pdf_status = 'pending' where id = target and pdf_status = 'ready';
  if not found then raise exception 'not_ready' using errcode = 'P0001'; end if;
  perform private.owner_notice('Invoice PDF marked missing', 'Invoice ' || o.invoice_number, reason);
end
$$;

grant execute on function public.invoice_for_pdf(uuid), public.finish_invoice_pdf(uuid, text) to service_role;
grant execute on function
  public.cart_is_mine(uuid), public.cart_item_allowed(uuid, uuid),
  public.quote_cart(), public.place_order(uuid, text), public.my_attempt(text, uuid, uuid),
  public.can_read_invoice(uuid), public.can_make_invoice_pdf(uuid), public.my_payment_instructions(uuid)
to authenticated;
