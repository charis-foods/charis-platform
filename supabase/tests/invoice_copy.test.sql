begin;
\ir helpers/world.psql

select pg_temp.lock();
select pg_temp.set_account();
update public.variant_prices set price_kobo = 2000000 where variant_id = '00000000-0000-4000-8000-000000000b01';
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
create function pg_temp.new_order(n text, qty int) returns jsonb language sql as $$
  select pg_temp.j(pg_temp.sm_order_sql(md5(n)::uuid, (select id from public.sm_accounts where name = 'Wide Choice Supermarket'),
    '00000000-0000-4000-8000-0000000000f1', jsonb_build_array(jsonb_build_object('variant_id', '00000000-0000-4000-8000-000000000b01', 'qty', qty)), 0, 0))
$$;
create function pg_temp.pay(n text, amount bigint, ref text, method text default 'transfer') returns jsonb language sql as $$
  select pg_temp.j(format('select public.record_sm_payment(%L, %s, %L, %L, %s, %L, null, %L, %L, null, null, null, null, null, null, null, true, null)',
    (pg_temp.o(n)).id, pg_temp.v(n), method, '2026-10-01', amount, case when method = 'transfer' then ref end,
    case when method = 'cheque' then 'GTBank' end, case when method = 'cheque' then ref end))
$$;
create function pg_temp.copy(n text) returns jsonb language sql as $$
  select pg_temp.j(format('select public.issue_sm_invoice_copy(%L, %s, %L)', (pg_temp.o(n)).id, pg_temp.v(n), 'staff only words'))
$$;
create function pg_temp.ready(n text) returns boolean language sql as $$ select public.finish_sm_invoice_pdf((pg_temp.cur(n)).id, repeat('a', 64)) $$;
create function pg_temp.readable(n text) returns text language sql as $$ select pg_temp.as_staff(format('select public.can_read_sm_invoice(%L)', (pg_temp.cur(n)).id)) $$;
create function pg_temp.stale(n text) returns text language sql as $$ select pg_temp.as_staff(format('select cause from public.admin_sm_stale_copies where order_id = %L', (pg_temp.o(n)).id)) $$;
create function pg_temp.queue_pdf() returns text language sql as $$ select pg_temp.as_staff('select n from public.admin_sm_queue_counts where queue = ''sm_pdf''') $$;
create function pg_temp.queue() returns text language sql as $$ select pg_temp.as_staff('select n from public.admin_sm_queue_counts where queue = ''sm_new_version''') $$;

select is(pg_temp.j(format('select public.save_sm_account(null, %L, null, false)', jsonb_build_object('name', 'Wide Choice Supermarket', 'billing_mode', 'head_office',
  'contact_name', 'Mr Obi', 'phone', '0801 000 0009', 'billing_address', '5 Trans Amadi', 'state', 'Rivers'))) ->> 'result', 'done', 'an account');
select is(pg_temp.j(format('select public.add_sm_branch(%L, %L, %L, 1, false)', (select id from public.sm_accounts), '00000000-0000-4000-8000-0000000000f1', (pg_temp.dist('approved')).id)) ->> 'result', 'done', 'a branch');
select is(pg_temp.j(format('select public.set_sm_price(%L, 2400000, null)', '00000000-0000-4000-8000-000000000b01')) ->> 'result', 'done', 'a supermarket price');

select is(pg_temp.new_order('c1', 2) ->> 'result', 'done', 'an order for ₦48,000');
select ok(pg_temp.ready('c1'), 'its first copy is ready');
select is(pg_temp.readable('c1'), 'true', 'item 1: an up-to-date copy can be downloaded');
select is(pg_temp.stale('c1'), null, 'and is not listed for a new copy');
select is(pg_temp.queue(), '0', 'the queue is empty');

