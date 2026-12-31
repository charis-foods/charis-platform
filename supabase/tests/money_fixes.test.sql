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
  ('00000000-0000-4000-8000-0000000000f2', 'Wide Choice', 'Rumuola', '00000000-0000-4000-8000-0000000000e1', '2 Rumuola Road', '+2348010000002', 'draft', now(), now()),
  ('00000000-0000-4000-8000-0000000000f3', 'Kitchen World', null, '00000000-0000-4000-8000-0000000000e1', '3 Aba Road', '+2348010000003', 'draft', now(), now()),
  ('00000000-0000-4000-8000-0000000000f4', 'Corner Shop', null, '00000000-0000-4000-8000-0000000000e1', '4 Aba Road', '+2348010000004', 'draft', now(), now());

create function pg_temp.j(q text) returns jsonb language plpgsql as $$
declare r text := pg_temp.as_staff(q);
begin
  if r like 'ERR%' then return jsonb_build_object('error', r); end if;
  return r::jsonb;
end $$;
create function pg_temp.o(n text) returns public.sm_orders language sql as $$ select o from public.sm_orders o where o.idempotency_key = md5(n)::uuid $$;
create function pg_temp.v(n text) returns int language sql as $$ select (pg_temp.o(n)).version $$;
create function pg_temp.acc(name text) returns uuid language sql as $$ select id from public.sm_accounts where name = acc.name $$;
create function pg_temp.lines(qty int, variant text default '00000000-0000-4000-8000-000000000b01') returns jsonb language sql as $$
  select jsonb_build_array(jsonb_build_object('variant_id', variant, 'qty', qty))
$$;
create function pg_temp.new_order(n text, account text, outlet text, qty int) returns jsonb language sql as $$
  select pg_temp.j(pg_temp.sm_order_sql(md5(n)::uuid, pg_temp.acc(account), outlet, pg_temp.lines(qty), 0, 0))
$$;
create function pg_temp.raw_order(n text, outlet text, shown jsonb, distributor uuid, branch_version int) returns jsonb language sql as $$
  select pg_temp.j(format('select public.create_sm_order(%L, %L, %L, %L, 0, 0, %L, %L, %s)', md5(n)::uuid, pg_temp.acc('Wide Choice Supermarket'), outlet, pg_temp.lines(1),
    shown, distributor, coalesce(branch_version::text, 'null')))
$$;
create function pg_temp.deliver(n text, qty int, dreason text default null) returns jsonb language sql as $$
  select pg_temp.j(format('select public.mark_sm_delivered(%L, %s, %L, %L, %L, %L, %L)', (pg_temp.o(n)).id, pg_temp.v(n), '2026-10-01', 'Store keeper',
    jsonb_build_object('1', qty), 'short delivery', dreason))
$$;
create function pg_temp.pay(n text, amount bigint) returns jsonb language sql as $$
  select pg_temp.j(format('select public.record_sm_payment(%L, %s, ''transfer'', %L, %s, %L, null, null, null, null, null, null, null, null, null, null, true, null)',
    (pg_temp.o(n)).id, pg_temp.v(n), '2026-10-01', amount, 'FT-' || n || '-' || amount))
$$;
create function pg_temp.ret(n text, dreason text) returns jsonb language sql as $$
  select pg_temp.j(format('select public.record_sm_return(%L, %s, 1, 1, %L, %L)', (pg_temp.o(n)).id, pg_temp.v(n), 'damaged', dreason))
$$;
create function pg_temp.payout(key text, who text, lines jsonb, paid_on date) returns jsonb language sql as $$
  select pg_temp.j(format('select public.record_payout(%L, %L, %L, ''08031234567'', true, null, %L, %L, ''transfer'', %L)', md5(key)::uuid, (pg_temp.dist(who)).id, lines,
    '{"bank_name": "GTBank", "account_name": "Ada", "account_number": "0123456789"}', paid_on, 'REF-' || key))
$$;
create function pg_temp.line(n text, amount bigint) returns jsonb language sql as $$ select jsonb_build_object('order_id', (pg_temp.o(n)).id, 'amount', amount) $$;
create function pg_temp.p(key text) returns public.distributor_payouts language sql as $$ select p from public.distributor_payouts p where p.idempotency_key = md5(key)::uuid $$;
create function pg_temp.staff_view(q text) returns text language sql as $$ select pg_temp.as_staff(q) $$;

