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
create function pg_temp.new_order_n(n text, outlet text, qty int) returns jsonb language sql as $$
  select pg_temp.j(pg_temp.sm_order_sql(md5(n)::uuid, (select id from public.sm_accounts where name = 'Wide Choice Supermarket'), outlet,
    jsonb_build_array(jsonb_build_object('variant_id', '00000000-0000-4000-8000-000000000b01', 'qty', qty)), 0, 0))
$$;
create function pg_temp.ret(n text) returns jsonb language sql as $$
  select pg_temp.j(format('select public.record_sm_return(%L, %s, 1, 1, %L, %L)', (pg_temp.o(n)).id, pg_temp.v(n), 'damaged', 'Return of 1 carton'))
$$;
create function pg_temp.settle(n text, note text default 'Paid another way') returns jsonb language sql as $$
  select pg_temp.j(format('select public.settle_sm_order(%L, %s, %L)', (pg_temp.o(n)).id, pg_temp.v(n), note))
$$;
create function pg_temp.s(n text, k text) returns public.sm_adjustment_settlements language sql as $$
  select s from public.sm_adjustment_settlements s where s.order_id = (pg_temp.o(n)).id and s.kind = k and s.undone_at is null order by s.at, s.id limit 1
$$;
create function pg_temp.undo(n text, k text, reason text default 'Settled by mistake') returns jsonb language sql as $$
  select pg_temp.j(format('select public.undo_sm_settlement(%L, %s, %L)', (pg_temp.s(n, k)).id, pg_temp.v(n), reason))
$$;
create function pg_temp.void(key text, outcome text, reason text default 'Recorded by mistake') returns jsonb language sql as $$
  select pg_temp.j(format('select public.void_payout_outcome(%L, %s, %L, %L)', (pg_temp.p(key)).id, (pg_temp.p(key)).version, reason, outcome))
$$;
create function pg_temp.mine(n text) returns text language sql as $$
  select pg_temp.as_person(case when (pg_temp.o(n)).distributor_id = (pg_temp.dist('other')).id then 'other' else 'approved' end,
    format('select share_status || '' '' || owed_kobo || '' '' || settled_kobo || '' '' || settled_outside_kobo from public.my_sm_shares where order_id = %L', (pg_temp.o(n)).id))
$$;
create function pg_temp.due_tile() returns bigint language sql as $$
  select (pg_temp.as_staff(format('select due_kobo from public.admin_sm_payouts where distributor_id = %L', (pg_temp.dist('approved')).id)))::bigint
$$;
create function pg_temp.mail_count(who text) returns int language sql as $$ select count(*)::int from public.notification_jobs where distributor_id = (pg_temp.dist(who)).id $$;

