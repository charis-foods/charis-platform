begin;
\ir helpers/world.psql

select pg_temp.lock();
select pg_temp.set_account();
update public.variant_prices set price_kobo = 2000000 where variant_id = '00000000-0000-4000-8000-000000000b01';
update public.variant_mm_prices set price_kobo = 2000000 where variant_id = '00000000-0000-4000-8000-000000000b01';
update public.distributors set trusted_phone = '08031234567', approval_status = 'approved' where email in ('approved@pgtap.test', 'other@pgtap.test');

insert into public.outlet_towns (id, state, name, slug, created_at, updated_at) values ('00000000-0000-4000-8000-0000000000e1', 'Rivers', 'Testtown', 'testtown', now(), now());
insert into public.outlets (id, name, branch_label, town_id, address, phone_e164, status, created_at, updated_at) values
  ('00000000-0000-4000-8000-0000000000f1', 'Wide Choice', 'Ada-George', '00000000-0000-4000-8000-0000000000e1', '1 Ada-George Road', '+2348010000001', 'draft', now(), now());

create function pg_temp.j(q text) returns jsonb language plpgsql as $$
declare r text := pg_temp.as_staff(q);
begin
  if r like 'ERR%' then return jsonb_build_object('error', r); end if;
  return r::jsonb;
end $$;
create function pg_temp.o(n text) returns public.sm_orders language sql as $$ select o from public.sm_orders o where o.idempotency_key = md5(n)::uuid $$;
create function pg_temp.v(n text) returns int language sql as $$ select (pg_temp.o(n)).version $$;
create function pg_temp.cur(n text) returns public.sm_invoices language sql as $$ select i from public.sm_invoices i where i.order_id = (pg_temp.o(n)).id and i.superseded_at is null $$;
create function pg_temp.order_sql(n text, qty int, lpo text) returns text language sql as $$
  select left(pg_temp.sm_order_sql(md5(n)::uuid, (select id from public.sm_accounts where name = 'Wide Choice Supermarket'),
    '00000000-0000-4000-8000-0000000000f1', jsonb_build_array(jsonb_build_object('variant_id', '00000000-0000-4000-8000-000000000b01', 'qty', qty)), 0, 0), -1)
    || format(', %L)', lpo)
$$;
create function pg_temp.new_order(n text, qty int, lpo text default null) returns jsonb language sql as $$ select pg_temp.j(pg_temp.order_sql(n, qty, lpo)) $$;
create function pg_temp.pay(n text, amount bigint, ref text) returns jsonb language sql as $$
  select pg_temp.j(format('select public.record_sm_payment(%L, %s, %L, %L, %s, %L, null, null, null, null, null, null, null, null, null, null, true, null)',
    (pg_temp.o(n)).id, pg_temp.v(n), 'transfer', '2026-10-01', amount, ref))
$$;
create function pg_temp.set_lpo(n text, lpo text) returns jsonb language sql as $$
  select pg_temp.j(format('select public.set_sm_lpo_number(%L, %s, %L)', (pg_temp.o(n)).id, pg_temp.v(n), lpo))
$$;
create function pg_temp.copy(n text) returns jsonb language sql as $$
  select pg_temp.j(format('select public.issue_sm_invoice_copy(%L, %s, %L)', (pg_temp.o(n)).id, pg_temp.v(n), 'staff only words'))
$$;
create function pg_temp.ready(n text) returns boolean language sql as $$ select public.finish_sm_invoice_pdf((pg_temp.cur(n)).id, repeat('a', 64)) $$;
create function pg_temp.readable(n text) returns text language sql as $$ select pg_temp.as_staff(format('select public.can_read_sm_invoice(%L)', (pg_temp.cur(n)).id)) $$;
create function pg_temp.stale(n text) returns text language sql as $$ select pg_temp.as_staff(format('select cause from public.admin_sm_stale_copies where order_id = %L', (pg_temp.o(n)).id)) $$;
create function pg_temp.receipt(n text, who text default 'staff') returns text language sql as $$ select pg_temp.as_person(who, format('select public.can_read_sm_receipt(%L)', (pg_temp.o(n)).id)) $$;
create function pg_temp.listed(n text) returns text language sql as $$ select pg_temp.as_staff(format('select row(lpo_number, receipt_ok)::text from public.admin_sm_orders where id = %L', (pg_temp.o(n)).id)) $$;
create function pg_temp.settings(tin jsonb) returns jsonb language sql as $$
  select pg_temp.j(format('select public.update_settings(%L, %s)', jsonb_build_object('lead_time_days', 7, 'contact_phone', '08010000000', 'contact_email', 'help@pgtap.test',
    'seller_legal_name', 'Test Seller Ltd', 'seller_rc_number', 'RC-TEST', 'seller_address', '1 Seller Road', 'notification_recipients', jsonb_build_array('one@pgtap.test'))
    || coalesce(tin, '{}'), (select version from public.settings)))
