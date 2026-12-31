begin;
\ir helpers/world.psql

select pg_temp.lock();
select pg_temp.set_account();
update public.variant_prices set price_kobo = 2000000 where variant_id = '00000000-0000-4000-8000-000000000b01';
update public.variant_mm_prices set price_kobo = 2000000 where variant_id = '00000000-0000-4000-8000-000000000b01';
update public.distributors set trusted_phone = '08031234567', approval_status = 'approved' where email in ('approved@pgtap.test', 'other@pgtap.test');
update auth.sessions set created_at = '2026-10-01T13:00:00Z' where true;

insert into public.outlet_towns (id, state, name, slug, created_at, updated_at) values ('00000000-0000-4000-8000-0000000000e1', 'Rivers', 'Testtown', 'testtown', now(), now());
insert into public.outlets (id, name, branch_label, town_id, address, phone_e164, status, created_at, updated_at) values
  ('00000000-0000-4000-8000-0000000000f1', 'Wide Choice', 'Ada-George', '00000000-0000-4000-8000-0000000000e1', '1 Ada-George Road', '+2348010000001', 'draft', now(), now()),
  ('00000000-0000-4000-8000-0000000000f2', 'Wide Choice', 'Rumuola', '00000000-0000-4000-8000-0000000000e1', '2 Rumuola Road', '+2348010000002', 'draft', now(), now()),
  ('00000000-0000-4000-8000-0000000000f3', 'Kitchen World', null, '00000000-0000-4000-8000-0000000000e1', '3 Aba Road', '+2348010000003', 'draft', now(), now()),
  ('00000000-0000-4000-8000-0000000000f4', 'No Phone Shop', null, '00000000-0000-4000-8000-0000000000e1', '4 Aba Road', null, 'draft', now(), now());

create function pg_temp.j(q text) returns jsonb language plpgsql as $$
declare r text := pg_temp.as_staff(q);
begin
  if r like 'ERR%' then return jsonb_build_object('error', r); end if;
  return r::jsonb;
end $$;
create function pg_temp.o(n text) returns public.sm_orders language sql as $$ select o from public.sm_orders o where o.idempotency_key = md5(n)::uuid $$;
create function pg_temp.v(n text) returns int language sql as $$ select (pg_temp.o(n)).version $$;
create function pg_temp.row(n text) returns public.admin_sm_orders language sql as $$
  select jsonb_populate_record(null::public.admin_sm_orders, pg_temp.as_staff(format('select row_to_json(r) from public.admin_sm_orders r where r.id = %L', (pg_temp.o(n)).id))::jsonb)
$$;
create function pg_temp.view(n text) returns jsonb language sql as $$
  select pg_temp.as_staff(format('select row_to_json(r) from public.admin_sm_orders r where r.id = %L', (pg_temp.o(n)).id))::jsonb
$$;
create function pg_temp.acc(name text) returns uuid language sql as $$ select id from public.sm_accounts where name = acc.name $$;
create function pg_temp.new_order(n text, account text, outlet text, lines jsonb, charge bigint, part bigint) returns jsonb language sql as $$
  select pg_temp.j(pg_temp.sm_order_sql(md5(n)::uuid, pg_temp.acc(account), outlet, lines, charge, part))
$$;
create function pg_temp.pay(n text, amount bigint, ref text default null, method text default 'transfer') returns jsonb language sql as $$
  select pg_temp.j(format('select public.record_sm_payment(%L, %s, %L, %L, %s, %L, null, %L, %L, %L, %L, %L, null, null, null, null, true, null)',
    (pg_temp.o(n)).id, pg_temp.v(n), method, '2026-10-01', amount, ref,
    case when method = 'cheque' then 'GTBank' end, case when method = 'cheque' then ref end,
    case when ref is null and method = 'transfer' then 'Payer' end, case when ref is null and method = 'transfer' then 'Line' end, case when ref is null and method = 'transfer' then 'No ref' end))
$$;
create function pg_temp.deliver(n text, qty jsonb, reason text default null) returns jsonb language sql as $$
  select pg_temp.j(format('select public.mark_sm_delivered(%L, %s, %L, %L, %L, %L, %L)', (pg_temp.o(n)).id, pg_temp.v(n), '2026-10-01', 'Store keeper', qty, reason, reason))
$$;
create function pg_temp.payout(key text, who text, lines jsonb, phone text default '08031234567', paid date default '2026-10-01') returns jsonb language sql as $$
  select pg_temp.j(format('select public.record_payout(%L, %L, %L, %L, true, null, %L, %L, %L, %L)', md5(key)::uuid, (pg_temp.dist(who)).id, lines, phone,
    '{"bank_name": "GTBank", "account_name": "Ada", "account_number": "0123456789"}', paid, 'transfer', 'REF-' || key))
$$;

select is(pg_temp.as_person('approved', 'select public.save_sm_account(null, ''{}'', null, false)'), 'ERR not_allowed', 'a distributor cannot make accounts');
select is(pg_temp.j(format('select public.save_sm_account(null, %L, null, false)', jsonb_build_object('name', 'Wide Choice Supermarket', 'billing_mode', 'head_office',
  'contact_name', 'Mr Obi', 'phone', '0801 000 0009', 'billing_address', '5 Trans Amadi', 'state', 'Lagos'))) ->> 'result', 'done', 'a head-office account is made');
select matches((select account_ref from public.sm_accounts where name = 'Wide Choice Supermarket'), '^CHR-S-[0-9]{5}$', 'with a permanent reference');
select is(pg_temp.j(format('select public.save_sm_account(null, %L, null, false)', jsonb_build_object('name', 'wide-choice supermarket!', 'billing_mode', 'branch',
  'contact_name', 'X', 'phone', '08019999999', 'billing_address', 'Y', 'state', 'Lagos'))) ->> 'result', 'duplicate', 'a near-identical name needs confirming');
select is(pg_temp.j(format('select public.save_sm_account(null, %L, null, false)', jsonb_build_object('name', 'Kitchen World', 'billing_mode', 'branch',
  'contact_name', 'Mrs Eze', 'phone', '08019999998', 'billing_address', '3 Aba Road', 'state', 'Rivers'))) ->> 'result', 'done', 'a branch-pays account is made');
select is(pg_temp.j(format('select public.save_sm_account(null, %L, null, false)', jsonb_build_object('name', 'Bad', 'billing_mode', 'x', 'contact_name', 'X', 'phone', '1', 'billing_address', 'Y', 'state', 'Lagos'))) ->> 'error',
  'ERR invalid_fields {"billing_mode": "invalid"}', 'billing mode is checked');

select is(pg_temp.j(format('select public.add_sm_branch(%L, %L, %L, 1, false)', pg_temp.acc('Wide Choice Supermarket'), '00000000-0000-4000-8000-0000000000f1', (pg_temp.dist('approved')).id)) ->> 'result', 'done', 'a branch linked to a distributor');
select is(pg_temp.j(format('select public.add_sm_branch(%L, %L, %L, 2, false)', pg_temp.acc('Wide Choice Supermarket'), '00000000-0000-4000-8000-0000000000f2', (pg_temp.dist('other')).id)) ->> 'result', 'done', 'a second branch with another distributor');
select is(pg_temp.j(format('select public.add_sm_branch(%L, %L, null, 1, false)', pg_temp.acc('Kitchen World'), '00000000-0000-4000-8000-0000000000f3')) ->> 'result', 'done', 'a branch with no distributor');
select is(pg_temp.j(format('select public.add_sm_branch(%L, %L, null, 2, false)', pg_temp.acc('Kitchen World'), '00000000-0000-4000-8000-0000000000f4')) ->> 'error', 'ERR invalid_fields {"outlet_id": "branch_account_has_one"}', 'a branch-pays account takes one branch');
select is(pg_temp.j(format('select public.add_sm_branch(%L, %L, null, 3, false)', pg_temp.acc('Wide Choice Supermarket'), '00000000-0000-4000-8000-0000000000f3')) ->> 'error', 'ERR invalid_fields {"outlet_id": "already_a_branch"}', 'an outlet is on one account at most');
select is(pg_temp.j(format('select public.add_sm_branch(%L, %L, %L, 3, false)', pg_temp.acc('Wide Choice Supermarket'), '00000000-0000-4000-8000-0000000000f4', (pg_temp.dist('pending')).id)) ->> 'error', 'ERR invalid_fields {"distributor_id": "not_approved"}', 'only an approved distributor can be linked');
select is(pg_temp.j(format('select public.save_sm_account(%L, %L, 3, true)', pg_temp.acc('Wide Choice Supermarket'), jsonb_build_object('name', 'Wide Choice Supermarket', 'billing_mode', 'branch',
  'contact_name', 'Mr Obi', 'phone', '08010000009', 'billing_address', '5 Trans Amadi', 'state', 'Lagos'))) ->> 'error', 'ERR invalid_fields {"billing_mode": "too_many_branches"}', 'two branches cannot switch to branch billing');
select is(pg_temp.try(format('select public.delete_draft_outlet(%L, 1)', '00000000-0000-4000-8000-0000000000f1')), '42501 not_allowed', 'deleting a branch outlet needs staff');
select is(pg_temp.as_staff(format('select public.delete_draft_outlet(%L, 1)', '00000000-0000-4000-8000-0000000000f3')), 'ERR is_a_branch', 'an outlet that is a branch cannot be deleted');

select is(pg_temp.j(format('select public.set_sm_price(%L, 2400000, null)', '00000000-0000-4000-8000-000000000b01')) ->> 'result', 'done', 'a supermarket price is set');
select is(pg_temp.j(format('select public.set_sm_price(%L, 3000050, null)', '00000000-0000-4000-8000-000000000b02')) ->> 'result', 'done', 'and one equal to the distributor price');
select is((select count(*)::int from public.settings_history where table_name = 'variant_sm_prices'), 2, 'price changes are in the history');
select is(pg_temp.as_person('approved', 'select count(*) from public.variant_sm_prices'), '0', 'a distributor reads no supermarket prices');

