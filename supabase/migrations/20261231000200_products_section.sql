-- Part P (customer prices), PR 2: the Products section. ARCHITECTURE §P2 and §P5.
-- A size and its pack are picked, and their words are written by the database (owner, 31 December 2026).
-- The product page saves the product, every size and its three base prices in one call, with one reason.

alter table public.product_variants drop constraint product_variants_ordering_unit_check;
alter table public.product_variants add constraint product_variants_ordering_unit_check check (ordering_unit in ('unit', 'pack', 'carton', 'box', 'bag', 'crate'));
alter table public.product_variants
  add column size_amount numeric(12, 3) check (size_amount > 0 and size_amount < 1000000),
  add column size_measure text check (size_measure in ('ml', 'litre', 'g', 'kg')),
  add column size_container text check (size_container in ('bottle', 'pouch', 'pack', 'box', 'jar', 'sachet', 'tin', 'bag')),
  add constraint product_variants_size_whole check (num_nulls(size_amount, size_measure, size_container) in (0, 3));

-- The middleman list is edited on the product page from now on, so it stops following the wholesale list. A size's
-- first middleman price still starts equal to its wholesale price (save_product, below).
drop trigger mirror_mm_price on public.variant_prices;
drop function private.mirror_mm_price();

-- "1 litre bottle": the size's name, written from the picked fields.
create function private.size_words(amount numeric, measure text, container text) returns text
language sql immutable set search_path = ''
as $$
  select case when amount is null then null else
    (case when amount = trunc(amount) then trunc(amount)::text else rtrim(rtrim(amount::text, '0'), '.') end) || ' ' || measure || ' ' || container end
$$;