$$;

select is(pg_temp.j(format('select public.save_sm_account(null, %L, null, false)', jsonb_build_object('name', 'Wide Choice Supermarket', 'billing_mode', 'head_office',
  'contact_name', 'Mr Obi', 'phone', '0801 000 0009', 'billing_address', '5 Trans Amadi', 'state', 'Rivers'))) ->> 'result', 'done', 'an account');
select is(pg_temp.j(format('select public.add_sm_branch(%L, %L, %L, 1, false)', (select id from public.sm_accounts), '00000000-0000-4000-8000-0000000000f1', (pg_temp.dist('approved')).id)) ->> 'result', 'done', 'a branch');
select is(pg_temp.j(format('select public.set_sm_price(%L, 2400000, null)', '00000000-0000-4000-8000-000000000b01')) ->> 'result', 'done', 'a supermarket price');

select has_column('public', 'sm_orders', 'lpo_number', 'orders have an LPO number');
select has_column('public', 'sm_invoices', 'lpo_number', 'each invoice version keeps the LPO number it was issued with');
select has_column('public', 'sm_invoices', 'charis_tin', 'and the Charis TIN it was issued with');
select has_column('public', 'settings', 'charis_tin', 'settings have a Charis TIN');

select is(pg_temp.settings('{"charis_tin": "  12345678-0001  "}') ->> 'result', 'done', 'staff save the Charis TIN');
select is((select charis_tin from public.settings), '12345678-0001', 'trimmed');
select is((select count(*)::int from public.settings_history where table_name = 'settings' and new_value ->> 'charis_tin' = '12345678-0001' and old_value ->> 'charis_tin' is null), 1, 'the change is in the settings history');
select is(pg_temp.settings(null) ->> 'result', 'done', 'a save from a screen that does not send the TIN');
select is((select charis_tin from public.settings), '12345678-0001', 'keeps the TIN');
select is(pg_temp.settings(jsonb_build_object('charis_tin', repeat('9', 41))) ->> 'error', 'ERR invalid_fields {"charis_tin": "invalid"}', 'a TIN over 40 characters is refused');
select is(pg_temp.settings('{"charis_tin": 12345}') ->> 'error', 'ERR invalid_fields {"charis_tin": "invalid"}', 'a TIN that is not text is refused');
select is(pg_temp.as_person('approved', format('select public.update_settings(%L, %s)', '{}', (select version from public.settings))) like 'ERR%', true, 'a distributor cannot change settings');