select is(pg_temp.new_order('w1', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f1', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 10}]', 600000, 300000) ->> 'result', 'done', 'an order is entered');
select is((select row(invoice_total_kobo, margin_kobo, share_kobo, share_status, payment_status)::text from pg_temp.row('w1')), '(24000000,4000000,3700000,pending,unpaid)', 'PRD example: ₦240,000, margin ₦40,000, share ₦37,000');
select is(pg_temp.new_order('w1', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f1', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 10}]', 600000, 300000) ->> 'invoice_number', (pg_temp.o('w1')).invoice_number, 'a repeat gives the same order');
select is(pg_temp.new_order('w1', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f1', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 11}]', 600000, 300000) ->> 'result', 'key_reused', 'a changed repeat is refused');
select is((select count(*)::int from public.sm_orders), 1, 'one order only');
select is(pg_temp.new_order('x1', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f1', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 600000, 700000) ->> 'error', 'ERR invalid_fields {"distributor_part": "above_charge"}', 'the part cannot pass the charge');
select is(pg_temp.new_order('x2', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f1', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 600000, 500000) ->> 'error', 'ERR invalid_fields {"distributor_part": "above_margin"}', 'or the margin');
select is(pg_temp.new_order('x3', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f1', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 400000, 400000) ->> 'result', 'done', 'equal to the charge and the margin is allowed');
select is(pg_temp.new_order('x4', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f1', '[{"variant_id": "00000000-0000-4000-8000-000000000b04", "qty": 1}]', 0, 0) ->> 'error', 'ERR invalid_fields {"lines.0.variant_id": "no_price"}', 'a variant with no supermarket price is refused');
select is(pg_temp.new_order('x5', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f1', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 0}]', 0, 0) ->> 'error', 'ERR invalid_fields {"qty": "invalid"}', 'quantity 0 is refused');
select is(pg_temp.new_order('x6', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f1', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1.5}]', 0, 0) ->> 'error', 'ERR invalid_fields {"qty": "invalid"}', 'quantity 1.5 is refused');
select is(pg_temp.new_order('x7', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f1', '[]', 0, 0) ->> 'error', 'ERR invalid_fields {"lines": "required"}', 'an order needs a line');
select is(pg_temp.new_order('x8', 'Kitchen World', '00000000-0000-4000-8000-0000000000f3', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 100000, 50000) ->> 'error', 'ERR invalid_fields {"distributor_part": "no_distributor"}', 'no distributor means no part');
select is(pg_temp.new_order('k1', 'Kitchen World', '00000000-0000-4000-8000-0000000000f3', '[{"variant_id": "00000000-0000-4000-8000-000000000b02", "qty": 2}, {"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 100000, 0) ->> 'result', 'done', 'an order with no distributor');
select is((select row(share_kobo, share_status, margin_kobo)::text from pg_temp.row('k1')), '(0,none,400000)', 'earns no share; an equal price adds no margin');

select is(pg_temp.j(format('select public.change_sm_order(%L, %s, %L, %L)', (pg_temp.o('x3')).id, pg_temp.v('x3'), '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 2}]', 'more')) ->> 'result', 'done', 'lines change before money');
select is((select count(*)::int from public.sm_invoices where order_id = (pg_temp.o('x3')).id), 2, 'with a new invoice version');
select is((select count(*)::int from public.sm_invoices where order_id = (pg_temp.o('x3')).id and superseded_at is null), 1, 'and one current version');

select is(pg_temp.j(format('select public.set_sm_delivery_date(%L, %s, %L, null)', (pg_temp.o('w1')).id, pg_temp.v('w1'), '2026-09-30')) ->> 'error', 'ERR invalid_fields {"date": "invalid"}', 'yesterday is refused');
select is(pg_temp.j(format('select public.set_sm_delivery_date(%L, %s, %L, null)', (pg_temp.o('w1')).id, pg_temp.v('w1'), '2026-10-01')) ->> 'result', 'done', 'today is allowed');
select is(pg_temp.j(format('select public.set_sm_delivery_date(%L, %s, %L, null)', (pg_temp.o('w1')).id, pg_temp.v('w1'), '2026-10-03')) ->> 'error', 'ERR invalid_fields {"reason": "invalid"}', 'a correction needs a reason');
select is(pg_temp.j(format('select public.set_sm_delivery_date(%L, %s, %L, %L)', (pg_temp.o('w1')).id, pg_temp.v('w1'), '2026-10-03', 'typed wrong')) ->> 'result', 'done', 'a wrong date is corrected');
select is(pg_temp.j(format('select public.set_sm_delivery_date(%L, 1, %L, %L)', (pg_temp.o('w1')).id, '2026-10-04', 'x')) ->> 'result', 'stale', 'an old screen is refused');

select is(pg_temp.deliver('w1', '{"1": 11}') ->> 'error', 'ERR invalid_fields {"1": "invalid"}', 'more than ordered is refused');
select is(pg_temp.deliver('w1', '{"1": 8}') ->> 'error', 'ERR invalid_fields {"reason": "invalid"}', 'a short delivery needs a reason');
select is(pg_temp.deliver('w1', '{"1": 8}', 'two cartons short') ->> 'result', 'done', 'delivered two short');
select is((select row(invoice_total_kobo, margin_kobo, share_kobo, share_status)::text from pg_temp.row('w1')), '(19200000,3200000,2900000,pending)', 'the invoice and share drop: ₦192,000 and ₦29,000');
select is(pg_temp.j(format('select public.cancel_sm_order(%L, %s, %L, null, null, null)', (pg_temp.o('w1')).id, pg_temp.v('w1'), 'x')) ->> 'error', 'ERR wrong_status {"status": "delivered"}', 'a delivered order is never cancelled');

select is(pg_temp.pay('w1', 10000000, 'FT1001') ->> 'share_status', 'pending', 'a part-payment leaves the share pending');
select is((pg_temp.row('w1')).payment_status, 'part_paid', 'part paid');
select is(pg_temp.pay('w1', 9200000, 'FT1002') ->> 'share_became_due', 'true', 'the rest makes the share due');
select is((select row(payment_status, share_status, share_owed_kobo, complete)::text from pg_temp.row('w1')), '(paid,due,2900000,t)', 'paid, complete, ₦29,000 due');
select is(pg_temp.j(format('select public.change_sm_order(%L, %s, %L, %L)', (pg_temp.o('x3')).id, pg_temp.v('x3'), '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 3}]', 'more')) ->> 'result', 'done', 'x3 still changes without money');
select is(pg_temp.pay('x3', 100, 'FT9') ->> 'result', 'done', 'until money comes in');
select is(pg_temp.j(format('select public.change_sm_order(%L, %s, %L, %L)', (pg_temp.o('x3')).id, pg_temp.v('x3'), '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 4}]', 'more')) ->> 'error', 'ERR money_recorded', 'then lines are locked');

select is(pg_temp.pay('k1', 100, 'ft 1001') ->> 'result', 'reference_used', 'a reference is used once across orders');
select is((pg_temp.pay('k1', 100, 'FT1001') -> 'orders' -> 0 ->> 'kind'), 'supermarket', 'and names the other order');
select is(pg_temp.pay('k1', 100, 'Q-1', 'cheque') ->> 'result', 'done', 'a cleared cheque');
select is(pg_temp.pay('x3', 100, 'Q-1', 'cheque') ->> 'result', 'cheque_used', 'the same cheque from the same bank is refused');
select is(pg_temp.j(format('select public.record_sm_payment(%L, %s, ''cheque'', %L, 100, null, null, ''Zenith'', ''Q-1'', null, null, null, null, null, null, null, true, null)',
  (pg_temp.o('x3')).id, pg_temp.v('x3'), '2026-10-01')) ->> 'result', 'done', 'the same number from another bank is fine');
select is(pg_temp.j(format('select public.record_sm_payment(%L, %s, ''transfer'', %L, 100, ''FT77'', null, null, null, null, null, null, null, null, null, null, false, null)',
  (pg_temp.o('x3')).id, pg_temp.v('x3'), '2026-10-01')) ->> 'error', 'ERR invalid_fields {"bank_checked": "required"}', 'a transfer needs the bank tick');
select is(pg_temp.j(format('select public.record_sm_payment(%L, %s, ''transfer'', %L, 100, ''FT78'', null, null, null, null, null, null, null, null, null, null, true, null)',
  (pg_temp.o('x3')).id, pg_temp.v('x3'), '2026-10-02')) ->> 'error', 'ERR invalid_fields {"received_on": "invalid"}', 'tomorrow is refused');
select is(pg_temp.j(format('select public.record_sm_payment(%L, %s, ''transfer'', %L, 100, null, null, null, null, null, null, null, null, null, null, null, true, null)',
  (pg_temp.o('x3')).id, pg_temp.v('x3'), '2026-10-01')) ->> 'error', 'ERR invalid_fields {"manual_payer": "invalid"}', 'no reference needs the payer, line and reason');
select is(pg_temp.pay('x3', 777) ->> 'result', 'done', 'a transfer with no reference');
select is(pg_temp.pay('x3', 777) ->> 'result', 'similar', 'the same date and amount again on the same order needs a reason');

select is(pg_temp.as_person('approved', 'select count(*) from public.my_sm_shares'), '2', 'the distributor sees their orders');
select is(pg_temp.as_person('approved', format('select share_status || '' '' || share_kobo from public.my_sm_shares where order_id = %L', (pg_temp.o('w1')).id)), 'due 2900000', 'and the due share');
select is(pg_temp.as_person('other', 'select count(*) from public.my_sm_shares'), '0', 'another distributor sees none');
select is(pg_temp.as_person('other', 'select count(*) from public.my_sm_branches'), '1', 'but sees their linked branch with no orders');
select is(pg_temp.run_as('anon', null, 'select count(*) from public.my_sm_shares'), 'ERR permission denied for view my_sm_shares', 'signed out sees nothing');
select is(pg_temp.as_person('approved', 'select count(*) from public.sm_orders'), '0', 'a distributor reads no order rows');
select is(pg_temp.as_person('approved', 'select count(*) from public.admin_sm_orders'), '0', 'or admin views');

select is(pg_temp.payout('p1', 'approved', jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o('w1')).id, 'amount', 2900001))) ->> 'error', 'ERR invalid_fields {"lines": "above_share"}', 'a payout line above the share is refused');
select is(pg_temp.payout('p1', 'other', jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o('w1')).id, 'amount', 100))) ->> 'error', 'ERR invalid_fields {"lines": "not_theirs"}', 'another distributor''s order is refused');
select is(pg_temp.payout('p1', 'approved', jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o('w1')).id, 'amount', 2900000)), '08031234567', '2026-10-02') ->> 'error', 'ERR invalid_fields {"paid_on": "invalid"}', 'a future date is refused');
select is(pg_temp.payout('p1', 'approved', jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o('w1')).id, 'amount', 2900000)), '08099999999') ->> 'result', 'done', 'a payout already sent is recorded, even with another number called');
select is(pg_temp.payout('p1', 'approved', jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o('w1')).id, 'amount', 2900000)), '08099999999') ->> 'result', 'done', 'a repeat gives the same payout');
select is((select count(*)::int from public.distributor_payouts), 1, 'one payout only');
select is((select row(share_status, paid_out_kobo, share_owed_kobo)::text from pg_temp.row('w1')), '(paid_out,2900000,0)', 'the share is paid out');
select is(pg_temp.payout('p2', 'approved', jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o('w1')).id, 'amount', 1))) ->> 'error', 'ERR invalid_fields {"lines": "above_share"}', 'a share is never paid twice');
select is((select row(template, about, payload ->> 'text' like '%ending 6789%', payload ->> 'text' like '%0123456789%')::text from public.notification_jobs where template = 'payout_recorded'), '(payout_recorded,payout,t,f)', 'the email shows the last four digits only');
select is((select phone_number_called || ' ' || trusted_phone_at_record from public.distributor_payouts), '08099999999 08031234567', 'the number called and the trusted one are kept');