select is(pg_temp.pay('c1', 1000000, 'FT-C1') ->> 'payment_status', 'part_paid', 'a part payment arrives');
select is(pg_temp.readable('c1'), 'false', 'item 1: the "Unpaid" copy can no longer be downloaded');
select is(pg_temp.stale('c1'), 'money', 'it is listed because the money received changed');
create temporary table c1_since (stale_since timestamptz);
insert into c1_since select (pg_temp.as_staff(format('select stale_since from public.admin_sm_stale_copies where order_id = %L', (pg_temp.o('c1')).id)))::timestamptz;
insert into public.sm_events (account_id, order_id, type, at) values ((pg_temp.o('c1')).account_id, (pg_temp.o('c1')).id, 'invoice_pdf_remake_asked', now() + interval '1 day');
select is(pg_temp.as_staff(format('select stale_since from public.admin_sm_stale_copies where order_id = %L', (pg_temp.o('c1')).id))::timestamptz, (select stale_since from c1_since),
  'an unrelated later event on the order does not move the time the copy went out of date');
select is(pg_temp.as_staff('select oldest from public.admin_sm_queue_counts where queue = ''sm_new_version''')::timestamptz, (select stale_since from c1_since), 'and the queue''s oldest age keeps it');
insert into public.sm_events (account_id, order_id, type, at) values ((pg_temp.o('c1')).account_id, (pg_temp.o('c1')).id, 'payment_recorded', now() + interval '2 hours');
select is(pg_temp.as_staff(format('select stale_since from public.admin_sm_stale_copies where order_id = %L', (pg_temp.o('c1')).id))::timestamptz, now() + interval '2 hours',
  'a payment after the copy was issued is when it went out of date');
select is(pg_temp.queue(), '1', 'and counted in the queue');
select is(pg_temp.copy('c1') ->> 'result', 'done', 'an updated copy is issued');
select ok(pg_temp.ready('c1'), 'and made');
select is(pg_temp.readable('c1'), 'true', 'the new copy can be downloaded');
select is(pg_temp.stale('c1'), null, 'and the order leaves the list');

select is(pg_temp.pay('c1', 3800000, 'FT-C1B') ->> 'payment_status', 'paid', 'the rest is paid');
select is(pg_temp.readable('c1'), 'false', 'item 1: a paid order no longer downloads its "Part paid" copy');
select is(pg_temp.stale('c1'), 'money', 'and asks for a new copy');
select is(pg_temp.queue(), '0', 'owner, 10 December 2026: a fully paid order is not counted in the new-version queue');
select is(pg_temp.as_staff(format('select in_queue from public.admin_sm_stale_copies where order_id = %L', (pg_temp.o('c1')).id)), 'false', 'it is flagged out of the queue, while its order page still offers a new copy');
insert into public.sm_events (account_id, order_id, type, at) values ((pg_temp.o('c1')).account_id, (pg_temp.o('c1')).id, 'lpo_number_set', now() + interval '5 hours');
select is(pg_temp.j(format('select public.set_sm_lpo_number(%L, %s, %L)', (pg_temp.o('c1')).id, pg_temp.v('c1'), 'LPO-77')) ->> 'result', 'done', 'its LPO number changes');
select is(pg_temp.as_staff(format('select stale_since from public.admin_sm_stale_copies where order_id = %L', (pg_temp.o('c1')).id))::timestamptz, now() + interval '5 hours',
  'a paid order''s age counts from the LPO change that put it in the queue, not from an earlier payment');
select is(pg_temp.queue(), '1', 'so the paid order is counted in the queue again');
select is(pg_temp.copy('c1') ->> 'result', 'done', 'a "Paid" copy is issued');
select is((select row(version_no, received_at_issue_kobo, bank_snapshot is null)::text from pg_temp.cur('c1')), '(3,4800000,t)', 'version 3 shows all received and no bank account');
select ok(pg_temp.ready('c1'), 'and is made');
select is(pg_temp.readable('c1'), 'true', 'and can be downloaded');