select is(pg_temp.j(format('select public.save_sm_account(null, %L, null, false)', jsonb_build_object('name', 'Wide Choice Supermarket', 'billing_mode', 'head_office',
  'contact_name', 'Mr Obi', 'phone', '0801 000 0009', 'billing_address', '5 Trans Amadi', 'state', 'Rivers'))) ->> 'result', 'done', 'a head-office account');
select is(pg_temp.j(format('select public.add_sm_branch(%L, %L, %L, 1, false)', pg_temp.acc('Wide Choice Supermarket'), '00000000-0000-4000-8000-0000000000f1', (pg_temp.dist('approved')).id)) ->> 'result', 'done', 'a branch earning for one distributor');
select is(pg_temp.j(format('select public.add_sm_branch(%L, %L, %L, 2, false)', pg_temp.acc('Wide Choice Supermarket'), '00000000-0000-4000-8000-0000000000f2', (pg_temp.dist('other')).id)) ->> 'result', 'done', 'a branch earning for another');
select is(pg_temp.j(format('select public.save_sm_account(null, %L, null, false)', jsonb_build_object('name', 'Kitchen World', 'billing_mode', 'branch',
  'contact_name', 'Mrs Eze', 'phone', '0801 000 0008', 'billing_address', '3 Aba Road', 'state', 'Rivers'))) ->> 'result', 'done', 'a branch-pays account');
select is(pg_temp.j(format('select public.add_sm_branch(%L, %L, null, 1, false)', pg_temp.acc('Kitchen World'), '00000000-0000-4000-8000-0000000000f3')) ->> 'result', 'done', 'a branch with no distributor');
select is(pg_temp.j(format('select public.set_sm_price(%L, 2400000, null)', '00000000-0000-4000-8000-000000000b01')) ->> 'result', 'done', 'a supermarket price giving a ₦4,000 margin');
insert into public.variant_sm_prices (variant_id, price_kobo) values ('00000000-0000-4000-8000-000000000b03', 100000);

select is(pg_temp.staff_view('select string_agg(name, '','' order by name) from public.admin_sm_outlet_choices where town_name = ''Testtown'''), 'Corner Shop', '13: the shop picker for a new branch leaves out shops that are already branches');

select is(pg_temp.raw_order('b01a', '00000000-0000-4000-8000-0000000000f1', '{"00000000-0000-4000-8000-000000000b01": {"sm": 2300000, "dist": 2000000}}', (pg_temp.dist('approved')).id,
  (select version from public.sm_branches where outlet_id = '00000000-0000-4000-8000-0000000000f1')) ->> 'result', 'changed', 'B01: a supermarket price changed since the screen was shown is refused');
select is(pg_temp.raw_order('b01b', '00000000-0000-4000-8000-0000000000f1', '{"00000000-0000-4000-8000-000000000b01": {"sm": 2400000, "dist": 1900000}}', (pg_temp.dist('approved')).id,
  (select version from public.sm_branches where outlet_id = '00000000-0000-4000-8000-0000000000f1')) ->> 'result', 'changed', 'B01: a distributor price changed since the screen was shown is refused');
select is(pg_temp.raw_order('b01c', '00000000-0000-4000-8000-0000000000f1', '{"00000000-0000-4000-8000-000000000b01": {"sm": 2400000, "dist": 2000000}}', null,
  (select version from public.sm_branches where outlet_id = '00000000-0000-4000-8000-0000000000f1')) ->> 'result', 'changed', 'B01: a branch whose distributor changed since the screen was shown is refused');
select is(pg_temp.raw_order('b01d', '00000000-0000-4000-8000-0000000000f1', '{"00000000-0000-4000-8000-000000000b01": {"sm": 2400000, "dist": 2000000}}', (pg_temp.dist('approved')).id,
  (select version - 1 from public.sm_branches where outlet_id = '00000000-0000-4000-8000-0000000000f1')) ->> 'result', 'changed', 'B01: a branch changed since the screen was shown is refused');