select is(pg_temp.j(format('select public.record_sm_return(%L, %s, 1, 1, %L, %L)', (pg_temp.o('w1')).id, pg_temp.v('w1'), 'damaged', 'Return of 1 carton')) ->> 'result', 'done', 'a return after the payout');
select is((select row(invoice_total_kobo, share_kobo, share_owed_kobo, share_status, payment_status, balance_kobo)::text from pg_temp.row('w1')), '(16800000,2500000,-400000,adjusted,overpaid,2400000)', 'leaves a ₦4,000 adjustment and ₦24,000 credit');
select is(pg_temp.as_person('approved', format('select distributor_reason from public.my_sm_shares where order_id = %L', (pg_temp.o('w1')).id)), 'Return of 1 carton', 'the distributor sees the reason');
select is(pg_temp.j(format('select public.undo_sm_delivery(%L, %s, %L)', (pg_temp.o('w1')).id, pg_temp.v('w1'), 'x')) ->> 'error', 'ERR has_returns', 'a delivery with a return cannot be undone');

select is(pg_temp.new_order('w2', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f1', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 5}]', 0, 0) ->> 'result', 'done', 'a second order');
select is(pg_temp.j(format('select public.move_sm_credit(%L, %s, %L, %s, 2400001, %L)', (pg_temp.o('w1')).id, pg_temp.v('w1'), (pg_temp.o('w2')).id, pg_temp.v('w2'), 'next order')) ->> 'error', 'ERR invalid_fields {"amount": "above_credit"}', 'credit cannot pass what is held');
select is(pg_temp.j(format('select public.move_sm_credit(%L, %s, %L, %s, 2400000, %L)', (pg_temp.o('w1')).id, pg_temp.v('w1'), (pg_temp.o('w2')).id, pg_temp.v('w2'), 'next order')) ->> 'result', 'done', 'credit is applied to the next order');
select is(pg_temp.j(format('select public.move_sm_credit(%L, %s, %L, %s, 1, %L)', (pg_temp.o('w1')).id, pg_temp.v('w1'), (pg_temp.o('k1')).id, pg_temp.v('k1'), 'x')) ->> 'error', 'ERR invalid_fields {"to_order": "other_account"}', 'not across accounts');
select is(pg_temp.j(format('select public.cancel_sm_order(%L, %s, %L, null, null, null)', (pg_temp.o('w2')).id, pg_temp.v('w2'), 'x')) ->> 'error', 'ERR credit_applied', 'an order with applied credit is not cancelled');
select is(pg_temp.deliver('w2', '{"1": 5}') ->> 'result', 'done', 'second order delivered');
select is(pg_temp.pay('w2', 9600000, 'FT2001') ->> 'share_became_due', 'true', 'and paid; its share is due');
select is(pg_temp.as_staff(format('select row(payable_kobo, due_kobo, adjustments_kobo)::text from public.admin_sm_payouts p where p.distributor_id = %L', (pg_temp.dist('approved')).id)), '(1600000,2000000,-400000)', 'payable is ₦20,000 less the ₦4,000 adjustment');
select is(pg_temp.payout('pa1', 'approved', jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o('w2')).id, 'amount', 2000000), jsonb_build_object('order_id', (pg_temp.o('w1')).id, 'amount', -400001))) ->> 'error', 'ERR invalid_fields {"lines": "above_adjustment"}', 'an adjustment line above what is owed back is refused');
select is(pg_temp.payout('pa2', 'approved', jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o('w2')).id, 'amount', -1))) ->> 'error', 'ERR invalid_fields {"lines": "above_adjustment"}', 'a negative line on an order owing nothing back is refused');
select is(pg_temp.payout('p3', 'approved', jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o('w2')).id, 'amount', 2000000), jsonb_build_object('order_id', (pg_temp.o('w1')).id, 'amount', -400000))) ->> 'total_kobo', '1600000', 'the next payout takes the adjustment off');
select is((select row(share_status, share_owed_kobo)::text from pg_temp.row('w1')), '(paid_out,0)', 'the adjustment is settled');

select is(pg_temp.j(format('select public.correct_payout(%L, 1, %L, %L, %L, %L, %L)', (select id from public.distributor_payouts where idempotency_key = md5('p3')::uuid),
  jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o('w2')).id, 'amount', 2000000), jsonb_build_object('order_id', (pg_temp.o('w1')).id, 'amount', -400000)), '2026-09-30', 'transfer', 'FT-RIGHT', 'reference typed wrong')) ->> 'result', 'done', 'a payout mistake is corrected');
select is((select count(*)::int || ' ' || count(*) filter (where voided_at is null) from public.distributor_payouts where distributor_id = (pg_temp.dist('approved')).id), '3 2', 'keeping the original');
select is(pg_temp.as_person('approved', 'select count(*) || '' '' || string_agg(distinct account_last4, '','') from public.my_payouts'), '2 6789', 'the distributor sees the two live payouts, with the last four digits only');
select is(pg_temp.as_person('approved', 'select count(*) from information_schema.columns where table_schema = ''public'' and table_name = ''my_payouts'' and column_name like ''%account_number%'''), '0', 'no column holds the full account number');
select is(pg_temp.as_person('approved', 'select string_agg(amount_kobo || '' '' || coalesce(reason, ''-''), '','' order by amount_kobo) from public.my_payout_lines'), '-400000 Return of 1 carton,2000000 -,2900000 -', 'and the lines of live payouts, with the adjustment reason');
select is(pg_temp.as_person('other', 'select count(*) || '' '' || (select count(*) from public.my_payout_lines) from public.my_payouts'), '0 0', 'another distributor sees none of them');
select is(pg_temp.as_person('pending', 'select (select count(*) from public.my_sm_shares) || '' '' || (select count(*) from public.my_payouts) || '' '' || (select count(*) from public.my_payout_lines) || '' '' || (select count(*) from public.my_sm_branches)'), '0 0 0 0', 'a pending distributor sees nothing');
select is((select reference from public.distributor_payouts where corrects is not null), 'FT-RIGHT', 'with the right reference');
select is(pg_temp.j(format('select public.correct_payout(%L, %s, %L, %L, %L, %L, %L)', (select id from public.distributor_payouts where reference = 'FT-RIGHT'), (select version from public.distributor_payouts where reference = 'FT-RIGHT'),
  jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o('w2')).id, 'amount', 2000001), jsonb_build_object('order_id', (pg_temp.o('w1')).id, 'amount', -400000)), '2026-09-30', 'transfer', 'FT-MORE', 'raise')) ->> 'error', 'ERR invalid_fields {"lines": "above_share"}', 'a correction cannot raise a line above the share');
select is(pg_temp.j(format('select public.correct_payout(%L, 1, %L, %L, %L, %L, %L)', (select id from public.distributor_payouts where idempotency_key = md5('p3')::uuid),
  jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o('w2')).id, 'amount', 2000000), jsonb_build_object('order_id', (pg_temp.o('w1')).id, 'amount', -400000)), '2026-09-30', 'transfer', 'FT-AGAIN', 'again')) ->> 'result', 'stale', 'a payout already corrected cannot be corrected again');
select is(pg_temp.j(format('select public.void_payout(%L, 1, %L, false)', (select id from public.distributor_payouts where corrects is not null), 'x')) ->> 'error', 'ERR invalid_fields {"money_not_sent": "required"}', 'a void needs the money-not-sent tick');