select is(pg_temp.new_order('d1', 2, '  LPO/PH/2026/0457 ') ->> 'result', 'done', 'an order with an LPO number');
select is((pg_temp.o('d1')).lpo_number, 'LPO/PH/2026/0457', 'saved trimmed on the order');
select is((select row(lpo_number, charis_tin)::text from pg_temp.cur('d1')), '(LPO/PH/2026/0457,12345678-0001)', 'and in the invoice snapshot with the TIN');
select is((select x ->> 'lpo_number' from public.sm_invoice_for_pdf((pg_temp.cur('d1')).id) x), 'LPO/PH/2026/0457', 'the PDF data carries the LPO number');
select is((select x ->> 'charis_tin' from public.sm_invoice_for_pdf((pg_temp.cur('d1')).id) x), '12345678-0001', 'and the TIN');
select is(pg_temp.listed('d1'), '(LPO/PH/2026/0457,f)', 'the order list shows it, with no receipt while unpaid');
select is(pg_temp.as_staff(format('select count(*) from public.admin_sm_orders where lpo_number ilike %L', '%0457%')), '1', 'staff can search by it');
select is(pg_temp.new_order('d1', 2, '  LPO/PH/2026/0457 ') ->> 'replayed', 'true', 'a repeat with the same key and LPO is the same order');
select is(pg_temp.new_order('d1', 2, 'OTHER') ->> 'result', 'key_reused', 'the same key with another LPO number is refused');
select is(pg_temp.new_order('d9', 1, repeat('x', 61)) ->> 'error', 'ERR invalid_fields {"lpo_number": "invalid"}', 'an LPO number over 60 characters is refused');
select is(pg_temp.new_order('d9', 1, '---') ->> 'error', 'ERR invalid_fields {"lpo_number": "invalid"}', 'one with no letter or number is refused');
select is(pg_temp.new_order('d2', 1) ->> 'result', 'done', 'an order with no LPO number, called the old way');
select is((select row(lpo_number, charis_tin)::text from pg_temp.cur('d2')), '(,12345678-0001)', 'has none on its invoice');

select ok(pg_temp.ready('d1'), 'd1 copy made');
select is(pg_temp.readable('d1'), 'true', 'an up-to-date copy can be downloaded');
select is(pg_temp.stale('d1'), null, 'and is not listed for a new copy');

select is(pg_temp.settings('{"charis_tin": "87654321-0002"}') ->> 'result', 'done', 'the TIN changes');
select is(pg_temp.stale('d1'), null, 'like the other seller details, a TIN change does not make issued copies out of date');
select is((pg_temp.cur('d1')).charis_tin, '12345678-0001', 'and the issued snapshot is unchanged');

select is(pg_temp.set_lpo('d1', 'LPO-NEW') ->> 'result', 'done', 'staff change the LPO number later');
select is((pg_temp.o('d1')).lpo_number, 'LPO-NEW', 'saved on the order');
select is((select data::text from public.sm_events where order_id = (pg_temp.o('d1')).id and type = 'lpo_number_set'), '{"was": "LPO/PH/2026/0457", "lpo_number": "LPO-NEW"}', 'with an audit event');
select is((pg_temp.cur('d1')).lpo_number, 'LPO/PH/2026/0457', 'the issued copy is not rewritten');
select is(pg_temp.stale('d1'), 'lpo', 'it is listed for a new version because the LPO number changed');
select is(pg_temp.readable('d1'), 'false', 'and the old copy cannot be downloaded');
select is(pg_temp.as_staff(format('select public.set_sm_lpo_number(%L, %s, %L)', (pg_temp.o('d1')).id, pg_temp.v('d1') - 1, 'X')) ::jsonb ->> 'result', 'stale', 'a stale screen is refused');
select is(pg_temp.as_person('approved', format('select public.set_sm_lpo_number(%L, %s, %L)', (pg_temp.o('d1')).id, pg_temp.v('d1'), 'X')) like 'ERR%', true, 'a distributor cannot set it');
select is(pg_temp.copy('d1') ->> 'result', 'done', 'a new version is issued');
select is((select row(version_no, lpo_number, charis_tin)::text from pg_temp.cur('d1')), '(2,LPO-NEW,87654321-0002)', 'with the new LPO number and the TIN saved now');
select is((select x -> 'previous' ->> 'lpo_number' from public.sm_invoice_for_pdf((pg_temp.cur('d1')).id) x), 'LPO/PH/2026/0457', 'the PDF data names the earlier LPO number for "What changed"');
select ok(pg_temp.ready('d1'), 'made');
select is(pg_temp.stale('d1'), null, 'and the order leaves the list');
select is(pg_temp.set_lpo('d1', '') ->> 'result', 'done', 'the LPO number can be cleared');
select is((pg_temp.o('d1')).lpo_number, null, 'to none');
select is(pg_temp.stale('d1'), 'lpo', 'which also needs a new version');
select is(pg_temp.set_lpo('d1', 'LPO-NEW') ->> 'result', 'done', 'put back');
select is(pg_temp.stale('d1'), null, 'and the copy is up to date again');
select is(pg_temp.set_lpo('d1', 'LPO-NEW') ->> 'version', pg_temp.v('d1')::text, 'saving the same number changes nothing');

