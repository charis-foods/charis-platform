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

select is(pg_temp.new_order('a1', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order a1');
select is(pg_temp.deliver('a1') ->> 'result', 'done', 'a1 delivered');
select is(pg_temp.pay('a1', 'FT-A1') ->> 'share_status', 'due', 'a1 paid; its share is due');
select is(pg_temp.new_order('a2', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order a2');
select is(pg_temp.pay('a2', 'FT-A2') ->> 'share_status', 'due', 'a2 due');
select is(pg_temp.new_order('a3', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order a3');
select is(pg_temp.pay('a3', 'FT-A3') ->> 'share_status', 'due', 'a3 due');

select is(pg_temp.payout('q1', 'approved', pg_temp.line('a1', 400000), 'transfer') ->> 'result', 'done', 'a bank transfer payout');
select is(pg_temp.mail('q1', 'payout_recorded'), E'Dear Ada approved,\n\nCharis has paid you ₦4,000.00 by bank transfer to the account ending 6789 on 1 October 2026.\n\nSee the details in the portal under Payouts.', 'fix 1: the transfer email names the method and the last four digits');
select is(pg_temp.payout('q2', 'approved', pg_temp.line('a2', 400000), 'cash') ->> 'result', 'done', 'a cash payout');
select is(pg_temp.mail('q2', 'payout_recorded'), E'Dear Ada approved,\n\nCharis has paid you ₦4,000.00 in cash on 1 October 2026.\n\nSee the details in the portal under Payouts.', 'fix 1: the cash email says cash and shows no account');
select is(pg_temp.payout('q3', 'approved', pg_temp.line('a3', 400000), 'cheque') ->> 'result', 'done', 'a cheque payout');
select is(pg_temp.mail('q3', 'payout_recorded'), E'Dear Ada approved,\n\nCharis has paid you ₦4,000.00 by cheque on 1 October 2026.\n\nSee the details in the portal under Payouts.', 'fix 1: the cheque email says cheque and shows no account');
select is(pg_temp.j(format('select public.correct_payout(%L, 1, %L, %L, ''cheque'', null, %L)', (pg_temp.p('q2')).id, pg_temp.line('a2', 400000), '2026-10-01', 'it was a cheque')) ->> 'result', 'done', 'the cash payout is corrected to a cheque');
select is(pg_temp.mail('q2', 'payout_corrected') like '%The payout is now ₦4,000.00 by cheque, dated 1 October 2026.%', true, 'fix 1: the correction email names the corrected method');
select is(pg_temp.mail('q2', 'payout_corrected') like '%ending%', false, 'and shows no account for a cheque');

select is(pg_temp.as_person('approved', format('select public.void_payout(%L, 1, %L, true)', (pg_temp.p('q3')).id, 'x')), 'ERR not_allowed', 'fix 3: a distributor cannot void a payout');
select is(pg_temp.j(format('select public.void_payout(%L, 1, null, true)', (pg_temp.p('q3')).id)) ->> 'error', 'ERR invalid_fields {"reason": "invalid"}', 'fix 3: a void needs a reason');
select is(pg_temp.j(format('select public.void_payout(%L, 0, %L, true)', (pg_temp.p('q3')).id, 'x')) ->> 'result', 'stale', 'fix 3: a void from an old screen is refused');
select is(pg_temp.j(format('select public.void_payout(%L, 1, %L, false)', (pg_temp.p('q3')).id, 'x')) ->> 'error', 'ERR invalid_fields {"money_not_sent": "required"}', 'A (owner, 6 December 2026): a void without the money-not-sent tick is refused');
select is(pg_temp.j(format('select public.void_payout(%L, 1, %L, null)', (pg_temp.p('q3')).id, 'x')) ->> 'error', 'ERR invalid_fields {"money_not_sent": "required"}', 'and so is one with no tick value');
select is(pg_temp.j(format('select public.void_payout(%L, 1, %L, true)', (pg_temp.p('q3')).id, 'Never sent from the bank')) ->> 'result', 'done', 'A: a void with the tick and a reason works');
select is(pg_temp.j(format('select public.void_payout(%L, 1, %L, true)', (pg_temp.p('q3')).id, 'Never sent from the bank')) ->> 'result', 'stale', 'fix 3: voiding again changes nothing');
select is((select count(*)::int from public.distributor_payouts where voided_at is not null and void_reason = 'Never sent from the bank'), 1, 'voided once');
select is((select count(*)::int from public.sm_events where type = 'payout_voided' and payout_id = (pg_temp.p('q3')).id and data ->> 'reason' = 'Never sent from the bank'), 1, 'fix 3: with an audit event');
select is(pg_temp.status('a3'), 'due 400000', 'fix 3: its share is due again');
select is(pg_temp.mail('q3', 'payout_voided'), E'Dear Ada approved,\n\nCharis withdrew the payout of ₦4,000.00 by cheque, dated 1 October 2026. See Payouts in your account for the reason.', 'D (owner, 6 December 2026): the voided email is neutral and names the method');
select is(pg_temp.as_person('approved', 'select string_agg(void_reason || '' '' || total_kobo || '' '' || method || '' '' || coalesce(account_last4, ''none''), '','') from public.my_voided_payouts'), 'Never sent from the bank 400000 cheque none', 'fix 3: the distributor sees the voided payout with its reason, and not the corrected original');
select is(pg_temp.as_person('approved', 'select string_agg(method, '','' order by method) from public.my_payouts'), 'cheque,transfer', 'and the live payouts with their method, without the voided one');
select is(pg_temp.as_person('other', 'select count(*) from public.my_voided_payouts'), '0', 'another distributor sees none of them');
select is(pg_temp.run_as('anon', null, 'select count(*) from public.my_voided_payouts'), 'ERR permission denied for view my_voided_payouts', 'signed out sees nothing');
select is(pg_temp.as_staff(format('select void_reason from public.admin_sm_payout_history where id = %L', (pg_temp.p('q3')).id)), 'Never sent from the bank', 'fix 3: staff still see the voided payout with its reason');
select is(pg_temp.payout('q4', 'approved', pg_temp.line('a3', 400000), 'transfer') ->> 'result', 'done', 'fix 3: the share goes in a later payout');
select is(pg_temp.j(format('select public.void_payout(%L, 1, %L, true)', (pg_temp.p('q4')).id, 'Typed twice')) ->> 'result', 'done', 'a second payout is voided');
select is(pg_temp.payout('q4b', 'approved', pg_temp.line('a3', 400000), 'transfer') ->> 'result', 'done', 'and the share is paid again');

select is(pg_temp.j(format('select public.correct_payout(%L, 1, %L, %L, ''transfer'', null, %L)', (pg_temp.p('q1')).id, '[]', '2026-10-01', 'nothing sent')) ->> 'error', 'ERR invalid_fields {"lines": "no_shares"}', 'fix 4: a correction with no lines is refused');
select is(pg_temp.j(format('select public.correct_payout(%L, 1, %L, %L, ''transfer'', null, %L)', (pg_temp.p('q1')).id, pg_temp.line('a1', 0), '2026-10-01', 'nothing sent')) ->> 'error', 'ERR invalid_fields {"lines": "no_shares"}', 'fix 4: a correction setting every share to 0 is refused');
select is(pg_temp.j(format('select public.record_sm_return(%L, %s, 1, 1, %L, %L)', (pg_temp.o('a1')).id, pg_temp.v('a1'), 'damaged', 'Return of 1 carton')) ->> 'result', 'done', 'a return after the payout');
select is(pg_temp.status('a1'), 'adjusted -400000', 'leaves a ₦4,000 adjustment');
select is(pg_temp.j(format('select public.correct_payout(%L, 1, %L, %L, ''transfer'', null, %L)', (pg_temp.p('q1')).id, pg_temp.line('a1', -400000), '2026-10-01', 'only the adjustment')) ->> 'error', 'ERR invalid_fields {"lines": "no_shares"}', 'fix 4: a correction leaving only an adjustment is refused');
select is((pg_temp.p('q1')).voided_at, null, 'and the payout is left as it was');

select is(pg_temp.as_staff(format('select adjustments_kobo from public.admin_sm_payouts where distributor_id = %L', (pg_temp.dist('approved')).id)), '-400000', 'the held adjustment is on the payouts list');
select is(pg_temp.as_person('approved', format('select public.settle_sm_adjustment(%L, %s, %L)', (pg_temp.o('a1')).id, pg_temp.v('a1'), 'x')), 'ERR not_allowed', 'fix 6: a distributor cannot settle');
select is(pg_temp.j(format('select public.settle_sm_adjustment(%L, %s, null)', (pg_temp.o('a1')).id, pg_temp.v('a1'))) ->> 'error', 'ERR invalid_fields {"note": "invalid"}', 'fix 6: settling needs a note');
select is(pg_temp.j(format('select public.settle_sm_adjustment(%L, %s, %L)', (pg_temp.o('a1')).id, pg_temp.v('a1') - 1, 'paid back in cash')) ->> 'result', 'stale', 'fix 6: an old screen is refused');
select is(pg_temp.j(format('select public.settle_sm_adjustment(%L, %s, %L)', (pg_temp.o('a2')).id, pg_temp.v('a2'), 'x')) ->> 'error', 'ERR nothing_held', 'fix 6: an order with no adjustment held cannot be settled');
create temp table before_settle as select pg_temp.v('a1') as v;
select is(pg_temp.j(format('select public.settle_sm_adjustment(%L, %s, %L)', (pg_temp.o('a1')).id, pg_temp.v('a1'), 'Ada paid it back in cash')) ->> 'result', 'done', 'fix 6: staff mark the held adjustment settled by hand');
select is(pg_temp.status('a1'), 'paid_out 0', 'fix 6: it is no longer owed');
select is((select amount_kobo || ' ' || note from public.sm_adjustment_settlements), '400000 Ada paid it back in cash', 'with the amount and the note');
select is((select count(*)::int from public.sm_events where type = 'adjustment_settled' and order_id = (pg_temp.o('a1')).id and data ->> 'reason' = 'Ada paid it back in cash'), 1, 'fix 6: with an audit event');
select is(pg_temp.j(format('select public.settle_sm_adjustment(%L, %s, %L)', (pg_temp.o('a1')).id, (select v from before_settle), 'again')) ->> 'result', 'stale', 'fix 6: a repeat is refused as stale');
select is(pg_temp.j(format('select public.settle_sm_adjustment(%L, %s, %L)', (pg_temp.o('a1')).id, pg_temp.v('a1'), 'again')) ->> 'error', 'ERR nothing_held', 'and nothing more is held');
select is(pg_temp.as_staff(format('select adjustments_kobo || '' '' || payable_kobo from public.admin_sm_payouts where distributor_id = %L', (pg_temp.dist('approved')).id)), '0 0', 'fix 6: it drops out of the payouts list');
select is(pg_temp.as_person('approved', format('select share_status || '' '' || owed_kobo || '' '' || settled_kobo from public.my_sm_shares where order_id = %L', (pg_temp.o('a1')).id)), 'paid_out 0 400000', 'fix 6: the distributor sees it as settled');
select is(pg_temp.as_person('approved', 'select count(*) from public.sm_adjustment_settlements'), '0', 'but not the staff note');
select is(pg_temp.new_order('a4', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order a4');
select is(pg_temp.pay('a4', 'FT-A4') ->> 'share_status', 'due', 'a4 due');
select is(pg_temp.payout('q5', 'approved', pg_temp.line('a4', 400000) || pg_temp.line('a1', -400000)) ->> 'error', 'ERR invalid_fields {"lines": "above_adjustment"}', 'fix 6: a settled adjustment cannot come off a later payout');
select is(pg_temp.payout('q6', 'approved', pg_temp.line('a4', 400000)) ->> 'total_kobo', '400000', 'the later payout pays the share in full');

create function pg_temp.new_order_n(n text, outlet text, qty int) returns jsonb language sql as $$
  select pg_temp.j(pg_temp.sm_order_sql(md5(n)::uuid, (select id from public.sm_accounts where name = 'Wide Choice Supermarket'), outlet,
    jsonb_build_array(jsonb_build_object('variant_id', '00000000-0000-4000-8000-000000000b01', 'qty', qty)), 0, 0))
$$;
create function pg_temp.ret(n text) returns jsonb language sql as $$
  select pg_temp.j(format('select public.record_sm_return(%L, %s, 1, 1, %L, %L)', (pg_temp.o(n)).id, pg_temp.v(n), 'damaged', 'Return of 1 carton'))
$$;

select is(pg_temp.new_order_n('g1', '00000000-0000-4000-8000-0000000000f1', 3) ->> 'result', 'done', 'order g1 of 3 cartons');
select is(pg_temp.j(format('select public.mark_sm_delivered(%L, %s, %L, %L, %L, null, null)', (pg_temp.o('g1')).id, pg_temp.v('g1'), '2026-10-01', 'Store keeper', '{"1": 3}')) ->> 'result', 'done', 'g1 delivered');
select is(pg_temp.j(format('select public.record_sm_payment(%L, %s, ''transfer'', %L, 7200000, %L, null, null, null, null, null, null, null, null, null, null, true, null)', (pg_temp.o('g1')).id, pg_temp.v('g1'), '2026-10-01', 'FT-G1')) ->> 'share_status', 'due', 'g1 paid');
select is(pg_temp.payout('u1', 'approved', pg_temp.line('g1', 1200000)) ->> 'result', 'done', 'g1 paid out');
select is(pg_temp.ret('g1') ->> 'result', 'done', 'a return after the payout');
select is(pg_temp.j(format('select public.settle_sm_adjustment(%L, %s, %L)', (pg_temp.o('g1')).id, pg_temp.v('g1'), 'Paid back by hand')) ->> 'result', 'done', 'the ₦4,000 adjustment is settled by hand');
select is(pg_temp.j(format('select public.void_payout(%L, 1, %L, true)', (pg_temp.p('u1')).id, 'x')) ->> 'error', 'ERR settled_by_hand', 'B (owner, 6 December 2026): after a settlement, voiding the payout is refused');
select is(pg_temp.j(format('select public.correct_payout(%L, 1, %L, %L, ''transfer'', null, %L)', (pg_temp.p('u1')).id, pg_temp.line('g1', 1200000), '2026-10-01', 'x')) ->> 'error', 'ERR settled_by_hand', 'B: correcting the payout is refused');
select is(pg_temp.j(format('select public.void_sm_return(%L, %s, %L)', (select id from public.sm_returns where order_id = (pg_temp.o('g1')).id), pg_temp.v('g1'), 'x')) ->> 'error', 'ERR settled_by_hand', 'B: voiding the return is refused');
select is((pg_temp.p('u1')).voided_at, null, 'and the payout is left as it was');
select is(pg_temp.j(format('select public.undo_sm_delivery(%L, %s, %L)', (pg_temp.o('g1')).id, pg_temp.v('g1'), 'x')) ->> 'error', 'ERR has_returns', 'B: undoing the delivery is already refused (a return, and a payout)');
select is(pg_temp.j(format('select public.set_sm_delivery_charge(%L, %s, 100, 0, %L, null)', (pg_temp.o('g1')).id, pg_temp.v('g1'), 'x')) ->> 'error', 'ERR paid_out', 'B: changing the delivery charge is already refused after a payout');
select is(pg_temp.j(format('select public.change_sm_order(%L, %s, %L, %L)', (pg_temp.o('g1')).id, pg_temp.v('g1'), '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 9}]', 'x')) ->> 'error' like 'ERR %', true, 'B: changing the lines is already refused after delivery and money');
select is(pg_temp.payout('u2', 'approved', pg_temp.line('g1', 1)) ->> 'error', 'ERR invalid_fields {"lines": "above_share"}', 'B: a new payout line paying it again is already refused');
select is(pg_temp.payout('u3', 'approved', pg_temp.line('g1', -1)) ->> 'error', 'ERR invalid_fields {"lines": "above_adjustment"}', 'B: a new payout line taking it off again is already refused');
select is(pg_temp.status('g1'), 'paid_out 0', 'nothing is owed either way');
select is(pg_temp.ret('g1') ->> 'result', 'done', 'QA-2b: a second return on the settled order');
select is(pg_temp.status('g1'), 'adjusted -400000', 'QA-2b: only the new shortfall of ₦4,000 is held');
select is(pg_temp.j(format('select public.settle_sm_adjustment(%L, %s, %L)', (pg_temp.o('g1')).id, pg_temp.v('g1'), 'Second one paid back')) ->> 'result', 'done', 'and it can be settled too');
select is(pg_temp.j(format('select public.void_sm_payment(%L, %s, %L)', (select id from public.sm_payments where order_id = (pg_temp.o('g1')).id), pg_temp.v('g1'), 'bounced')) ->> 'result', 'done', 'B: the supermarket payment is removed');
select is(pg_temp.status('g1'), 'paid_out 0', 'B: proved unchanged: a removed payment does not make it owed again (the share is below what was paid out)');
select is(pg_temp.j(format('select public.write_off_sm_order(%L, %s, %L)', (pg_temp.o('g1')).id, pg_temp.v('g1'), 'x')) ->> 'result', 'done', 'the debt is written off');
select is(pg_temp.status('g1'), 'paid_out 0', 'B: proved unchanged by a write-off');
select is(pg_temp.j(format('select public.undo_sm_write_off(%L, %s, %L)', (pg_temp.o('g1')).id, pg_temp.v('g1'), 'x')) ->> 'result', 'done', 'and the write-off undone');
select is(pg_temp.status('g1'), 'paid_out 0', 'B: proved unchanged by undoing a write-off');
select is(pg_temp.j(format('select public.record_sm_payment(%L, %s, ''transfer'', %L, 2400100, %L, null, null, null, null, null, null, null, null, null, null, true, null)', (pg_temp.o('g1')).id, pg_temp.v('g1'), '2026-10-01', 'FT-G1B')) ->> 'payment_status', 'overpaid', 'a payment that makes it fully received again');
select is(pg_temp.status('g1'), 'paid_out 0', 'B: proved unchanged by recording a payment');
select is(pg_temp.j(format('select public.record_sm_refund(%L, %s, 100, %L, null, true, %L)', (pg_temp.o('g1')).id, pg_temp.v('g1'), '2026-10-01', 'x')) ->> 'result', 'done', 'a refund of the extra');
select is(pg_temp.status('g1'), 'paid_out 0', 'B: proved unchanged by recording a refund');
select is(pg_temp.j(format('select public.void_sm_refund(%L, %s, %L)', (select id from public.sm_refunds where order_id = (pg_temp.o('g1')).id), pg_temp.v('g1'), 'x')) ->> 'result', 'done', 'and the refund removed');
select is(pg_temp.status('g1'), 'paid_out 0', 'B: proved unchanged by removing a refund');
select is(pg_temp.j(format('select public.cancel_sm_order(%L, %s, %L, %L, null, true)', (pg_temp.o('g1')).id, pg_temp.v('g1'), 'x', '2026-10-01')) ->> 'error', 'ERR wrong_status {"status": "delivered"}', 'B: cancelling is already refused (delivered, and paid out)');
select is(pg_temp.j(format('select public.mark_sm_delivered(%L, %s, %L, %L, %L, null, null)', (pg_temp.o('g1')).id, pg_temp.v('g1'), '2026-10-01', 'x', '{"1": 3}')) ->> 'error', 'ERR wrong_status {"status": "delivered"}', 'B: marking it delivered again is already refused');
select is(pg_temp.j(format('select public.set_sm_delivery_date(%L, %s, %L, %L)', (pg_temp.o('g1')).id, pg_temp.v('g1'), '2026-10-05', 'x')) ->> 'error', 'ERR wrong_status {"status": "delivered"}', 'B: changing the delivery date is already refused');
select is(pg_temp.j(format('select public.issue_sm_invoice_copy(%L, %s, %L)', (pg_temp.o('g1')).id, pg_temp.v('g1'), 'x')) ->> 'result', 'done', 'an updated invoice copy');
select is(pg_temp.status('g1'), 'paid_out 0', 'B: proved unchanged by an invoice copy (same lines)');

select is(pg_temp.new_order('h1', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order h1');
select is(pg_temp.deliver('h1') ->> 'result', 'done', 'h1 delivered');
select is(pg_temp.pay('h1', 'FT-H1') ->> 'share_status', 'due', 'h1 due');
select is(pg_temp.payout('x1', 'approved', pg_temp.line('h1', 400000)) ->> 'result', 'done', 'h1 paid out');
select is(pg_temp.ret('h1') ->> 'result', 'done', 'a return leaves h1 with a ₦4,000 adjustment');
select is(pg_temp.new_order_n('h2', '00000000-0000-4000-8000-0000000000f1', 2) ->> 'result', 'done', 'order h2 of 2 cartons');
select is(pg_temp.j(format('select public.record_sm_payment(%L, %s, ''transfer'', %L, 4800000, %L, null, null, null, null, null, null, null, null, null, null, true, null)', (pg_temp.o('h2')).id, pg_temp.v('h2'), '2026-10-01', 'FT-H2')) ->> 'share_status', 'due', 'h2 due');
select is(pg_temp.payout('x2', 'approved', pg_temp.line('h2', 800000) || pg_temp.line('h1', -400000)) ->> 'total_kobo', '400000', 'a payout takes the adjustment off h2''s share');
select is(pg_temp.status('h1'), 'nothing 0', 'the adjustment is taken: nothing is owed either way');
select is(pg_temp.j(format('select public.void_payout(%L, 1, %L, true)', (pg_temp.p('x2')).id, 'Never sent from the bank')) ->> 'result', 'done', 'H: that payout is voided');
select is(pg_temp.status('h1') || ' / ' || pg_temp.status('h2'), 'adjusted -400000 / due 800000', 'H: the adjustment is held again and the share is due again');

select is(pg_temp.new_order('wd1', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order wd1');
select is(pg_temp.pay('wd1', 'FT-WD1') ->> 'share_status', 'due', 'wd1 due');
select is(pg_temp.payout('wd', 'approved', pg_temp.line('wd1', 400000)) ->> 'result', 'done', 'a payout recorded against distributor A');
select is(pg_temp.status('wd1'), 'paid_out 0', 'A''s share is paid out');
select is(pg_temp.j(format('select public.void_payout(%L, 1, %L, true)', (pg_temp.p('wd')).id, 'The money went to another distributor')) ->> 'result', 'done', 'round 2 (owner, 6 December 2026): voided with the tick "did not receive this money" and a reason');
select is(pg_temp.status('wd1'), 'due 400000', 'round 2: A''s share is due again');

select is(pg_temp.new_order('m1', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order m1');
select is(pg_temp.pay('m1', 'FT-M1') ->> 'share_status', 'due', 'm1 due');
select is(pg_temp.new_order('m2', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order m2');
select is(pg_temp.pay('m2', 'FT-M2') ->> 'share_status', 'due', 'm2 due');
select is(pg_temp.payout('mm', 'approved', pg_temp.line('m1', 400000) || pg_temp.line('m2', 400000)) ->> 'result', 'done', 'one payout for both');
create temp table versions_before as select pg_temp.v('m1') as m1, pg_temp.v('m2') as m2;
select is(pg_temp.j(format('select public.correct_payout(%L, 1, %L, %L, ''transfer'', null, %L)', (pg_temp.p('mm')).id, pg_temp.line('m1', 400000), '2026-10-01', 'only one was sent')) ->> 'result', 'done', 'the payout is corrected to take m2 off');
select is(pg_temp.v('m1') > (select m1 from versions_before) and pg_temp.v('m2') > (select m2 from versions_before), true, 'ENGINEER-1: the correction raises the version of every order on the original payout, also the one taken off');
select is(pg_temp.j(format('select public.settle_sm_adjustment(%L, %s, %L)', (pg_temp.o('m2')).id, (select m2 from versions_before), 'x')) ->> 'result', 'stale', 'so a settle screen opened before the correction is stale');

select is(pg_temp.new_order('b1', '00000000-0000-4000-8000-0000000000f2') ->> 'result', 'done', 'order b1 for the other distributor');
select is(pg_temp.pay('b1', 'FT-B1') ->> 'share_status', 'due', 'b1 due');
select is(pg_temp.payout('r1', 'other', pg_temp.line('b1', 400000)) ->> 'result', 'done', 'b1 paid out');
select is(pg_temp.new_order('b2', '00000000-0000-4000-8000-0000000000f2') ->> 'result', 'done', 'order b2, not yet paid');
create temp table jobs_before as select pg_temp.jobs('other') as other, pg_temp.jobs('approved') as approved;
select is(pg_temp.j(format('select public.set_branch_distributor(%L, null, %L, %s)', '00000000-0000-4000-8000-0000000000f2', 'shop sold', (select version from public.sm_branches where outlet_id = '00000000-0000-4000-8000-0000000000f2'))) ->> 'forfeited', '1', 'unlinking forfeits b2');
select is(pg_temp.jobs('other'), (select other from jobs_before), 'fix 5: unlinking emails nothing about forfeited shares');
select is(pg_temp.j(format('select public.void_payout(%L, 1, %L, true)', (pg_temp.p('r1')).id, 'never sent')) ->> 'result', 'done', 'the payout to the unlinked distributor is voided');
select is(pg_temp.status('b1'), 'forfeited 0', 'fix 3: an unlinked distributor''s share stays forfeited and is not due again');

select is(pg_temp.new_order('w1', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order w1');
select is(pg_temp.deliver('w1') ->> 'result', 'done', 'w1 delivered, never paid');
select is(pg_temp.j(format('select public.write_off_sm_order(%L, %s, %L)', (pg_temp.o('w1')).id, pg_temp.v('w1'), 'shop closed')) ->> 'result', 'done', 'the debt is written off');
select is(pg_temp.status('w1'), 'forfeited 0', 'and the share forfeited');
select is(pg_temp.jobs('approved'), (select approved from jobs_before), 'fix 5: a write-off emails nothing about forfeited shares');

select is(pg_temp.new_order('c1', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order c1');
select is(pg_temp.pay('c1', 'FT-C1') ->> 'share_status', 'due', 'c1 due');
select is(pg_temp.payout('s1', 'approved', pg_temp.line('c1', 400000)) ->> 'result', 'done', 'c1 paid out');
select is(pg_temp.new_order('c2', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order c2, not yet paid');
create temp table seq_before as select coalesce(max(seq), 0) as seq from public.notification_jobs;
select is(pg_temp.j(format('select public.close_distributor(%L, %s, %L, null)', (pg_temp.dist('approved')).id, (pg_temp.dist('approved')).version, 'Closed')) ->> 'result', 'done', 'the distributor is closed, forfeiting c2');
select is(pg_temp.status('c2'), 'forfeited 0', 'c2 is forfeited');
select is((select string_agg(template, ',') from public.notification_jobs where seq > (select seq from seq_before)), 'account_closed', 'fix 5: closing queues only the account closed email');
select is((select count(*)::int from public.notification_jobs where distributor_id = (pg_temp.dist('approved')).id and (payload ->> 'text' ilike '%forfeit%' or payload ->> 'text' ilike '%share%' or payload ->> 'subject' ilike '%forfeit%')), 0, 'fix 5: no email mentions forfeited shares');
select is(pg_temp.j(format('select public.void_payout(%L, 1, %L, true)', (pg_temp.p('s1')).id, 'recorded by mistake')) ->> 'result', 'done', 'a payout to the closed distributor is voided');
select is(pg_temp.status('c1'), 'forfeited 0', 'fix 3: a closed distributor''s share stays forfeited and is not due again');
select is(pg_temp.status('g1'), 'paid_out 0', 'B: proved unchanged by closing the distributor');
select is(pg_temp.j(format('select public.reopen_distributor(%L, %s, null, null)', (pg_temp.dist('approved')).id, (pg_temp.dist('approved')).version)) ->> 'result', 'done', 'the distributor is reopened');
select is(pg_temp.j(format('select public.restore_forfeited_shares(%L, %s, ''{}'', %L, %L)', (pg_temp.dist('approved')).id, (select max(id) from public.sm_events where type = 'shares_forfeited'), 'closed by mistake', pg_temp.restore_candidates((select max(id) from public.sm_events where type = 'shares_forfeited')))) ->> 'result', 'done', 'and the close''s forfeits restored');
select is(pg_temp.status('g1'), 'paid_out 0', 'B: proved unchanged by restoring after a close');
select is(pg_temp.j(format('select public.set_branch_distributor(%L, null, %L, %s)', '00000000-0000-4000-8000-0000000000f1', 'shop sold', (select version from public.sm_branches where outlet_id = '00000000-0000-4000-8000-0000000000f1'))) ->> 'result', 'done', 'the branch is unlinked');
select is(pg_temp.status('g1'), 'paid_out 0', 'B: proved unchanged by unlinking the branch');
select is(pg_temp.j(format('select public.restore_unlinked_shares(%L, %s, %L)', '00000000-0000-4000-8000-0000000000f1', (select max(id) from public.sm_events where type = 'branch_link_changed' and outlet_id = '00000000-0000-4000-8000-0000000000f1'), 'mistake')) ->> 'result', 'done', 'and the unlink restored');
select is(pg_temp.status('g1'), 'paid_out 0', 'B: proved unchanged by restoring after an unlink');

select is(
  (select string_agg(proname, ',' order by proname) from pg_proc p where pronamespace = 'public'::regnamespace and proname in ('settle_sm_adjustment', 'void_payout') and has_function_privilege('authenticated', p.oid, 'execute')),
  'settle_sm_adjustment,void_payout', 'the new and replaced functions are callable when signed in');
select is((select count(*)::int from pg_proc p where pronamespace = 'public'::regnamespace and proname = 'void_payout'), 1, 'there is one void_payout');
select is((select relrowsecurity from pg_class where oid = 'public.sm_adjustment_settlements'::regclass), true, 'RLS is on for the settlements table');

select * from finish();
rollback;