select is(pg_temp.new_order('w3', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f1', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 0, 0) ->> 'result', 'done', 'a third order');
select is(pg_temp.pay('w3', 2400000, 'FT3001') ->> 'share_became_due', 'true', 'paid before delivery; due');
select is(pg_temp.j(format('select public.admin_sm_forfeit_preview(%L)', (pg_temp.dist('approved')).id)), '{"count": 2, "total_kobo": 1200000}'::jsonb, 'closing would forfeit 2 shares');
select is(pg_temp.j(format('select public.close_distributor(%L, %s, %L, null, false, null, 1)', (pg_temp.dist('approved')).id, (pg_temp.dist('approved')).version, 'Closed')) ->> 'result', 'forfeit_changed', 'a changed preview is refused');
select is(pg_temp.j(format('select public.close_distributor(%L, %s, %L, null, false, null, 1200000)', (pg_temp.dist('approved')).id, (pg_temp.dist('approved')).version, 'Closed')) ->> 'result', 'done', 'the distributor is closed');
select is(pg_temp.as_person('approved', 'select (select count(*) from public.my_sm_shares) || '' '' || (select count(*) from public.my_payouts) || '' '' || (select count(*) from public.my_payout_lines) || '' '' || (select count(*) from public.my_sm_branches)'), '0 0 0 0', 'a closed distributor sees nothing');
select is((select string_agg(private.sm_share_status(o), ',' order by o.invoice_number) from public.sm_orders o where o.distributor_id = (pg_temp.dist('approved')).id), 'paid_out,forfeited,paid_out,forfeited', 'paid shares stay paid; unpaid ones are forfeited');
select is(pg_temp.new_order('w4', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f1', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 0, 0) ->> 'result', 'done', 'an order while closed');
select is((pg_temp.o('w4')).distributor_id, null, 'earns no share');
select is(pg_temp.payout('p4', 'approved', jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o('w3')).id, 'amount', 400000))) ->> 'result', 'done', 'a payout to a closed distributor is still recorded');
select is((select row(private.sm_share_status(o), private.sm_owed(o))::text from public.sm_orders o where o.id = (pg_temp.o('w3')).id), '(paid_out,0)', 'and that share is then paid out');

select is(pg_temp.j(format('select public.reopen_distributor(%L, %s, null, null)', (pg_temp.dist('approved')).id, (pg_temp.dist('approved')).version)) ->> 'result', 'done', 'reopened');
select is(pg_temp.j(format('select public.restore_forfeited_shares(%L, %s, %L, %L, %L)', (pg_temp.dist('approved')).id, (select id from public.sm_events where type = 'shares_forfeited'),
  jsonb_build_object((pg_temp.o('w4')).id::text, 0), 'closed by mistake', '{}')) ->> 'result', 'orders_changed', 'B05: a restore whose confirmation did not show an eligible order is refused');
select is((select forfeited_closed_at is not null from public.sm_orders where id = (pg_temp.o('w3')).id), true, 'B05: and nothing is restored');
select is(pg_temp.j(format('select public.restore_forfeited_shares(%L, %s, %L, %L, %L)', (pg_temp.dist('approved')).id, (select id from public.sm_events where type = 'shares_forfeited'),
  '{}', 'closed by mistake', pg_temp.restore_candidates((select id from public.sm_events where type = 'shares_forfeited')))) ->> 'error', 'ERR invalid_fields {"parts.' || (pg_temp.o('w4')).id || '": "required"}', 'B05: an order given back needs its part; there is no default part');
select is(pg_temp.j(format('select public.restore_forfeited_shares(%L, %s, %L, %L, %L)', (pg_temp.dist('approved')).id, (select id from public.sm_events where type = 'shares_forfeited'),
  jsonb_build_object((pg_temp.o('w4')).id::text, 0), 'closed by mistake', pg_temp.restore_candidates((select id from public.sm_events where type = 'shares_forfeited')))) - 'result', '{"given": 1, "restored": 4}'::jsonb, 'restoring gives back the close''s forfeits and the order entered meanwhile');
select is((select row(private.sm_share_status(o), o.distributor_id = (pg_temp.dist('approved')).id)::text from public.sm_orders o where o.id = (pg_temp.o('w4')).id), '(pending,t)', 'the order entered meanwhile earns again');
select is((select trusted_phone from public.distributors where id = (pg_temp.dist('approved')).id), '08031234567', 'a reopen does not change the trusted number');

select is(pg_temp.j(format('select public.set_branch_distributor(%L, %L, %L, 1)', '00000000-0000-4000-8000-0000000000f1', (pg_temp.dist('approved')).id, 'same')) ->> 'unchanged', 'true', 'saving the same distributor changes nothing');
select is(pg_temp.j(format('select public.set_branch_distributor(%L, null, %L, 1, 1)', '00000000-0000-4000-8000-0000000000f1', 'shop sold')) ->> 'result', 'forfeit_changed', 'an unlink is refused if the forfeit figure shown is out of date');
select is(pg_temp.j(format('select public.set_branch_distributor(%L, null, %L, 1)', '00000000-0000-4000-8000-0000000000f1', 'shop sold')) ->> 'forfeited', '2', 'unlinking forfeits the unpaid shares');
select is((select string_agg(private.sm_share_status(o), ',' order by o.invoice_number) from public.sm_orders o where o.distributor_id = (pg_temp.dist('approved')).id), 'paid_out,forfeited,paid_out,paid_out,forfeited', 'unpaid ones only');
select is((select distributor_id from public.outlets where id = '00000000-0000-4000-8000-0000000000f1'), null, 'the Phase 2 outlet link is untouched');
select is(pg_temp.j(format('select public.remove_sm_branch(%L, 2, %L)', '00000000-0000-4000-8000-0000000000f1', 'x')) ->> 'result', 'refused', 'a branch with unpaid shares cannot be removed');
select is(pg_temp.j(format('select public.restore_unlinked_shares(%L, %s, %L)', '00000000-0000-4000-8000-0000000000f1', (select id from public.sm_events where type = 'branch_link_changed' order by id desc limit 1), 'mistake')) ->> 'restored', '5', 'a mistaken unlink is restored');

select is(pg_temp.new_order('k2', 'Kitchen World', '00000000-0000-4000-8000-0000000000f3', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 0, 0) ->> 'result', 'done', 'an order for write-off');
select is(pg_temp.j(format('select public.write_off_sm_order(%L, %s, %L)', (pg_temp.o('k2')).id, pg_temp.v('k2'), 'x')) ->> 'error', 'ERR wrong_status {"status": "invoiced"}', 'only delivered orders are written off');
select is(pg_temp.deliver('k2', '{"1": 1}') ->> 'result', 'done', 'delivered');
select is(pg_temp.j(format('select public.write_off_sm_order(%L, %s, %L)', (pg_temp.o('k2')).id, pg_temp.v('k2'), 'shop closed')) ->> 'result', 'done', 'the debt is written off');
select is((select row(payment_status, complete, balance_kobo)::text from pg_temp.row('k2')), '(written_off,t,0)', 'complete with nothing owed');
select is(pg_temp.pay('k2', 100, 'FTW') ->> 'error', 'ERR written_off', 'no money changes while written off');
select is(pg_temp.j(format('select public.undo_sm_write_off(%L, %s, %L)', (pg_temp.o('k2')).id, pg_temp.v('k2'), 'they paid')) ->> 'result', 'done', 'undone');
select is(pg_temp.pay('k2', 2400000, 'FTW') ->> 'payment_status', 'paid', 'then paid');

select is(pg_temp.new_order('k3', 'Kitchen World', '00000000-0000-4000-8000-0000000000f3', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 0, 0) ->> 'result', 'done', 'a prepaid order');
select is(pg_temp.pay('k3', 2400000, 'FTK3') ->> 'result', 'done', 'paid in advance');
select is(pg_temp.j(format('select public.cancel_sm_order(%L, %s, %L, %L, null, false)', (pg_temp.o('k3')).id, pg_temp.v('k3'), 'not needed', '2026-10-01')) ->> 'error', 'ERR invalid_fields {"money_sent_back": "required"}', 'the refund tick is needed');
select is(pg_temp.j(format('select public.cancel_sm_order(%L, %s, %L, %L, %L, true)', (pg_temp.o('k3')).id, pg_temp.v('k3'), 'not needed', '2026-10-01', 'sent back')) ->> 'result', 'done', 'cancelled with its refund');
select is((select row(status, invoice_total_kobo, received_kobo, balance_kobo, payment_status)::text from pg_temp.row('k3')), '(cancelled,0,0,0,cancelled)', 'a ₦0 version and nothing held');
select is((select cancelled from public.sm_invoices where order_id = (pg_temp.o('k3')).id and superseded_at is null), true, 'the current version is the cancelled one');
select is(pg_temp.pay('k3', 100, 'FTK3B') ->> 'error', 'ERR wrong_status {"status": "cancelled"}', 'no payment on a cancelled order');

select is(pg_temp.j(format('select public.close_sm_account(%L, %s, %L)', pg_temp.acc('Kitchen World'), (select version from public.sm_accounts where name = 'Kitchen World'), 'x')) ->> 'result', 'refused', 'an account with open orders is not closed');
select is((select (r ->> 'balance_kobo')::bigint from jsonb_array_elements(pg_temp.j(format('select public.admin_sm_statement(%L)', pg_temp.acc('Wide Choice Supermarket'))) -> 'rows') with ordinality x(r, n) order by n desc limit 1),
  (select sum(private.sm_balance(o))::bigint from public.sm_orders o where o.account_id = pg_temp.acc('Wide Choice Supermarket')), 'the statement closes on the sum of balances');

select is(pg_temp.as_person('other', 'select public.set_payout_account(''GTBank'', ''Other Foods'', ''0123456789'', null) ->> ''result'''), 'done', 'a fresh sign-in saves the payout account');
select pg_temp.at('2026-10-01T13:10:01Z');
select is(pg_temp.as_person('other', 'select public.set_payout_account(''GTBank'', ''Other Foods'', ''0123456780'', 1) ->> ''result'''), 'ERR not_allowed sign_in_again', 'after 10 minutes, sign in again');
select pg_temp.at('2026-10-01T13:09:59Z');
select is(pg_temp.as_person('other', 'select public.set_payout_account(''GTBank'', ''Other Foods'', ''012345678'', 1) ->> ''result'''), 'ERR invalid_fields {"number": "invalid"}', 'nine digits refused');
select is(pg_temp.as_person('other', 'select public.set_payout_account(''GTBank'', ''Other Foods'', ''0123456780'', 1) ->> ''result'''), 'done', 'within 10 minutes it saves');
select is((select count(*)::int from public.payout_account_history where distributor_id = (pg_temp.dist('other')).id), 2, 'every save is kept');
select is((select count(*)::int from public.notification_jobs where template = 'payout_account_changed' and replaced_by is null), 1, 'only the latest change email is kept');
select is((select payload ->> 'text' like '%0123456780%' from public.notification_jobs where template = 'payout_account_changed' and replaced_by is null), false, 'and it has no account details');
select is(pg_temp.j(format('select public.trust_distributor_phone(%L, %L, ''in_person'', %L, %s)', (pg_temp.dist('other')).id, '0812 555 0000', 'new phone', (pg_temp.dist('other')).version)) ->> 'result', 'done', 'staff trust a new number');
select is((select row(trusted_phone, payload_ok)::text from public.distributors d cross join lateral (select bool_and(j.payload ->> 'text' like '%ending 00 %' and j.payload ->> 'text' not like '%08125550000%') as payload_ok
  from public.notification_jobs j where j.template = 'phone_trusted') x where d.id = (pg_temp.dist('other')).id), '(08125550000,t)', 'and the email shows the last two digits only');

select is(pg_temp.j('select public.record_payout_check(''2026-09-24'', ''2026-10-01'', 3, null)') ->> 'result', 'done', 'the payout check is recorded');
select is((select n from public.admin_sm_queue_counts where queue = 'payout_check_overdue'), null, 'queue counts are staff only');


select is(pg_temp.new_order('z1', 'Kitchen World', '00000000-0000-4000-8000-0000000000f3', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 0, 0) ->> 'result', 'done', 'boundary order');
select is(pg_temp.pay('z1', 2399999, 'FTZ1A') ->> 'payment_status', 'part_paid', 'total less 1 kobo is part paid');
select is(pg_temp.pay('z1', 2, 'FTZ1B') ->> 'payment_status', 'overpaid', 'then 1 kobo over is overpaid');
select is((select private.sm_balance(o) from public.sm_orders o where o.id = (pg_temp.o('z1')).id), 1::bigint, 'with 1 kobo of credit');
select is(pg_temp.j(format('select public.record_sm_refund(%L, %s, 2, %L, null, true, %L)', (pg_temp.o('z1')).id, pg_temp.v('z1'), '2026-10-01', 'x')) ->> 'error', 'ERR invalid_fields {"amount": "above_credit"}', 'a refund above the credit is refused');
select is(pg_temp.j(format('select public.record_sm_refund(%L, %s, 1, %L, null, true, %L)', (pg_temp.o('z1')).id, pg_temp.v('z1'), '2026-10-01', 'x')) ->> 'result', 'done', 'a refund at the credit is accepted');
select is(pg_temp.j(format('select public.void_sm_refund(%L, %s, %L)', (select id from public.sm_refunds where order_id = (pg_temp.o('z1')).id), pg_temp.v('z1'), 'mistake')) ->> 'result', 'done', 'a refund is removed');
select is(pg_temp.new_order('z2', 'Kitchen World', '00000000-0000-4000-8000-0000000000f3', '[{"variant_id": "00000000-0000-4000-8000-000000000b02", "qty": 1}]', 0, 0) ->> 'result', 'done', 'a second order on the account');
select is(pg_temp.j(format('select public.move_sm_credit(%L, %s, %L, %s, 1, %L)', (pg_temp.o('z1')).id, pg_temp.v('z1'), (pg_temp.o('z2')).id, pg_temp.v('z2'), 'apply')) ->> 'result', 'done', 'the credit is applied');
select is(pg_temp.j(format('select public.void_sm_payment(%L, %s, %L)', (select id from public.sm_payments where ref_key = 'FTZ1A'), pg_temp.v('z1'), 'x')) ->> 'result', 'done', 'one payment can be removed while the rest still covers the moved credit');
select is(pg_temp.j(format('select public.void_sm_payment(%L, %s, %L)', (select id from public.sm_payments where ref_key = 'FTZ1B'), pg_temp.v('z1'), 'x')) ->> 'error', 'ERR credit_used', 'the last payment cannot be removed while its credit is applied elsewhere');
select is(pg_temp.j(format('select public.void_sm_credit_move(%L, %s, %s, %L)', (select id from public.sm_credit_moves where from_order_id = (pg_temp.o('z1')).id), pg_temp.v('z1'), pg_temp.v('z2'), 'undo')) ->> 'result', 'done', 'the move is undone');
select is(pg_temp.j(format('select public.void_sm_payment(%L, %s, %L)', (select id from public.sm_payments where ref_key = 'FTZ1B'), pg_temp.v('z1'), 'x')) ->> 'result', 'done', 'then the payment can be removed');
select is(pg_temp.j(format('select public.record_sm_payment(%L, %s, ''transfer'', %L, 10, ''FT-ST'', null, null, null, null, null, null, null, null, null, null, true, null)', (pg_temp.o('z1')).id, pg_temp.v('z1') - 1, '2026-10-01')) ->> 'result', 'stale', 'a stale payment is refused');
select is(pg_temp.j(format('select public.cancel_sm_order(%L, %s, %L, null, null, null)', (pg_temp.o('z2')).id, pg_temp.v('z2') - 1, 'x')) ->> 'result', 'stale', 'a stale cancel is refused');
select is(pg_temp.j(format('select public.write_off_sm_order(%L, %s, %L)', (pg_temp.o('k2')).id, pg_temp.v('k2') - 1, 'x')) ->> 'result', 'stale', 'a stale write-off is refused');
select is(pg_temp.deliver('z1', '{"1": 0}', 'nothing arrived') ->> 'result', 'done', 'delivered quantity 0 is accepted');
select is(pg_temp.j(format('select public.record_sm_return(%L, %s, 1, 1, %L, %L)', (pg_temp.o('z1')).id, pg_temp.v('z1'), 'x', 'x')) ->> 'error', 'ERR invalid_fields {"qty": "invalid"}', 'a return above delivered is refused');

select is(pg_temp.new_order('z3', 'Kitchen World', '00000000-0000-4000-8000-0000000000f3', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 0, 0) ->> 'result', 'done', 'an order for a cancel after moving credit out');
select is(pg_temp.pay('z3', 2500000, 'FTZ3') ->> 'payment_status', 'overpaid', 'overpaid by 100000');
select is(pg_temp.new_order('z4', 'Kitchen World', '00000000-0000-4000-8000-0000000000f3', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 0, 0) ->> 'result', 'done', 'a target order');
select is(pg_temp.j(format('select public.move_sm_credit(%L, %s, %L, %s, 100000, %L)', (pg_temp.o('z3')).id, pg_temp.v('z3'), (pg_temp.o('z4')).id, pg_temp.v('z4'), 'apply')) ->> 'result', 'done', 'credit moved out');
select is(pg_temp.j(format('select public.cancel_sm_order(%L, %s, %L, %L, null, true)', (pg_temp.o('z3')).id, pg_temp.v('z3'), 'x', '2026-10-01')) ->> 'error', 'ERR credit_used', 'an order whose credit was moved out is not cancelled until the move is undone');
select is(pg_temp.j(format('select public.void_sm_credit_move(%L, %s, %s, %L)', (select id from public.sm_credit_moves where from_order_id = (pg_temp.o('z3')).id), pg_temp.v('z3'), pg_temp.v('z4'), 'undo')) ->> 'result', 'done', 'the move is undone');
select is(pg_temp.j(format('select public.cancel_sm_order(%L, %s, %L, %L, null, true)', (pg_temp.o('z3')).id, pg_temp.v('z3'), 'x', '2026-10-01')) ->> 'result', 'done', 'then the order is cancelled with all it holds refunded');
select is((select private.sm_received(o.id) from public.sm_orders o where o.id = (pg_temp.o('z3')).id), 0::bigint, 'nothing is left on it');

select is(pg_temp.payout('p9', 'approved', jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o('w4')).id, 'amount', 0))) ->> 'error', 'ERR invalid_fields {"lines.0.amount": "invalid"}', 'a payout line of zero is refused');
select is(pg_temp.payout('p1', 'approved', jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o('w1')).id, 'amount', 1))) ->> 'result', 'key_reused', 'a payout key reused with another request is refused');