select is(pg_temp.receipt('d1'), 'false', 'receipt: refused while unpaid');
select is((select public.sm_receipt_for_pdf((pg_temp.o('d1')).id)), null, 'and no receipt data');
select is(pg_temp.pay('d1', 1000000, 'FT-D1') ->> 'payment_status', 'part_paid', 'a part payment');
select is(pg_temp.receipt('d1'), 'false', 'receipt: refused while part paid');
select is(pg_temp.pay('d1', 3800000, 'FT-D1B') ->> 'payment_status', 'paid', 'the rest is paid');
select is(pg_temp.receipt('d1'), 'true', 'receipt: allowed once paid in full, before a new invoice copy');
select is(pg_temp.listed('d1'), '(LPO-NEW,t)', 'the order list offers it');
select is(pg_temp.receipt('d1', 'approved'), 'false', 'a distributor cannot read it');
select is(pg_temp.run_as('anon', null, format('select public.can_read_sm_receipt(%L)', (pg_temp.o('d1')).id)) like 'ERR%', true, 'nor can anyone signed out');
select is(pg_temp.as_staff(format('select public.sm_receipt_for_pdf(%L)', (pg_temp.o('d1')).id)) like 'ERR%', true, 'staff cannot read the receipt data directly, only through the function');
select is((select jsonb_build_object('kind', x ->> 'kind', 'invoice', x ->> 'invoice_number', 'lpo', x ->> 'lpo_number', 'tin', x ->> 'charis_tin', 'total', x -> 'total_kobo', 'paid', x -> 'paid_kobo',
  'on', x ->> 'paid_in_full_on', 'n', jsonb_array_length(x -> 'payments')) from public.sm_receipt_for_pdf((pg_temp.o('d1')).id) x),
  jsonb_build_object('kind', 'supermarket_receipt', 'invoice', (pg_temp.o('d1')).invoice_number, 'lpo', 'LPO-NEW', 'tin', '87654321-0002', 'total', 4800000, 'paid', 4800000, 'on', '2026-10-01', 'n', 2),
  'the receipt data: invoice number, LPO number, current TIN, total, paid, date paid in full and each payment');
select is((select x -> 'payments' -> 0 from public.sm_receipt_for_pdf((pg_temp.o('d1')).id) x), '{"on": "2026-10-01", "method": "transfer", "reference": "FT-D1", "amount_kobo": 1000000}'::jsonb, 'a payment row');
select is(pg_temp.set_lpo('d1', 'LPO-THIRD') ->> 'result', 'done', 'the LPO number changes after payment');
select is(pg_temp.receipt('d1'), 'false', 'receipt: refused until a copy with the new LPO number is issued');
select is(pg_temp.copy('d1') ->> 'result', 'done', 'a new copy');
select is(pg_temp.receipt('d1'), 'true', 'receipt: allowed again');

select is(pg_temp.new_order('d3', 1) ->> 'result', 'done', 'another order, ₦24,000');
select is(pg_temp.pay('d3', 3000000, 'FT-D3') ->> 'payment_status', 'overpaid', 'overpaid');
select is(pg_temp.receipt('d3'), 'false', 'receipt: refused while overpaid');
select is(pg_temp.j(format('select public.record_sm_refund(%L, %s, 600000, %L, null, true, %L)', (pg_temp.o('d3')).id, pg_temp.v('d3'), '2026-10-01', 'sent back')) ->> 'result', 'done', 'the extra is refunded');
select is((select private.sm_balance(o) from pg_temp.o('d3') o), 0::bigint, 'nothing owed now');
select is(pg_temp.receipt('d3'), 'false', 'receipt: refused for an order with a refund');

select is(pg_temp.new_order('d4', 1) ->> 'result', 'done', 'an order to cancel');
select is(pg_temp.j(format('select public.cancel_sm_order(%L, %s, %L, null, null, null)', (pg_temp.o('d4')).id, pg_temp.v('d4'), 'not wanted')) ->> 'result', 'done', 'cancelled');
select is(pg_temp.receipt('d4'), 'false', 'receipt: refused for a cancelled order');
select is(pg_temp.set_lpo('d4', 'X') ->> 'error', 'ERR wrong_status {"status": "cancelled"}', 'and its LPO number cannot be changed');

