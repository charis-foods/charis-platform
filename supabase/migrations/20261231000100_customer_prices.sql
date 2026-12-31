-- Part P (customer prices), PR 1: the database. ARCHITECTURE §P1 to §P6.
-- Adds only: the live apps keep working. The old Settings screens still save through update_price and set_sm_price,
-- which now also write the price record.

-- §P2. The base middleman list. Until the admin can edit it (Part P PR 2), it follows the wholesale list, so shares
-- stay exactly as today (Decision P-Q7).
create table public.variant_mm_prices (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null unique references public.product_variants,
  price_kobo bigint not null check (price_kobo between 1 and 100000000000),
  version int not null default 1
);
alter table public.variant_mm_prices enable row level security;
create policy admin_read on public.variant_mm_prices for select to authenticated using ((select public.is_admin()));
grant select on public.variant_mm_prices to authenticated;
create trigger record_history after insert or update or delete on public.variant_mm_prices for each row execute function private.record_history();

-- §P2. One customer's own price for one size. Exactly one owner, matching the kind.
create table public.own_prices (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants,
  kind text not null check (kind in ('wholesale', 'middleman', 'supermarket')),
  distributor_id uuid references public.distributors,
  sm_account_id uuid references public.sm_accounts,
  outlet_id uuid references public.sm_branches (outlet_id),
  price_kobo bigint not null check (price_kobo between 1 and 100000000000),
  version int not null default 1,
  updated_at timestamptz not null,
  updated_by uuid not null references public.admins,
  check (case kind
    when 'supermarket' then distributor_id is null and num_nonnulls(sm_account_id, outlet_id) = 1
    else distributor_id is not null and sm_account_id is null and outlet_id is null end)
);
create unique index own_prices_distributor on public.own_prices (variant_id, kind, distributor_id) where distributor_id is not null;
create unique index own_prices_account on public.own_prices (variant_id, sm_account_id) where sm_account_id is not null;
create unique index own_prices_shop on public.own_prices (variant_id, outlet_id) where outlet_id is not null;
create index on public.own_prices (distributor_id);
create index on public.own_prices (sm_account_id);
create index on public.own_prices (outlet_id);
alter table public.own_prices enable row level security;
create policy admin_read on public.own_prices for select to authenticated using ((select public.is_admin()));
grant select on public.own_prices to authenticated;

-- §P2. The price record (AC-80.3): insert-only, for good. No foreign key to the size, so the record outlives it.
create table public.price_changes (
  id bigint generated always as identity primary key,
  at timestamptz not null,
  by_admin uuid references public.admins,
  variant_id uuid not null,
  kind text not null check (kind in ('wholesale', 'middleman', 'supermarket')),
  scope text not null check (scope in ('base', 'own')),
  distributor_id uuid,
  sm_account_id uuid,
  outlet_id uuid,
  old_kobo bigint,
  new_kobo bigint,
  reason text check (reason = btrim(reason) and length(reason) between 1 and 300),
  check (old_kobo is not null or new_kobo is not null),
  check (scope = 'own' or (distributor_id is null and sm_account_id is null and outlet_id is null and new_kobo is not null))
);
create index on public.price_changes (variant_id, at desc);
create index on public.price_changes (distributor_id, at desc);
create index on public.price_changes (sm_account_id, at desc);
create index on public.price_changes (outlet_id, at desc);
create trigger keep_fixed before update or delete on public.price_changes for each row execute function private.keep_fixed('');
alter table public.price_changes enable row level security;
create policy admin_read on public.price_changes for select to authenticated using ((select public.is_admin()));
grant select on public.price_changes to authenticated;

-- §P2. Which price an order line came from (AC-80.6); null on lines made before Part P.
alter table public.order_items add column price_source text check (price_source in ('base', 'own'));
alter table public.sm_order_lines add column price_source text check (price_source in ('base', 'own'));