insert into auth.sessions (id, user_id, aal, created_at) select session, id, 'aal2', now() from pg_temp.people where who = 'approved' on conflict (id) do nothing;
select is(pg_temp.as_person('approved', format('select total from public.sm_money(%L)', (pg_temp.o('w1')).id)), null, 'a distributor gets no supermarket money figures');
select is(pg_temp.as_person('approved', format('select share from public.my_sm_share(%L)', (pg_temp.o('w1')).id)), '2500000', 'only their own share figures');
select is(pg_temp.as_person('other', format('select share from public.my_sm_share(%L)', (pg_temp.o('w1')).id)), null, 'and none of another distributor''s');

create temp table fns as select p.oid::regprocedure::text as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname in ('save_sm_account', 'close_sm_account', 'add_sm_branch', 'remove_sm_branch', 'set_branch_distributor', 'set_sm_price', 'create_sm_order', 'change_sm_order',
    'issue_sm_invoice_copy', 'set_sm_delivery_charge', 'set_sm_delivery_date', 'mark_sm_delivered', 'undo_sm_delivery', 'record_sm_return', 'void_sm_return', 'cancel_sm_order', 'write_off_sm_order',
    'undo_sm_write_off', 'record_sm_payment', 'void_sm_payment', 'correct_sm_payment', 'record_sm_refund', 'void_sm_refund', 'move_sm_credit', 'void_sm_credit_move', 'restore_forfeited_shares',
    'restore_unlinked_shares', 'trust_distributor_phone', 'record_payout', 'correct_payout', 'void_payout', 'record_payout_check', 'admin_sm_statement', 'admin_sm_forfeit_preview');