select is(pg_temp.new_order('c6', 1) ->> 'result', 'done', 'QA-2: an unpaid order');
select ok(pg_temp.ready('c6'), 'its copy with the bank account is made');
select is(pg_temp.readable('c6'), 'true', 'and can be downloaded');
select pg_temp.lock('9999999999');
select is((pg_temp.set_account('9999999999'))::jsonb ->> 'result', 'done', 'Charis changes its bank account');
select is(pg_temp.stale('c6'), 'bank', 'QA-2: the unpaid copy is listed because its bank account is no longer used');
select is(pg_temp.readable('c6'), 'false', 'and cannot be downloaded');
select is(pg_temp.queue(), '1', 'and it is the one order in the queue');
select is(pg_temp.readable('c1'), 'true', 'QA-2: a paid copy with no bank account stays downloadable');
select is(pg_temp.stale('c1'), null, 'and is not listed');
select is(pg_temp.copy('c6') ->> 'result', 'done', 'a new copy is issued');
select is((pg_temp.cur('c6')).bank_snapshot ->> 'account_number', '9999999999', 'with the new account');
select ok(pg_temp.ready('c6'), 'and made');
select is(pg_temp.readable('c6'), 'true', 'QA-2: the new copy can be downloaded');
select is(pg_temp.stale('c6'), null, 'and the order leaves the list');
select is(pg_temp.queue(), '0', 'the queue is empty again');

select is(pg_temp.j(format('select public.mark_sm_delivered(%L, %s, %L, %L, %L, null, null)', (pg_temp.o('c6')).id, pg_temp.v('c6'), '2026-10-01', 'Store keeper', '{"1": 1}')) ->> 'result', 'done', 'item 1 (written off): the order is delivered in full');
select is(pg_temp.j(format('select public.write_off_sm_order(%L, %s, %L)', (pg_temp.o('c6')).id, pg_temp.v('c6'), 'gone')) ->> 'result', 'done', 'and written off');
select is(pg_temp.readable('c6'), 'false', 'item 1: a written-off order''s copy cannot be downloaded');
select is(pg_temp.stale('c6'), null, 'and is not listed for a new copy, which cannot be issued');
select is(pg_temp.j(format('select public.remake_sm_invoice_pdf(%L, %L)', (pg_temp.cur('c6')).id, 'file lost')) ->> 'error', 'ERR written_off', 'item 1: a remake on a written-off order is refused');
select is(pg_temp.j(format('select public.undo_sm_write_off(%L, %s, %L)', (pg_temp.o('c6')).id, pg_temp.v('c6'), 'they will pay')) ->> 'result', 'done', 'the write-off is undone');
select is(pg_temp.readable('c6'), 'true', 'item 1: the copy can be downloaded again, its money and bank being current');
select pg_temp.lock();
select pg_temp.set_account();
select is(pg_temp.stale('c6'), 'bank', 'Charis changes the account back, so the copy is out of date again');
select is(pg_temp.j(format('select public.write_off_sm_order(%L, %s, %L)', (pg_temp.o('c6')).id, pg_temp.v('c6'), 'gone again')) ->> 'result', 'done', 'item 1: written off after a bank change');
select is(pg_temp.readable('c6'), 'false', 'the copy is not downloadable');
select is(pg_temp.j(format('select public.undo_sm_write_off(%L, %s, %L)', (pg_temp.o('c6')).id, pg_temp.v('c6'), 'they will pay')) ->> 'result', 'done', 'undone');
select is(pg_temp.readable('c6'), 'false', 'item 1: still not downloadable, because its bank account is out of date');
select is(pg_temp.copy('c6') ->> 'result', 'done', 'a new copy is issued');
select ok(pg_temp.ready('c6'), 'and made');
select is(pg_temp.readable('c6'), 'true', 'and that one can be downloaded');

select is(pg_temp.as_staff(format('select public.sm_invoice_for_pdf(%L)', (pg_temp.cur('c1')).id)), 'ERR permission denied for function sm_invoice_for_pdf', 'staff cannot read the PDF data directly');
select is((public.sm_invoice_for_pdf((pg_temp.cur('c1')).id) ->> 'first_issued_at')::timestamptz, (select issued_at from public.sm_invoices where order_id = (pg_temp.o('c1')).id and version_no = 1), 'item 10: the PDF data has the first issue date');
select is(((public.sm_invoice_for_pdf((pg_temp.cur('c1')).id) -> 'previous') - 'issued_at'::text) - 'lines'::text,
  '{"version_no": 2, "cancelled": false, "total_kobo": 4800000, "received_kobo": 1000000, "lpo_number": null}'::jsonb, 'and the version it replaces');
