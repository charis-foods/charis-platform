create sequence private.sm_account_ref_seq;

create table public.sm_accounts (
  id uuid primary key default gen_random_uuid(),
  account_ref text not null unique default private.next_number('CHR-S-', 'private.sm_account_ref_seq'),
  name text not null check (name = btrim(name) and name ~ '[[:alnum:]]' and length(name) <= 160),
  billing_mode text not null check (billing_mode in ('branch', 'head_office')),
  contact_name text not null check (contact_name = btrim(contact_name) and contact_name ~ '[[:alnum:]]' and length(contact_name) <= 120),
  phone_e164 text not null check (phone_e164 ~ '^\+234[1-9][0-9]{9}$'),
  email text check (email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' and length(email) <= 254),
  billing_address text not null check (billing_address = btrim(billing_address) and billing_address ~ '[[:alnum:]]' and length(billing_address) <= 300),
  state text not null,
  internal_note text check (length(internal_note) <= 2000),
  status text not null default 'active' check (status in ('active', 'closed')),
  version int not null default 1,
  created_at timestamptz not null,
  updated_at timestamptz not null
);
alter table public.sm_accounts enable row level security;

create table public.sm_branches (
  outlet_id uuid primary key references public.outlets,
  account_id uuid not null references public.sm_accounts,
  distributor_id uuid references public.distributors,
  linked_since timestamptz,
  version int not null default 1,
  created_at timestamptz not null,
  updated_at timestamptz not null
);
create index on public.sm_branches (account_id);
create index on public.sm_branches (distributor_id);
alter table public.sm_branches enable row level security;

create table public.variant_sm_prices (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null unique references public.product_variants,
  price_kobo bigint not null check (price_kobo between 1 and 100000000000),
  version int not null default 1
);
alter table public.variant_sm_prices enable row level security;
create trigger record_history after insert or update or delete on public.variant_sm_prices
for each row execute function private.record_history();

create table public.sm_orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default private.next_number('CHR-ORD-', 'private.order_number_seq'),
  invoice_number text not null unique default private.next_number('CHR-INV-', 'private.invoice_number_seq'),
  account_id uuid not null references public.sm_accounts,
  outlet_id uuid not null references public.outlets,
  idempotency_key uuid not null unique,
  request_hash text not null,
  distributor_id uuid references public.distributors,
  forfeited_closed_at timestamptz,
  forfeited_close_event bigint,
  forfeited_unlinked_at timestamptz,
  forfeited_unlink_event bigint,
  written_off_at timestamptz,
  written_off_kobo bigint check (written_off_kobo > 0),
  write_off_reason text,
  delivery_charge_kobo bigint not null check (delivery_charge_kobo between 0 and 100000000000),
  distributor_part_kobo bigint not null check (distributor_part_kobo >= 0 and distributor_part_kobo <= delivery_charge_kobo),
  account_snapshot jsonb not null,
  branch_snapshot jsonb not null,
  seller_snapshot jsonb not null,
  status text not null default 'invoiced' check (status in ('invoiced', 'scheduled', 'delivered', 'cancelled')),
  delivery_date date,
  delivered_on date,
  received_by text,
  entered_by uuid not null,
  version int not null default 1,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  check (distributor_id is not null or distributor_part_kobo = 0),
  check ((status = 'scheduled') <= (delivery_date is not null)),
  check ((status = 'delivered') = (delivered_on is not null)),
  check ((written_off_at is null) = (written_off_kobo is null))
);
create index on public.sm_orders (account_id);
create index on public.sm_orders (outlet_id);
create index on public.sm_orders (distributor_id);
alter table public.sm_orders enable row level security;

create table public.sm_order_lines (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.sm_orders,
  line_no int not null check (line_no >= 1),
  variant_id uuid not null references public.product_variants,
  product_name text not null,
  variant_label text not null,
  ordering_unit text not null,
  units_per_ordering_unit int not null,
  sm_unit_price_kobo bigint not null check (sm_unit_price_kobo > 0),
  dist_unit_price_kobo bigint check (dist_unit_price_kobo > 0),
  qty_ordered int not null check (qty_ordered between 1 and 100000),
  qty_delivered int check (qty_delivered >= 0 and qty_delivered <= qty_ordered),
  qty_returned int not null default 0 check (qty_returned >= 0),
  removed boolean not null default false,
  unique (order_id, line_no),
  check (qty_returned <= coalesce(qty_delivered, 0))
);
create index on public.sm_order_lines (variant_id);
alter table public.sm_order_lines enable row level security;

create table public.sm_invoices (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.sm_orders,
  version_no int not null check (version_no >= 1),
  issued_at timestamptz not null,
  issued_by uuid,
  reason text,
  distributor_reason text,
  cancelled boolean not null default false,
  lines jsonb not null,
  total_kobo bigint not null check (total_kobo >= 0),
  margin_kobo bigint not null check (margin_kobo >= 0),
  received_at_issue_kobo bigint not null,
  bank_snapshot jsonb,
  pdf_status text not null default 'pending' check (pdf_status in ('pending', 'ready')),
  pdf_sha256 text check (pdf_sha256 ~ '^[0-9a-f]{64}$'),
  pdf_ready_at timestamptz,
  superseded_at timestamptz,
  unique (order_id, version_no),
  check (pdf_status = 'pending' or (pdf_sha256 is not null and pdf_ready_at is not null))
);
create unique index sm_one_current_invoice on public.sm_invoices (order_id) where superseded_at is null;
alter table public.sm_invoices enable row level security;

create table public.sm_returns (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.sm_orders,
  line_no int not null,
  qty int not null check (qty > 0),
  reason text not null,
  distributor_reason text not null,
  by uuid not null,
  at timestamptz not null,
  voided_at timestamptz,
  voided_by uuid,
  void_reason text
);
create index on public.sm_returns (order_id);
alter table public.sm_returns enable row level security;

create table public.sm_payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.sm_orders,
  method text not null check (method in ('transfer', 'cash', 'cheque')),
  received_on date not null,
  amount_kobo bigint not null check (amount_kobo > 0),
  bank_txn_ref text,
  ref_key text,
  bank_amount_kobo bigint,
  cheque_bank text,
  cheque_number text,
  manual_payer text,
  manual_statement_line text,
  manual_reason text,
  shared_with uuid[] not null default '{}',
  shared_reason text,
  similar_to uuid[] not null default '{}',
  similar_reason text,
  bank_checked boolean not null default false,
  note text,
  by uuid not null,
  at timestamptz not null,
  corrects uuid references public.sm_payments,
  voided_at timestamptz,
  voided_by uuid,
  void_reason text,
  check (bank_amount_kobo is null or bank_amount_kobo >= amount_kobo),
  check (method <> 'cheque' or (cheque_bank is not null and cheque_number is not null and ref_key is not null))
);
create index on public.sm_payments (order_id);
create index on public.sm_payments (ref_key);
alter table public.sm_payments enable row level security;

create table public.sm_refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.sm_orders,
  amount_kobo bigint not null check (amount_kobo > 0),
  refunded_on date not null,
  note text,
  reason text,
  by uuid not null,
  at timestamptz not null,
  voided_at timestamptz,
  voided_by uuid,
  void_reason text
);
create index on public.sm_refunds (order_id);
alter table public.sm_refunds enable row level security;

create table public.sm_credit_moves (
  id uuid primary key default gen_random_uuid(),
  from_order_id uuid not null references public.sm_orders,
  to_order_id uuid not null references public.sm_orders,
  amount_kobo bigint not null check (amount_kobo > 0),
  reason text not null,
  by uuid not null,
  at timestamptz not null,
  voided_at timestamptz,
  voided_by uuid,
  void_reason text,
  check (from_order_id <> to_order_id)
);
create index on public.sm_credit_moves (from_order_id);
create index on public.sm_credit_moves (to_order_id);
alter table public.sm_credit_moves enable row level security;

create table public.sm_events (
  id bigint generated always as identity primary key,
  account_id uuid references public.sm_accounts,
  order_id uuid references public.sm_orders,
  outlet_id uuid,
  distributor_id uuid references public.distributors,
  payout_id uuid,
  type text not null,
  actor_id uuid,
  at timestamptz not null,
  visibility text not null default 'internal' check (visibility in ('internal', 'distributor')),
  data jsonb not null default '{}'
);
create index on public.sm_events (account_id);
create index on public.sm_events (order_id);
create index on public.sm_events (distributor_id);
alter table public.sm_events enable row level security;

create table public.payout_accounts (
  distributor_id uuid primary key references public.distributors,
  bank_name text not null check (bank_name = btrim(bank_name) and bank_name ~ '[[:alnum:]]' and length(bank_name) <= 80),
  account_name text not null check (account_name = btrim(account_name) and account_name ~ '[[:alnum:]]' and length(account_name) <= 120),
  account_number text not null check (account_number ~ '^[0-9]{10}$'),
  changed_at timestamptz not null,
  version int not null default 1
);
alter table public.payout_accounts enable row level security;

create table public.payout_account_history (
  id bigint generated always as identity primary key,
  distributor_id uuid not null references public.distributors,
  version int not null,
  bank_name text not null,
  account_name text not null,
  account_number text not null,
  changed_at timestamptz not null,
  session_id uuid,
  unique (distributor_id, version)
);
alter table public.payout_account_history enable row level security;

create table public.distributor_payouts (
  id uuid primary key default gen_random_uuid(),
  distributor_id uuid not null references public.distributors,
  idempotency_key uuid not null unique,
  request_hash text not null,
  paid_on date not null,
  method text not null check (method in ('transfer', 'cash', 'cheque')),
  reference text,
  account_snapshot jsonb not null,
  phone_number_called text,
  trusted_phone_at_record text,
  account_changed_after_call boolean not null default false,
  phone_confirmed boolean not null default false,
  total_kobo bigint not null check (total_kobo > 0),
  corrects uuid references public.distributor_payouts,
  correct_reason text,
  version int not null default 1,
  recorded_by uuid not null,
  recorded_at timestamptz not null,
  voided_at timestamptz,
  voided_by uuid,
  void_reason text
);
create index on public.distributor_payouts (distributor_id);
alter table public.distributor_payouts enable row level security;