create function pg_temp.call_all(who text, aal text) returns text language plpgsql as $$
declare
  f record;
  r text;
  bad text := '';
begin
  for f in select * from fns loop
    r := pg_temp.run_as('authenticated', (select json_build_object('role', 'authenticated', 'sub', id, 'session_id', session, 'aal', aal) from pg_temp.people where people.who = call_all.who),
      format('select %s(%s)::text', f.proname, (select string_agg('null', ',') from generate_series(1, (select pronargs from pg_proc where oid = f.sig::regprocedure)))));
    if r not like 'ERR not_allowed%' then bad := bad || f.proname || '=' || coalesce(left(r, 40), 'null') || ' '; end if;
  end loop;
  return bad;
end $$;
select is(pg_temp.call_all('approved', 'aal2'), '', 'a distributor can call none of the staff money functions');
select is(pg_temp.call_all('pending', 'aal2'), '', 'nor can a pending distributor');
select is(pg_temp.call_all('staff', 'aal1'), '', 'nor staff without the second factor');
select is(pg_temp.call_all('ended', 'aal2'), '', 'nor staff whose session ended');

create function pg_temp.payout_for(key text, who text, lines jsonb) returns jsonb language sql as $$
  select pg_temp.j(format('select public.record_payout(%L, %L, %L, %L, true, null, %L, %L, %L, %L)', md5(key)::uuid, (pg_temp.dist(who)).id, lines, '08125550000',
    '{"bank_name": "GTBank", "account_name": "Other", "account_number": "0123456780"}', '2026-10-01', 'transfer', 'REF-' || key))
$$;
select is(pg_temp.new_order('d1', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f2', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 2}]', 0, 0) ->> 'result', 'done', 'an order for the other distributor');
select is(pg_temp.j(format('select public.set_sm_delivery_charge(%L, %s, 600000, 700000, %L, null)', (pg_temp.o('d1')).id, pg_temp.v('d1'), 'x')) ->> 'error', 'ERR invalid_fields {"distributor_part": "above_charge"}', 'a changed part above the charge is refused');
select is(pg_temp.j(format('select public.set_sm_delivery_charge(%L, %s, 1000000, 900000, %L, null)', (pg_temp.o('d1')).id, pg_temp.v('d1'), 'x')) ->> 'error', 'ERR invalid_fields {"distributor_part": "above_margin"}', 'or above the margin');
select is(pg_temp.j(format('select public.set_sm_delivery_charge(%L, %s, 600000, 300000, null, null)', (pg_temp.o('d1')).id, pg_temp.v('d1'))) ->> 'error', 'ERR invalid_fields {"reason": "invalid"}', 'a change needs a reason');
select is(pg_temp.j(format('select public.set_sm_delivery_charge(%L, %s, 600000, 300000, %L, null)', (pg_temp.o('d1')).id, pg_temp.v('d1') - 1, 'x')) ->> 'result', 'stale', 'a stale change is refused');
select is(pg_temp.j(format('select public.set_sm_delivery_charge(%L, %s, 600000, 300000, %L, null)', (pg_temp.o('d1')).id, pg_temp.v('d1'), 'agreed')) ->> 'result', 'done', 'the charge and part are changed');
select is((select private.sm_share(o) from public.sm_orders o where o.id = (pg_temp.o('d1')).id), 500000::bigint, 'and the share follows');
select is(pg_temp.deliver('d1', '{"1": 2}') ->> 'result', 'done', 'delivered');
select is(pg_temp.pay('d1', 4800000, 'FTD1') ->> 'share_status', 'due', 'paid; the share is due');
select is(pg_temp.payout_for('p20', 'other', jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o('d1')).id, 'amount', 500000))) ->> 'result', 'done', 'paid out');
select is(pg_temp.j(format('select public.set_sm_delivery_charge(%L, %s, 600000, 0, %L, null)', (pg_temp.o('d1')).id, pg_temp.v('d1'), 'x')) ->> 'error', 'ERR paid_out', 'the charge is not changed after a payout');
select is(pg_temp.j(format('select public.record_sm_return(%L, %s, 1, 1, %L, %L)', (pg_temp.o('d1')).id, pg_temp.v('d1'), 'damaged', 'Return of 1 carton')) ->> 'result', 'done', 'a return lowers the share after the payout');
select is(pg_temp.j(format('select public.correct_payout(%L, 1, %L, %L, %L, %L, %L)', (select id from public.distributor_payouts where idempotency_key = md5('p20')::uuid),
  jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o('d1')).id, 'amount', 500000)), '2026-10-01', 'transfer', 'REF-RIGHT', 'reference typed wrong')) ->> 'result', 'done', 'the amount actually sent can still be restated in a correction');
select is(pg_temp.j(format('select public.undo_sm_delivery(%L, %s, %L)', (pg_temp.o('d1')).id, pg_temp.v('d1'), 'x')) ->> 'error', 'ERR has_returns', 'a delivery with a return is not undone');
select is(pg_temp.j(format('select public.void_sm_return(%L, %s, %L)', (select id from public.sm_returns where order_id = (pg_temp.o('d1')).id), pg_temp.v('d1'), 'counted wrong')) ->> 'result', 'done', 'the return is voided');
select is((select private.sm_share_status(o) from public.sm_orders o where o.id = (pg_temp.o('d1')).id), 'paid_out', 'and the share is paid out again');

select is(pg_temp.new_order('d2', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f2', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 0, 0) ->> 'result', 'done', 'a prepaid order');
select is(pg_temp.pay('d2', 2400000, 'FTD2') ->> 'share_status', 'due', 'paid before delivery');
select is(pg_temp.payout_for('p21', 'other', jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o('d2')).id, 'amount', 400000))) ->> 'result', 'done', 'and paid out');
select is(pg_temp.j(format('select public.cancel_sm_order(%L, %s, %L, %L, null, true)', (pg_temp.o('d2')).id, pg_temp.v('d2'), 'x', '2026-10-01')) ->> 'error', 'ERR paid_out', 'an order whose share was paid out cannot be cancelled');
select is(pg_temp.j(format('select public.void_payout(%L, 1, %L, true)', (select id from public.distributor_payouts where idempotency_key = md5('p21')::uuid), 'never sent')) ->> 'result', 'done', 'a payout whose money never went out is voided');
select is((select private.sm_share_status(o) from public.sm_orders o where o.id = (pg_temp.o('d2')).id), 'due', 'its share is due again');
select is((select count(*)::int from public.notification_jobs where template = 'payout_voided'), 1, 'and the distributor is told');
select is(pg_temp.payout_for('p22', 'other', jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o('d2')).id, 'amount', 400000))) ->> 'result', 'done', 'it can be recorded again');

select is(pg_temp.new_order('d3', 'Kitchen World', '00000000-0000-4000-8000-0000000000f3', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 0, 0) ->> 'result', 'done', 'an order to undo');
select is(pg_temp.deliver('d3', '{"1": 1}') ->> 'result', 'done', 'delivered straight from invoiced');
select is((pg_temp.o('d3')).delivery_date, '2026-10-01'::date, 'which also sets the delivery date');
select is(pg_temp.j(format('select public.undo_sm_delivery(%L, %s, %L)', (pg_temp.o('d3')).id, pg_temp.v('d3'), 'wrong order')) ->> 'result', 'done', 'a delivery recorded by mistake is undone');
select is((pg_temp.o('d3')).status, 'scheduled', 'back to delivery date set');
select is(pg_temp.pay('d3', 1000, 'FTD3') ->> 'result', 'done', 'a payment');
select is(pg_temp.j(format('select public.correct_sm_payment(%L, %s, ''transfer'', %L, 2000, ''FTD3'', null, null, null, null, null, null, null, null, null, null, true, %L)',
  (select id from public.sm_payments where ref_key = 'FTD3'), pg_temp.v('d3'), '2026-10-01', 'typed wrong')) ->> 'result', 'done', 'is corrected');
select is((select string_agg(amount_kobo::text || coalesce('/' || corrects::text, '') , ',' order by at, corrects nulls first) from public.sm_payments where order_id = (pg_temp.o('d3')).id and voided_at is null) like '2000/%', true, 'the correction replaces it');
select is((select count(*)::int from public.sm_payments where order_id = (pg_temp.o('d3')).id), 2, 'and the original is kept');