select is(pg_temp.raw_order('b01e', '00000000-0000-4000-8000-0000000000f1', '{}', (pg_temp.dist('approved')).id,
  (select version from public.sm_branches where outlet_id = '00000000-0000-4000-8000-0000000000f1')) ->> 'result', 'changed', 'B01: a line with no shown price is refused');
select is(pg_temp.j(format('select public.create_sm_order(%L, %L, %L, %L, 0, 0, null, null, 1)', md5('b01f')::uuid, pg_temp.acc('Wide Choice Supermarket'), '00000000-0000-4000-8000-0000000000f1', pg_temp.lines(1))) ->> 'error',
  'ERR invalid_fields {"shown_prices": "required"}', 'B01: the shown prices are required');
select is((select count(*)::int from public.sm_orders where idempotency_key in (md5('b01a')::uuid, md5('b01b')::uuid, md5('b01c')::uuid, md5('b01d')::uuid, md5('b01e')::uuid, md5('b01f')::uuid)), 0, 'B01: and no order is made');
select is(pg_temp.raw_order('b01g', '00000000-0000-4000-8000-0000000000f1', '{"00000000-0000-4000-8000-000000000b01": {"sm": 2400000, "dist": 2000000}}', (pg_temp.dist('approved')).id,
  (select version from public.sm_branches where outlet_id = '00000000-0000-4000-8000-0000000000f1')) ->> 'result', 'done', 'B01: the prices and branch the screen showed make the order');
update public.variant_sm_prices set price_kobo = 2500000 where variant_id = '00000000-0000-4000-8000-000000000b01';
select is(pg_temp.raw_order('b01g', '00000000-0000-4000-8000-0000000000f1', '{"00000000-0000-4000-8000-000000000b01": {"sm": 2400000, "dist": 2000000}}', (pg_temp.dist('approved')).id,
  (select version from public.sm_branches where outlet_id = '00000000-0000-4000-8000-0000000000f1')) ->> 'replayed', 'true', 'B03: a lost reply sent again is the same order, even after a price change');
update public.variant_sm_prices set price_kobo = 2400000 where variant_id = '00000000-0000-4000-8000-000000000b01';

select is(pg_temp.j(pg_temp.sm_order_sql(md5('b06')::uuid, pg_temp.acc('Wide Choice Supermarket'), '00000000-0000-4000-8000-0000000000f1', pg_temp.lines(1, '00000000-0000-4000-8000-000000000b03'), 0, 0)) ->> 'error',
  'ERR invalid_fields {"lines.0.variant_id": "no_unit"}', 'B06: a size with no ordering unit or pack size cannot go on a supermarket order');
select is(pg_temp.j(format('select public.change_sm_order(%L, %s, %L, %L)', (pg_temp.o('b01g')).id, pg_temp.v('b01g'), pg_temp.lines(1, '00000000-0000-4000-8000-000000000b03'), 'swap')) ->> 'error',
  'ERR invalid_fields {"lines.1.variant_id": "no_unit"}', 'B06: nor be changed onto one');

