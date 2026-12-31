begin;
\ir helpers/world.psql

select pg_temp.lock();
select pg_temp.set_account();
update public.variant_prices set price_kobo = 2000000 where variant_id = '00000000-0000-4000-8000-000000000b01';
update public.variant_mm_prices set price_kobo = 2000000 where variant_id = '00000000-0000-4000-8000-000000000b01';
update public.distributors set trusted_phone = '08031234567', approval_status = 'approved' where email in ('approved@pgtap.test', 'other@pgtap.test');

insert into public.outlet_towns (id, state, name, slug, created_at, updated_at) values ('00000000-0000-4000-8000-0000000000e1', 'Rivers', 'Testtown', 'testtown', now(), now());
insert into public.outlets (id, name, branch_label, town_id, address, phone_e164, status, created_at, updated_at) values
  ('00000000-0000-4000-8000-0000000000f1', 'Wide Choice', 'Ada-George', '00000000-0000-4000-8000-0000000000e1', '1 Ada-George Road', '+2348010000001', 'draft', now(), now()),
  ('00000000-0000-4000-8000-0000000000f2', 'Wide Choice', 'Rumuola', '00000000-0000-4000-8000-0000000000e1', '2 Rumuola Road', '+2348010000002', 'draft', now(), now());

create function pg_temp.j(q text) returns jsonb language plpgsql as $$
declare r text := pg_temp.as_staff(q);
begin
  if r like 'ERR%' then return jsonb_build_object('error', r); end if;
  return r::jsonb;
end $$;
create function pg_temp.o(n text) returns public.sm_orders language sql as $$ select o from public.sm_orders o where o.idempotency_key = md5(n)::uuid $$;
create function pg_temp.v(n text) returns int language sql as $$ select (pg_temp.o(n)).version $$;
create function pg_temp.status(n text) returns text language sql as $$ select private.sm_share_status(o) || ' ' || private.sm_owed(o) from public.sm_orders o where o.id = (pg_temp.o(n)).id $$;
create function pg_temp.new_order(n text, outlet text) returns jsonb language sql as $$
  select pg_temp.j(pg_temp.sm_order_sql(md5(n)::uuid, (select id from public.sm_accounts where name = 'Wide Choice Supermarket'), outlet,
    '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 0, 0))
$$;
create function pg_temp.deliver(n text) returns jsonb language sql as $$
  select pg_temp.j(format('select public.mark_sm_delivered(%L, %s, %L, %L, %L, null, null)', (pg_temp.o(n)).id, pg_temp.v(n), '2026-10-01', 'Store keeper', '{"1": 1}'))
$$;
create function pg_temp.pay(n text, ref text) returns jsonb language sql as $$
  select pg_temp.j(format('select public.record_sm_payment(%L, %s, ''transfer'', %L, 2400000, %L, null, null, null, null, null, null, null, null, null, null, true, null)',
    (pg_temp.o(n)).id, pg_temp.v(n), '2026-10-01', ref))
$$;
create function pg_temp.payout(key text, who text, lines jsonb, method text default 'transfer') returns jsonb language sql as $$
  select pg_temp.j(format('select public.record_payout(%L, %L, %L, ''08031234567'', true, null, %L, ''2026-10-01'', %L, %L)', md5(key)::uuid, (pg_temp.dist(who)).id, lines,
    '{"bank_name": "GTBank", "account_name": "Ada", "account_number": "0123456789"}', method, 'REF-' || key))
$$;
create function pg_temp.line(n text, amount bigint) returns jsonb language sql as $$ select jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o(n)).id, 'amount', amount)) $$;
create function pg_temp.p(key text) returns public.distributor_payouts language sql as $$ select p from public.distributor_payouts p where p.idempotency_key = md5(key)::uuid $$;
create function pg_temp.mail(key text, template text) returns text language sql as $$
  select j.payload ->> 'text' from public.notification_jobs j where j.payout_id = (case when template = 'payout_corrected' then (select c.id from public.distributor_payouts c where c.corrects = (pg_temp.p(key)).id) else (pg_temp.p(key)).id end) and j.template = mail.template
$$;
create function pg_temp.jobs(who text) returns int language sql as $$ select count(*)::int from public.notification_jobs where distributor_id = (pg_temp.dist(who)).id $$;

select is(pg_temp.j(format('select public.save_sm_account(null, %L, null, false)', jsonb_build_object('name', 'Wide Choice Supermarket', 'billing_mode', 'head_office',
  'contact_name', 'Mr Obi', 'phone', '0801 000 0009', 'billing_address', '5 Trans Amadi', 'state', 'Rivers'))) ->> 'result', 'done', 'an account');
select is(pg_temp.j(format('select public.add_sm_branch(%L, %L, %L, 1, false)', (select id from public.sm_accounts), '00000000-0000-4000-8000-0000000000f1', (pg_temp.dist('approved')).id)) ->> 'result', 'done', 'a branch earning for one distributor');
select is(pg_temp.j(format('select public.add_sm_branch(%L, %L, %L, 2, false)', (select id from public.sm_accounts), '00000000-0000-4000-8000-0000000000f2', (pg_temp.dist('other')).id)) ->> 'result', 'done', 'a branch earning for another');
select is(pg_temp.j(format('select public.set_sm_price(%L, 2400000, null)', '00000000-0000-4000-8000-000000000b01')) ->> 'result', 'done', 'a supermarket price giving a ₦4,000 margin');
create function pg_temp.void(key text, outcome text, reason text default 'Recorded by mistake') returns jsonb language sql as $$
  select pg_temp.j(format('select public.void_payout_outcome(%L, %s, %L, %L)', (pg_temp.p(key)).id, (pg_temp.p(key)).version, reason, outcome))