create table public.payout_lines (
  payout_id uuid not null references public.distributor_payouts,
  order_id uuid not null references public.sm_orders,
  amount_kobo bigint not null check (amount_kobo <> 0),
  primary key (payout_id, order_id)
);
create index on public.payout_lines (order_id);
alter table public.payout_lines enable row level security;

create table public.payout_checks (
  id bigint generated always as identity primary key,
  period_from date not null,
  period_to date not null,
  matched int not null check (matched >= 0),
  note text,
  done_by uuid not null,
  done_at timestamptz not null,
  check (period_from <= period_to)
);
alter table public.payout_checks enable row level security;

alter table public.distributors
  add column trusted_phone text check (trusted_phone ~ '^0[789][01][0-9]{8}$'),
  add column trusted_phone_set_at timestamptz,
  add column trusted_phone_reason text;

create trigger keep_fixed before update or delete on public.sm_events for each row execute function private.keep_fixed('');
create trigger keep_fixed before update or delete on public.payout_account_history for each row execute function private.keep_fixed('');
create trigger keep_fixed before update or delete on public.payout_lines for each row execute function private.keep_fixed('');
create trigger keep_fixed before update or delete on public.payout_checks for each row execute function private.keep_fixed('');
create trigger keep_fixed before update or delete on public.sm_invoices for each row execute function private.keep_fixed('pdf_status,pdf_sha256,pdf_ready_at,superseded_at');
create trigger keep_fixed before update or delete on public.sm_orders for each row execute function private.keep_fixed(
  'status,delivery_date,delivered_on,received_by,delivery_charge_kobo,distributor_part_kobo,distributor_id,forfeited_closed_at,forfeited_close_event,forfeited_unlinked_at,forfeited_unlink_event,written_off_at,written_off_kobo,write_off_reason,version,updated_at');
create trigger keep_fixed before update or delete on public.sm_order_lines for each row execute function private.keep_fixed('qty_ordered,qty_delivered,qty_returned,removed');
create trigger keep_fixed before update or delete on public.sm_payments for each row execute function private.keep_fixed('voided_at,voided_by,void_reason');
create trigger keep_fixed before update or delete on public.sm_refunds for each row execute function private.keep_fixed('voided_at,voided_by,void_reason');
create trigger keep_fixed before update or delete on public.sm_returns for each row execute function private.keep_fixed('voided_at,voided_by,void_reason');
create trigger keep_fixed before update or delete on public.sm_credit_moves for each row execute function private.keep_fixed('voided_at,voided_by,void_reason');
create trigger keep_fixed before update or delete on public.distributor_payouts for each row execute function private.keep_fixed('voided_at,voided_by,void_reason,version');

create function private.sm_total(target uuid) returns bigint
language sql stable security definer set search_path = ''
as $$ select coalesce((select i.total_kobo from public.sm_invoices i where i.order_id = target and i.superseded_at is null), 0) $$;

create function private.sm_margin(target uuid) returns bigint
language sql stable security definer set search_path = ''
as $$ select coalesce((select i.margin_kobo from public.sm_invoices i where i.order_id = target and i.superseded_at is null), 0) $$;

create function private.sm_received(target uuid) returns bigint
language sql stable security definer set search_path = ''
as $$
  select coalesce((select sum(p.amount_kobo) from public.sm_payments p where p.order_id = target and p.voided_at is null), 0)::bigint
    + coalesce((select sum(m.amount_kobo) from public.sm_credit_moves m where m.to_order_id = target and m.voided_at is null), 0)::bigint
    - coalesce((select sum(m.amount_kobo) from public.sm_credit_moves m where m.from_order_id = target and m.voided_at is null), 0)::bigint
    - coalesce((select sum(r.amount_kobo) from public.sm_refunds r where r.order_id = target and r.voided_at is null), 0)::bigint
$$;

create function private.sm_balance(o public.sm_orders) returns bigint
language sql stable security definer set search_path = ''
as $$ select private.sm_received(o.id) + coalesce(o.written_off_kobo, 0) - private.sm_total(o.id) $$;

create function private.sm_share(o public.sm_orders) returns bigint
language sql stable security definer set search_path = ''
as $$
  select case when o.distributor_id is null or o.status = 'cancelled' then 0
    else greatest(0, private.sm_margin(o.id) - o.distributor_part_kobo) end
$$;

create function private.sm_paid_out(target uuid) returns bigint
language sql stable security definer set search_path = ''
as $$
  select coalesce((select sum(l.amount_kobo) from public.payout_lines l join public.distributor_payouts p on p.id = l.payout_id
    where l.order_id = target and p.voided_at is null), 0)::bigint
$$;

create function private.sm_forfeited(o public.sm_orders) returns boolean
language sql immutable set search_path = ''
as $$ select o.forfeited_closed_at is not null or o.forfeited_unlinked_at is not null or o.written_off_at is not null $$;

create function private.sm_earned(o public.sm_orders) returns bigint
language sql stable security definer set search_path = ''
as $$
  select case
    when private.sm_forfeited(o) then least(private.sm_share(o), private.sm_paid_out(o.id))
    when private.sm_received(o.id) >= private.sm_total(o.id) then private.sm_share(o)
    else least(private.sm_share(o), private.sm_paid_out(o.id)) end
$$;

create function private.sm_owed(o public.sm_orders) returns bigint
language sql stable security definer set search_path = ''
as $$ select private.sm_earned(o) - private.sm_paid_out(o.id) $$;

create function private.sm_payment_status(o public.sm_orders) returns text
language sql stable security definer set search_path = ''
as $$
  select case
    when o.status = 'cancelled' then 'cancelled'
    when o.written_off_at is not null then 'written_off'
    when private.sm_balance(o) > 0 then 'overpaid'
    when private.sm_balance(o) = 0 then 'paid'
    when private.sm_received(o.id) <= 0 then 'unpaid'
    else 'part_paid' end
$$;

create function private.sm_share_status(o public.sm_orders) returns text
language sql stable security definer set search_path = ''
as $$
  select case
    when o.distributor_id is null then 'none'
    when private.sm_paid_out(o.id) > 0 and private.sm_owed(o) = 0 then 'paid_out'
    when private.sm_owed(o) < 0 then 'adjusted'
    when private.sm_forfeited(o) then 'forfeited'
    when private.sm_share(o) = 0 and private.sm_paid_out(o.id) = 0 then 'nothing'
    when private.sm_owed(o) > 0 then 'due'
    else 'pending' end
$$;

create function private.sm_cause(o public.sm_orders) returns text
language sql immutable set search_path = ''
as $$
  select case
    when o.forfeited_closed_at is not null and o.forfeited_closed_at <= coalesce(o.forfeited_unlinked_at, 'infinity') and o.forfeited_closed_at <= coalesce(o.written_off_at, 'infinity') then 'closed'
    when o.forfeited_unlinked_at is not null and o.forfeited_unlinked_at <= coalesce(o.written_off_at, 'infinity') then 'unlinked'
    when o.written_off_at is not null then 'written_off' end
$$;

create function private.sm_complete(o public.sm_orders) returns boolean
language sql stable security definer set search_path = ''
as $$ select o.status = 'cancelled' or o.written_off_at is not null or (o.status = 'delivered' and private.sm_balance(o) >= 0) $$;

create function private.sm_event(account uuid, target uuid, outlet uuid, distributor uuid, payout uuid, type text, visibility text, data jsonb, now_at timestamptz) returns bigint
language sql security definer set search_path = ''
as $$
  insert into public.sm_events (account_id, order_id, outlet_id, distributor_id, payout_id, type, actor_id, at, visibility, data)
  values (account, target, outlet, distributor, payout, sm_event.type, auth.uid(), now_at, sm_event.visibility, jsonb_strip_nulls(coalesce(data, '{}')))
  returning id
$$;

create function private.sm_stale(o public.sm_orders) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('result', 'stale', 'version', o.version) || coalesce((
    select jsonb_build_object('by', a.display_name, 'at', e.at)
    from public.sm_events e left join public.admins a on a.user_id = e.actor_id
    where e.order_id = o.id order by e.id desc limit 1), '{}')
$$;

create function private.sm_done(o public.sm_orders) returns jsonb
language sql stable security definer set search_path = ''
as $$ select jsonb_build_object('result', 'done', 'id', o.id, 'version', o.version) $$;

create function private.sm_order_for_update(target uuid) returns public.sm_orders
language plpgsql security definer set search_path = ''
as $$
declare
  o public.sm_orders;
begin
  select * into o from public.sm_orders x where x.id = target for update;
  if o.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  return o;
end
$$;

create function private.sm_lines_now(target uuid, delivered boolean) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'line_no', l.line_no, 'variant_id', l.variant_id, 'product_name', l.product_name, 'variant_label', l.variant_label,
    'ordering_unit', l.ordering_unit, 'units_per_ordering_unit', l.units_per_ordering_unit,
    'qty', q.qty, 'sm_unit_price_kobo', l.sm_unit_price_kobo, 'dist_unit_price_kobo', l.dist_unit_price_kobo,
    'line_total_kobo', q.qty * l.sm_unit_price_kobo,
    'margin_kobo', q.qty * greatest(0, l.sm_unit_price_kobo - coalesce(l.dist_unit_price_kobo, l.sm_unit_price_kobo))) order by l.line_no), '[]')
  from public.sm_order_lines l
  cross join lateral (select case when l.removed then 0 when delivered then coalesce(l.qty_delivered, 0) - l.qty_returned else l.qty_ordered end as qty) q
  where l.order_id = target and not l.removed and q.qty > 0