select is(public.sm_invoice_for_pdf((pg_temp.cur('c1')).id) -> 'previous' -> 'lines',
  '[{"product_name": "Syrup", "variant_label": "500 ml", "ordering_unit": "carton", "units_per_ordering_unit": 12, "qty": 2, "sm_unit_price_kobo": 2400000}]'::jsonb, 'with its lines and no staff-only figures');
select is(public.sm_invoice_for_pdf((select id from public.sm_invoices where order_id = (pg_temp.o('c1')).id and version_no = 1)) -> 'previous', 'null'::jsonb, 'a first version replaces nothing');

select is(pg_temp.new_order('c2', 1) ->> 'result', 'done', 'a second order');
select is(pg_temp.pay('c2', 500000, 'CHQ-77', 'cheque') ->> 'result', 'done', 'part paid by cheque');
select is(pg_temp.new_order('c3', 1) ->> 'result', 'done', 'a third order');
select is(pg_temp.pay('c3', 500000, null, 'cash') ->> 'result', 'done', 'part paid in cash');
select is((pg_temp.j(format('select public.write_off_sm_order(%L, %s, %L)', (pg_temp.o('c3')).id, pg_temp.v('c3'), 'x')) ->> 'error'), 'ERR wrong_status {"status": "invoiced"}', 'an undelivered order cannot be written off');

create temp table st as select r from jsonb_array_elements(pg_temp.j(format('select public.admin_sm_statement(%L)', (select id from public.sm_accounts))) -> 'rows') r;
select is((select string_agg(r ->> 'reference', ',' order by r ->> 'reference') from st where r ->> 'what' = 'Payment'), 'Cash,Cheque CHQ-77,Transfer FT-C1,Transfer FT-C1B', 'item 12: payment rows carry their reference');
select is((select count(*)::int from st where r ->> 'branch' is distinct from 'Wide Choice' or r ->> 'branch_label' is distinct from 'Ada-George'), 0, 'item 12: each row carries the branch label as well as the name');
select is((select count(*)::int from st where r ->> 'what' like '%staff only words%'), 0, 'item 12: staff-only reasons are not in the statement');
select is((select string_agg(r ->> 'what', ',' order by (r ->> 'at')::timestamptz, r ->> 'what') from st where r ->> 'what' like 'Invoice%' and r ->> 'invoice_number' = (pg_temp.o('c1')).invoice_number),
  format('Invoice %s,Invoice %s revised (version 2),Invoice %s revised (version 3)', (pg_temp.o('c1')).invoice_number, (pg_temp.o('c1')).invoice_number, (pg_temp.o('c1')).invoice_number), 'revised versions say so plainly');

select is(pg_temp.new_order('c4', 1) ->> 'result', 'done', 'B04: an order whose PDF will be made late');
select is((pg_temp.cur('c4')).pdf_status, 'pending', 'its PDF is not made yet');
select is(pg_temp.j(format('select public.mark_sm_delivered(%L, %s, %L, %L, %L, null, null)', (pg_temp.o('c4')).id, pg_temp.v('c4'), '2026-10-01', 'Store keeper', '{"1": 1}')) ->> 'result', 'done', 'it is delivered in full, so no new version');
select is(pg_temp.j(format('select public.write_off_sm_order(%L, %s, %L)', (pg_temp.o('c4')).id, pg_temp.v('c4'), 'gone')) ->> 'result', 'done', 'and written off before the PDF is made');
select is((select row(o.written_off_kobo, o.delivered_on)::text from public.sm_orders o where o.id = (pg_temp.o('c4')).id), '(2400000,2026-10-01)', 'the live order now has a write-off and a delivery date');
select is((select jsonb_build_object('due', x ->> 'due_kobo', 'received', x ->> 'received_kobo', 'delivered_on', x -> 'delivered_on') from public.sm_invoice_for_pdf((pg_temp.cur('c4')).id) x),
  '{"due": "2400000", "received": "0", "delivered_on": null}'::jsonb, 'B04: the late PDF still shows the invoice as issued: unpaid, ₦24,000 due, not yet delivered');