select is(pg_temp.new_order('d5', 1) ->> 'result', 'done', 'an order to write off');
select is(pg_temp.j(format('select public.mark_sm_delivered(%L, %s, %L, %L, %L, null, null)', (pg_temp.o('d5')).id, pg_temp.v('d5'), '2026-10-01', 'Mr Obi', '{"1": 1}')) ->> 'result', 'done', 'delivered');
select is(pg_temp.j(format('select public.write_off_sm_order(%L, %s, %L)', (pg_temp.o('d5')).id, pg_temp.v('d5'), 'gone')) ->> 'result', 'done', 'written off');
select is((select private.sm_balance(o) from pg_temp.o('d5') o), 0::bigint, 'nothing owed after the write-off');
select is(pg_temp.receipt('d5'), 'false', 'receipt: refused for a written-off order');

create function pg_temp.pay_on(n text, amount bigint, ref text, method text, on_day date) returns jsonb language sql as $$
  select pg_temp.j(format('select public.record_sm_payment(%L, %s, %L, %L, %s, %L, null, %L, %L, null, null, null, null, null, null, null, true, null)',
    (pg_temp.o(n)).id, pg_temp.v(n), method, on_day, amount, case when method = 'transfer' then ref end,
    case when method = 'cheque' then 'GTBank' end, case when method = 'cheque' then ref end))
$$;
create function pg_temp.rows(n text) returns jsonb language sql as $$ select x -> 'payments' from public.sm_receipt_for_pdf((pg_temp.o(n)).id) x $$;
create function pg_temp.move_id(from_n text) returns uuid language sql as $$ select m.id from public.sm_credit_moves m where m.from_order_id = (pg_temp.o(from_n)).id and m.voided_at is null $$;

select is(pg_temp.j(format('select public.void_sm_refund(%L, %s, %L)', (select r.id from public.sm_refunds r where r.order_id = (pg_temp.o('d3')).id), pg_temp.v('d3'), 'recorded by mistake')) ->> 'result', 'done', 'QA-1c: the refund on d3 is voided');
select is(pg_temp.receipt('d3'), 'false', 'QA-1c: still refused while d3 is overpaid again');
select is(pg_temp.new_order('d6', 1) ->> 'result', 'done', 'QA-1: another order of the account, ₦24,000');
select is(pg_temp.j(format('select public.move_sm_credit(%L, %s, %L, %s, 600000, %L)', (pg_temp.o('d3')).id, pg_temp.v('d3'), (pg_temp.o('d6')).id, pg_temp.v('d6'), 'use the credit')) ->> 'result', 'done', 'QA-1a: d3''s ₦6,000 credit is moved to d6');
select is((select private.sm_balance(o) from pg_temp.o('d3') o), 0::bigint, 'QA-1a: d3 owes nothing and holds no credit');
select is(pg_temp.receipt('d3'), 'false', 'QA-1a: a paid order with credit moved out gets no receipt');
select is(pg_temp.pay('d6', 1800000, 'FT-D6') ->> 'payment_status', 'paid', 'QA-1b: d6 is paid with ₦18,000 and the ₦6,000 credit');
select is(pg_temp.receipt('d6'), 'true', 'QA-1b: d6 gets a receipt');
select is((select jsonb_build_object('paid', x -> 'paid_kobo', 'total', x -> 'total_kobo') from public.sm_receipt_for_pdf((pg_temp.o('d6')).id) x), '{"paid": 2400000, "total": 2400000}'::jsonb, 'QA-1b: paid equals the total');
select is((select r from jsonb_array_elements(pg_temp.rows('d6')) r where r ->> 'method' = 'credit'),
  jsonb_build_object('on', '2026-10-01', 'method', 'credit', 'reference', (pg_temp.o('d3')).invoice_number, 'amount_kobo', 600000), 'QA-1b: the credit row names the source invoice and the amount');