$$;

create function private.sm_issue(o public.sm_orders, reason text, distributor_reason text, cancelled boolean, by_admin uuid, now_at timestamptz) returns public.sm_invoices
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
  insert into public.sm_invoices (order_id, version_no, issued_at, issued_by, reason, distributor_reason, cancelled, lines, total_kobo, margin_kobo, received_at_issue_kobo, bank_snapshot)
  values (o.id, coalesce(before.version_no, 0) + 1, now_at, by_admin, reason, distributor_reason, cancelled, lines, total, margin, received, bank)
  returning * into i;
  perform private.sm_event(o.account_id, o.id, null, null, null, 'invoice_issued', 'distributor', jsonb_build_object('version_no', i.version_no, 'total_kobo', i.total_kobo,
    'distributor_reason', distributor_reason), now_at);
  return i;
end
$$;

create function private.sm_make_pdf() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.call_function('invoice_pdf_url', jsonb_build_object('kind', 'supermarket', 'id', new.id));
  return null;
end
$$;
create trigger make_pdf after insert on public.sm_invoices for each row execute function private.sm_make_pdf();

create function private.sm_reason(value text, field text) returns text
language sql volatile set search_path = ''
as $$ select private.require_text(value, field, 500) $$;

create function private.sm_seller() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('legal_name', s.seller_legal_name, 'rc_number', s.seller_rc_number, 'address', s.seller_address,
    'phone', s.contact_phone, 'email', s.contact_email)
  from public.settings s where s.id = 1
$$;

create function private.sm_branch_problem(o public.outlets) returns text
language sql stable security definer set search_path = ''
as $$
  select case when o.name is null or o.town_id is null or o.address is null or o.phone_e164 is null then 'branch_incomplete' end
$$;

create function private.read_sm_account(fields jsonb) returns public.sm_accounts
language plpgsql volatile security definer set search_path = ''
as $$
declare
  a public.sm_accounts;
begin
  if jsonb_typeof(fields) is distinct from 'object' then perform private.refuse('fields', 'invalid'); end if;
  a.name := private.require_text(fields ->> 'name', 'name', 160);
  a.billing_mode := fields ->> 'billing_mode';
  if a.billing_mode is null or a.billing_mode not in ('branch', 'head_office') then perform private.refuse('billing_mode', 'invalid'); end if;
  a.contact_name := private.require_text(fields ->> 'contact_name', 'contact_name', 120);
  a.phone_e164 := private.ng_phone(fields ->> 'phone', 'phone');
  if a.phone_e164 is null then perform private.refuse('phone', 'required'); end if;
  a.email := nullif(btrim(coalesce(fields ->> 'email', '')), '');
  if a.email is not null and (a.email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' or length(a.email) > 254) then perform private.refuse('email', 'invalid'); end if;
  a.billing_address := private.require_text(fields ->> 'billing_address', 'billing_address', 300);
  a.state := fields ->> 'state';
  if not exists (select 1 from public.locations l where l.state = a.state) then perform private.refuse('state', 'invalid'); end if;
  a.internal_note := private.optional_text(fields ->> 'internal_note', 'internal_note', 2000);
  return a;
end
$$;

create function private.sm_plain_name(value text) returns text
language sql immutable set search_path = ''
as $$ select regexp_replace(lower(coalesce(value, '')), '[^a-z0-9]', '', 'g') $$;

create function public.save_sm_account(id uuid, fields jsonb, expected_version int, confirm_duplicate boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  a public.sm_accounts;
  input public.sm_accounts := private.read_sm_account(fields);
  dupes jsonb;
  now_at timestamptz := private.clock_now();
begin
  if save_sm_account.id is not null then
    select * into a from public.sm_accounts x where x.id = save_sm_account.id for update;
    if a.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
    if a.version is distinct from expected_version then
      return jsonb_build_object('result', 'stale', 'version', a.version);
    end if;
    if input.billing_mode = 'branch' and (select count(*) from public.sm_branches b where b.account_id = a.id) > 1 then
      perform private.refuse('billing_mode', 'too_many_branches');
    end if;
  end if;
  select jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'account_ref', x.account_ref)) into dupes
  from public.sm_accounts x
  where x.id is distinct from save_sm_account.id
    and (private.sm_plain_name(x.name) = private.sm_plain_name(input.name) or x.phone_e164 = input.phone_e164
      or exists (select 1 from public.sm_branches b join public.outlets o on o.id = b.outlet_id where b.account_id = x.id and o.phone_e164 = input.phone_e164));
  if dupes is not null and confirm_duplicate is not true then
    return jsonb_build_object('result', 'duplicate', 'accounts', dupes);
  end if;
  if a.id is null then
    insert into public.sm_accounts (name, billing_mode, contact_name, phone_e164, email, billing_address, state, internal_note, created_at, updated_at)
    values (input.name, input.billing_mode, input.contact_name, input.phone_e164, input.email, input.billing_address, input.state, input.internal_note, now_at, now_at)
    returning * into a;
    perform private.sm_event(a.id, null, null, null, null, 'account_created', 'internal', to_jsonb(a) - 'version' - 'created_at' - 'updated_at', now_at);
  else
    perform private.sm_event(a.id, null, null, null, null, 'account_changed', 'internal', jsonb_build_object(
      'before', to_jsonb(a) - 'version' - 'created_at' - 'updated_at' - 'id' - 'account_ref' - 'status',
      'after', jsonb_build_object('name', input.name, 'billing_mode', input.billing_mode, 'contact_name', input.contact_name, 'phone_e164', input.phone_e164,
        'email', input.email, 'billing_address', input.billing_address, 'state', input.state, 'internal_note', input.internal_note)), now_at);
    update public.sm_accounts x set name = input.name, billing_mode = input.billing_mode, contact_name = input.contact_name, phone_e164 = input.phone_e164,
      email = input.email, billing_address = input.billing_address, state = input.state, internal_note = input.internal_note,
      version = x.version + 1, updated_at = now_at
    where x.id = a.id returning * into a;
  end if;
  return jsonb_build_object('result', 'done', 'id', a.id, 'account_ref', a.account_ref, 'version', a.version);
end
$$;

create function private.sm_set_account_status(target uuid, expected_version int, reason text, new_status text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  a public.sm_accounts;
  why text := private.sm_reason(reason, 'reason');
  open_orders int;
  credit bigint;
  now_at timestamptz := private.clock_now();
begin
  select * into a from public.sm_accounts x where x.id = target for update;
  if a.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if a.version is distinct from expected_version or a.status = new_status then
    return jsonb_build_object('result', 'stale', 'version', a.version, 'status', a.status);
  end if;
  if new_status = 'closed' then
    select count(*) into open_orders from public.sm_orders o where o.account_id = a.id and not private.sm_complete(o);
    select coalesce(sum(greatest(0, private.sm_balance(o))), 0) into credit from public.sm_orders o where o.account_id = a.id;
    if open_orders > 0 or credit > 0 then
      return jsonb_build_object('result', 'refused', 'open_orders', open_orders, 'credit_kobo', credit, 'version', a.version);
    end if;
  end if;
  update public.sm_accounts x set status = new_status, version = x.version + 1, updated_at = now_at where x.id = a.id returning * into a;
  perform private.sm_event(a.id, null, null, null, null, 'account_' || new_status, 'internal', jsonb_build_object('reason', why), now_at);
  return jsonb_build_object('result', 'done', 'id', a.id, 'version', a.version);
end
$$;

create function public.close_sm_account(id uuid, expected_version int, reason text) returns jsonb
language sql volatile security definer set search_path = ''
as $$ select private.sm_set_account_status(id, expected_version, reason, 'closed') $$;

create function public.reopen_sm_account(id uuid, expected_version int, reason text) returns jsonb
language sql volatile security definer set search_path = ''
as $$ select private.sm_set_account_status(id, expected_version, reason, 'active') $$;

create function private.sm_lock_distributor(target uuid, strong boolean) returns public.distributors
language plpgsql security definer set search_path = ''
as $$
declare
  d public.distributors;
begin
  if target is null then return null; end if;
  if strong then
    select * into d from public.distributors x where x.id = target for update;
  else
    select * into d from public.distributors x where x.id = target for share;
  end if;
  return d;
end
$$;

create function public.add_sm_branch(account_id uuid, outlet_id uuid, distributor_id uuid, expected_version int, confirm_duplicate boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  a public.sm_accounts;
  o public.outlets;
  d public.distributors := private.sm_lock_distributor(add_sm_branch.distributor_id, false);
  dupes jsonb;
  now_at timestamptz := private.clock_now();
begin
  select * into a from public.sm_accounts x where x.id = add_sm_branch.account_id for update;
  if a.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if a.version is distinct from expected_version then return jsonb_build_object('result', 'stale', 'version', a.version); end if;
  if a.status <> 'active' then perform private.refuse('account_id', 'closed'); end if;
  select * into o from public.outlets x where x.id = add_sm_branch.outlet_id for share;
  if o.id is null then perform private.refuse('outlet_id', 'not_found'); end if;
  if exists (select 1 from public.sm_branches b where b.outlet_id = o.id) then perform private.refuse('outlet_id', 'already_a_branch'); end if;
  if a.billing_mode = 'branch' and exists (select 1 from public.sm_branches b where b.account_id = a.id) then perform private.refuse('outlet_id', 'branch_account_has_one'); end if;
  if add_sm_branch.distributor_id is not null and (d.id is null or d.approval_status <> 'approved') then perform private.refuse('distributor_id', 'not_approved'); end if;
  select jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'account_ref', x.account_ref)) into dupes
  from public.sm_accounts x
  where x.id <> a.id and o.phone_e164 is not null and (x.phone_e164 = o.phone_e164
    or exists (select 1 from public.sm_branches b join public.outlets y on y.id = b.outlet_id where b.account_id = x.id and y.phone_e164 = o.phone_e164));
  if dupes is not null and confirm_duplicate is not true then
    return jsonb_build_object('result', 'duplicate', 'accounts', dupes);
  end if;
  insert into public.sm_branches (outlet_id, account_id, distributor_id, linked_since, created_at, updated_at)
  values (o.id, a.id, d.id, case when d.id is not null then now_at end, now_at, now_at);
  update public.sm_accounts x set version = x.version + 1, updated_at = now_at where x.id = a.id returning * into a;
  perform private.sm_event(a.id, null, o.id, d.id, null, 'branch_added', 'internal', jsonb_build_object('outlet', o.name, 'distributor_id', d.id), now_at);
  return jsonb_build_object('result', 'done', 'id', a.id, 'version', a.version);