select is((select row(delivered_on_at_issue, written_off_at_issue_kobo)::text from pg_temp.cur('c4')), '(,0)', 'the invoice row keeps what was true when it was issued');
select is((select x ->> 'delivered_on' from public.sm_invoice_for_pdf((pg_temp.cur('c1')).id) x), null, 'an undelivered order''s copy has no delivery date');

select is(pg_temp.new_order('c5', 1) ->> 'result', 'done', 'B04: an order delivered short');
select is(pg_temp.j(format('select public.mark_sm_delivered(%L, %s, %L, %L, %L, %L, %L)', (pg_temp.o('c5')).id, pg_temp.v('c5'), '2026-10-01', 'Store keeper', '{"1": 0}', 'none came', 'none came')) ->> 'result', 'done', 'which issues a new version');
select is((pg_temp.cur('c5')).delivered_on_at_issue, '2026-10-01'::date, 'that version records the delivery date');
select pg_temp.at('2026-10-01T13:01:00Z');
select is(pg_temp.j(format('select public.undo_sm_delivery(%L, %s, %L)', (pg_temp.o('c5')).id, pg_temp.v('c5'), 'wrong order')) ->> 'result', 'done', 'the delivery is undone, with another version');
select pg_temp.at('2026-10-01T13:00:00Z');
select is((select x -> 'delivered_on' from public.sm_invoice_for_pdf((pg_temp.cur('c5')).id) x), 'null'::jsonb, 'and that version shows no delivery date');
select is((select x ->> 'delivered_on' from public.sm_invoice_for_pdf((select id from public.sm_invoices where order_id = (pg_temp.o('c5')).id and version_no = 2)) x), '2026-10-01', 'while the delivered version keeps its date');

select is(pg_temp.as_staff('select count(*) from public.admin_sm_late_pdfs'), '0', 'S07: a PDF under 5 minutes old is not listed yet');
select is(pg_temp.queue_pdf(), '0', 'and not counted');
select pg_temp.at('2026-10-01T13:05:00Z');
select is(pg_temp.as_staff('select count(*) from public.admin_sm_late_pdfs') <> '0', true, 'S07: after 5 minutes the waiting PDFs are listed');
select is(pg_temp.queue_pdf(), pg_temp.as_staff('select count(*) from public.admin_sm_late_pdfs'), 'and the tile counts exactly the listed orders');
select is(pg_temp.as_staff(format('select count(*) from public.admin_sm_late_pdfs where order_id = %L', (pg_temp.o('c1')).id)), '0', 'a ready PDF is never listed');
select is(pg_temp.as_person('approved', 'select count(*) from public.admin_sm_late_pdfs'), '0', 'a distributor sees none');
select pg_temp.at('2026-10-01T13:00:00Z');

select is(pg_temp.as_person('approved', format('select public.remake_sm_invoice_pdf(%L, %L)', (pg_temp.cur('c1')).id, 'file lost')), 'ERR not_allowed', 'S12: a distributor cannot ask for a remake');
select is(pg_temp.j(format('select public.remake_sm_invoice_pdf(%L, %L)', (pg_temp.cur('c1')).id, '')) ->> 'error', 'ERR invalid_fields {"reason": "invalid"}', 'a reason is required');
select is(pg_temp.j(format('select public.remake_sm_invoice_pdf(%L, %L)', (pg_temp.cur('c4')).id, 'file lost')) ->> 'error', 'ERR wrong_status {"pdf_status": "pending"}', 'a PDF not yet made uses Retry, not remake');
select is(pg_temp.j(format('select public.remake_sm_invoice_pdf(%L, %L)', (select id from public.sm_invoices where order_id = (pg_temp.o('c1')).id and version_no = 1), 'file lost')) ->> 'error', 'ERR wrong_status {"pdf_status": "replaced"}', 'a replaced version is not remade');
select is(pg_temp.j(format('select public.remake_sm_invoice_pdf(%L, %L)', (pg_temp.cur('c1')).id, 'restored from backup, file missing')) ->> 'result', 'done', 'S12: staff ask for a ready PDF to be made again');
select is((select row(e.type, e.data ->> 'reason', e.data ->> 'version_no', e.actor_id is not null)::text from public.sm_events e where e.order_id = (pg_temp.o('c1')).id order by e.id desc limit 1),
  '(invoice_pdf_remake_asked,"restored from backup, file missing",3,t)', 'and the request is recorded with who and why');