select is(pg_temp.new_order('d1', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order d1');
select is(pg_temp.deliver('d1') ->> 'result', 'done', 'd1 delivered');
select is(pg_temp.pay('d1', 'FT-D1') ->> 'share_status', 'due', 'd1 paid; its share of ₦4,000 is due');
select is(pg_temp.new_order('d0', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order d0, not yet paid by the supermarket');
create temp table tile_before as select pg_temp.due_tile() as due, pg_temp.mail_count('approved') as mails;

select is(pg_temp.as_person('approved', format('select public.settle_sm_order(%L, %s, %L)', (pg_temp.o('d1')).id, pg_temp.v('d1'), 'x')), 'ERR not_allowed', 'settle: a distributor cannot settle a share');
select is(pg_temp.j(format('select public.settle_sm_order(%L, %s, null)', (pg_temp.o('d1')).id, pg_temp.v('d1'))) ->> 'error', 'ERR invalid_fields {"note": "invalid"}', 'settle: a note is required');
select is(pg_temp.j(format('select public.settle_sm_order(%L, %s, %L)', (pg_temp.o('d1')).id, pg_temp.v('d1') - 1, 'x')) ->> 'result', 'stale', 'settle: an old screen is refused');
select is(pg_temp.settle('d0') ->> 'error', 'ERR nothing_to_settle', 'settle: a pending share (nothing owed yet) cannot be settled');
select is(pg_temp.j(format('select public.settle_sm_adjustment(%L, %s, %L)', (pg_temp.o('d1')).id, pg_temp.v('d1'), 'x')) ->> 'error', 'ERR nothing_held', 'the old Settled by hand function still settles only a held adjustment');
create temp table d1_before as select pg_temp.v('d1') as v;
select is(pg_temp.settle('d1', 'Paid in cash at the depot') ->> 'result', 'done', 'settle: staff settle the due share outside the site');
select is(pg_temp.status('d1'), 'paid_out 0', 'settle: the share is no longer owed');
select is((select kind || ' ' || amount_kobo || ' ' || note from public.sm_adjustment_settlements where order_id = (pg_temp.o('d1')).id), 'share 400000 Paid in cash at the depot', 'settle: the whole owed amount is stored as a share settlement with the note');
select is((select count(*)::int from public.sm_events where type = 'share_settled' and order_id = (pg_temp.o('d1')).id and data ->> 'reason' = 'Paid in cash at the depot' and (data ->> 'amount_kobo')::bigint = 400000), 1, 'settle: with an audit event');
select is(pg_temp.due_tile(), (select due from tile_before) - 400000, 'settle: it drops out of the admin due tile');
select is(pg_temp.mine('d1'), 'paid_out 0 0 400000', 'settle: the distributor sees it settled outside the site, never due');
select is(pg_temp.as_person('approved', format('select amount_kobo || '' '' || (payout_paid_on is null) from public.my_settlements where order_id = %L', (pg_temp.o('d1')).id)), '400000 true', 'settle: the distributor sees the settled amount');
select is((select string_agg(column_name::text, ',' order by ordinal_position) from information_schema.columns where table_schema = 'public' and table_name = 'my_settlements'), 'id,order_id,invoice_number,branch_name,amount_kobo,settled_at,payout_paid_on', 'and never the staff note');
select is(pg_temp.as_person('approved', 'select count(*) from public.sm_adjustment_settlements'), '0', 'the settlements table stays staff only');
select is(pg_temp.as_person('other', 'select count(*) from public.my_settlements'), '0', 'another distributor sees none of it');
select is(pg_temp.payout('e1', 'approved', pg_temp.line('d1', 1)) ->> 'error', 'ERR invalid_fields {"lines": "above_share"}', 'cap: a settled share cannot be paid again');
select is(pg_temp.settle('d1') ->> 'error', 'ERR nothing_to_settle', 'settle: nothing more to settle');
select is(pg_temp.j(format('select public.settle_sm_order(%L, %s, %L)', (pg_temp.o('d1')).id, (select v from d1_before), 'again')) ->> 'result', 'stale', 'settle: a repeat from the same screen is stale');
select is(pg_temp.mail_count('approved'), (select mails from tile_before), 'settle: no email');

select is(pg_temp.as_person('approved', format('select public.undo_sm_settlement(%L, %s, %L)', (pg_temp.s('d1', 'share')).id, pg_temp.v('d1'), 'x')), 'ERR not_allowed', 'undo: staff only');
select is(pg_temp.undo('d1', 'share', null) ->> 'error', 'ERR invalid_fields {"reason": "invalid"}', 'undo: a reason is required');
select is(pg_temp.j(format('select public.undo_sm_settlement(%L, %s, %L)', (pg_temp.s('d1', 'share')).id, pg_temp.v('d1') - 1, 'x')) ->> 'result', 'stale', 'undo: an old screen is refused');
create temp table d1_settlement as select (pg_temp.s('d1', 'share')).id as id, pg_temp.v('d1') as v;
select is(pg_temp.undo('d1', 'share', 'It was paid to someone else') ->> 'result', 'done', 'undo: staff undo the settlement');
select is(pg_temp.status('d1'), 'due 400000', 'undo: the owed amount is back to what it was before');
select is((select (undone_at is not null) || ' ' || undo_reason from public.sm_adjustment_settlements where id = (select id from d1_settlement)), 'true It was paid to someone else', 'undo: the row is kept, marked undone');
select is((select count(*)::int from public.sm_events where type = 'settlement_undone' and order_id = (pg_temp.o('d1')).id and data ->> 'reason' = 'It was paid to someone else'), 1, 'undo: with an audit event');
select is(pg_temp.j(format('select public.undo_sm_settlement(%L, %s, %L)', (select id from d1_settlement), pg_temp.v('d1'), 'again')) ->> 'result', 'stale', 'undo: undoing again changes nothing');
select is(pg_temp.try(format('delete from public.sm_adjustment_settlements where id = %L', (select id from d1_settlement))), 'P0001 fixed_record', 'undo: rows are never deleted');
select is(pg_temp.try(format('update public.sm_adjustment_settlements set amount_kobo = 1 where id = %L', (select id from d1_settlement))), 'P0001 fixed_record', 'and their amounts never change');
select is(pg_temp.mine('d1'), 'due 400000 0 0', 'undo: the distributor sees the share due again');
select is(pg_temp.mail_count('approved'), (select mails from tile_before), 'undo: no email');
select is(pg_temp.payout('e2', 'approved', pg_temp.line('d1', 400001)) ->> 'error', 'ERR invalid_fields {"lines": "above_share"}', 'cap: nothing above the amount due is payable');
select is(pg_temp.payout('e3', 'approved', pg_temp.line('d1', 400000)) ->> 'total_kobo', '400000', 'cap: the amount due is payable');

select is(pg_temp.new_order('k1', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order k1');
select is(pg_temp.deliver('k1') ->> 'result', 'done', 'k1 delivered');
select is(pg_temp.pay('k1', 'FT-K1') ->> 'share_status', 'due', 'k1 due');
select is(pg_temp.payout('pk', 'approved', pg_temp.line('k1', 400000)) ->> 'result', 'done', 'k1 paid out');
select is(pg_temp.ret('k1') ->> 'result', 'done', 'a return leaves a ₦4,000 adjustment');
select is(pg_temp.settle('k1', 'Ada paid it back') ->> 'result', 'done', 'sequence: the held adjustment is settled outside the site');
select is((select kind || ' ' || amount_kobo from public.sm_adjustment_settlements where order_id = (pg_temp.o('k1')).id), 'adjustment 400000', 'a held adjustment is stored as before (Settled by hand rows keep their meaning)');
select is(pg_temp.mine('k1'), 'paid_out 0 400000 0', 'the distributor sees the adjustment settled');
select is(pg_temp.as_staff(format('select has_settlement from public.admin_sm_payout_history where id = %L', (pg_temp.p('pk')).id)), 'true', 'the payout is locked');
select is(pg_temp.void('pk', 'not_received') ->> 'error', 'ERR settled_by_hand', 'lock: voiding the payout is refused while the settlement is active');
select is(pg_temp.void('pk', 'received') ->> 'error', 'ERR settled_by_hand', 'lock: either way');
select is(pg_temp.j(format('select public.void_sm_return(%L, %s, %L)', (select id from public.sm_returns where order_id = (pg_temp.o('k1')).id), pg_temp.v('k1'), 'x')) ->> 'error', 'ERR settled_by_hand', 'lock: voiding the return is refused');
select is(pg_temp.undo('k1', 'adjustment', 'The cash never arrived') ->> 'result', 'done', 'sequence: the settlement is undone');
select is(pg_temp.status('k1'), 'adjusted -400000', 'the adjustment is held again, as before the settlement');
select is(pg_temp.as_staff(format('select has_settlement from public.admin_sm_payout_history where id = %L', (pg_temp.p('pk')).id)), 'false', 'the lock is gone');
select is(pg_temp.j(format('select public.void_sm_return(%L, %s, %L)', (select id from public.sm_returns where order_id = (pg_temp.o('k1')).id), pg_temp.v('k1'), 'Counted wrong')) ->> 'result', 'done', 'sequence: the return can be voided again');
select is(pg_temp.status('k1'), 'paid_out 0', 'and the share is paid out in full');
create temp table pk_mails as select pg_temp.mail_count('approved') as n;
select is(pg_temp.void('pk', 'not_received', 'Never left the bank') ->> 'result', 'done', 'sequence: the payout can be voided: did not get this money');
select is(pg_temp.status('k1'), 'due 400000', 'did not get: the share is due again');
select is(pg_temp.mail_count('approved'), (select n from pk_mails) + 1, 'did not get: one email');
select is(pg_temp.mail('pk', 'payout_voided') like 'Dear Ada approved,%Charis withdrew the payout of ₦4,000.00%', true, 'and it is the existing neutral payout_voided email');
select is(pg_temp.payout('pk2', 'approved', pg_temp.line('k1', 400000)) ->> 'total_kobo', '400000', 'void after a settlement leaves nothing stuck: the due share is payable');

select is(pg_temp.new_order('g1', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order g1');
select is(pg_temp.pay('g1', 'FT-G1') ->> 'share_status', 'due', 'g1 due');
select is(pg_temp.new_order('g2', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order g2');
select is(pg_temp.pay('g2', 'FT-G2') ->> 'share_status', 'due', 'g2 due');
select is(pg_temp.payout('pg', 'approved', pg_temp.line('g1', 400000) || pg_temp.line('g2', 400000)) ->> 'result', 'done', 'one payout for both');
create temp table pg_mails as select pg_temp.mail_count('approved') as n;
select is(pg_temp.as_person('approved', format('select public.void_payout_outcome(%L, 1, %L, ''received'')', (pg_temp.p('pg')).id, 'x')), 'ERR not_allowed', 'got the money: a distributor cannot void');
select is(pg_temp.void('pg', 'received', null) ->> 'error', 'ERR invalid_fields {"reason": "invalid"}', 'got the money: a reason is required');
select is(pg_temp.void('pg', 'maybe') ->> 'error', 'ERR invalid_fields {"outcome": "required"}', 'a void needs one of the two choices');
select is(pg_temp.void('pg', null) ->> 'error', 'ERR invalid_fields {"outcome": "required"}', 'and no choice is refused');
select is(pg_temp.j(format('select public.void_payout_outcome(%L, 0, %L, ''received'')', (pg_temp.p('pg')).id, 'x')) ->> 'result', 'stale', 'got the money: an old screen is refused');
select is(pg_temp.void('pg', 'received', 'Recorded twice; the bank sent it once') ->> 'result', 'done', 'got the money: staff void the payout record');
select is(pg_temp.status('g1') || ' / ' || pg_temp.status('g2'), 'paid_out 0 / paid_out 0', 'got the money: the owed amount is unchanged and the shares stay settled');
select is((select string_agg(kind || ' ' || amount_kobo || ' ' || note, ' | ') from public.sm_adjustment_settlements where payout_id = (pg_temp.p('pg')).id),
  'share 400000 Settled outside the site: payout voided, they kept the money. Recorded twice; the bank sent it once | share 400000 Settled outside the site: payout voided, they kept the money. Recorded twice; the bank sent it once',
  'got the money: each line is settled outside the site with the reason, in the same transaction');
select is((select count(*)::int from public.sm_events where type = 'payout_voided' and payout_id = (pg_temp.p('pg')).id and data ->> 'kept_money' = 'true'), 1, 'got the money: with an audit event');
select is((select count(*)::int from public.sm_events where type = 'share_settled' and payout_id = (pg_temp.p('pg')).id), 2, 'and one for each settled share');
select is(pg_temp.mail_count('approved'), (select n from pg_mails), 'got the money: no email');
select is(pg_temp.as_person('approved', format('select count(*) from public.my_payouts where id = %L', (pg_temp.p('pg')).id)), '0', 'got the money: the payout leaves Paid to you');
select is(pg_temp.as_person('approved', format('select count(*) from public.my_voided_payouts where id = %L', (pg_temp.p('pg')).id)), '0', 'and is not shown as withdrawn');
select is(pg_temp.as_person('approved', format('select string_agg(amount_kobo || '' '' || payout_paid_on, '','') from public.my_settlements where order_id in (%L, %L)', (pg_temp.o('g1')).id, (pg_temp.o('g2')).id)), '400000 2026-10-01,400000 2026-10-01', 'the distributor sees both shares settled outside the site, with the payout date');
select is(pg_temp.mine('g1'), 'paid_out 0 0 400000', 'and never as due');
select is(pg_temp.as_staff(format('select (voided_at is not null and kept_money)::text from public.admin_sm_payout_history where id = %L', (pg_temp.p('pg')).id)), 'true', 'staff see the void as kept money');
select is(pg_temp.undo('g1', 'share', 'They did not keep it after all') ->> 'result', 'done', 'got the money, then undo of that settlement');
select is(pg_temp.status('g1') || ' / ' || pg_temp.status('g2'), 'due 400000 / paid_out 0', 'gives that share due again, and only that one');
select is(pg_temp.as_person('approved', format('select void_reason || '' '' || part_settled from public.my_voided_payouts where id = %L', (pg_temp.p('pg')).id)), 'Recorded twice; the bank sent it once true', 'partial undo: the distributor now sees the payout as voided, with its reason, marked part settled');
select is(pg_temp.as_person('approved', format('select string_agg(invoice_number, '','') from public.my_settlements where order_id in (%L, %L)', (pg_temp.o('g1')).id, (pg_temp.o('g2')).id)), (pg_temp.o('g2')).invoice_number, 'partial undo: the line still settled stays under Settled outside the site');
select is(pg_temp.mine('g1') || ' / ' || pg_temp.mine('g2'), 'due 400000 0 0 / paid_out 0 0 400000', 'partial undo: one share due again, the other still settled');
select is(pg_temp.as_staff(format('select kept_money || '' '' || kept_part_undone from public.admin_sm_payout_history where id = %L', (pg_temp.p('pg')).id)), 'true true', 'partial undo: staff see that they kept part of it');
select is(pg_temp.undo('g2', 'share', 'Neither') ->> 'result', 'done', 'the second settlement is undone too');
select is(pg_temp.as_person('approved', format('select void_reason || '' '' || part_settled from public.my_voided_payouts where id = %L', (pg_temp.p('pg')).id)), 'Recorded twice; the bank sent it once false', 'then it reads as an ordinary voided payout');
select is(pg_temp.as_staff(format('select kept_money::text from public.admin_sm_payout_history where id = %L', (pg_temp.p('pg')).id)), 'false', 'and staff see it as an ordinary void: kept_money counts active settlements only');
select is(pg_temp.payout('pg2', 'approved', pg_temp.line('g1', 400000) || pg_temp.line('g2', 400000)) ->> 'total_kobo', '800000', 'and both shares are payable');

select is(pg_temp.new_order('h1', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order h1');
select is(pg_temp.deliver('h1') ->> 'result', 'done', 'h1 delivered');
select is(pg_temp.pay('h1', 'FT-H1') ->> 'share_status', 'due', 'h1 due');
select is(pg_temp.payout('x1', 'approved', pg_temp.line('h1', 400000)) ->> 'result', 'done', 'h1 paid out');
select is(pg_temp.ret('h1') ->> 'result', 'done', 'a return leaves h1 with a ₦4,000 adjustment');
select is(pg_temp.new_order_n('h2', '00000000-0000-4000-8000-0000000000f1', 2) ->> 'result', 'done', 'order h2 of 2 cartons');
select is(pg_temp.j(format('select public.record_sm_payment(%L, %s, ''transfer'', %L, 4800000, %L, null, null, null, null, null, null, null, null, null, null, true, null)', (pg_temp.o('h2')).id, pg_temp.v('h2'), '2026-10-01', 'FT-H2')) ->> 'share_status', 'due', 'h2 due');
select is(pg_temp.payout('x2', 'approved', pg_temp.line('h2', 800000) || pg_temp.line('h1', -400000)) ->> 'total_kobo', '400000', 'a payout takes the adjustment off h2''s share');
select is(pg_temp.void('x2', 'received', 'Duplicate record') ->> 'result', 'done', 'got the money: a payout carrying an adjustment line is voided');
select is((select kind || ' ' || amount_kobo from public.sm_adjustment_settlements where order_id = (pg_temp.o('h1')).id and payout_id = (pg_temp.p('x2')).id), 'adjustment 400000', 'the adjustment line is settled as an adjustment');
select is(right(pg_temp.status('h1'), 2) || ' / ' || pg_temp.status('h2'), ' 0 / paid_out 0', 'and nothing becomes owed either way');

select is(pg_temp.new_order_n('u1', '00000000-0000-4000-8000-0000000000f1', 3) ->> 'result', 'done', 'order u1 of 3 cartons');
select is(pg_temp.j(format('select public.mark_sm_delivered(%L, %s, %L, %L, %L, null, null)', (pg_temp.o('u1')).id, pg_temp.v('u1'), '2026-10-01', 'Store keeper', '{"1": 3}')) ->> 'result', 'done', 'u1 delivered');
select is(pg_temp.j(format('select public.record_sm_payment(%L, %s, ''transfer'', %L, 7200000, %L, null, null, null, null, null, null, null, null, null, null, true, null)', (pg_temp.o('u1')).id, pg_temp.v('u1'), '2026-10-01', 'FT-U1')) ->> 'share_status', 'due', 'u1 paid; its share of ₦12,000 is due');
select is(pg_temp.payout('pu', 'approved', pg_temp.line('u1', 1200000)) ->> 'result', 'done', 'u1 paid out');
select is(pg_temp.ret('u1') ->> 'result', 'done', 'a return leaves a ₦4,000 adjustment');
select is(pg_temp.void('pu', 'received') ->> 'result', 'done', 'the payout record is voided: they kept the money');
select is(pg_temp.status('u1'), 'adjusted -400000', 'the adjustment is still held');
select is(pg_temp.settle('u1', 'Paid back') ->> 'result', 'done', 'and then settled outside the site');
select is(pg_temp.status('u1'), 'paid_out 0', 'nothing owed');
select is(pg_temp.undo('u1', 'share') ->> 'error', 'ERR undo_later_first', 'undo: an undo that would show more than the share as due is refused');
select is(pg_temp.status('u1'), 'paid_out 0', 'and changes nothing');
select is(pg_temp.undo('u1', 'adjustment') ->> 'result', 'done', 'undo the later settlement first');
select is(pg_temp.status('u1'), 'adjusted -400000', 'the adjustment is held again');
select is(pg_temp.undo('u1', 'share') ->> 'result', 'done', 'then the earlier one');
select is(pg_temp.status('u1'), 'due 800000', 'the share (₦8,000 after the return) is due, never more');
select is(pg_temp.payout('pu2', 'approved', pg_temp.line('u1', 800000)) ->> 'total_kobo', '800000', 'and payable');

select is(pg_temp.new_order('v1', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order v1, not yet delivered');
select is(pg_temp.pay('v1', 'FT-V1') ->> 'share_status', 'due', 'paid in advance, so its share is due');
select is(pg_temp.settle('v1') ->> 'result', 'done', 'v1 settled outside the site');
select is(pg_temp.j(format('select public.cancel_sm_order(%L, %s, %L, %L, null, true)', (pg_temp.o('v1')).id, pg_temp.v('v1'), 'x', '2026-10-01')) ->> 'error', 'ERR settled_by_hand', 'lock: cancelling a settled order is refused, as after a payout');
select is(pg_temp.j(format('select public.set_sm_delivery_charge(%L, %s, 100000, 100000, %L, null)', (pg_temp.o('v1')).id, pg_temp.v('v1'), 'x')) ->> 'error', 'ERR settled_by_hand', 'lock: changing the delivery charge of a settled order is refused, as after a payout');
select is(pg_temp.status('v1'), 'paid_out 0', 'so the settled share never turns into an adjustment');
select is(pg_temp.undo('v1', 'share') ->> 'result', 'done', 'after an undo');
select is(pg_temp.j(format('select public.set_sm_delivery_charge(%L, %s, 100000, 100000, %L, null)', (pg_temp.o('v1')).id, pg_temp.v('v1'), 'x')) ->> 'result', 'done', 'the delivery charge can be changed again');
select is(pg_temp.status('v1'), 'due 300000', 'and the lower share is due');

select is(pg_temp.new_order('z1', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order z1');
select is(pg_temp.deliver('z1') ->> 'result', 'done', 'z1 delivered');
select is(pg_temp.pay('z1', 'FT-Z1') ->> 'share_status', 'due', 'z1 due');
select is(pg_temp.payout('pz', 'approved', pg_temp.line('z1', 400000)) ->> 'result', 'done', 'z1 paid out');
select is(pg_temp.ret('z1') ->> 'result', 'done', 'a return leaves a ₦4,000 adjustment');
select is(pg_temp.settle('z1') ->> 'result', 'done', 'the adjustment is settled');
select is(pg_temp.j(format('select public.correct_payout(%L, 1, %L, %L, ''transfer'', null, %L)', (pg_temp.p('pz')).id, pg_temp.line('z1', 400000), '2026-10-01', 'wrong reference')) ->> 'error', 'ERR settled_by_hand', 'lock: correcting the payout is refused while the settlement is active');
select is(pg_temp.undo('z1', 'adjustment') ->> 'result', 'done', 'the settlement is undone');
select is(pg_temp.j(format('select public.correct_payout(%L, 1, %L, %L, ''transfer'', %L, %L)', (pg_temp.p('pz')).id, pg_temp.line('z1', 400000), '2026-10-01', 'FT-NEW', 'wrong reference')) ->> 'result', 'done', 'and then the payout can be corrected');
select is(pg_temp.status('z1'), 'adjusted -400000', 'with the adjustment still held');

select is(pg_temp.new_order('y1', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order y1');
select is(pg_temp.deliver('y1') ->> 'result', 'done', 'y1 delivered');
select is(pg_temp.pay('y1', 'FT-Y1') ->> 'share_status', 'due', 'y1 due');
select is(pg_temp.settle('y1') ->> 'result', 'done', 'y1 settled outside the site');
select is(pg_temp.j(format('select public.undo_sm_delivery(%L, %s, %L)', (pg_temp.o('y1')).id, pg_temp.v('y1'), 'wrong day')) ->> 'result', 'done', 'undoing the delivery of a settled order is allowed (it can only raise the share)');
select is(pg_temp.status('y1'), 'paid_out 0', 'and leaves it settled');
select is(pg_temp.j(format('select public.change_sm_order(%L, %s, %L, %L)', (pg_temp.o('y1')).id, pg_temp.v('y1'), '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 3}]', 'x')) ->> 'error', 'ERR money_recorded', 'changing the lines is already refused (money is recorded)');
select is(pg_temp.new_order('y2', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order y2');
select is(pg_temp.deliver('y2') ->> 'result', 'done', 'y2 delivered');
select is(pg_temp.pay('y2', 'FT-Y2') ->> 'share_status', 'due', 'y2 due');
select is(pg_temp.settle('y2') ->> 'result', 'done', 'y2 settled outside the site');
select is(pg_temp.ret('y2') ->> 'result', 'done', 'a return after the settlement');
select is(pg_temp.status('y2'), 'adjusted -400000', 'leaves an adjustment, as a return after a payout does');

select is(pg_temp.new_order('w1', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order w1');
select is(pg_temp.deliver('w1') ->> 'result', 'done', 'w1 delivered');
select is(pg_temp.pay('w1', 'FT-W1') ->> 'share_status', 'due', 'w1 due');
select is(pg_temp.settle('w1') ->> 'result', 'done', 'w1 settled outside the site');
select is(pg_temp.j(format('select public.void_sm_payment(%L, %s, %L)', (select id from public.sm_payments where order_id = (pg_temp.o('w1')).id), pg_temp.v('w1'), 'bounced')) ->> 'result', 'done', 'the supermarket payment bounces');
select is(pg_temp.status('w1'), 'paid_out 0', 'a settled share does not turn into an adjustment when the payment is removed');
select is(pg_temp.j(format('select public.write_off_sm_order(%L, %s, %L)', (pg_temp.o('w1')).id, pg_temp.v('w1'), 'shop closed')) ->> 'result', 'done', 'the debt is written off');
select is(pg_temp.status('w1'), 'paid_out 0', 'still nothing owed either way');
select is(pg_temp.undo('w1', 'share') ->> 'result', 'done', 'undo the settlement on the written-off order');
select is(pg_temp.status('w1'), 'forfeited 0', 'forfeit rule: a written-off share is never due again');

select is(pg_temp.new_order('b1', '00000000-0000-4000-8000-0000000000f2') ->> 'result', 'done', 'order b1 for the other distributor');
select is(pg_temp.deliver('b1') ->> 'result', 'done', 'b1 delivered');
select is(pg_temp.pay('b1', 'FT-B1') ->> 'share_status', 'due', 'b1 due');
select is(pg_temp.settle('b1') ->> 'result', 'done', 'b1 settled outside the site');
select is(pg_temp.j(format('select public.set_branch_distributor(%L, null, %L, %s, 0)', '00000000-0000-4000-8000-0000000000f2', 'shop sold', (select version from public.sm_branches where outlet_id = '00000000-0000-4000-8000-0000000000f2'))) ->> 'forfeited', '0', 'forfeit figure: the branch is unlinked, and the settled share is not counted as unpaid or forfeited');
select is(pg_temp.status('b1'), 'paid_out 0', 'unlinking leaves the settled share settled');
select is(pg_temp.undo('b1', 'share') ->> 'result', 'done', 'undo the settlement after the unlink');
select is(pg_temp.status('b1'), 'forfeited 0', 'forfeit rule: an unlinked distributor''s share is never due again');

select is(pg_temp.new_order('c1', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order c1');
select is(pg_temp.pay('c1', 'FT-C1') ->> 'share_status', 'due', 'c1 due');
create temp table preview_before as select pg_temp.as_staff(format('select public.admin_sm_forfeit_preview(%L)', (pg_temp.dist('approved')).id))::jsonb as p;
select is(pg_temp.settle('c1') ->> 'result', 'done', 'c1 settled outside the site');
select is(pg_temp.as_staff(format('select public.admin_sm_forfeit_preview(%L)', (pg_temp.dist('approved')).id))::jsonb,
  jsonb_build_object('count', ((select p from preview_before) ->> 'count')::int - 1, 'total_kobo', ((select p from preview_before) ->> 'total_kobo')::bigint - 400000), 'forfeit figure: the close preview no longer counts the settled share');
select is(pg_temp.j(format('select public.close_distributor(%L, %s, %L, null)', (pg_temp.dist('approved')).id, (pg_temp.dist('approved')).version, 'Closed')) ->> 'result', 'done', 'the distributor is closed');
select is(pg_temp.status('c1'), 'paid_out 0', 'closing leaves the settled share settled');
select is(pg_temp.undo('c1', 'share') ->> 'result', 'done', 'undo the settlement after the close');
select is(pg_temp.status('c1'), 'forfeited 0', 'forfeit rule: a closed distributor''s share is never due again');

select is((select count(*)::int from public.sm_orders o where private.sm_owed(o) > 0 and (private.sm_owed(o) > private.sm_share(o) - private.sm_paid_out(o.id) - private.sm_settled(o.id) or private.sm_owed(o) > private.sm_share(o))),
  0, 'no order shows more as due than the payout cap allows, or more than its share');
select is((select count(*)::int from public.sm_orders o where o.distributor_id is not null and ((private.sm_owed(o) > 0) <> (private.sm_share_status(o) = 'due') or (private.sm_owed(o) < 0) <> (private.sm_share_status(o) = 'adjusted'))),
  0, 'an amount is owed only when the status says due, and below 0 only when it says adjusted');
select is((select count(*)::int from public.sm_adjustment_settlements where amount_kobo <= 0), 0, 'every settlement amount is above 0; its kind gives the direction');
select is(pg_temp.as_person('other', 'select count(*) from public.my_sm_shares where owed_kobo > share_kobo or settled_kobo < 0 or settled_outside_kobo < 0 or (owed_kobo > 0 and share_status <> ''due'')'), '0', 'what a distributor sees never shows more than the share, a negative settlement, or a due amount on a share that is not due');

select is(
  (select string_agg(proname::text, ',' order by proname) from pg_proc p where pronamespace = 'public'::regnamespace and proname in ('settle_sm_order', 'undo_sm_settlement', 'void_payout_outcome', 'void_payout', 'settle_sm_adjustment') and has_function_privilege('authenticated', p.oid, 'execute')),
  'settle_sm_adjustment,settle_sm_order,undo_sm_settlement,void_payout,void_payout_outcome', 'the new functions and the old ones are callable when signed in');
select is((select count(*)::int from pg_proc p where pronamespace = 'public'::regnamespace and proname in ('settle_sm_order', 'undo_sm_settlement', 'void_payout_outcome') and has_function_privilege('anon', p.oid, 'execute')), 0, 'and not when signed out');
select is((select relrowsecurity from pg_class where oid = 'public.sm_adjustment_settlements'::regclass), true, 'RLS stays on for the settlements table');

select * from finish();
rollback;