select is(pg_temp.new_order('d4', 'Kitchen World', '00000000-0000-4000-8000-0000000000f3', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 0, 0) ->> 'result', 'done', 'an order paid then copied');
select is(pg_temp.pay('d4', 2400000, 'FTD4') ->> 'payment_status', 'paid', 'paid in full');
select is(pg_temp.j(format('select public.issue_sm_invoice_copy(%L, %s, %L)', (pg_temp.o('d4')).id, pg_temp.v('d4'), 'show received')) ->> 'result', 'done', 'an updated copy is issued');
select is((select row(version_no, bank_snapshot is null)::text from public.sm_invoices where order_id = (pg_temp.o('d4')).id and superseded_at is null), '(2,t)', 'version 2 with no bank account');
select ok(public.finish_sm_invoice_pdf((select id from public.sm_invoices where order_id = (pg_temp.o('d4')).id and superseded_at is null), repeat('a', 64)), 'its PDF is ready');
select is(pg_temp.as_staff(format('select public.can_read_sm_invoice(%L)', (select id from public.sm_invoices where order_id = (pg_temp.o('d4')).id and superseded_at is null))), 'true', 'and can be downloaded');
select is(pg_temp.j(format('select public.void_sm_payment(%L, %s, %L)', (select id from public.sm_payments where ref_key = 'FTD4'), pg_temp.v('d4'), 'bounced')) ->> 'result', 'done', 'the payment is removed');
select is(pg_temp.as_staff(format('select public.can_read_sm_invoice(%L)', (select id from public.sm_invoices where order_id = (pg_temp.o('d4')).id and superseded_at is null))), 'false', 'the "Paid" copy can no longer be downloaded');
select is(pg_temp.as_staff(format('select needs_new_version from public.admin_sm_orders where id = %L', (pg_temp.o('d4')).id)), 'true', 'and the order needs a new version');
select is(pg_temp.j(format('select public.issue_sm_invoice_copy(%L, %s, %L)', (pg_temp.o('d4')).id, pg_temp.v('d4'), 'owed again')) ->> 'result', 'done', 'a new copy is issued');
select is((select bank_snapshot ->> 'account_number' from public.sm_invoices where order_id = (pg_temp.o('d4')).id and superseded_at is null), '0123456789', 'with the bank account');
select pg_temp.lock('9999999999');
select is((pg_temp.set_account('9999999999'))::jsonb ->> 'result', 'done', 'Charis changes its bank account');
select is(pg_temp.as_staff(format('select needs_new_version from public.admin_sm_orders where id = %L', (pg_temp.o('d4')).id)), 'true', 'an owed invoice with the old account is listed for a new copy');
select is(pg_temp.as_staff(format('select count(*) from public.admin_sm_stale_copies where order_id = %L and cause = ''bank''', (pg_temp.o('k2')).id)), '0', 'a paid one is not listed for the bank account');
select pg_temp.lock();
select pg_temp.set_account();
select is(pg_temp.j(format('select public.issue_sm_invoice_copy(%L, %s, %L)', (pg_temp.o('k2')).id, pg_temp.v('k2'), 'x')) ->> 'result', 'done', 'copies are issued normally again');

select is(pg_temp.new_order('d5', 'Kitchen World', '00000000-0000-4000-8000-0000000000f3', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 0, 0) ->> 'result', 'done', 'an order for the day count');
select is(pg_temp.deliver('d5', '{"1": 1}') ->> 'result', 'done', 'delivered today');
select is(pg_temp.as_staff(format('select days_since_delivery from public.admin_sm_orders where id = %L', (pg_temp.o('d5')).id)), '0', 'the delivery day counts as 0');
select pg_temp.at('2026-10-04T13:00:00Z');
select is(pg_temp.as_staff(format('select days_since_delivery from public.admin_sm_orders where id = %L', (pg_temp.o('d5')).id)), '3', 'three days later it is 3');
select is(pg_temp.as_staff(format('select count(*) from public.admin_sm_owed where account_id = %L and owed_kobo > 0', pg_temp.acc('Kitchen World'))), '1', 'the account is on Who owes us');
select pg_temp.at('2026-10-01T13:00:00Z');
select is(pg_temp.new_order('d6', 'Kitchen World', '00000000-0000-4000-8000-0000000000f3', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 0, 0) ->> 'result', 'done', 'an order for this week');
create temp table week_before as select (pg_temp.as_staff('select to_deliver_this_week from public.admin_sm_totals'))::int as n;
select is(pg_temp.j(format('select public.set_sm_delivery_date(%L, %s, %L, null)', (pg_temp.o('d6')).id, pg_temp.v('d6'), '2026-10-08')) ->> 'result', 'done', 'a date of today + 7');
select is((pg_temp.as_staff('select to_deliver_this_week from public.admin_sm_totals'))::int, (select n from week_before), 'is not this week');
select is(pg_temp.j(format('select public.set_sm_delivery_date(%L, %s, %L, %L)', (pg_temp.o('d6')).id, pg_temp.v('d6'), '2026-10-07', 'earlier')) ->> 'result', 'done', 'a date of today + 6');
select is((pg_temp.as_staff('select to_deliver_this_week from public.admin_sm_totals'))::int, (select n from week_before) + 1, 'is this week');

select pg_temp.at('2026-10-01T23:30:00Z');
select is(pg_temp.new_order('d7', 'Kitchen World', '00000000-0000-4000-8000-0000000000f3', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 0, 0) ->> 'result', 'done', 'at 00:30 Lagos time');
select is(pg_temp.j(format('select public.set_sm_delivery_date(%L, %s, %L, null)', (pg_temp.o('d7')).id, pg_temp.v('d7'), '2026-10-01')) ->> 'error', 'ERR invalid_fields {"date": "invalid"}', 'the UTC date is already yesterday in Lagos');
select is(pg_temp.j(format('select public.set_sm_delivery_date(%L, %s, %L, null)', (pg_temp.o('d7')).id, pg_temp.v('d7'), '2026-10-02')) ->> 'result', 'done', 'the Lagos date is today');
select is(pg_temp.j(format('select public.mark_sm_delivered(%L, %s, %L, %L, %L, null, null)', (pg_temp.o('d7')).id, pg_temp.v('d7'), '2026-10-03', 'x', '{"1": 1}')) ->> 'error', 'ERR invalid_fields {"delivered_on": "invalid"}', 'delivered tomorrow in Lagos is refused');
select is(pg_temp.j(format('select public.mark_sm_delivered(%L, %s, %L, %L, %L, null, null)', (pg_temp.o('d7')).id, pg_temp.v('d7'), '2026-10-02', 'x', '{"1": 1}')) ->> 'result', 'done', 'delivered today in Lagos is accepted');
select pg_temp.at('2026-10-01T13:00:00Z');

select ok(public.finish_sm_invoice_pdf((select id from public.sm_invoices where order_id = (pg_temp.o('d4')).id and superseded_at is null), repeat('b', 64)), 'the copy with the bank account is ready');
select is(pg_temp.as_staff(format('select public.can_read_sm_invoice(%L)', (select id from public.sm_invoices where order_id = (pg_temp.o('d4')).id and superseded_at is null))), 'true', 'an owed invoice with the account in force can be downloaded');
select is(pg_temp.as_staff(format('select public.can_read_sm_invoice(%L)', (select id from public.sm_invoices where order_id = (pg_temp.o('d4')).id and version_no = 2))), 'false', 'a replaced version cannot be downloaded');
select pg_temp.lock('9999999999');
select pg_temp.set_account('9999999999');
select is(pg_temp.as_staff(format('select public.can_read_sm_invoice(%L)', (select id from public.sm_invoices where order_id = (pg_temp.o('d4')).id and superseded_at is null))), 'false', 'after Charis changes account, the old-account invoice cannot be downloaded');
select pg_temp.lock();
select pg_temp.set_account();
select is(pg_temp.as_staff(format('select public.can_read_sm_invoice(%L)', (select id from public.sm_invoices where order_id = (pg_temp.o('d4')).id and superseded_at is null))), 'true', 'and can again once the account is back');

select is(pg_temp.new_order('o1', 'Kitchen World', '00000000-0000-4000-8000-0000000000f3', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 0, 0) ->> 'result', 'done', 'an older delivery');
select is(pg_temp.deliver('o1', '{"1": 1}') ->> 'result', 'done', 'delivered on 1 Oct');
select pg_temp.at('2026-10-03T13:00:00Z');
select is(pg_temp.new_order('o2', 'Kitchen World', '00000000-0000-4000-8000-0000000000f3', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 0, 0) ->> 'result', 'done', 'a newer delivery');
select is(pg_temp.j(format('select public.mark_sm_delivered(%L, %s, %L, %L, %L, null, null)', (pg_temp.o('o2')).id, pg_temp.v('o2'), '2026-10-03', 'x', '{"1": 1}')) ->> 'result', 'done', 'delivered on 3 Oct');
select pg_temp.at('2026-10-04T13:00:00Z');
select is(pg_temp.as_staff(format('select row(oldest_delivered_on, days_since, owed_kobo)::text from public.admin_sm_owed where account_id = %L', pg_temp.acc('Kitchen World'))),
  format('(2026-10-01,3,%s)', (select sum(-private.sm_balance(o)) from public.sm_orders o where o.account_id = pg_temp.acc('Kitchen World') and o.status = 'delivered' and o.written_off_at is null and private.sm_balance(o) < 0)),
  'Who owes us shows the oldest unpaid delivery, its days and the total owed');
select is(pg_temp.as_staff(format('select count(*) from public.admin_sm_owed where account_id = %L and state = ''Rivers''', pg_temp.acc('Kitchen World'))), '1', 'the state filter finds it');
select is(pg_temp.as_staff(format('select count(*) from public.admin_sm_owed where account_id = %L and state = ''Lagos''', pg_temp.acc('Kitchen World'))), '0', 'and another state does not');
select is(pg_temp.as_staff(format('select count(*) from public.admin_sm_owed where account_id = %L and distributor_ids @> array[%L]::uuid[]', pg_temp.acc('Kitchen World'), (pg_temp.dist('other')).id)), '0', 'the distributor filter leaves out an account whose branches do not earn for them');
select is(pg_temp.as_staff('select owed_by_supermarkets_kobo from public.admin_sm_totals')::bigint,
  (select sum(-private.sm_balance(o)) from public.sm_orders o where o.status = 'delivered' and o.written_off_at is null and private.sm_balance(o) < 0)::bigint, 'the home total owed leaves out written-off and cancelled orders');