end
$$;

create function public.remove_sm_branch(outlet_id uuid, expected_version int, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  b public.sm_branches;
  why text := private.sm_reason(reason, 'reason');
  open_orders int;
  unpaid int;
  now_at timestamptz := private.clock_now();
begin
  select * into b from public.sm_branches x where x.outlet_id = remove_sm_branch.outlet_id for update;
  if b.outlet_id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if b.version is distinct from expected_version then return jsonb_build_object('result', 'stale', 'version', b.version); end if;
  select count(*) filter (where not private.sm_complete(o)), count(*) filter (where private.sm_share_status(o) in ('pending', 'due', 'adjusted'))
  into open_orders, unpaid from public.sm_orders o where o.outlet_id = b.outlet_id;
  if open_orders > 0 or unpaid > 0 then
    return jsonb_build_object('result', 'refused', 'open_orders', open_orders, 'unpaid_shares', unpaid, 'version', b.version);
  end if;
  delete from public.sm_branches x where x.outlet_id = b.outlet_id;
  perform private.sm_event(b.account_id, null, b.outlet_id, b.distributor_id, null, 'branch_removed', 'internal', jsonb_build_object('reason', why), now_at);
  return jsonb_build_object('result', 'done');
end
$$;

create function public.set_branch_distributor(outlet_id uuid, distributor_id uuid, reason text, expected_version int, shown_forfeit_kobo bigint default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  peek public.sm_branches;
  b public.sm_branches;
  old_d public.distributors;
  new_d public.distributors;
  why text := private.sm_reason(reason, 'reason');
  ev bigint;
  forfeited int := 0;
  forfeited_kobo bigint := 0;
  now_at timestamptz := private.clock_now();
begin
  select * into peek from public.sm_branches x where x.outlet_id = set_branch_distributor.outlet_id;
  if peek.outlet_id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if peek.distributor_id is not distinct from set_branch_distributor.distributor_id then
    return jsonb_build_object('result', 'done', 'version', peek.version, 'unchanged', true);
  end if;
  if peek.distributor_id is not null and set_branch_distributor.distributor_id is not null and peek.distributor_id > set_branch_distributor.distributor_id then
    new_d := private.sm_lock_distributor(set_branch_distributor.distributor_id, false);
    old_d := private.sm_lock_distributor(peek.distributor_id, true);
  else
    old_d := private.sm_lock_distributor(peek.distributor_id, true);
    new_d := private.sm_lock_distributor(set_branch_distributor.distributor_id, false);
  end if;
  select * into b from public.sm_branches x where x.outlet_id = set_branch_distributor.outlet_id for update;
  if b.version is distinct from expected_version or b.distributor_id is distinct from peek.distributor_id then
    return jsonb_build_object('result', 'stale', 'version', b.version);
  end if;
  if set_branch_distributor.distributor_id is not null and (new_d.id is null or new_d.approval_status <> 'approved') then
    perform private.refuse('distributor_id', 'not_approved');
  end if;
  if b.distributor_id is not null then
    perform 1 from public.sm_orders o where o.outlet_id = b.outlet_id and o.distributor_id = b.distributor_id order by o.id for update;
    select count(*), coalesce(sum(private.sm_share(o) - private.sm_paid_out(o.id)), 0) into forfeited, forfeited_kobo from public.sm_orders o
    where o.outlet_id = b.outlet_id and o.distributor_id = b.distributor_id and o.status <> 'cancelled' and o.forfeited_unlinked_at is null
      and o.written_off_at is null and o.forfeited_closed_at is null and private.sm_share(o) > private.sm_paid_out(o.id);
    if shown_forfeit_kobo is not null and shown_forfeit_kobo <> forfeited_kobo then
      return jsonb_build_object('result', 'forfeit_changed', 'forfeited', forfeited, 'forfeited_kobo', forfeited_kobo);
    end if;
  end if;
  ev := private.sm_event(b.account_id, null, b.outlet_id, b.distributor_id, null, 'branch_link_changed', 'internal',
    jsonb_build_object('from', b.distributor_id, 'to', new_d.id, 'reason', why, 'forfeited', forfeited, 'forfeited_kobo', forfeited_kobo), now_at);
  if b.distributor_id is not null then
    update public.sm_orders o set forfeited_unlinked_at = now_at, forfeited_unlink_event = ev, version = o.version + 1, updated_at = now_at
    where o.outlet_id = b.outlet_id and o.distributor_id = b.distributor_id and o.status <> 'cancelled' and o.forfeited_unlinked_at is null;
  end if;
  update public.sm_branches x set distributor_id = new_d.id, linked_since = case when new_d.id is not null then now_at end,
    version = x.version + 1, updated_at = now_at
  where x.outlet_id = b.outlet_id returning * into b;
  return jsonb_build_object('result', 'done', 'version', b.version, 'forfeited', forfeited, 'forfeited_kobo', forfeited_kobo);
end
$$;

create function public.set_sm_price(variant_id uuid, price_kobo bigint, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  p public.variant_sm_prices;
begin
  if not exists (select 1 from public.product_variants v where v.id = set_sm_price.variant_id) then raise exception 'not_found' using errcode = 'P0001'; end if;
  if price_kobo is null or price_kobo not between 1 and 100000000000 then perform private.refuse('price_kobo', 'invalid'); end if;
  select * into p from public.variant_sm_prices x where x.variant_id = set_sm_price.variant_id for update;
  if p.id is null then
    if expected_version is not null then return jsonb_build_object('result', 'stale', 'version', null); end if;
    insert into public.variant_sm_prices (variant_id, price_kobo) values (set_sm_price.variant_id, set_sm_price.price_kobo) returning * into p;
  else
    if p.version is distinct from expected_version then return jsonb_build_object('result', 'stale', 'version', p.version); end if;
    update public.variant_sm_prices x set price_kobo = set_sm_price.price_kobo, version = x.version + 1 where x.id = p.id returning * into p;
  end if;
  return jsonb_build_object('result', 'done', 'id', p.id, 'version', p.version);
end
$$;

create function private.sm_read_lines(lines jsonb) returns table (variant_id uuid, qty int)
language plpgsql volatile set search_path = ''
as $$
declare
  x jsonb;
  n int := 0;
  seen uuid[] := '{}';
  v uuid;
begin
  if jsonb_typeof(lines) is distinct from 'array' or jsonb_array_length(lines) not between 1 and 200 then perform private.refuse('lines', 'required'); end if;
  for x in select value from jsonb_array_elements(lines) loop
    v := private.optional_uuid(x, 'variant_id');
    if v is null then perform private.refuse('lines.' || n || '.variant_id', 'required'); end if;
    if v = any (seen) then perform private.refuse('lines.' || n || '.variant_id', 'twice'); end if;
    seen := seen || v;
    variant_id := v;
    qty := private.whole_number(x, 'qty', 1, 100000, true);
    n := n + 1;
    return next;
  end loop;
end
$$;

create function private.sm_add_line(target uuid, line int, v uuid, q int) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  sp bigint;
  dp bigint;
begin
  select x.price_kobo into sp from public.variant_sm_prices x where x.variant_id = v;
  if sp is null then perform private.refuse('lines.' || (line - 1) || '.variant_id', 'no_price'); end if;
  select x.price_kobo into dp from public.variant_prices x where x.variant_id = v;
  insert into public.sm_order_lines (order_id, line_no, variant_id, product_name, variant_label, ordering_unit, units_per_ordering_unit, sm_unit_price_kobo, dist_unit_price_kobo, qty_ordered)
  select target, line, pv.id, p.name, pv.label, coalesce(pv.ordering_unit, 'unit'), coalesce(pv.units_per_ordering_unit, 1), sp, dp, q
  from public.product_variants pv join public.products p on p.id = pv.product_id where pv.id = v;
end
$$;

create function private.sm_check_part(o public.sm_orders, charge bigint, part bigint) returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  if charge is null or charge not between 0 and 100000000000 then perform private.refuse('delivery_charge', 'invalid'); end if;
  if part is null or part < 0 then perform private.refuse('distributor_part', 'invalid'); end if;
  if o.distributor_id is null and part <> 0 then perform private.refuse('distributor_part', 'no_distributor'); end if;
  if part > charge then perform private.refuse('distributor_part', 'above_charge'); end if;
  if part > private.sm_margin(o.id) then perform private.refuse('distributor_part', 'above_margin'); end if;
end
$$;

create function public.create_sm_order(idem_key uuid, account_id uuid, outlet_id uuid, lines jsonb, delivery_charge bigint, distributor_part bigint) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  hash text := md5(jsonb_build_object('account_id', account_id, 'outlet_id', outlet_id, 'lines', lines, 'charge', delivery_charge, 'part', distributor_part)::text);
  found public.sm_orders;
  a public.sm_accounts;
  b public.sm_branches;
  ol public.outlets;
  d public.distributors;
  o public.sm_orders;
  r record;
  n int := 0;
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
  select * into b from public.sm_branches x where x.outlet_id = create_sm_order.outlet_id;
  d := private.sm_lock_distributor(b.distributor_id, false);
  select * into a from public.sm_accounts x where x.id = create_sm_order.account_id for share;
  if a.id is null or a.status <> 'active' then perform private.refuse('account_id', 'not_active'); end if;
  select * into b from public.sm_branches x where x.outlet_id = create_sm_order.outlet_id for share;
  if b.outlet_id is null or b.account_id <> a.id then perform private.refuse('outlet_id', 'not_a_branch'); end if;
  if b.distributor_id is distinct from d.id then raise exception 'branch_changed' using errcode = 'P0001'; end if;
  select * into ol from public.outlets x where x.id = b.outlet_id;
  if private.sm_branch_problem(ol) is not null then perform private.refuse('outlet_id', 'branch_incomplete'); end if;
  if seller ->> 'legal_name' is null then raise exception 'seller_not_ready' using errcode = 'P0001'; end if;
  insert into public.sm_orders (account_id, outlet_id, idempotency_key, request_hash, distributor_id, delivery_charge_kobo, distributor_part_kobo,
    account_snapshot, branch_snapshot, seller_snapshot, entered_by, created_at, updated_at)
  values (a.id, b.outlet_id, idem_key, hash, case when d.approval_status = 'approved' then d.id end, 0, 0,
    jsonb_build_object('account_ref', a.account_ref, 'name', a.name, 'billing_mode', a.billing_mode, 'contact_name', a.contact_name,
      'phone', a.phone_e164, 'email', a.email, 'billing_address', a.billing_address, 'state', a.state),
    jsonb_build_object('name', ol.name, 'branch_label', ol.branch_label, 'address', ol.address, 'area', ol.area, 'phone', ol.phone_e164,
      'town', (select t.name from public.outlet_towns t where t.id = ol.town_id), 'state', (select t.state from public.outlet_towns t where t.id = ol.town_id)),
    seller, me.user_id, now_at, now_at)
  returning * into o;
  for r in select * from private.sm_read_lines(lines) loop
    n := n + 1;
    perform private.sm_add_line(o.id, n, r.variant_id, r.qty);
  end loop;
  perform private.sm_issue(o, null, null, false, me.user_id, now_at);
  perform private.sm_check_part(o, delivery_charge, distributor_part);
  update public.sm_orders x set delivery_charge_kobo = delivery_charge, distributor_part_kobo = distributor_part where x.id = o.id returning * into o;
  perform private.sm_event(a.id, o.id, b.outlet_id, o.distributor_id, null, 'order_entered', 'internal',
    jsonb_build_object('delivery_charge_kobo', delivery_charge, 'distributor_part_kobo', distributor_part), now_at);
  return private.sm_done(o) || jsonb_build_object('invoice_number', o.invoice_number);
end
$$;

create function private.sm_no_money_changes(o public.sm_orders) returns void
language plpgsql immutable set search_path = ''
as $$
begin
  if o.status = 'cancelled' then raise exception 'wrong_status' using errcode = 'P0001', detail = '{"status": "cancelled"}'; end if;
  if o.written_off_at is not null then raise exception 'written_off' using errcode = 'P0001'; end if;
end
$$;

create function public.change_sm_order(id uuid, expected_version int, lines jsonb, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  o public.sm_orders := private.sm_order_for_update(change_sm_order.id);
  why text;
  r record;
  existing public.sm_order_lines;
  n int;
  wanted uuid[] := '{}';
  now_at timestamptz := private.clock_now();
begin
  if o.version is distinct from expected_version then return private.sm_stale(o); end if;
  if o.status not in ('invoiced', 'scheduled') then raise exception 'wrong_status' using errcode = 'P0001', detail = jsonb_build_object('status', o.status)::text; end if;
  if exists (select 1 from public.sm_payments p where p.order_id = o.id and p.voided_at is null)
    or exists (select 1 from public.sm_credit_moves m where m.to_order_id = o.id and m.voided_at is null) then
    raise exception 'money_recorded' using errcode = 'P0001';
  end if;
  if private.sm_paid_out(o.id) <> 0 then raise exception 'paid_out' using errcode = 'P0001'; end if;
  why := private.sm_reason(reason, 'reason');
  select coalesce(max(l.line_no), 0) into n from public.sm_order_lines l where l.order_id = o.id;
  for r in select * from private.sm_read_lines(lines) loop
    wanted := wanted || r.variant_id;
    select * into existing from public.sm_order_lines l where l.order_id = o.id and l.variant_id = r.variant_id;
    if existing.id is null then
      n := n + 1;
      perform private.sm_add_line(o.id, n, r.variant_id, r.qty);
    else
      update public.sm_order_lines l set qty_ordered = r.qty, removed = false where l.id = existing.id;
    end if;
  end loop;
  update public.sm_order_lines l set removed = true where l.order_id = o.id and not (l.variant_id = any (wanted));
  update public.sm_orders x set version = x.version + 1, updated_at = now_at where x.id = o.id returning * into o;
  perform private.sm_issue(o, why, null, false, me.user_id, now_at);
  perform private.sm_event(o.account_id, o.id, null, null, null, 'order_changed', 'internal', jsonb_build_object('reason', why, 'lines', lines), now_at);
  return private.sm_done(o);
end
$$;

create function public.issue_sm_invoice_copy(id uuid, expected_version int, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  o public.sm_orders := private.sm_order_for_update(issue_sm_invoice_copy.id);
  why text := private.sm_reason(reason, 'reason');
  now_at timestamptz := private.clock_now();
begin
  if o.version is distinct from expected_version then return private.sm_stale(o); end if;
  perform private.sm_no_money_changes(o);
  update public.sm_orders x set version = x.version + 1, updated_at = now_at where x.id = o.id returning * into o;
  perform private.sm_issue(o, why, null, false, me.user_id, now_at);
  return private.sm_done(o);
end
$$;

create function public.set_sm_delivery_charge(id uuid, expected_version int, charge bigint, part bigint, reason text, distributor_reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  o public.sm_orders := private.sm_order_for_update(set_sm_delivery_charge.id);
  why text;
  now_at timestamptz := private.clock_now();
begin
  if o.version is distinct from expected_version then return private.sm_stale(o); end if;
  perform private.sm_no_money_changes(o);
  if exists (select 1 from public.payout_lines l join public.distributor_payouts p on p.id = l.payout_id where l.order_id = o.id and p.voided_at is null) then
    raise exception 'paid_out' using errcode = 'P0001';
  end if;
  why := private.sm_reason(reason, 'reason');
  perform private.sm_check_part(o, charge, part);
  perform private.sm_event(o.account_id, o.id, null, o.distributor_id, null, 'delivery_charge_changed', 'distributor', jsonb_build_object(
    'reason', why, 'distributor_reason', nullif(btrim(coalesce(distributor_reason, '')), ''), 'charge_before', o.delivery_charge_kobo, 'part_before', o.distributor_part_kobo,
    'charge_after', charge, 'part_after', part), now_at);
  update public.sm_orders x set delivery_charge_kobo = charge, distributor_part_kobo = part, version = x.version + 1, updated_at = now_at
  where x.id = o.id returning * into o;
  return private.sm_done(o);
end
$$;

create function public.set_sm_delivery_date(id uuid, expected_version int, date date, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  o public.sm_orders := private.sm_order_for_update(set_sm_delivery_date.id);
  why text;
  now_at timestamptz := private.clock_now();
begin
  if o.version is distinct from expected_version then return private.sm_stale(o); end if;
  if o.status not in ('invoiced', 'scheduled') then raise exception 'wrong_status' using errcode = 'P0001', detail = jsonb_build_object('status', o.status)::text; end if;
  if set_sm_delivery_date.date is null or set_sm_delivery_date.date < private.lagos_day(now_at) then perform private.refuse('date', 'invalid'); end if;
  if o.delivery_date is not null then why := private.sm_reason(reason, 'reason'); end if;
  perform private.sm_event(o.account_id, o.id, null, null, null, case when o.delivery_date is null then 'delivery_date_set' else 'delivery_date_corrected' end, 'internal',
    jsonb_build_object('before', o.delivery_date, 'after', set_sm_delivery_date.date, 'reason', why), now_at);
  update public.sm_orders x set delivery_date = set_sm_delivery_date.date, status = 'scheduled', version = x.version + 1, updated_at = now_at
  where x.id = o.id returning * into o;
  return private.sm_done(o);
end
$$;

create function public.mark_sm_delivered(id uuid, expected_version int, delivered_on date, received_by text, quantities jsonb, reason text, distributor_reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  o public.sm_orders := private.sm_order_for_update(mark_sm_delivered.id);
  who text;
  short boolean := false;
  l public.sm_order_lines;
  q int;
  why text;
  dwhy text;
  now_at timestamptz := private.clock_now();
begin
  if o.version is distinct from expected_version then return private.sm_stale(o); end if;
  if o.status not in ('invoiced', 'scheduled') then raise exception 'wrong_status' using errcode = 'P0001', detail = jsonb_build_object('status', o.status)::text; end if;
  if mark_sm_delivered.delivered_on is null or mark_sm_delivered.delivered_on > private.lagos_day(now_at) or mark_sm_delivered.delivered_on < private.lagos_day(o.created_at) then
    perform private.refuse('delivered_on', 'invalid');
  end if;
  who := private.require_text(received_by, 'received_by', 120);
  if jsonb_typeof(quantities) is distinct from 'object' then perform private.refuse('quantities', 'required'); end if;
  for l in select * from public.sm_order_lines x where x.order_id = o.id and not x.removed order by x.line_no for update loop
    q := private.whole_number(quantities, l.line_no::text, 0, l.qty_ordered, true);
    if q < l.qty_ordered then short := true; end if;
    update public.sm_order_lines x set qty_delivered = q where x.id = l.id;
  end loop;
  if short then
    why := private.sm_reason(reason, 'reason');
    dwhy := private.sm_reason(distributor_reason, 'distributor_reason');
  end if;
  update public.sm_orders x set status = 'delivered', delivered_on = mark_sm_delivered.delivered_on, delivery_date = coalesce(x.delivery_date, mark_sm_delivered.delivered_on), received_by = who, version = x.version + 1, updated_at = now_at
  where x.id = o.id returning * into o;
  if short then perform private.sm_issue(o, why, dwhy, false, me.user_id, now_at); end if;
  perform private.sm_event(o.account_id, o.id, null, o.distributor_id, null, 'delivered', 'distributor',
    jsonb_build_object('delivered_on', o.delivered_on, 'short', short, 'reason', why, 'distributor_reason', dwhy), now_at);
  return private.sm_done(o);
end
$$;

create function public.undo_sm_delivery(id uuid, expected_version int, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  o public.sm_orders := private.sm_order_for_update(undo_sm_delivery.id);
  why text := private.sm_reason(reason, 'reason');
  short boolean;
  now_at timestamptz := private.clock_now();
begin
  if o.version is distinct from expected_version then return private.sm_stale(o); end if;
  if o.status <> 'delivered' then raise exception 'wrong_status' using errcode = 'P0001', detail = jsonb_build_object('status', o.status)::text; end if;
  perform private.sm_no_money_changes(o);
  if exists (select 1 from public.sm_returns r where r.order_id = o.id and r.voided_at is null) then raise exception 'has_returns' using errcode = 'P0001'; end if;
  if private.sm_paid_out(o.id) <> 0 then raise exception 'paid_out' using errcode = 'P0001'; end if;
  select bool_or(coalesce(l.qty_delivered, 0) < l.qty_ordered) into short from public.sm_order_lines l where l.order_id = o.id and not l.removed;
  update public.sm_order_lines l set qty_delivered = null where l.order_id = o.id;
  update public.sm_orders x set status = case when x.delivery_date is null then 'invoiced' else 'scheduled' end, delivered_on = null, received_by = null,
    version = x.version + 1, updated_at = now_at
  where x.id = o.id returning * into o;
  if short then perform private.sm_issue(o, why, null, false, me.user_id, now_at); end if;
  perform private.sm_event(o.account_id, o.id, null, null, null, 'delivery_undone', 'internal', jsonb_build_object('reason', why), now_at);
  return private.sm_done(o);
end
$$;

create function public.record_sm_return(id uuid, expected_version int, line_no int, qty int, reason text, distributor_reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  o public.sm_orders := private.sm_order_for_update(record_sm_return.id);
  l public.sm_order_lines;
  why text;
  dwhy text;
  now_at timestamptz := private.clock_now();
begin
  if o.version is distinct from expected_version then return private.sm_stale(o); end if;
  if o.status <> 'delivered' then raise exception 'wrong_status' using errcode = 'P0001', detail = jsonb_build_object('status', o.status)::text; end if;
  perform private.sm_no_money_changes(o);
  select * into l from public.sm_order_lines x where x.order_id = o.id and x.line_no = record_sm_return.line_no and not x.removed for update;
  if l.id is null then perform private.refuse('line_no', 'invalid'); end if;
  if qty is null or qty < 1 or qty > coalesce(l.qty_delivered, 0) - l.qty_returned then perform private.refuse('qty', 'invalid'); end if;
  why := private.sm_reason(reason, 'reason');
  dwhy := private.sm_reason(distributor_reason, 'distributor_reason');
  insert into public.sm_returns (order_id, line_no, qty, reason, distributor_reason, by, at) values (o.id, l.line_no, qty, why, dwhy, me.user_id, now_at);
  update public.sm_order_lines x set qty_returned = x.qty_returned + record_sm_return.qty where x.id = l.id;
  update public.sm_orders x set version = x.version + 1, updated_at = now_at where x.id = o.id returning * into o;
  perform private.sm_issue(o, why, dwhy, false, me.user_id, now_at);
  perform private.sm_event(o.account_id, o.id, null, o.distributor_id, null, 'return_recorded', 'distributor',
    jsonb_build_object('line_no', l.line_no, 'qty', qty, 'reason', why, 'distributor_reason', dwhy), now_at);
  return private.sm_done(o);
end
$$;

create function public.void_sm_return(return_id uuid, expected_version int, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  r public.sm_returns;
  o public.sm_orders;
  why text := private.sm_reason(reason, 'reason');
  now_at timestamptz := private.clock_now();
begin
  select * into r from public.sm_returns x where x.id = return_id;
  if r.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  o := private.sm_order_for_update(r.order_id);
  select * into r from public.sm_returns x where x.id = return_id for update;
  if o.version is distinct from expected_version or r.voided_at is not null then return private.sm_stale(o); end if;
  perform private.sm_no_money_changes(o);
  update public.sm_returns x set voided_at = now_at, voided_by = me.user_id, void_reason = why where x.id = r.id;
  update public.sm_order_lines x set qty_returned = x.qty_returned - r.qty where x.order_id = o.id and x.line_no = r.line_no;
  update public.sm_orders x set version = x.version + 1, updated_at = now_at where x.id = o.id returning * into o;
  perform private.sm_issue(o, why, null, false, me.user_id, now_at);
  perform private.sm_event(o.account_id, o.id, null, o.distributor_id, null, 'return_voided', 'internal', jsonb_build_object('reason', why), now_at);
  return private.sm_done(o);
end
$$;

create function public.cancel_sm_order(id uuid, expected_version int, reason text, refund_on date, refund_note text, money_sent_back boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  o public.sm_orders := private.sm_order_for_update(cancel_sm_order.id);
  why text := private.sm_reason(reason, 'reason');
  held bigint;
  now_at timestamptz := private.clock_now();
begin
  if o.version is distinct from expected_version then return private.sm_stale(o); end if;
  if o.status not in ('invoiced', 'scheduled') then raise exception 'wrong_status' using errcode = 'P0001', detail = jsonb_build_object('status', o.status)::text; end if;
  if exists (select 1 from public.sm_credit_moves m where m.to_order_id = o.id and m.voided_at is null) then raise exception 'credit_applied' using errcode = 'P0001'; end if;
  if exists (select 1 from public.sm_credit_moves m where m.from_order_id = o.id and m.voided_at is null) then raise exception 'credit_used' using errcode = 'P0001'; end if;
  if private.sm_paid_out(o.id) <> 0 then raise exception 'paid_out' using errcode = 'P0001'; end if;
  held := private.sm_received(o.id);
  if held > 0 then
    if money_sent_back is not true then perform private.refuse('money_sent_back', 'required'); end if;
    if refund_on is null or refund_on > private.lagos_day(now_at) then perform private.refuse('refund_on', 'invalid'); end if;
    insert into public.sm_refunds (order_id, amount_kobo, refunded_on, note, reason, by, at)
    values (o.id, held, refund_on, private.optional_text(refund_note, 'refund_note', 500), why, me.user_id, now_at);
  end if;
  update public.sm_orders x set status = 'cancelled', version = x.version + 1, updated_at = now_at where x.id = o.id returning * into o;
  perform private.sm_issue(o, why, null, true, me.user_id, now_at);
  perform private.sm_event(o.account_id, o.id, null, o.distributor_id, null, 'cancelled', 'distributor', jsonb_build_object('reason', why, 'refunded_kobo', nullif(held, 0)), now_at);
  return private.sm_done(o);
end
$$;

create function public.write_off_sm_order(id uuid, expected_version int, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  o public.sm_orders := private.sm_order_for_update(write_off_sm_order.id);
  why text := private.sm_reason(reason, 'reason');
  debt bigint;
  now_at timestamptz := private.clock_now();
begin
  if o.version is distinct from expected_version then return private.sm_stale(o); end if;
  if o.status <> 'delivered' or o.written_off_at is not null then raise exception 'wrong_status' using errcode = 'P0001', detail = jsonb_build_object('status', o.status)::text; end if;
  debt := -private.sm_balance(o);
  if debt <= 0 then raise exception 'nothing_owed' using errcode = 'P0001'; end if;
  update public.sm_orders x set written_off_at = now_at, written_off_kobo = debt, write_off_reason = why, version = x.version + 1, updated_at = now_at
  where x.id = o.id returning * into o;
  perform private.sm_event(o.account_id, o.id, null, o.distributor_id, null, 'written_off', 'internal', jsonb_build_object('reason', why, 'amount_kobo', debt), now_at);
  return private.sm_done(o);
end
$$;

create function public.undo_sm_write_off(id uuid, expected_version int, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  o public.sm_orders := private.sm_order_for_update(undo_sm_write_off.id);
  why text := private.sm_reason(reason, 'reason');
  now_at timestamptz := private.clock_now();
begin
  if o.version is distinct from expected_version then return private.sm_stale(o); end if;
  if o.written_off_at is null then raise exception 'wrong_status' using errcode = 'P0001', detail = '{"status": "not_written_off"}'; end if;
  perform private.sm_event(o.account_id, o.id, null, o.distributor_id, null, 'write_off_undone', 'internal', jsonb_build_object('reason', why, 'amount_kobo', o.written_off_kobo), now_at);
  update public.sm_orders x set written_off_at = null, written_off_kobo = null, write_off_reason = null, version = x.version + 1, updated_at = now_at
  where x.id = o.id returning * into o;
  return private.sm_done(o);
end
$$;

create function private.sm_ref_check(target uuid, key text, amount bigint, whole bigint, without uuid, shared_with uuid[], shared_reason text) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  others jsonb;
  used bigint;
  prior bigint;
begin
  if key is null then return null; end if;
  if exists (select 1 from public.sm_payments p where p.order_id = target and p.voided_at is null and p.id is distinct from without and p.ref_key = key) then
    return jsonb_build_object('result', 'reference_twice');
  end if;
  select jsonb_agg(y.x order by y.x ->> 'invoice_number'), sum(y.used) filter (where y.counts), min(y.whole) into others, used, prior from (
    select jsonb_build_object('order_id', o.id, 'invoice_number', o.invoice_number, 'kind', 'supermarket', 'used_kobo', p.amount_kobo) as x, p.amount_kobo as used,
      p.bank_amount_kobo as whole, o.status <> 'cancelled' as counts
    from public.sm_payments p join public.sm_orders o on o.id = p.order_id
    where p.voided_at is null and p.ref_key = key and p.order_id <> target and p.id is distinct from without
    union all
    select jsonb_build_object('order_id', o.id, 'invoice_number', o.invoice_number, 'kind', 'distributor', 'used_kobo', c.amount_kobo), c.amount_kobo, c.bank_amount_kobo,
      not exists (select 1 from public.order_closures k where k.order_id = c.order_id and k.kind = 'refunded' and k.reopened_at is null)
    from public.payment_credits c join public.orders o on o.id = c.order_id
    where c.voided_at is null and c.ref_key = key) y;
  if others is null then return null; end if;
  if key like 'CHQ:%' then return jsonb_build_object('result', 'cheque_used', 'orders', others); end if;
  if exists (select 1 from jsonb_array_elements(others) z where not (z ->> 'order_id')::uuid = any (coalesce(shared_with, '{}')))
    or coalesce(btrim(shared_reason), '') = '' then
    return jsonb_build_object('result', 'reference_used', 'orders', others);
  end if;
  if coalesce(used, 0) + amount > least(coalesce(prior, whole), coalesce(whole, prior)) then
    return jsonb_build_object('result', 'over_credit', 'orders', others, 'left_kobo', greatest(least(coalesce(prior, whole), coalesce(whole, prior)) - coalesce(used, 0), 0));
  end if;
  return null;
end
$$;

create function private.sm_read_payment(method text, received_on date, amount bigint, ref text, bank_amount bigint, cheque_bank text, cheque_number text,
  manual_payer text, manual_statement_line text, manual_reason text, bank_checked boolean, today date) returns public.sm_payments
language plpgsql volatile set search_path = ''
as $$
declare
  p public.sm_payments;
begin
  if method is null or method not in ('transfer', 'cash', 'cheque') then perform private.refuse('method', 'invalid'); end if;
  if received_on is null or received_on > today then perform private.refuse('received_on', 'invalid'); end if;
  if amount is null or amount not between 1 and 100000000000000 then perform private.refuse('amount', 'invalid'); end if;
  p.method := method;
  p.received_on := received_on;
  p.amount_kobo := amount;
  p.bank_checked := coalesce(bank_checked, false);
  if method = 'transfer' then
    if not p.bank_checked then perform private.refuse('bank_checked', 'required'); end if;
    p.bank_txn_ref := nullif(btrim(coalesce(ref, '')), '');
    p.bank_amount_kobo := coalesce(bank_amount, amount);
    if p.bank_amount_kobo < amount then perform private.refuse('bank_amount', 'invalid'); end if;
    if p.bank_txn_ref is null then
      p.manual_payer := private.require_text(manual_payer, 'manual_payer', 120);
      p.manual_statement_line := private.require_text(manual_statement_line, 'manual_statement_line', 300);
      p.manual_reason := private.require_text(manual_reason, 'manual_reason', 500);
    else
      if length(p.bank_txn_ref) > 60 or private.ref_key(p.bank_txn_ref) = '' then perform private.refuse('ref', 'invalid'); end if;
      p.ref_key := private.ref_key(p.bank_txn_ref);
    end if;
  elsif method = 'cheque' then
    if not p.bank_checked then perform private.refuse('bank_checked', 'required'); end if;
    p.cheque_bank := private.require_text(cheque_bank, 'cheque_bank', 80);
    p.cheque_number := private.require_text(cheque_number, 'cheque_number', 40);
    p.ref_key := 'CHQ:' || private.ref_key(p.cheque_bank) || ':' || private.ref_key(p.cheque_number);
  end if;
  return p;
end
$$;

create function private.sm_save_payment(o public.sm_orders, p public.sm_payments, shared_with uuid[], shared_reason text, similar_to uuid[], similar_reason text,
  note text, corrects uuid, me uuid, now_at timestamptz) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  refusal jsonb;
  look_alike jsonb;
begin
  if p.method = 'transfer' and p.ref_key is not null then
    perform private.lock_credits(array['ref:' || p.ref_key, 'day:' || p.received_on || ':' || p.bank_amount_kobo]);
  elsif p.ref_key is not null then
    perform pg_advisory_xact_lock(hashtextextended('ref:' || p.ref_key, 0));
  elsif p.method = 'transfer' then
    perform pg_advisory_xact_lock(hashtextextended('day:' || p.received_on || ':' || p.bank_amount_kobo, 0));
  end if;
  if p.ref_key is not null then
    refusal := private.sm_ref_check(o.id, p.ref_key, p.amount_kobo, p.bank_amount_kobo, corrects, shared_with, shared_reason);
    if refusal is not null then return refusal || jsonb_build_object('version', o.version); end if;
  end if;
  if p.method = 'transfer' then
    select jsonb_agg(jsonb_build_object('order_id', x.id, 'invoice_number', x.invoice_number)) into look_alike from (
      select s.id, s.invoice_number from public.sm_payments y join public.sm_orders s on s.id = y.order_id
      where y.voided_at is null and y.id is distinct from sm_save_payment.corrects and y.method = 'transfer' and y.received_on = p.received_on and y.bank_amount_kobo = p.bank_amount_kobo
        and (y.ref_key is null or p.ref_key is null)
      union
      select s.id, s.invoice_number from public.payment_credits c join public.orders s on s.id = c.order_id
      where c.voided_at is null and c.credit_date = p.received_on and c.bank_amount_kobo = p.bank_amount_kobo and (c.manual or p.ref_key is null)) x;
    if look_alike is not null and (exists (select 1 from jsonb_array_elements(look_alike) z where not (z ->> 'order_id')::uuid = any (coalesce(similar_to, '{}')))
      or coalesce(btrim(similar_reason), '') = '') then
      return jsonb_build_object('result', 'similar', 'orders', look_alike, 'version', o.version);
    end if;
  end if;
  insert into public.sm_payments (order_id, method, received_on, amount_kobo, bank_txn_ref, ref_key, bank_amount_kobo, cheque_bank, cheque_number,
    manual_payer, manual_statement_line, manual_reason, shared_with, shared_reason, similar_to, similar_reason, bank_checked, note, by, at, corrects)
  values (o.id, p.method, p.received_on, p.amount_kobo, p.bank_txn_ref, p.ref_key, p.bank_amount_kobo, p.cheque_bank, p.cheque_number,
    p.manual_payer, p.manual_statement_line, p.manual_reason, coalesce(shared_with, '{}'), nullif(btrim(coalesce(shared_reason, '')), ''),
    coalesce(similar_to, '{}'), nullif(btrim(coalesce(similar_reason, '')), ''), p.bank_checked, private.optional_text(note, 'note', 500), me, now_at, corrects);
  return null;
end
$$;

create function public.record_sm_payment(id uuid, expected_version int, method text, received_on date, amount bigint, ref text, bank_amount bigint,
  cheque_bank text, cheque_number text, manual_payer text, manual_statement_line text, manual_reason text,
  shared_with uuid[], shared_reason text, similar_to uuid[], similar_reason text, bank_checked boolean, note text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  o public.sm_orders := private.sm_order_for_update(record_sm_payment.id);
  now_at timestamptz := private.clock_now();
  p public.sm_payments;
  refusal jsonb;
  was text;
begin
  if o.version is distinct from expected_version then return private.sm_stale(o); end if;
  perform private.sm_no_money_changes(o);
  p := private.sm_read_payment(method, received_on, amount, ref, bank_amount, cheque_bank, cheque_number, manual_payer, manual_statement_line, manual_reason,
    bank_checked, private.lagos_day(now_at));
  was := private.sm_share_status(o);
  refusal := private.sm_save_payment(o, p, shared_with, shared_reason, similar_to, similar_reason, note, null, me.user_id, now_at);
  if refusal is not null then return refusal; end if;
  update public.sm_orders x set version = x.version + 1, updated_at = now_at where x.id = o.id returning * into o;
  perform private.sm_event(o.account_id, o.id, null, o.distributor_id, null, 'payment_recorded', 'internal', jsonb_build_object('amount_kobo', amount, 'method', method), now_at);
  return private.sm_done(o) || jsonb_build_object('payment_status', private.sm_payment_status(o), 'share_status', private.sm_share_status(o),
    'share_became_due', was <> 'due' and private.sm_share_status(o) = 'due', 'share_kobo', private.sm_share(o));
end
$$;

create function private.sm_payment_for_update(payment_id uuid, expected_version int, out o public.sm_orders, out p public.sm_payments)
language plpgsql security definer set search_path = ''
as $$
begin
  select * into p from public.sm_payments x where x.id = payment_id;
  if p.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  o := private.sm_order_for_update(p.order_id);
  select * into p from public.sm_payments x where x.id = payment_id for update;
end
$$;

create function private.sm_check_removal(o public.sm_orders, removing bigint) returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  if private.sm_received(o.id) - removing < 0 then raise exception 'credit_used' using errcode = 'P0001'; end if;
end
$$;

create function public.void_sm_payment(payment_id uuid, expected_version int, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  x record := private.sm_payment_for_update(payment_id, expected_version);
  o public.sm_orders := x.o;
  why text := private.sm_reason(reason, 'reason');
  now_at timestamptz := private.clock_now();
begin
  if o.version is distinct from expected_version or (x.p).voided_at is not null then return private.sm_stale(o); end if;
  perform private.sm_no_money_changes(o);
  perform private.sm_check_removal(o, (x.p).amount_kobo);
  update public.sm_payments y set voided_at = now_at, voided_by = me.user_id, void_reason = why where y.id = (x.p).id;
  update public.sm_orders y set version = y.version + 1, updated_at = now_at where y.id = o.id returning * into o;
  perform private.sm_event(o.account_id, o.id, null, null, null, 'payment_removed', 'internal', jsonb_build_object('reason', why, 'amount_kobo', (x.p).amount_kobo), now_at);
  return private.sm_done(o);
end
$$;

create function public.correct_sm_payment(payment_id uuid, expected_version int, method text, received_on date, amount bigint, ref text, bank_amount bigint,
  cheque_bank text, cheque_number text, manual_payer text, manual_statement_line text, manual_reason text,
  shared_with uuid[], shared_reason text, similar_to uuid[], similar_reason text, bank_checked boolean, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  x record := private.sm_payment_for_update(payment_id, expected_version);
  o public.sm_orders := x.o;
  why text := private.sm_reason(reason, 'reason');
  p public.sm_payments;
  refusal jsonb;
  now_at timestamptz := private.clock_now();
begin
  if o.version is distinct from expected_version or (x.p).voided_at is not null then return private.sm_stale(o); end if;
  perform private.sm_no_money_changes(o);
  p := private.sm_read_payment(method, received_on, amount, ref, bank_amount, cheque_bank, cheque_number, manual_payer, manual_statement_line, manual_reason,
    bank_checked, private.lagos_day(now_at));
  perform private.sm_check_removal(o, (x.p).amount_kobo - p.amount_kobo);
  refusal := private.sm_save_payment(o, p, shared_with, shared_reason, similar_to, similar_reason, (x.p).note, (x.p).id, me.user_id, now_at);
  if refusal is not null then return refusal; end if;
  update public.sm_payments y set voided_at = now_at, voided_by = me.user_id, void_reason = why where y.id = (x.p).id;
  update public.sm_orders y set version = y.version + 1, updated_at = now_at where y.id = o.id returning * into o;
  perform private.sm_event(o.account_id, o.id, null, null, null, 'payment_corrected', 'internal', jsonb_build_object('reason', why, 'before_kobo', (x.p).amount_kobo, 'after_kobo', amount), now_at);
  return private.sm_done(o);
end
$$;

create function public.record_sm_refund(id uuid, expected_version int, amount bigint, refunded_on date, note text, money_sent_back boolean, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  o public.sm_orders := private.sm_order_for_update(record_sm_refund.id);
  why text;
  now_at timestamptz := private.clock_now();
begin
  if o.version is distinct from expected_version then return private.sm_stale(o); end if;
  perform private.sm_no_money_changes(o);
  why := private.sm_reason(reason, 'reason');
  if money_sent_back is not true then perform private.refuse('money_sent_back', 'required'); end if;
  if refunded_on is null or refunded_on > private.lagos_day(now_at) then perform private.refuse('refunded_on', 'invalid'); end if;
  if amount is null or amount < 1 or amount > private.sm_balance(o) then perform private.refuse('amount', 'above_credit'); end if;
  insert into public.sm_refunds (order_id, amount_kobo, refunded_on, note, reason, by, at)
  values (o.id, amount, refunded_on, private.optional_text(note, 'note', 500), why, me.user_id, now_at);
  update public.sm_orders x set version = x.version + 1, updated_at = now_at where x.id = o.id returning * into o;
  perform private.sm_event(o.account_id, o.id, null, null, null, 'refund_recorded', 'internal', jsonb_build_object('amount_kobo', amount, 'reason', why), now_at);
  return private.sm_done(o);
end
$$;

create function public.void_sm_refund(refund_id uuid, expected_version int, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  r public.sm_refunds;
  o public.sm_orders;
  why text := private.sm_reason(reason, 'reason');
  now_at timestamptz := private.clock_now();
begin
  select * into r from public.sm_refunds x where x.id = refund_id;
  if r.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  o := private.sm_order_for_update(r.order_id);
  select * into r from public.sm_refunds x where x.id = refund_id for update;
  if o.version is distinct from expected_version or r.voided_at is not null then return private.sm_stale(o); end if;
  perform private.sm_no_money_changes(o);
  update public.sm_refunds x set voided_at = now_at, voided_by = me.user_id, void_reason = why where x.id = r.id;
  update public.sm_orders x set version = x.version + 1, updated_at = now_at where x.id = o.id returning * into o;
  perform private.sm_event(o.account_id, o.id, null, null, null, 'refund_voided', 'internal', jsonb_build_object('reason', why), now_at);
  return private.sm_done(o);
end
$$;

create function public.move_sm_credit(from_order uuid, from_version int, to_order uuid, to_version int, amount bigint, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  a public.sm_orders;
  b public.sm_orders;
  why text := private.sm_reason(reason, 'reason');
  now_at timestamptz := private.clock_now();
begin
  if from_order = to_order then perform private.refuse('to_order', 'invalid'); end if;
  if from_order < to_order then
    a := private.sm_order_for_update(from_order); b := private.sm_order_for_update(to_order);
  else
    b := private.sm_order_for_update(to_order); a := private.sm_order_for_update(from_order);
  end if;
  if a.version is distinct from from_version or b.version is distinct from to_version then
    return jsonb_build_object('result', 'stale', 'from_version', a.version, 'to_version', b.version);
  end if;
  if a.account_id <> b.account_id then perform private.refuse('to_order', 'other_account'); end if;
  perform private.sm_no_money_changes(a);
  perform private.sm_no_money_changes(b);
  if amount is null or amount < 1 or amount > private.sm_balance(a) then perform private.refuse('amount', 'above_credit'); end if;
  if amount > -private.sm_balance(b) then perform private.refuse('amount', 'above_owed'); end if;
  insert into public.sm_credit_moves (from_order_id, to_order_id, amount_kobo, reason, by, at) values (a.id, b.id, amount, why, me.user_id, now_at);
  update public.sm_orders x set version = x.version + 1, updated_at = now_at where x.id in (a.id, b.id);
  perform private.sm_event(a.account_id, a.id, null, null, null, 'credit_moved_out', 'internal', jsonb_build_object('to', b.invoice_number, 'amount_kobo', amount, 'reason', why), now_at);
  perform private.sm_event(b.account_id, b.id, null, null, null, 'credit_moved_in', 'internal', jsonb_build_object('from', a.invoice_number, 'amount_kobo', amount, 'reason', why), now_at);
  return jsonb_build_object('result', 'done', 'from_version', a.version + 1, 'to_version', b.version + 1);
end
$$;

create function public.void_sm_credit_move(move_id uuid, from_version int, to_version int, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  m public.sm_credit_moves;
  a public.sm_orders;
  b public.sm_orders;
  why text := private.sm_reason(reason, 'reason');
  now_at timestamptz := private.clock_now();
begin
  select * into m from public.sm_credit_moves x where x.id = move_id;
  if m.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if m.from_order_id < m.to_order_id then
    a := private.sm_order_for_update(m.from_order_id); b := private.sm_order_for_update(m.to_order_id);
  else
    b := private.sm_order_for_update(m.to_order_id); a := private.sm_order_for_update(m.from_order_id);
  end if;
  select * into m from public.sm_credit_moves x where x.id = move_id for update;
  if a.version is distinct from from_version or b.version is distinct from to_version or m.voided_at is not null then
    return jsonb_build_object('result', 'stale', 'from_version', a.version, 'to_version', b.version);
  end if;
  perform private.sm_no_money_changes(a);
  perform private.sm_no_money_changes(b);
  perform private.sm_check_removal(b, m.amount_kobo);
  update public.sm_credit_moves x set voided_at = now_at, voided_by = me.user_id, void_reason = why where x.id = m.id;
  update public.sm_orders x set version = x.version + 1, updated_at = now_at where x.id in (a.id, b.id);
  perform private.sm_event(a.account_id, a.id, null, null, null, 'credit_move_voided', 'internal', jsonb_build_object('reason', why, 'amount_kobo', m.amount_kobo), now_at);
  perform private.sm_event(b.account_id, b.id, null, null, null, 'credit_move_voided', 'internal', jsonb_build_object('reason', why, 'amount_kobo', m.amount_kobo), now_at);
  return jsonb_build_object('result', 'done', 'from_version', a.version + 1, 'to_version', b.version + 1);
end
$$;

grant execute on function
  public.save_sm_account(uuid, jsonb, int, boolean), public.close_sm_account(uuid, int, text), public.reopen_sm_account(uuid, int, text),
  public.add_sm_branch(uuid, uuid, uuid, int, boolean), public.remove_sm_branch(uuid, int, text), public.set_branch_distributor(uuid, uuid, text, int, bigint),
  public.set_sm_price(uuid, bigint, int), public.create_sm_order(uuid, uuid, uuid, jsonb, bigint, bigint), public.change_sm_order(uuid, int, jsonb, text),
  public.issue_sm_invoice_copy(uuid, int, text), public.set_sm_delivery_charge(uuid, int, bigint, bigint, text, text), public.set_sm_delivery_date(uuid, int, date, text),
  public.mark_sm_delivered(uuid, int, date, text, jsonb, text, text), public.undo_sm_delivery(uuid, int, text),
  public.record_sm_return(uuid, int, int, int, text, text), public.void_sm_return(uuid, int, text),
  public.cancel_sm_order(uuid, int, text, date, text, boolean), public.write_off_sm_order(uuid, int, text), public.undo_sm_write_off(uuid, int, text),
  public.record_sm_payment(uuid, int, text, date, bigint, text, bigint, text, text, text, text, text, uuid[], text, uuid[], text, boolean, text),
  public.correct_sm_payment(uuid, int, text, date, bigint, text, bigint, text, text, text, text, text, uuid[], text, uuid[], text, boolean, text),
  public.void_sm_payment(uuid, int, text), public.record_sm_refund(uuid, int, bigint, date, text, boolean, text), public.void_sm_refund(uuid, int, text),
  public.move_sm_credit(uuid, int, uuid, int, bigint, text), public.void_sm_credit_move(uuid, int, int, text)
to authenticated;
