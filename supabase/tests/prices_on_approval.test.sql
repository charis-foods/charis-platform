begin;
\ir helpers/world.psql

-- Part P, PR 3b (PRD AC-77.3, AC-78.1): own prices saved together with approval or a new supermarket's first billing.
select pg_temp.lock();
create function pg_temp.j(q text) returns jsonb language plpgsql as $$
declare r text := pg_temp.as_staff(q);
begin
  if r like 'ERR%' then return jsonb_build_object('error', r); end if;
  return r::jsonb;
end $$;
create function pg_temp.approve(who text, prices jsonb) returns jsonb language sql as $$
  select pg_temp.j(format('select public.approve_distributor_with_prices(%L, %s, null, null, %L)', (pg_temp.dist(who)).id, (pg_temp.dist(who)).version, prices))
$$;
create function pg_temp.own(who text) returns text language sql as $$
  select coalesce(string_agg(kind || '=' || price_kobo, ' ' order by kind), 'none') from public.own_prices where distributor_id = (pg_temp.dist(who)).id
$$;
create function pg_temp.p(kind text, kobo jsonb, v text default 'b01') returns jsonb language sql as $$
  select jsonb_build_object('variant_id', '00000000-0000-4000-8000-000000000' || v, 'kind', kind, 'price_kobo', kobo)
$$;

-- Only staff.
select is(pg_temp.as_person(who, format('select public.approve_distributor_with_prices(%L, 1, null, null, ''[]'')', (pg_temp.dist('pending')).id)), 'ERR not_allowed', who || ' cannot approve')
from unnest(array['approved', 'pending', 'nobody']) who;
select is(pg_temp.run_as(r, null, 'select public.approve_distributor_with_prices(gen_random_uuid(), 1, null, null, ''[]'')'), 'ERR permission denied for function approve_distributor_with_prices', r || ' cannot call it')
from unnest(array['anon', 'service_role']) r;

-- A wrong price refuses the approval too (AC-77.3).
select is(pg_temp.approve('pending', jsonb_build_array(pg_temp.p('wholesale', '0'))) ->> 'error', 'ERR invalid_fields {"changes.0.price_kobo": "invalid"}', 'a price of nothing is refused');
select is((pg_temp.dist('pending')).approval_status, 'pending', 'and the applicant is still pending');
select is(pg_temp.approve('pending', jsonb_build_array(pg_temp.p('supermarket', '900000'))) ->> 'error', 'ERR invalid_fields {"prices": "invalid"}', 'a distributor has no supermarket price');

-- Approval with their own prices: one transaction, no reason (AC-77.2).
select is(pg_temp.approve('pending', jsonb_build_array(pg_temp.p('wholesale', '4500000'), pg_temp.p('middleman', '4400000'))) ->> 'result', 'done', 'approved with own prices');
select is((pg_temp.dist('pending')).approval_status, 'approved', 'the distributor is approved');
select is(pg_temp.own('pending'), 'middleman=4400000 wholesale=4500000', 'and pays their own prices');
select is((select count(*)::int from public.price_changes where distributor_id = (pg_temp.dist('pending')).id and reason is null and old_kobo is null), 2, 'both are recorded as first prices');

-- A closed customer keeps their own prices, and pays them again once reopened (PRD §P5.1).
update public.distributors set approval_status = 'closed' where email = 'pending@pgtap.test';
select is(pg_temp.own('pending'), 'middleman=4400000 wholesale=4500000', 'closing keeps their own prices');
select is(pg_temp.as_person('pending', 'select count(*) from public.my_prices()'), '0', 'and a closed account reads no prices');
update public.distributors set approval_status = 'approved' where email = 'pending@pgtap.test';
select is((select price_kobo || ' ' || source from private.price_used('00000000-0000-4000-8000-000000000b01', 'wholesale', (pg_temp.dist('pending')).id, null, null)), '4500000 own', 'reopened, they pay their own price again');
select is(pg_temp.as_person('pending', 'select price_kobo from public.my_prices() where variant_id = ''00000000-0000-4000-8000-000000000b01'''), '4500000', 'and the portal shows it');