select is(pg_temp.as_staff('select owed_to_distributors_kobo from public.admin_sm_totals')::bigint,
  (select coalesce(sum(private.sm_owed(o)), 0) from public.sm_orders o where private.sm_share_status(o) = 'due')::bigint, 'the home total due to distributors is the sum of due shares');
select pg_temp.at('2026-10-01T13:00:00Z');

select is(pg_temp.new_order('c1', 'Kitchen World', '00000000-0000-4000-8000-0000000000f3', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 0, 0) ->> 'result', 'done', 'an order for the credit checks');
select is(pg_temp.pay('c1', 777700) ->> 'result', 'done', 'a transfer with no reference');
select is(pg_temp.new_order('c2', 'Kitchen World', '00000000-0000-4000-8000-0000000000f3', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 0, 0) ->> 'result', 'done', 'another order');
select is(pg_temp.pay('c2', 777700, 'FT-SAME-DAY') ->> 'result', 'similar', 'a referenced transfer of the same amount on the same day asks if it is a different one');
select is(pg_temp.j(format('select public.record_sm_payment(%L, %s, ''transfer'', %L, 600000, ''FT-WHOLE'', 1000000, null, null, null, null, null, null, null, null, null, true, null)', (pg_temp.o('c1')).id, pg_temp.v('c1'), '2026-10-01')) ->> 'result', 'done', 'part of a ₦10,000 transfer');
select is(pg_temp.j(format('select public.record_sm_payment(%L, %s, ''transfer'', %L, 500000, ''FT-WHOLE'', 1500000, null, null, null, null, null, %L, %L, null, null, true, null)', (pg_temp.o('c2')).id, pg_temp.v('c2'), '2026-10-01', array[(pg_temp.o('c1')).id], 'one transfer')) ->> 'result', 'over_credit', 'the parts cannot pass the whole, even if a bigger statement amount is typed');
create function pg_temp.payment_state(n text) returns jsonb language sql as $$
  select jsonb_build_array(o.version, o.status,
    (select count(*) from public.sm_payments where order_id = o.id),
    (select count(*) from public.sm_events where order_id = o.id))
  from public.sm_orders o where o.id = (pg_temp.o(n)).id
$$;
create temp table acknowledgement_baseline as select pg_temp.payment_state('c2') as state;
select is(pg_temp.j(format('select public.record_sm_payment(%L, %s, ''transfer'', %L, 400000, ''FT-WHOLE'', 1000000, null, null, null, null, null, array[null::uuid], %L, null, null, true, null)', (pg_temp.o('c2')).id, pg_temp.v('c2'), '2026-10-01', 'One transfer')) ->> 'result', 'reference_used', 'a null supermarket reference acknowledgement with a reason is refused');
select is(pg_temp.payment_state('c2'), (select state from acknowledgement_baseline), 'the refused supermarket reference changes no payment, event or order version');
select is(pg_temp.j(format('select public.record_sm_payment(%L, %s, ''transfer'', %L, 777700, ''FT-SAME-DAY'', null, null, null, null, null, null, null, null, array[null::uuid], %L, true, null)', (pg_temp.o('c2')).id, pg_temp.v('c2'), '2026-10-01', 'Two transfers that day')) ->> 'result', 'similar', 'a null supermarket similarity acknowledgement with a reason is refused');
select is(pg_temp.payment_state('c2'), (select state from acknowledgement_baseline), 'the refused supermarket lookalike changes no payment, event or order version');
select is(pg_temp.new_order('e1', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f2', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 0, 0) ->> 'result', 'done', 'an order not yet paid by the supermarket');
select is(pg_temp.payout('pe1', 'other', jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o('e1')).id, 'amount', (pg_temp.row('e1')).share_kobo))) ->> 'result', 'done', 'a payout already sent early is still recorded');
select is((select row(share_status, share_owed_kobo)::text from pg_temp.row('e1')), '(paid_out,0)', 'the share is paid out and the distributor owes nothing back');
select is(pg_temp.j(format('select public.change_sm_order(%L, %s, %L, %L)', (pg_temp.o('e1')).id, pg_temp.v('e1'), '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 2}]', 'more')) ->> 'error', 'ERR paid_out', 'an order whose share was paid out cannot change its lines');
select is(pg_temp.new_order('e2', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f2', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 0, 0) ->> 'result', 'done', 'another order');
select is(pg_temp.deliver('e2', '{"1": 1}') ->> 'result', 'done', 'delivered');
select is(pg_temp.pay('e2', (pg_temp.row('e2')).invoice_total_kobo, 'FT-E2') ->> 'share_became_due', 'true', 'paid in full; the share is due');
select is(pg_temp.payout('pe2', 'other', jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o('e2')).id, 'amount', (pg_temp.row('e2')).share_kobo))) ->> 'result', 'done', 'and paid out');
select is(pg_temp.j(format('select public.void_sm_payment(%L, %s, %L)', (select id from public.sm_payments where order_id = (pg_temp.o('e2')).id and voided_at is null), pg_temp.v('e2'), 'bounced')) ->> 'result', 'done', 'the supermarket payment is removed after the payout');
select is((select row(share_status, share_owed_kobo, payment_status)::text from pg_temp.row('e2')), '(paid_out,0,unpaid)', 'the distributor keeps the payout and owes nothing back');
select is(pg_temp.j(format('select public.write_off_sm_order(%L, %s, %L)', (pg_temp.o('e2')).id, pg_temp.v('e2'), 'shop closed')) ->> 'result', 'done', 'the debt is written off after the payout');
select is((select row(share_status, share_owed_kobo)::text from pg_temp.row('e2')), '(paid_out,0)', 'still nothing owed back by the distributor');
select is(pg_temp.new_order('e3', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f2', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 0, 0) ->> 'result', 'done', 'an order for the undo check');
select is(pg_temp.deliver('e3', '{"1": 1}') ->> 'result', 'done', 'delivered');
select is(pg_temp.pay('e3', (pg_temp.row('e3')).invoice_total_kobo, 'FT-E3') ->> 'share_became_due', 'true', 'paid in full');
select ok(pg_temp.payout('pe3x', 'other', jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o('e3')).id, 'amount', 300000), jsonb_build_object('order_id', (pg_temp.o('e3')).id, 'amount', 300000))) ->> 'error' like 'ERR invalid_fields%', 'one order twice in a payout is refused');
select is((select count(*)::int from public.distributor_payouts where idempotency_key = md5('pe3x')::uuid), 0, 'and nothing is recorded');
select is(pg_temp.payout('pe3', 'other', jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o('e3')).id, 'amount', (pg_temp.row('e3')).share_kobo))) ->> 'result', 'done', 'paid out');
select is(pg_temp.j(format('select public.undo_sm_delivery(%L, %s, %L)', (pg_temp.o('e3')).id, pg_temp.v('e3'), 'x')) ->> 'error', 'ERR paid_out', 'a delivery whose share was paid out cannot be undone');
select is(pg_temp.new_order('e5', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f2', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 0, 0) ->> 'result', 'done', 'two more orders');
select is(pg_temp.new_order('e6', 'Wide Choice Supermarket', '00000000-0000-4000-8000-0000000000f2', '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 0, 0) ->> 'result', 'done', 'and another');
select is(pg_temp.pay('e5', (pg_temp.row('e5')).invoice_total_kobo, 'FT-E5') ->> 'share_became_due', 'true', 'both paid');
select is(pg_temp.pay('e6', (pg_temp.row('e6')).invoice_total_kobo, 'FT-E6') ->> 'share_became_due', 'true', 'both due');
select is(pg_temp.payout('pe5', 'other', jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o('e5')).id, 'amount', (pg_temp.row('e5')).share_kobo), jsonb_build_object('order_id', (pg_temp.o('e6')).id, 'amount', (pg_temp.row('e6')).share_kobo))) ->> 'result', 'done', 'one payout for both');
select is(pg_temp.j(format('select public.correct_payout(%L, 1, %L, %L, %L, %L, %L)', (select id from public.distributor_payouts where idempotency_key = md5('pe5')::uuid),
  jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o('e5')).id, 'amount', (pg_temp.row('e5')).share_kobo)), '2026-10-01', 'transfer', null, 'only one was sent')) ->> 'result', 'done', 'a share included by mistake is taken off by a correction');
select is((pg_temp.row('e5')).share_status || ' ' || (pg_temp.row('e6')).share_status, 'paid_out due', 'the first stays paid out and the other is due again');
select is((select account_changed_after_call::text from public.distributor_payouts where idempotency_key = md5('pe5')::uuid), 'true', 'a payout to a typed account while one is saved is flagged as changed after the call');
select is(private.check_credits(gen_random_uuid(), array[row('FT2001', private.ref_key('FT2001'), false, '2026-10-01', 9600000, 100, null, null)::private.credit], null, null, null, null, null) ->> 'result', 'reference_used', 'a distributor payment cannot reuse a supermarket payment''s reference');
select is(private.check_credits(gen_random_uuid(), array[row('FT2001', private.ref_key('FT2001'), false, '2026-10-01', 9600000, 100, null, null)::private.credit], null, null, null, null, null) -> 'orders' -> 0 ->> 'kind', 'supermarket', 'and it names the supermarket order');
select is(private.check_credits(gen_random_uuid(), array[row('FTZ3', private.ref_key('FTZ3'), false, '2026-10-01', 2500000, 100, null, null)::private.credit], null, null, null, null, null) ->> 'result', 'reference_used', 'a cancelled supermarket order''s reference is still named');
select is(private.check_credits(gen_random_uuid(), array[row('FTZ3', private.ref_key('FTZ3'), false, '2026-10-01', 2500000, 2500000, null, null)::private.credit], null, array[(pg_temp.o('z3')).id], 'same transfer, order cancelled', null, null) ->> 'result', null, 'but once confirmed, its refunded amount does not count against the transfer');
select * from finish();
rollback;