-- §P6. Start the middleman list equal to the wholesale list, and record it.
insert into public.variant_mm_prices (variant_id, price_kobo) select variant_id, price_kobo from public.variant_prices;
insert into public.price_changes (at, by_admin, variant_id, kind, scope, old_kobo, new_kobo, reason)
select now(), null, variant_id, 'middleman', 'base', null, price_kobo, 'Started equal to the distributor price (Part P launch)' from public.variant_prices;

create function private.mirror_mm_price() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    delete from public.variant_mm_prices m where m.variant_id = old.variant_id;
    return old;
  end if;
  insert into public.variant_mm_prices (variant_id, price_kobo) values (new.variant_id, new.price_kobo)
  on conflict (variant_id) do update set price_kobo = excluded.price_kobo, version = public.variant_mm_prices.version + 1
  where public.variant_mm_prices.price_kobo is distinct from excluded.price_kobo;
  return new;
end
$$;
create trigger mirror_mm_price after insert or update of price_kobo or delete on public.variant_prices for each row execute function private.mirror_mm_price();

-- §P3. The one rule for which price is used. No row: the size can't be sold to that customer.
create function private.price_used(v uuid, k text, d uuid, acct uuid, shop uuid) returns table (price_kobo bigint, source text)
language sql stable security definer set search_path = ''
as $$
  select x.price_kobo, x.source from (
    select o.price_kobo, 'own' as source, 1 as rank from public.own_prices o
      where o.variant_id = v and k in ('wholesale', 'middleman') and o.kind = k and o.distributor_id = d
    union all
    select o.price_kobo, 'own', 2 from public.own_prices o where o.variant_id = v and k = 'supermarket' and shop is not null and o.outlet_id = shop
    union all
    select o.price_kobo, 'own', 3 from public.own_prices o where o.variant_id = v and k = 'supermarket' and acct is not null and o.sm_account_id = acct
    union all
    select b.price_kobo, 'base', 4 from public.variant_prices b where b.variant_id = v and k = 'wholesale'
    union all
    select b.price_kobo, 'base', 4 from public.variant_mm_prices b where b.variant_id = v and k = 'middleman'
    union all
    select b.price_kobo, 'base', 4 from public.variant_sm_prices b where b.variant_id = v and k = 'supermarket'
  ) x order by x.rank limit 1
$$;
revoke all on function private.price_used(uuid, text, uuid, uuid, uuid) from public, anon, authenticated, service_role;

-- A size can be on sale with no base price when customers have their own (Decision P-Q1).
create or replace function private.check_variant(v public.product_variants) returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if v.available then
    if v.ordering_unit is null then perform private.refuse('ordering_unit', 'required'); end if;
    if v.units_per_ordering_unit is null then perform private.refuse('units_per_ordering_unit', 'required'); end if;
    if v.min_qty is null then perform private.refuse('min_qty', 'required'); end if;
    if v.qty_increment is null then perform private.refuse('qty_increment', 'required'); end if;
    if not exists (select 1 from public.variant_prices p where p.variant_id = v.id)
      and not exists (select 1 from public.variant_sm_prices p where p.variant_id = v.id)
      and not exists (select 1 from public.own_prices o where o.variant_id = v.id) then
      perform private.refuse('price_kobo', 'required');
    end if;
  end if;
end
$$;

-- §P3. The distributor's checkout uses their wholesale price used.
create or replace function private.compute_quote(d public.distributors) returns jsonb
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
        when not v.available or not p.active or pr.price_kobo is null then 'unavailable'
        when i.qty < v.min_qty or (i.qty - v.min_qty) % v.qty_increment <> 0 then 'quantity'
        when exists (select 1 from public.variant_restrictions r join public.delivery_zones rz on rz.id = r.zone_id
          where r.variant_id = v.id and rz.state = l.state and (rz.location_id is null or rz.location_id = l.id)) then 'restricted'
      end) as line
    from public.carts c
    join public.cart_items i on i.cart_id = c.id
    join public.product_variants v on v.id = i.variant_id
    join public.products p on p.id = v.product_id
    left join lateral private.price_used(v.id, 'wholesale', d.id, null, null) pr on true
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

