create or replace function private.check_credits(target uuid, list private.credit[], without uuid, shared_with uuid[], shared_reason text, similar_to uuid[], similar_reason text) returns jsonb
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
      select jsonb_agg(y.x order by y.x ->> 'invoice_number') into others from (
        select jsonb_build_object('order_id', o.id, 'invoice_number', o.invoice_number, 'kind', 'distributor', 'used_kobo', x.amount_kobo, 'whole_kobo', x.bank_amount_kobo) as x
        from public.payment_credits x join public.orders o on o.id = x.order_id
        where x.voided_at is null and x.ref_key = c.ref_key and x.order_id <> target
        union all
        select jsonb_build_object('order_id', o.id, 'invoice_number', o.invoice_number, 'kind', 'supermarket', 'used_kobo', p.amount_kobo, 'whole_kobo', p.bank_amount_kobo)
        from public.sm_payments p join public.sm_orders o on o.id = p.order_id
        where p.voided_at is null and p.ref_key = c.ref_key) y;
      if others is not null then
        select sum(z.amount), min(z.whole) into used, whole from (
          select x.amount_kobo as amount, x.bank_amount_kobo as whole from public.payment_credits x where x.voided_at is null and x.ref_key = c.ref_key and x.order_id <> target
            and not exists (select 1 from public.order_closures k where k.order_id = x.order_id and k.kind = 'refunded' and k.reopened_at is null)
          union all
          select p.amount_kobo, p.bank_amount_kobo from public.sm_payments p join public.sm_orders o on o.id = p.order_id
          where p.voided_at is null and p.ref_key = c.ref_key and o.status <> 'cancelled') z;
        if exists (select 1 from jsonb_array_elements(others) y where ((y ->> 'order_id')::uuid = any (coalesce(shared_with, '{}'))) is not true)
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
    select jsonb_agg(distinct y.x) into others from (
      select jsonb_build_object('order_id', o.id, 'invoice_number', o.invoice_number) as x
      from public.payment_credits x join public.orders o on o.id = x.order_id
      where x.voided_at is null and x.order_id <> target and x.credit_date = c.credit_date and x.bank_amount_kobo = c.bank_amount_kobo and (x.manual or c.manual)
      union all
      select jsonb_build_object('order_id', o.id, 'invoice_number', o.invoice_number)
      from public.sm_payments p join public.sm_orders o on o.id = p.order_id
      where p.voided_at is null and p.method = 'transfer' and p.received_on = c.credit_date and p.bank_amount_kobo = c.bank_amount_kobo and (p.ref_key is null or c.manual)) y;
    if others is not null and (exists (select 1 from jsonb_array_elements(others) y where ((y ->> 'order_id')::uuid = any (coalesce(similar_to, '{}'))) is not true)
      or coalesce(btrim(similar_reason), '') = '') then
      return jsonb_build_object('result', 'similar', 'credit', n - 1, 'orders', others);
    end if;
  end loop;
  return null;
end
$$;

create or replace function private.sm_ref_check(target uuid, key text, amount bigint, whole bigint, without uuid, shared_with uuid[], shared_reason text) returns jsonb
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
  if exists (select 1 from jsonb_array_elements(others) z where ((z ->> 'order_id')::uuid = any (coalesce(shared_with, '{}'))) is not true)
    or coalesce(btrim(shared_reason), '') = '' then
    return jsonb_build_object('result', 'reference_used', 'orders', others);
  end if;
  if coalesce(used, 0) + amount > least(coalesce(prior, whole), coalesce(whole, prior)) then
    return jsonb_build_object('result', 'over_credit', 'orders', others, 'left_kobo', greatest(least(coalesce(prior, whole), coalesce(whole, prior)) - coalesce(used, 0), 0));
  end if;
  return null;
end
$$;

create or replace function private.sm_save_payment(o public.sm_orders, p public.sm_payments, shared_with uuid[], shared_reason text, similar_to uuid[], similar_reason text,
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
    if look_alike is not null and (exists (select 1 from jsonb_array_elements(look_alike) z where ((z ->> 'order_id')::uuid = any (coalesce(similar_to, '{}'))) is not true)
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