-- §P5. One Save for the whole product page. A size ticked On sale without what it needs is saved off sale, and the reply
-- names what is missing (AC-75.5). The product is shown to distributors when any size is on sale (AC-75.6).
create function public.save_product(product_id uuid, fields jsonb, expected_version int, sizes jsonb, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  p public.products;
  v public.product_variants;
  s jsonb;
  n int := 0;
  want_on boolean;
  missing text[];
  changes jsonb := '[]';
  starts jsonb := '[]';
  price jsonb;
  k text;
  reply jsonb;
  done_sizes jsonb := '[]';
  off_sale jsonb := '[]';
  pack text;
  inside bigint;
  amount numeric;
  measure text;
  container text;
  has_price boolean;
begin
  if jsonb_typeof(fields) is distinct from 'object' then perform private.refuse('fields', 'required'); end if;
  if jsonb_typeof(sizes) is distinct from 'array' or jsonb_array_length(sizes) > 50 then perform private.refuse('sizes', 'invalid'); end if;
  begin
    if product_id is null then
      insert into public.products (name, category, description, image_path)
      values (private.require_text(fields ->> 'name', 'name', 120), private.require_text(fields ->> 'category', 'category', 60),
        private.optional_text(fields ->> 'description', 'description', 2000), private.optional_text(fields ->> 'image_path', 'image_path', 200))
      returning * into p;
    else
      select * into p from public.products x where x.id = save_product.product_id for update;
      if p.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
      if p.version is distinct from expected_version then raise exception 'product' using errcode = 'CP001'; end if;
      update public.products x set
        name = private.require_text(fields ->> 'name', 'name', 120),
        category = private.require_text(fields ->> 'category', 'category', 60),
        description = private.optional_text(fields ->> 'description', 'description', 2000),
        image_path = private.optional_text(fields ->> 'image_path', 'image_path', 200),
        version = x.version + 1
      where x.id = p.id returning * into p;
    end if;

    for s in select value from jsonb_array_elements(sizes) loop
      if jsonb_typeof(s) is distinct from 'object' then perform private.refuse('sizes.' || n, 'invalid'); end if;
      v := null;
      if s ? 'id' and jsonb_typeof(s -> 'id') = 'string' then
        select * into v from public.product_variants x where x.id = (s ->> 'id')::uuid and x.product_id = p.id for update;
        if v.id is null then perform private.refuse('sizes.' || n || '.id', 'invalid'); end if;
        if v.version is distinct from (case when jsonb_typeof(s -> 'expected_version') = 'number' then (s ->> 'expected_version')::int end) then
          raise exception 'size' using errcode = 'CP001';
        end if;
      end if;
      amount := case when jsonb_typeof(s -> 'amount') = 'number' then (s ->> 'amount')::numeric end;
      if s ? 'amount' and jsonb_typeof(s -> 'amount') not in ('number', 'null') or amount <= 0 or amount >= 1000000 then perform private.refuse('sizes.' || n || '.amount', 'invalid'); end if;
      measure := nullif(s ->> 'measure', '');
      if measure is not null and measure not in ('ml', 'litre', 'g', 'kg') then perform private.refuse('sizes.' || n || '.measure', 'invalid'); end if;
      container := nullif(s ->> 'container', '');
      if container is not null and container not in ('bottle', 'pouch', 'pack', 'box', 'jar', 'sachet', 'tin', 'bag') then perform private.refuse('sizes.' || n || '.container', 'invalid'); end if;
      if num_nulls(amount, measure, container) not in (0, 3) or (v.id is null and amount is null) then
        perform private.refuse('sizes.' || n || case when amount is null then '.amount' when measure is null then '.measure' else '.container' end, 'required');
      end if;
      pack := nullif(s ->> 'pack', '');
      if pack is not null and pack not in ('unit', 'pack', 'carton', 'box', 'bag', 'crate') then perform private.refuse('sizes.' || n || '.pack', 'invalid'); end if;
      inside := case when pack = 'unit' then 1 else private.whole_number(jsonb_build_object('sizes.' || n || '.units', s -> 'units'), 'sizes.' || n || '.units', 1, 100000, false) end;
      want_on := coalesce((s ->> 'on_sale')::boolean, false);
      if v.id is null then
        insert into public.product_variants (product_id, label, ordering_unit, units_per_ordering_unit, available, min_qty, qty_increment, size_amount, size_measure, size_container)
        values (p.id, private.size_words(amount, measure, container), pack, inside, false,
          private.whole_number(jsonb_build_object('sizes.' || n || '.min_qty', s -> 'min_qty'), 'sizes.' || n || '.min_qty', 1, 100000, false), 1, amount, measure, container)
        returning * into v;
      else
        update public.product_variants x set
          label = coalesce(private.size_words(amount, measure, container), x.label),
          size_amount = amount, size_measure = measure, size_container = container,
          ordering_unit = pack, units_per_ordering_unit = inside,
          min_qty = private.whole_number(jsonb_build_object('sizes.' || n || '.min_qty', s -> 'min_qty'), 'sizes.' || n || '.min_qty', 1, 100000, false),
          qty_increment = coalesce(x.qty_increment, 1),
          available = false,
          version = x.version + 1
        where x.id = v.id returning * into v;
      end if;
      if jsonb_typeof(s -> 'prices') = 'object' then
        foreach k in array array['wholesale', 'middleman', 'supermarket'] loop
          price := s -> 'prices' -> k;
          if jsonb_typeof(price) = 'object' then
            changes := changes || jsonb_build_object('variant_id', v.id, 'kind', k, 'scope', 'base', 'price_kobo', price -> 'price_kobo', 'expected_version', price -> 'expected_version', 'size', n);
          end if;
        end loop;
        -- A size's first middleman price starts equal to its wholesale price when none is given (Decision P-Q7).
        -- These go last, so the browser's numbering of the changes it sent still holds.
        if jsonb_typeof(s -> 'prices' -> 'wholesale') = 'object' and jsonb_typeof(s -> 'prices' -> 'middleman') is distinct from 'object'
          and not exists (select 1 from public.variant_mm_prices x where x.variant_id = v.id) then
          starts := starts || jsonb_build_object('variant_id', v.id, 'kind', 'middleman', 'scope', 'base', 'price_kobo', s -> 'prices' -> 'wholesale' -> 'price_kobo', 'expected_version', null);
        end if;
      end if;
      done_sizes := done_sizes || jsonb_build_object('index', n, 'id', v.id, 'on_sale', want_on);
      n := n + 1;
    end loop;

    changes := (select coalesce(jsonb_agg(c - 'size'), '[]') from jsonb_array_elements(changes) c) || starts;
    if jsonb_array_length(changes) > 0 then
      reply := public.save_prices(changes, reason);
      if reply ->> 'result' = 'stale' then raise exception 'price' using errcode = 'CP001'; end if;
    end if;

    for s in select value from jsonb_array_elements(done_sizes) loop
      select * into v from public.product_variants x where x.id = (s ->> 'id')::uuid;
      has_price := exists (select 1 from public.variant_prices x where x.variant_id = v.id)
        or exists (select 1 from public.variant_sm_prices x where x.variant_id = v.id)
        or exists (select 1 from public.own_prices x where x.variant_id = v.id);
      missing := array_remove(array[
        case when v.ordering_unit is null then 'pack' end,
        case when v.units_per_ordering_unit is null then 'units' end,
        case when v.min_qty is null then 'min_qty' end,
        case when not has_price then 'price' end], null);
      if (s ->> 'on_sale')::boolean then
        if cardinality(missing) = 0 then
          update public.product_variants x set available = true where x.id = v.id;
        else
          off_sale := off_sale || jsonb_build_object('index', (s ->> 'index')::int, 'missing', to_jsonb(missing));
        end if;
      end if;
    end loop;

    update public.products x set active = exists (select 1 from public.product_variants y where y.product_id = x.id and y.available) where x.id = p.id returning * into p;
  exception
    when sqlstate 'CP001' then
      return jsonb_build_object('result', 'stale', 'what', sqlerrm);
    when unique_violation then
      perform private.refuse('sizes', 'taken');
  end;
  return jsonb_build_object('result', 'done', 'id', p.id, 'version', p.version,
    'sizes', (select coalesce(jsonb_agg(jsonb_build_object('index', (d ->> 'index')::int, 'id', d ->> 'id', 'version', (select x.version from public.product_variants x where x.id = (d ->> 'id')::uuid))), '[]') from jsonb_array_elements(done_sizes) d),
    'off_sale', off_sale);
end
$$;
revoke all on function public.save_product(uuid, jsonb, int, jsonb, text) from public, anon, authenticated, service_role;
grant execute on function public.save_product(uuid, jsonb, int, jsonb, text) to authenticated;

-- §P5. The price record with names, for Products › Price history and each size's "Last changed" (AC-80.4). Staff only:
-- the view reads the tables as the caller, so their row rules apply.
create view public.admin_price_history with (security_invoker = true) as
select c.id, c.at, c.kind, c.scope, c.old_kobo, c.new_kobo, c.reason, c.variant_id, v.product_id,
  coalesce(pr.name, 'Removed product') as product_name, coalesce(v.label, 'Removed size') as size_label,
  coalesce(a.display_name, 'Charis') as by_name,
  case when c.scope = 'base' then 'Base'
    when c.distributor_id is not null then coalesce(d.business_name, d.contact_name, 'A distributor')
    when c.sm_account_id is not null then coalesce(sa.name, 'A supermarket')
    else coalesce(concat_ws(', ', o.name, o.branch_label), 'A shop') end as whose,
  c.distributor_id, c.sm_account_id, c.outlet_id
from public.price_changes c
left join public.product_variants v on v.id = c.variant_id
left join public.products pr on pr.id = v.product_id
left join public.admins a on a.user_id = c.by_admin
left join public.distributors d on d.id = c.distributor_id
left join public.sm_accounts sa on sa.id = c.sm_account_id
left join public.outlets o on o.id = c.outlet_id;
grant select on public.admin_price_history to authenticated;