-- AC-80.6: each distributor order line notes whether its price was the base price or the distributor's own.
create function private.note_price_source() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.price_source is null then
    select pr.source into new.price_source
    from public.orders o cross join lateral private.price_used(new.variant_id, 'wholesale', o.distributor_id, null, null) pr
    where o.id = new.order_id and pr.price_kobo = new.unit_price_kobo;
  end if;
  return new;
end
$$;
create trigger note_price_source before insert on public.order_items for each row execute function private.note_price_source();

-- §P3. A supermarket line: the shop's supermarket price used, and the linked distributor's middleman price used (Decision P-Q3).
create function private.sm_line_prices(o_account uuid, o_outlet uuid, o_distributor uuid, v uuid) returns table (sm_kobo bigint, sm_source text, dist_kobo bigint)
language sql stable security definer set search_path = ''
as $$
  select s.price_kobo, s.source, (select m.price_kobo from private.price_used(v, 'middleman', o_distributor, null, null) m)
  from (select 1) one
  left join lateral private.price_used(v, 'supermarket', null, o_account,
    (select b.outlet_id from public.sm_branches b join public.sm_accounts a on a.id = b.account_id where b.outlet_id = o_outlet and a.billing_mode = 'head_office')) s on true
$$;
revoke all on function private.sm_line_prices(uuid, uuid, uuid, uuid) from public, anon, authenticated, service_role;

create or replace function private.sm_add_line(target uuid, line int, v uuid, q int) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  o public.sm_orders;
  pr record;
  pv public.product_variants;
begin
  select * into pv from public.product_variants x where x.id = v;
  if pv.id is null then perform private.refuse('lines.' || (line - 1) || '.variant_id', 'invalid'); end if;
  if pv.ordering_unit is null or btrim(pv.ordering_unit) = '' or pv.units_per_ordering_unit is null then
    perform private.refuse('lines.' || (line - 1) || '.variant_id', 'no_unit');
  end if;
  select * into o from public.sm_orders x where x.id = target;
  select * into pr from private.sm_line_prices(o.account_id, o.outlet_id, o.distributor_id, v);
  if pr.sm_kobo is null then perform private.refuse('lines.' || (line - 1) || '.variant_id', 'no_price'); end if;
  insert into public.sm_order_lines (order_id, line_no, variant_id, product_name, variant_label, ordering_unit, units_per_ordering_unit, sm_unit_price_kobo, dist_unit_price_kobo, qty_ordered, price_source)
  select target, line, pv.id, p.name, pv.label, pv.ordering_unit, pv.units_per_ordering_unit, pr.sm_kobo, pr.dist_kobo, q, pr.sm_source
  from public.products p where p.id = pv.product_id;
end
$$;