$$;
create function pg_temp.settle(n text, note text) returns jsonb language sql as $$
  select pg_temp.j(format('select public.settle_sm_order(%L, %s, %L)', (pg_temp.o(n)).id, pg_temp.v(n), note))
$$;
create function pg_temp.month() returns jsonb language sql as $$ select pg_temp.j('select public.admin_br_month(''2026-10-01'')') $$;
create function pg_temp.plines() returns jsonb language sql as $$ select pg_temp.j('select public.admin_br_payout_lines(''2026-10-01'')') $$;

select is(pg_temp.new_order('d1', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order d1');
select is(pg_temp.deliver('d1') ->> 'result', 'done', 'd1 delivered');
select is(pg_temp.pay('d1', 'FT-D1') ->> 'share_status', 'due', 'd1 paid ₦24,000');
select is((pg_temp.month() ->> 'sales_supermarket')::bigint, 2400000::bigint, 'sales: a supermarket payment counts when it arrives');
insert into public.sm_payments (order_id, method, received_on, amount_kobo, by, at, voided_at, voided_by, void_reason)
values ((pg_temp.o('d1')).id, 'transfer', '2026-10-01', 999, pg_temp.person('staff'), now(), now(), pg_temp.person('staff'), 'Wrong order');
insert into public.sm_refunds (order_id, amount_kobo, refunded_on, by, at) values ((pg_temp.o('d1')).id, 50000, '2026-10-01', pg_temp.person('staff'), now());
insert into public.sm_refunds (order_id, amount_kobo, refunded_on, by, at, voided_at, voided_by, void_reason) values ((pg_temp.o('d1')).id, 777, '2026-10-01', pg_temp.person('staff'), now(), now(), pg_temp.person('staff'), 'x');
select is((pg_temp.month() ->> 'sales_supermarket')::bigint, 2350000::bigint, 'sales: a refund comes off; a voided payment and a voided refund are left out');
select is((pg_temp.j('select public.admin_br_sales_lines(''2026-10-01'', ''supermarket'')') -> 'totals' ->> 'counted_kobo')::bigint, 2350000::bigint, 'sales: the supermarket lines add up to the figure');
select is((pg_temp.month() ->> 'sales_distributor')::bigint, 0::bigint, 'sales: supermarket money never lands in distributor sales');

select is(pg_temp.payout('p1', 'approved', pg_temp.line('d1', 400000)) ->> 'result', 'done', 'a payout of ₦4,000');
select is((pg_temp.month() ->> 'payouts')::bigint, 400000::bigint, 'payouts: counted on the day paid');
select is(pg_temp.void('p1', 'received', 'Ada got it in cash') ->> 'result', 'done', 'the payout voided as "got this money"');
select is((pg_temp.month() ->> 'payouts')::bigint, 400000::bigint, 'payouts: still counted, as its settlement stands');
select is((select count(*)::int from jsonb_array_elements(pg_temp.plines() -> 'rows') r where r ->> 'line_kind' = 'kept_share'), 1, 'payouts: listed as kept money');
select is((select (k ->> 'total_kobo') || ' ' || (k ->> 'void_reason') || ' ' || (k ->> 'got_this_money') from jsonb_array_elements(pg_temp.plines() -> 'kept_payouts') k), '400000 Ada got it in cash true', 'payouts: the voided payout is shown with its total, its reason and "got this money"');
insert into public.sm_adjustment_settlements (order_id, kind, amount_kobo, note, by, at, payout_id)
values ((pg_temp.o('d1')).id, 'adjustment', 100000, 'A negative line', pg_temp.person('staff'), now(), (pg_temp.p('p1')).id);
select is((pg_temp.month() ->> 'payouts')::bigint, 300000::bigint, 'payouts: an adjustment line of a kept payout is taken off by its kind');
select is((pg_temp.plines() -> 'totals' ->> 'counted_kobo')::bigint, (pg_temp.month() ->> 'payouts')::bigint, 'payouts: the list adds up to the figure');
update public.sm_adjustment_settlements set undone_at = now(), undone_by = pg_temp.person('staff'), undo_reason = 'Undone' where note = 'A negative line';
select is((pg_temp.month() ->> 'payouts')::bigint, 400000::bigint, 'payouts: an undone line leaves the figure, the rest stays');

select is(pg_temp.new_order('d2', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order d2');
select is(pg_temp.deliver('d2') ->> 'result', 'done', 'd2 delivered');
select is(pg_temp.pay('d2', 'FT-D2') ->> 'share_status', 'due', 'd2 paid');
select is(pg_temp.payout('p2', 'approved', pg_temp.line('d2', 400000)) ->> 'result', 'done', 'a second payout');
select is(pg_temp.void('p2', 'not_received', 'Never left the bank') ->> 'result', 'done', 'voided as "did not get this money"');
select is((pg_temp.month() ->> 'payouts')::bigint, 400000::bigint, 'payouts: a payout that did not reach them is left out');
select is(pg_temp.settle('d2', 'Paid in cash at the depot') ->> 'result', 'done', 'its share settled outside the site, with no payout behind it');
select is((pg_temp.month() ->> 'payouts')::bigint, 400000::bigint, 'payouts: a settlement with no payout is not counted');
select is((pg_temp.month() ->> 'cash_out')::bigint, 400000::bigint, 'payouts: are money out');
select is((pg_temp.month() ->> 'profit')::bigint, (pg_temp.month() ->> 'sales')::bigint - 400000, 'payouts: and spending in the profit view');
select is((select string_agg(column_name::text, ',') from information_schema.columns where table_schema = 'public' and table_name like 'br\_%' and column_name like '%delivery_charge%'), null, 'the Phase 3 delivery charge is never read');

select * from finish();
rollback;