select is(jsonb_array_length(pg_temp.rows('d6')), 2, 'QA-1b: one credit row and one payment row');
select is(pg_temp.j(format('select public.void_sm_credit_move(%L, %s, %s, %L)', pg_temp.move_id('d3'), pg_temp.v('d3'), pg_temp.v('d6'), 'moved by mistake')) ->> 'result', 'done', 'the credit move is undone');
select is(pg_temp.receipt('d6'), 'false', 'd6 is part paid again, so no receipt');
select is(pg_temp.j(format('select public.void_sm_payment(%L, %s, %L)', (select p.id from public.sm_payments p where p.order_id = (pg_temp.o('d3')).id and p.voided_at is null), pg_temp.v('d3'), 'wrong amount')) ->> 'result', 'done', 'QA-1c: the overpayment on d3 is removed');
select is(pg_temp.pay('d3', 2400000, 'FT-D3B') ->> 'payment_status', 'paid', 'QA-1c: d3 is paid exactly');
select is(pg_temp.receipt('d3'), 'true', 'QA-1c: with its refund voided and nothing moved out, d3 gets a receipt again');

select is(pg_temp.j(format('select public.void_sm_payment(%L, %s, %L)', (select p.id from public.sm_payments p where p.order_id = (pg_temp.o('d1')).id and p.bank_txn_ref = 'FT-D1B'), pg_temp.v('d1'), 'bounced')) ->> 'result', 'done', 'QA-1d: a payment on d1 is voided');
select is(pg_temp.receipt('d1'), 'false', 'QA-1d: the receipt is refused');
select is((select public.sm_receipt_for_pdf((pg_temp.o('d1')).id)), null, 'QA-1d: and no receipt data');
select is(pg_temp.pay('d1', 3800000, 'FT-D1C') ->> 'payment_status', 'paid', 'QA-1d: the money arrives again');
select is((select string_agg(r ->> 'reference', ',' order by r ->> 'reference') from jsonb_array_elements(pg_temp.rows('d1')) r), 'FT-D1,FT-D1C', 'QA-1d: the voided payment is not on the receipt');

select is(pg_temp.new_order('d7', 1) ->> 'result', 'done', 'QA-2a: an order, ₦24,000');
select is(pg_temp.pay_on('d7', 1200000, 'FT-D7A', 'transfer', '2026-10-01') ->> 'payment_status', 'part_paid', 'QA-2a: half paid on 1 October');
select is(pg_temp.pay_on('d7', 1200000, 'FT-D7B', 'transfer', '2026-09-20') ->> 'payment_status', 'paid', 'QA-2a: the rest recorded later, dated 20 September');
select is((select x ->> 'paid_in_full_on' from public.sm_receipt_for_pdf((pg_temp.o('d7')).id) x), '2026-10-01', 'QA-2a: paid in full on the latest payment date counted');
select is((select string_agg(r.value ->> 'on', ',' order by r.ordinality) from jsonb_array_elements(pg_temp.rows('d7')) with ordinality r), '2026-09-20,2026-10-01', 'QA-2a: rows run in date order');

select is(pg_temp.new_order('d8', 1) ->> 'result', 'done', 'QA-2b: an order, ₦24,000');
select is(pg_temp.pay_on('d8', 1200000, null, 'cash', '2026-10-01') ->> 'payment_status', 'part_paid', 'QA-2b: half in cash');
insert into public.sm_payments (order_id, method, received_on, amount_kobo, cheque_bank, cheque_number, ref_key, bank_checked, by, at)
  values ((pg_temp.o('d8')).id, 'cheque', '2026-10-01', 1200000, '', '', 'blank-cheque', true, pg_temp.person('staff'), now());
select is(pg_temp.receipt('d8'), 'true', 'QA-2b: paid with cash and a cheque saved with no bank or number');
select is((select string_agg(r ->> 'method' || ':' || coalesce(r ->> 'reference', 'null'), ',' order by r ->> 'method') from jsonb_array_elements(pg_temp.rows('d8')) r), 'cash:null,cheque:null', 'QA-2c: cash and a blank cheque give no reference, never an empty one, so the PDF prints None');
select is(pg_temp.rows('d1') -> 0 ->> 'reference', 'FT-D1', 'QA-2b: a transfer gives its bank reference');

select * from finish();
rollback;