select is((pg_temp.cur('c1')).pdf_status, 'ready', 'the invoice itself is unchanged');
select ok(pg_temp.ready('c3'), 'a part-paid order''s PDF is made');
select is(pg_temp.j(format('select public.cancel_sm_order(%L, %s, %L, %L, %L, true)', (pg_temp.o('c3')).id, pg_temp.v('c3'), 'not needed', '2026-10-01', 'sent back')) ->> 'result', 'done', 'then the order is cancelled');
select ok(pg_temp.ready('c3'), 'and its cancelled version is made');
select is(pg_temp.j(format('select public.remake_sm_invoice_pdf(%L, %L)', (pg_temp.cur('c3')).id, 'file lost')) ->> 'result', 'done', 'S12: a cancelled order''s current PDF can be remade');
select is(pg_temp.j(format('select public.remake_sm_invoice_pdf(%L, %L)', (pg_temp.cur('c4')).id, 'file lost')) ->> 'error', 'ERR wrong_status {"pdf_status": "pending"}', 'a written-off order''s pending PDF is still refused');
select ok(public.finish_sm_invoice_pdf((pg_temp.cur('c4')).id, repeat('c', 64)), 'once made');
select is(pg_temp.j(format('select public.remake_sm_invoice_pdf(%L, %L)', (pg_temp.cur('c4')).id, 'file lost')) ->> 'error', 'ERR written_off', 'item 1: a written-off order''s PDF is not remade');
select is(pg_temp.readable('c4'), 'false', 'and cannot be downloaded');
select is(pg_temp.as_staff(format('select public.finish_sm_invoice_remake(%L, %L)', (pg_temp.cur('c1')).id, repeat('d', 64))), 'ERR permission denied for function finish_sm_invoice_remake', 'staff cannot set the fingerprint');
select ok(public.finish_sm_invoice_remake((pg_temp.cur('c1')).id, (pg_temp.cur('c1')).pdf_sha256), 'the function reports the remade file');
select is((select e.data ->> 'same_file' from public.sm_events e where e.order_id = (pg_temp.o('c1')).id and e.type = 'invoice_pdf_remade'), 'true', 'and records that it matches');
select is(public.finish_sm_invoice_remake((pg_temp.cur('c4')).id, 'nothex'), false, 'a bad fingerprint is refused');

alter table public.sm_invoices disable trigger keep_fixed;
update public.sm_invoices set delivered_on_at_issue = null, written_off_at_issue_kobo = null where order_id = (pg_temp.o('c5')).id;
alter table public.sm_invoices enable trigger keep_fixed;
select is((select x ->> 'delivered_on' from public.sm_invoice_for_pdf((select id from public.sm_invoices where order_id = (pg_temp.o('c5')).id and version_no = 2)) x), '2026-10-01', 'QA-4: an older row with no at-issue values takes the delivery date from the events before it was issued');
select is((select x -> 'delivered_on' from public.sm_invoice_for_pdf((pg_temp.cur('c5')).id) x), 'null'::jsonb, 'and the version after the undo has none');
select is((select x ->> 'due_kobo' from public.sm_invoice_for_pdf((pg_temp.cur('c5')).id) x), '2400000', 'QA-4: with no at-issue write-off it counts none, so the amount due is the total less what was received');

select * from finish();
rollback;