-- With no prices, it is the core approval.
update public.distributors set approval_status = 'pending' where email = 'declined@pgtap.test';
select is(pg_temp.approve('declined', '[]') ->> 'result', 'done', 'no own prices: approved on base prices');
select is(pg_temp.own('declined'), 'none', 'with no own prices');

-- A new supermarket that pays its own invoices, with its own prices (AC-78.1).
insert into public.outlet_towns (id, state, name, slug, created_at, updated_at) values ('00000000-0000-4000-8000-0000000000e1', 'Rivers', 'Testtown', 'testtown', now(), now());
insert into public.outlets (id, name, town_id, address, phone_e164, type_id, status, created_at, updated_at) values
  ('00000000-0000-4000-8000-0000000000f1', 'Price Mart', '00000000-0000-4000-8000-0000000000e1', '1 Market Road', '+2348010000001', (select id from public.outlet_types where slug = 'supermarket'), 'draft', now(), now()),
  ('00000000-0000-4000-8000-0000000000f2', 'Price Mart', '00000000-0000-4000-8000-0000000000e1', '2 Market Road', '+2348010000002', (select id from public.outlet_types where slug = 'supermarket'), 'draft', now(), now());
create function pg_temp.bill(outlet text, head uuid, prices jsonb) returns jsonb language sql as $$
  select pg_temp.j(format('select public.save_outlet_billing_with_prices(%L, %L, %L, null, true, %L)', outlet, jsonb_build_object('name', 'Price Mart', 'billing_address', '1 Market Road', 'state', 'Rivers'), head, prices))
$$;
select is(pg_temp.bill('00000000-0000-4000-8000-0000000000f1', null, jsonb_build_array(jsonb_build_object('variant_id', '00000000-0000-4000-8000-000000000b01', 'price_kobo', 0))) ->> 'error',
  'ERR invalid_fields {"changes.0.price_kobo": "invalid"}', 'a wrong price is refused');
select is((select count(*)::int from public.sm_branches where outlet_id = '00000000-0000-4000-8000-0000000000f1'), 0, 'and the shop does not start buying');
select is(pg_temp.bill('00000000-0000-4000-8000-0000000000f1', null, jsonb_build_array(jsonb_build_object('variant_id', '00000000-0000-4000-8000-000000000b01', 'price_kobo', 6100000))) ->> 'result',
  'done', 'a new supermarket with its own price');
select is((select string_agg(o.kind || '=' || o.price_kobo, ' ') from public.own_prices o join public.sm_branches b on b.account_id = o.sm_account_id where b.outlet_id = '00000000-0000-4000-8000-0000000000f1'),
  'supermarket=6100000', 'the price belongs to its new account');
select is(pg_temp.bill('00000000-0000-4000-8000-0000000000f2', (select b.account_id from public.sm_branches b where b.outlet_id = '00000000-0000-4000-8000-0000000000f1'),
  jsonb_build_array(jsonb_build_object('variant_id', '00000000-0000-4000-8000-000000000b01', 'price_kobo', 6000000))) ->> 'error',
  'ERR invalid_fields {"prices": "head_office_prices"}', 'a branch pays its head office''s prices (AC-78.2)');
select is(pg_temp.bill('00000000-0000-4000-8000-0000000000f2', (select b.account_id from public.sm_branches b where b.outlet_id = '00000000-0000-4000-8000-0000000000f1'), '[]') ->> 'result',
  'done', 'and is added as a branch with none');
select is(pg_temp.as_person('approved', format('select public.save_outlet_billing_with_prices(%L, ''{}'', null, null, false, ''[]'')', '00000000-0000-4000-8000-0000000000f1')), 'ERR not_allowed', 'a distributor cannot bill a shop');

select * from finish();
rollback;