-- §P3. create_sm_order checks the prices the screen showed against the prices used.
create or replace function public.create_sm_order(idem_key uuid, account_id uuid, outlet_id uuid, lines jsonb, delivery_charge bigint, distributor_part bigint,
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
    perform 1 from public.variant_sm_prices x where x.variant_id = r.variant_id for share;
    perform 1 from public.variant_mm_prices x where x.variant_id = r.variant_id for share;
    perform 1 from public.own_prices x where x.variant_id = r.variant_id for share;
    select p.sm_kobo, p.dist_kobo into sp, dp from private.sm_line_prices(a.id, b.outlet_id, case when d.approval_status = 'approved' then d.id end, r.variant_id) p;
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

-- §P5. One row of the price record.
create function private.record_price(by_admin uuid, v uuid, k text, sc text, d uuid, acct uuid, shop uuid, old_kobo bigint, new_kobo bigint, why text) returns void
language sql volatile security definer set search_path = ''
as $$
  insert into public.price_changes (at, by_admin, variant_id, kind, scope, distributor_id, sm_account_id, outlet_id, old_kobo, new_kobo, reason)
  values (private.clock_now(), by_admin, v, k, sc, d, acct, shop, old_kobo, new_kobo, why)
$$;
revoke all on function private.record_price(uuid, uuid, text, text, uuid, uuid, uuid, bigint, bigint, text) from public, anon, authenticated, service_role;

-- The old Settings › Prices screen keeps working until Part P PR 2, and its changes are recorded too.
create or replace function public.update_price(variant_id uuid, price_kobo bigint, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  v public.product_variants;
  p public.variant_prices;
  was bigint;
begin
  if price_kobo is null or price_kobo not between 1 and 100000000000 then perform private.refuse('price_kobo', 'invalid'); end if;
  select * into v from public.product_variants x where x.id = update_price.variant_id for update;
  if v.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  select * into p from public.variant_prices x where x.variant_id = v.id for update;
  if p.version is distinct from expected_version then return private.stale(p.version); end if;
  was := p.price_kobo;
  if p.id is null then
    insert into public.variant_prices (variant_id, price_kobo) values (v.id, update_price.price_kobo) returning * into p;
  else
    update public.variant_prices x set price_kobo = update_price.price_kobo, version = x.version + 1 where x.id = p.id returning * into p;
  end if;
  if was is distinct from p.price_kobo then
    perform private.record_price(a.user_id, v.id, 'wholesale', 'base', null, null, null, was, p.price_kobo, case when was is not null then 'Changed on the old Prices screen' end);
  end if;
  return private.done(p.id, p.version);
end
$$;

create or replace function public.set_sm_price(variant_id uuid, price_kobo bigint, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  p public.variant_sm_prices;
  was bigint;
begin
  if not exists (select 1 from public.product_variants v where v.id = set_sm_price.variant_id) then raise exception 'not_found' using errcode = 'P0001'; end if;
  if price_kobo is null or price_kobo not between 1 and 100000000000 then perform private.refuse('price_kobo', 'invalid'); end if;
  select * into p from public.variant_sm_prices x where x.variant_id = set_sm_price.variant_id for update;
  if p.id is null then
    if expected_version is not null then return jsonb_build_object('result', 'stale', 'version', null); end if;
    insert into public.variant_sm_prices (variant_id, price_kobo) values (set_sm_price.variant_id, set_sm_price.price_kobo) returning * into p;
  else
    if p.version is distinct from expected_version then return jsonb_build_object('result', 'stale', 'version', p.version); end if;
    was := p.price_kobo;
    update public.variant_sm_prices x set price_kobo = set_sm_price.price_kobo, version = x.version + 1 where x.id = p.id returning * into p;
  end if;
  if was is distinct from p.price_kobo then
    perform private.record_price(me.user_id, p.variant_id, 'supermarket', 'base', null, null, null, was, p.price_kobo, case when was is not null then 'Changed on the old Prices screen' end);
  end if;
  return jsonb_build_object('result', 'done', 'id', p.id, 'version', p.version);
end
$$;

-- §P5. Every changed price on one screen, all or nothing, each change recorded, one reason for changes to saved prices.
create function public.save_prices(changes jsonb, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  why text := nullif(btrim(coalesce(reason, '')), '');
  c jsonb;
  n int := 0;
  v uuid;
  k text;
  sc text;
  d uuid;
  acct uuid;
  shop uuid;
  want bigint;
  seen text[] := '{}';
  key text;
  cur_kobo bigint;
  cur_version int;
  cur_id uuid;
  plan jsonb := '[]';
  locked boolean := false;
  saved jsonb := '[]';
  step jsonb;
  new_id uuid;
  new_version int;
begin
  if jsonb_typeof(changes) is distinct from 'array' or jsonb_array_length(changes) not between 1 and 2000 then perform private.refuse('changes', 'required'); end if;
  if why is not null and length(why) > 300 then perform private.refuse('reason', 'too_long'); end if;
  for c in select value from jsonb_array_elements(changes) loop
    if jsonb_typeof(c) is distinct from 'object' then perform private.refuse('changes.' || n, 'invalid'); end if;
    v := private.optional_uuid(jsonb_build_object('changes.' || n || '.variant_id', c -> 'variant_id'), 'changes.' || n || '.variant_id');
    k := c ->> 'kind';
    sc := c ->> 'scope';
    d := private.optional_uuid(jsonb_build_object('changes.' || n || '.distributor_id', c -> 'distributor_id'), 'changes.' || n || '.distributor_id');
    acct := private.optional_uuid(jsonb_build_object('changes.' || n || '.sm_account_id', c -> 'sm_account_id'), 'changes.' || n || '.sm_account_id');
    shop := private.optional_uuid(jsonb_build_object('changes.' || n || '.outlet_id', c -> 'outlet_id'), 'changes.' || n || '.outlet_id');
    if v is null or not exists (select 1 from public.product_variants x where x.id = v) then perform private.refuse('changes.' || n || '.variant_id', 'invalid'); end if;
    if k is null or k not in ('wholesale', 'middleman', 'supermarket') then perform private.refuse('changes.' || n || '.kind', 'invalid'); end if;
    if sc is null or sc not in ('base', 'own') then perform private.refuse('changes.' || n || '.scope', 'invalid'); end if;
    if sc = 'base' and num_nonnulls(d, acct, shop) > 0 then perform private.refuse('changes.' || n || '.scope', 'invalid'); end if;
    if sc = 'own' then
      if k in ('wholesale', 'middleman') then
        if d is null or acct is not null or shop is not null or not exists (select 1 from public.distributors x where x.id = d) then perform private.refuse('changes.' || n || '.distributor_id', 'invalid'); end if;
      elsif num_nonnulls(acct, shop) <> 1 or d is not null then
        perform private.refuse('changes.' || n || '.sm_account_id', 'invalid');
      elsif acct is not null and not exists (select 1 from public.sm_accounts x where x.id = acct) then
        perform private.refuse('changes.' || n || '.sm_account_id', 'invalid');
      elsif shop is not null and not exists (select 1 from public.sm_branches b join public.sm_accounts a on a.id = b.account_id where b.outlet_id = shop and a.billing_mode = 'head_office') then
        perform private.refuse('changes.' || n || '.outlet_id', 'invalid');
      end if;
    end if;
    if c -> 'price_kobo' is null or jsonb_typeof(c -> 'price_kobo') = 'null' then
      want := null;
    else
      want := private.whole_number(jsonb_build_object('changes.' || n || '.price_kobo', c -> 'price_kobo'), 'changes.' || n || '.price_kobo', 1, 100000000000, true);
    end if;
    key := concat_ws('|', v, k, sc, d, acct, shop);
    if key = any (seen) then perform private.refuse('changes.' || n || '.variant_id', 'twice'); end if;
    seen := seen || key;
    cur_id := null; cur_kobo := null; cur_version := null;
    if sc = 'base' and k = 'wholesale' then
      select x.id, x.price_kobo, x.version into cur_id, cur_kobo, cur_version from public.variant_prices x where x.variant_id = v for update;
    elsif sc = 'base' and k = 'middleman' then
      select x.id, x.price_kobo, x.version into cur_id, cur_kobo, cur_version from public.variant_mm_prices x where x.variant_id = v for update;
    elsif sc = 'base' then
      select x.id, x.price_kobo, x.version into cur_id, cur_kobo, cur_version from public.variant_sm_prices x where x.variant_id = v for update;
    else
      select x.id, x.price_kobo, x.version into cur_id, cur_kobo, cur_version from public.own_prices x
      where x.variant_id = v and x.kind = k and x.distributor_id is not distinct from d and x.sm_account_id is not distinct from acct and x.outlet_id is not distinct from shop for update;
    end if;
    if (case when jsonb_typeof(c -> 'expected_version') = 'number' then (c ->> 'expected_version')::int end) is distinct from cur_version
      or (cur_version is null and c ? 'expected_version' and jsonb_typeof(c -> 'expected_version') <> 'null') then
      return jsonb_build_object('result', 'stale', 'index', n, 'version', cur_version, 'price_kobo', cur_kobo);
    end if;
    if cur_kobo is not distinct from want then
      n := n + 1;
      continue;
    end if;
    if cur_kobo is not null then locked := true; end if;
    plan := plan || jsonb_build_object('index', n, 'variant_id', v, 'kind', k, 'scope', sc, 'distributor_id', d, 'sm_account_id', acct, 'outlet_id', shop,
      'id', cur_id, 'old', cur_kobo, 'new', want, 'order', case k when 'wholesale' then 1 when 'supermarket' then 2 else 3 end);
    n := n + 1;
  end loop;
  if locked and why is null then perform private.refuse('reason', 'required'); end if;
  for step in select value from jsonb_array_elements(plan) order by (value ->> 'order')::int, (value ->> 'index')::int loop
    v := (step ->> 'variant_id')::uuid; k := step ->> 'kind'; sc := step ->> 'scope';
    d := (step ->> 'distributor_id')::uuid; acct := (step ->> 'sm_account_id')::uuid; shop := (step ->> 'outlet_id')::uuid;
    cur_id := (step ->> 'id')::uuid; want := (step ->> 'new')::bigint; new_id := null; new_version := null;
    if sc = 'base' and k = 'wholesale' then
      if want is null then delete from public.variant_prices x where x.id = cur_id;
      elsif cur_id is null then insert into public.variant_prices (variant_id, price_kobo) values (v, want) returning id, version into new_id, new_version;
      else update public.variant_prices x set price_kobo = want, version = x.version + 1 where x.id = cur_id returning id, version into new_id, new_version; end if;
    elsif sc = 'base' and k = 'middleman' then
      if want is null then delete from public.variant_mm_prices x where x.id = cur_id;
      elsif cur_id is null then insert into public.variant_mm_prices (variant_id, price_kobo) values (v, want) returning id, version into new_id, new_version;
      else update public.variant_mm_prices x set price_kobo = want, version = x.version + 1 where x.id = cur_id returning id, version into new_id, new_version; end if;
    elsif sc = 'base' then
      if want is null then delete from public.variant_sm_prices x where x.id = cur_id;
      elsif cur_id is null then insert into public.variant_sm_prices (variant_id, price_kobo) values (v, want) returning id, version into new_id, new_version;
      else update public.variant_sm_prices x set price_kobo = want, version = x.version + 1 where x.id = cur_id returning id, version into new_id, new_version; end if;
    else
      if want is null then delete from public.own_prices x where x.id = cur_id;
      elsif cur_id is null then
        insert into public.own_prices (variant_id, kind, distributor_id, sm_account_id, outlet_id, price_kobo, updated_at, updated_by)
        values (v, k, d, acct, shop, want, private.clock_now(), me.user_id) returning id, version into new_id, new_version;
      else
        update public.own_prices x set price_kobo = want, version = x.version + 1, updated_at = private.clock_now(), updated_by = me.user_id
        where x.id = cur_id returning id, version into new_id, new_version;
      end if;
    end if;
    perform private.record_price(me.user_id, v, k, sc, d, acct, shop, (step ->> 'old')::bigint, want, case when step ->> 'old' is not null then why end);
    saved := saved || jsonb_build_object('index', (step ->> 'index')::int, 'id', new_id, 'version', new_version);
  end loop;
  for step in select value from jsonb_array_elements(plan) loop
    perform private.check_variant(x) from public.product_variants x where x.id = (step ->> 'variant_id')::uuid;
  end loop;
  return jsonb_build_object('result', 'done', 'saved', saved);
end
$$;
revoke all on function public.save_prices(jsonb, text) from public, anon, authenticated, service_role;
grant execute on function public.save_prices(jsonb, text) to authenticated;

-- §P4. A distributor reads only their own wholesale price used, never base or own words (AC-81.1, AC-81.3).
create function public.my_prices() returns table (variant_id uuid, price_kobo bigint)
language sql stable security definer set search_path = ''
as $$
  select v.id, pr.price_kobo
  from public.product_variants v
  join public.products p on p.id = v.product_id and p.active
  cross join lateral private.price_used(v.id, 'wholesale', public.approved_distributor_id(), null, null) pr
  where public.approved_distributor_id() is not null and v.available
$$;
revoke all on function public.my_prices() from public, anon, authenticated, service_role;
grant execute on function public.my_prices() to authenticated;