select is(pg_temp.new_order('k1', 'Kitchen World', '00000000-0000-4000-8000-0000000000f3', 2) ->> 'result', 'done', 'an order on a branch with no distributor');
select is(pg_temp.deliver('k1', 1) ->> 'result', 'done', 'No-distributor bug: a short delivery needs no reason the distributor sees');
select is(pg_temp.ret('k1', null) ->> 'result', 'done', 'No-distributor bug: nor does a return');
select is((select count(*)::int from public.sm_returns where order_id = (pg_temp.o('k1')).id and distributor_reason is null), 1, 'the return has no distributor reason');
select is(pg_temp.new_order('k2', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f1', 2) ->> 'result', 'done', 'an order that earns for a distributor');
select is(pg_temp.deliver('k2', 1) ->> 'error', 'ERR invalid_fields {"distributor_reason": "invalid"}', 'a short delivery with a distributor still needs the reason they see');

select is(pg_temp.new_order('r1', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f1', 3) ->> 'result', 'done', 'r1');
select is(pg_temp.deliver('r1', 3) ->> 'result', 'done', 'r1 delivered');
select is(pg_temp.pay('r1', 7200000) ->> 'share_status', 'due', 'r1 paid; its share is due');
select is(pg_temp.new_order('r2', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f1', 3) ->> 'result', 'done', 'r2');
select is(pg_temp.deliver('r2', 3) ->> 'result', 'done', 'r2 delivered');
select is(pg_temp.pay('r2', 7200000) ->> 'share_status', 'due', 'r2 paid; its share is due');
select is(pg_temp.payout('p1', 'approved', jsonb_build_array(pg_temp.line('r1', 1200000)), '2026-10-01') ->> 'result', 'done', 'r1''s share paid out, dated 1 October');
select is(pg_temp.ret('r1', 'First reason') ->> 'result', 'done', 'a return on r1 after its payout');
select is(pg_temp.payout('p2', 'approved', jsonb_build_array(pg_temp.line('r2', 1200000), pg_temp.line('r1', -400000)), '2026-09-25') ->> 'result', 'done',
  'a later payout, dated earlier, takes r1''s adjustment off');
select pg_temp.at('2026-10-01T14:00:00Z');
select is(pg_temp.ret('r1', 'Second reason') ->> 'result', 'done', 'a second return on r1, an hour later');
select is(pg_temp.as_person('approved', format('select reason from public.my_payout_lines where payout_id = %L and order_id = %L', (pg_temp.p('p2')).id, (pg_temp.o('r1')).id)), 'First reason',
  'S01: the earlier deduction keeps the reason it was recorded with');
select is(pg_temp.staff_view(format('select l ->> ''reason'' from public.admin_sm_payout_history h cross join jsonb_array_elements(h.lines) l where h.id = %L and l ->> ''order_id'' = %L', (pg_temp.p('p2')).id, (pg_temp.o('r1')).id)),
  'First reason', 'S01: and staff see it in the payout history');
select is((select tgenabled::text from pg_trigger where tgname = 'keep_fixed' and tgrelid = 'public.payout_lines'::regclass), 'O', 'OPS-1: payout lines are fixed records again after the migration');
alter table public.payout_lines disable trigger keep_fixed;
update public.payout_lines set reason = null where payout_id = (pg_temp.p('p2')).id;
alter table public.payout_lines enable trigger keep_fixed;
select is(private.fill_payout_line_reasons() >= 1, true, 'OPS-1: the backfill fills a payout line recorded before the reason column, although payout lines are fixed records');
select is((select reason from public.payout_lines where payout_id = (pg_temp.p('p2')).id and order_id = (pg_temp.o('r1')).id), 'First reason',
  'USER-2: the backfill gives the reason as it was when the payout was recorded, not the later return''s');
select is((select reason from public.payout_lines where payout_id = (pg_temp.p('p2')).id and order_id = (pg_temp.o('r2')).id), null, 'a share line gets no reason');
select is((select tgenabled::text from pg_trigger where tgname = 'keep_fixed' and tgrelid = 'public.payout_lines'::regclass), 'O', 'OPS-1: and the fixed-record rule is on again after it');
select throws_ok(format('update public.payout_lines set reason = %L where payout_id = %L', 'changed', (pg_temp.p('p2')).id), 'P0001', 'fixed_record', 'a payout line still cannot be changed');
select is(pg_temp.staff_view(format('select last_paid_on || '' '' || last_total_kobo from public.admin_sm_payouts where distributor_id = %L', (pg_temp.dist('approved')).id)), '2026-10-01 1200000',
  'S02: the last payout''s date and amount come from the same payout');

select is(pg_temp.new_order('v1', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f1', 1) ->> 'result', 'done', 'v1');
select is(pg_temp.deliver('v1', 1) ->> 'result', 'done', 'v1 delivered');
select is(pg_temp.pay('v1', 2400000) ->> 'share_status', 'due', 'v1 paid');
select is(pg_temp.payout('pv', 'approved', jsonb_build_array(pg_temp.line('v1', 200000)), '2026-10-01') ->> 'result', 'done', 'half of v1''s share paid out');
select is(pg_temp.j(format('select public.settle_sm_order(%L, %s, %L)', (pg_temp.o('v1')).id, pg_temp.v('v1'), 'Rest paid in cash')) ->> 'result', 'done', 'the rest settled outside the site');
select is(pg_temp.j(format('select public.void_payout_outcome(%L, %s, %L, %L)', (pg_temp.p('pv')).id, (pg_temp.p('pv')).version, 'Wrong', 'not_received')) ->> 'error', 'ERR settled_by_hand',
  'Note 2: while a settlement is active the payout cannot be voided');
select is(pg_temp.j(format('select public.undo_sm_settlement(%L, %s, %L)', (select id from public.sm_adjustment_settlements where order_id = (pg_temp.o('v1')).id and undone_at is null), pg_temp.v('v1'), 'Not paid after all')) ->> 'result', 'done', 'the settlement is undone in full');
select is(pg_temp.staff_view(format('select has_settlement from public.admin_sm_payout_history where id = %L', (pg_temp.p('pv')).id)), 'false', 'Note 2: the payout no longer counts as settled, so Void is offered');
select is(pg_temp.j(format('select public.void_payout_outcome(%L, %s, %L, %L)', (pg_temp.p('pv')).id, (pg_temp.p('pv')).version, 'Wrong', 'not_received')) ->> 'result', 'done',
  'Note 2: after a full undo the payout can be voided');

select is(pg_temp.new_order('s1', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f2', 1) ->> 'result', 'done', 's1 for the other distributor');
select is(pg_temp.deliver('s1', 1) ->> 'result', 'done', 's1 delivered');
select is(pg_temp.pay('s1', 2400000) ->> 'share_status', 'due', 's1 paid');
select is(pg_temp.payout('p3', 'other', jsonb_build_array(pg_temp.line('s1', 400000)), '2026-10-01') ->> 'result', 'done', 's1''s share paid out');
select is(pg_temp.new_order('s2', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f2', 2) ->> 'result', 'done', 's2, not yet paid for');
select is(pg_temp.j(format('select public.close_distributor(%L, %s, %L, null, false, null, null)', (pg_temp.dist('other')).id, (pg_temp.dist('other')).version, 'Closed')) ->> 'result', 'done', 'the other distributor is closed');
select is(pg_temp.staff_view(format('select forfeited_count || '' '' || forfeited_kobo from public.admin_sm_closes where distributor_id = %L', (pg_temp.dist('other')).id)), '1 800000',
  'S03: the close counts only the unpaid share it forfeited, not the share already paid out');

select is(pg_temp.new_order('r3', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f1', 1) ->> 'result', 'done', 'r3, not yet paid for');
select is(pg_temp.j(format('select public.set_branch_distributor(%L, null, %L, %s)', '00000000-0000-4000-8000-0000000000f1', 'shop sold', (select version from public.sm_branches where outlet_id = '00000000-0000-4000-8000-0000000000f1'))) ->> 'result', 'done', 'the branch is unlinked');
select is(pg_temp.staff_view('select forfeited_count || '' '' || forfeited_kobo from public.admin_sm_unlinks where outlet_id = ''00000000-0000-4000-8000-0000000000f1'''), '4 2000000',
  'S03: the unlink counts only the unpaid shares it forfeited (b01g, k2, r3 and v1), not paid ones or adjustments, and the total is never negative');

select is(pg_temp.new_order('n1', 'Kitchen World', '00000000-0000-4000-8000-0000000000f3', 1) ->> 'result', 'done', 'n1');
select is(pg_temp.pay('n1', 1000000) ->> 'result', 'done', 'part of n1 paid before delivery');
select is(pg_temp.staff_view(format('select needs_new_version from public.admin_sm_orders where id = %L', (pg_temp.o('n1')).id)), 'true',
  '#46: an order whose copy shows less money than received needs a new version');
select is(pg_temp.deliver('n1', 1) ->> 'result', 'done', 'n1 delivered');
select is(pg_temp.j(format('select public.write_off_sm_order(%L, %s, %L)', (pg_temp.o('n1')).id, pg_temp.v('n1'), 'gone')) ->> 'result', 'done', 'n1 written off');
select is(pg_temp.staff_view(format('select needs_new_version from public.admin_sm_orders where id = %L', (pg_temp.o('n1')).id)), 'false',
  '#46: a written-off order never needs a new version');

select * from finish();
rollback;
