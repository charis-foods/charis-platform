begin;
\ir helpers/world.psql
set constraints all deferred;

select pg_temp.lock();
select pg_temp.set_account();
update public.variant_prices set price_kobo = 2000000 where variant_id = '00000000-0000-4000-8000-000000000b01';
update public.variant_mm_prices set price_kobo = 2000000 where variant_id = '00000000-0000-4000-8000-000000000b01';
update public.distributors set trusted_phone = '08031234567', approval_status = 'approved' where email in ('approved@pgtap.test', 'other@pgtap.test');

insert into public.outlet_towns (id, state, name, slug, created_at, updated_at) values ('00000000-0000-4000-8000-0000000000e1', 'Rivers', 'Testtown', 'testtown', now(), now());
insert into public.outlets (id, name, branch_label, town_id, address, phone_e164, status, created_at, updated_at) values
  ('00000000-0000-4000-8000-0000000000f1', 'Wide Choice', 'Ada-George', '00000000-0000-4000-8000-0000000000e1', '1 Ada-George Road', '+2348010000001', 'draft', now(), now());

create function pg_temp.j(q text) returns jsonb language plpgsql as $$
declare r text;
begin
  update pg_temp.clock set at = at + interval '1 second' where true;
  r := pg_temp.as_staff(q);
  update pg_temp.clock set at = at + interval '1 second' where true;
  set constraints all immediate;
  set constraints all deferred;
  if r like 'ERR%' then return jsonb_build_object('error', r); end if;
  return r::jsonb;
end $$;
create function pg_temp.o(n text) returns public.sm_orders language sql as $$ select o from public.sm_orders o where o.idempotency_key = md5(n)::uuid $$;
create function pg_temp.v(n text) returns int language sql as $$ select (pg_temp.o(n)).version $$;
create function pg_temp.status(n text) returns text language sql as $$ select private.sm_share_status(o) || ' ' || private.sm_owed(o) from public.sm_orders o where o.id = (pg_temp.o(n)).id $$;
create function pg_temp.new_order(n text, qty int) returns jsonb language sql as $$
  select pg_temp.j(pg_temp.sm_order_sql(md5(n)::uuid, (select id from public.sm_accounts where name = 'Wide Choice Supermarket'), '00000000-0000-4000-8000-0000000000f1',
    jsonb_build_array(jsonb_build_object('variant_id', '00000000-0000-4000-8000-000000000b01', 'qty', qty)), 0, 0))
$$;
create function pg_temp.deliver(n text, qty int) returns jsonb language sql as $$
  select pg_temp.j(format('select public.mark_sm_delivered(%L, %s, %L, %L, %L, null, null)', (pg_temp.o(n)).id, pg_temp.v(n), '2026-10-01', 'Store keeper', jsonb_build_object('1', qty)))
$$;
create function pg_temp.pay(n text, ref text, amount bigint) returns jsonb language sql as $$
  select pg_temp.j(format('select public.record_sm_payment(%L, %s, ''transfer'', %L, %s, %L, null, null, null, null, null, null, null, null, null, null, true, null)',
    (pg_temp.o(n)).id, pg_temp.v(n), '2026-10-01', amount, ref))
$$;
create function pg_temp.ret(n text) returns jsonb language sql as $$
  select pg_temp.j(format('select public.record_sm_return(%L, %s, 1, 1, %L, %L)', (pg_temp.o(n)).id, pg_temp.v(n), 'damaged', 'Return of 1 carton'))
$$;
create function pg_temp.payout(key text, lines jsonb) returns jsonb language sql as $$
  select pg_temp.j(format('select public.record_payout(%L, %L, %L, ''08031234567'', true, null, %L, ''2026-10-01'', ''transfer'', %L)', md5(key)::uuid, (pg_temp.dist('approved')).id, lines,
    '{"bank_name": "GTBank", "account_name": "Ada", "account_number": "0123456789"}', 'REF-' || key))
$$;
create function pg_temp.line(n text, amount bigint) returns jsonb language sql as $$ select jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o(n)).id, 'amount', amount)) $$;
create function pg_temp.p(key text) returns public.distributor_payouts language sql as $$ select p from public.distributor_payouts p where p.idempotency_key = md5(key)::uuid $$;
create function pg_temp.mails() returns int language sql as $$ select count(*)::int from public.notification_jobs where distributor_id = (pg_temp.dist('approved')).id and template = 'share_due' $$;
create function pg_temp.last() returns public.notification_jobs language sql as $$
  select j from public.notification_jobs j where j.distributor_id = (pg_temp.dist('approved')).id and j.template = 'share_due' order by j.seq desc limit 1
$$;
create function pg_temp.net_shown() returns bigint language sql as $$
  select (pg_temp.as_person('approved', 'select greatest(coalesce(sum(owed_kobo), 0), 0) from public.my_sm_shares where share_status in (''due'', ''adjusted'')'))::bigint
$$;
create function pg_temp.undo(n text) returns jsonb language sql as $$
  select pg_temp.j(format('select public.undo_sm_settlement(%L, %s, %L)', (select s.id from public.sm_adjustment_settlements s where s.order_id = (pg_temp.o(n)).id and s.kind = 'share' and s.undone_at is null), pg_temp.v(n), 'not kept'))
$$;
create function pg_temp.voided() returns text language sql as $$
  select pg_temp.as_person('approved', format('select total_kobo || '' '' || part_settled || '' '' || settled_kobo from public.my_voided_payouts where id = %L', (pg_temp.p('pq')).id))
$$;

select is(pg_temp.j(format('select public.save_sm_account(null, %L, null, false)', jsonb_build_object('name', 'Wide Choice Supermarket', 'billing_mode', 'head_office',
  'contact_name', 'Mr Obi', 'phone', '0801 000 0009', 'billing_address', '5 Trans Amadi', 'state', 'Rivers'))) ->> 'result', 'done', 'an account');
select is(pg_temp.j(format('select public.add_sm_branch(%L, %L, %L, 1, false)', (select id from public.sm_accounts), '00000000-0000-4000-8000-0000000000f1', (pg_temp.dist('approved')).id)) ->> 'result', 'done', 'a branch for the distributor');
select is(pg_temp.j(format('select public.set_sm_price(%L, 2400000, null)', '00000000-0000-4000-8000-000000000b01')) ->> 'result', 'done', 'a ₦4,000 margin a carton');

select is(pg_temp.new_order('a1', 1) ->> 'result', 'done', 'order a1');
select is(pg_temp.deliver('a1', 1) ->> 'result', 'done', 'a1 delivered');
select is(pg_temp.pay('a1', 'FT-A1', 2400000) ->> 'share_status', 'due', 'a1 paid; ₦4,000 due');
select is(((pg_temp.last()).payload ->> 'due_kobo')::bigint, 400000::bigint, 'the email states ₦4,000');
select is(pg_temp.payout('p1', pg_temp.line('a1', 400000)) ->> 'result', 'done', 'a1 paid out');
select is(pg_temp.ret('a1') ->> 'result', 'done', 'a carton of a1 comes back after the payout');
select is(pg_temp.status('a1'), 'adjusted -400000', 'so ₦4,000 is owed back');
select is(pg_temp.new_order('a2', 1) ->> 'result', 'done', 'order a2');
select is(pg_temp.deliver('a2', 1) ->> 'result', 'done', 'a2 delivered');
select is(pg_temp.pay('a2', 'FT-A2', 2400000) ->> 'share_status', 'due', 'a2 paid; ₦4,000 due');
select is(private.sm_due_total((pg_temp.dist('approved')).id), 0::bigint, 'item 1: the net is ₦4,000 due less ₦4,000 owed back, so ₦0');
select is(pg_temp.mails(), 1, 'item 1: an adjustment as large as the due share means no money-due email');
select is(private.job_still_true(pg_temp.last()), false, 'and the earlier ₦4,000 email is no longer sent');

select is(pg_temp.new_order('a3', 2) ->> 'result', 'done', 'order a3 for two cartons');
select is(pg_temp.deliver('a3', 2) ->> 'result', 'done', 'a3 delivered');
select is(pg_temp.pay('a3', 'FT-A3', 4800000) ->> 'share_status', 'due', 'a3 paid; ₦8,000 due');
select is(pg_temp.mails(), 2, 'item 1: with a smaller adjustment there is an email');
select is(((pg_temp.last()).payload ->> 'due_kobo')::bigint, 800000::bigint, 'item 1: it states the net: ₦12,000 due less ₦4,000 owed back');
select is((pg_temp.last()).payload ->> 'text' like '%Charis now has ₦8,000.00 due to you from supermarket orders.%', true, 'in the owner-approved sentence');
select is(pg_temp.net_shown(), 800000::bigint, 'the same net the portal''s next payout line shows');
select is(private.job_still_true(pg_temp.last()), true, 'and it is true');
select is(pg_temp.ret('a3') ->> 'result', 'done', 'a carton of a3 comes back while its share is still due');
select is(pg_temp.status('a3'), 'due 400000', 'a3 is still due, now ₦4,000');
select is(private.job_still_true((select j from public.notification_jobs j where j.distributor_id = (pg_temp.dist('approved')).id and j.template = 'share_due' and (j.payload ->> 'due_kobo')::bigint = 800000 order by j.seq limit 1)), false, 'item 2: the ₦8,000 email is no longer true');
select is(pg_temp.mails(), 3, 'item 2: a fresh email is queued');
select is(((pg_temp.last()).payload ->> 'due_kobo')::bigint, 400000::bigint, 'item 2: with the new net, ₦4,000');
select is(private.job_still_true(pg_temp.last()), true, 'and that one is true');

select is(pg_temp.payout('pq', pg_temp.line('a2', 400000) || pg_temp.line('a3', 400000) || pg_temp.line('a1', -400000)) ->> 'result', 'done', 'one payout: two shares less the adjustment, ₦4,000');
select is(pg_temp.j(format('select public.void_payout_outcome(%L, %s, %L, ''received'')', (pg_temp.p('pq')).id, (pg_temp.p('pq')).version, 'kept')) ->> 'result', 'done', 'voided: they kept the money');
select is(pg_temp.undo('a2') ->> 'result', 'done', 'the a2 share settlement is undone');
select is(pg_temp.voided(), '400000 true 400000', 'item 3: share settlements only, capped at the payout total (₦4,000 of ₦8,000 in shares)');
select is(pg_temp.undo('a3') ->> 'result', 'done', 'the a3 share settlement is undone too, leaving only the adjustment settled');
select is(pg_temp.voided(), '400000 true 0', 'item 3: settled_kobo is ₦0, never below, so the portal uses the plain sentence');

insert into public.outlets (id, name, branch_label, town_id, address, phone_e164, status, created_at, updated_at) values
  ('00000000-0000-4000-8000-0000000000f2', 'Wide Choice', 'Rumuola', '00000000-0000-4000-8000-0000000000e1', '2 Rumuola Road', '+2348010000002', 'draft', now(), now());
select is(pg_temp.j(format('select public.add_sm_branch(%L, %L, %L, 2, false)', (select id from public.sm_accounts), '00000000-0000-4000-8000-0000000000f2', (pg_temp.dist('other')).id)) ->> 'result', 'done', 'round 2: a branch for another distributor');
create function pg_temp.order_for_other(n text, qty int) returns jsonb language sql as $$
  select pg_temp.j(pg_temp.sm_order_sql(md5(n)::uuid, (select id from public.sm_accounts where name = 'Wide Choice Supermarket'), '00000000-0000-4000-8000-0000000000f2',
    jsonb_build_array(jsonb_build_object('variant_id', '00000000-0000-4000-8000-000000000b01', 'qty', qty)), 0, 0))
$$;
create function pg_temp.pay_other(key text, lines jsonb) returns jsonb language sql as $$
  select pg_temp.j(format('select public.record_payout(%L, %L, %L, ''08031234567'', true, null, %L, ''2026-10-01'', ''transfer'', %L)', md5(key)::uuid, (pg_temp.dist('other')).id, lines,
    '{"bank_name": "GTBank", "account_name": "Ada", "account_number": "0123456789"}', 'REF-' || key))
$$;
create function pg_temp.others() returns int language sql as $$ select count(*)::int from public.notification_jobs where distributor_id = (pg_temp.dist('other')).id and template = 'share_due' $$;
create function pg_temp.other_last() returns public.notification_jobs language sql as $$
  select j from public.notification_jobs j where j.distributor_id = (pg_temp.dist('other')).id and j.template = 'share_due' order by j.seq desc limit 1
$$;
create function pg_temp.full(n text, qty int) returns text language sql as $$
  select concat_ws(' ', pg_temp.order_for_other(n, qty) ->> 'result', pg_temp.deliver(n, qty) ->> 'result', pg_temp.pay(n, 'FT-' || n, 2400000 * qty) ->> 'share_status')
$$;
create function pg_temp.ret_later(n text) returns text language plpgsql as $$
begin
  perform pg_temp.ret(n);
  return pg_temp.status(n);
end $$;

select is(pg_temp.full('o1', 2), 'done done due', 'round 2: o1 paid; ₦8,000 due');
select is(pg_temp.others(), 1, 'one email for ₦8,000');
select is(pg_temp.pay_other('r1', pg_temp.line('o1', 800000)) ->> 'result', 'done', 'o1 paid out');
select is(pg_temp.others(), 1, 'the net is ₦0, so nothing new');
select is(pg_temp.full('o2', 2), 'done done due', 'o2 paid; again ₦8,000 due');
select is(pg_temp.others(), 2, 'A: due, a payout, then a new equal share: one new email');
select is(((pg_temp.other_last()).payload ->> 'due_kobo')::bigint, 800000::bigint, 'for ₦8,000');
select is((pg_temp.other_last()).payload ->> 'text' like E'%A supermarket has paid its invoice ' || (pg_temp.o('o2')).invoice_number || ' in full. Charis now has ₦8,000.00 due to you%', true, 'naming the invoice that became due');
select is(pg_temp.pay_other('r2', pg_temp.line('o2', 800000)) ->> 'result', 'done', 'o2 paid out');
select is(pg_temp.j(format('select public.void_payout_outcome(%L, %s, %L, ''not_received'')', (pg_temp.p('r2')).id, (pg_temp.p('r2')).version, 'bounced')) ->> 'result', 'done', 'that payout is voided: not received');
select is(pg_temp.others(), 2, 'A: a not-received void that gives back the same net, with no payout since that email, queues nothing');
select is(pg_temp.full('o3', 2), 'done done due', 'o3 paid; the net is ₦16,000');
select is(pg_temp.others(), 3, 'a rise: one email');
update public.notification_jobs set status = 'sent', sent_at = now() where id = (pg_temp.other_last()).id;
select is(pg_temp.ret_later('o3'), 'due 400000', 'a carton of o3 comes back; the net falls to ₦12,000');
select is(pg_temp.others(), 4, 'A: after a sent ₦16,000, a fall to ₦12,000 sends a follow-up (owner, 6 December 2026)');
select is(((pg_temp.other_last()).payload ->> 'due_kobo')::bigint, 1200000::bigint, 'for ₦12,000');
select is((pg_temp.other_last()).payload ->> 'text' like E'Dear Ada other,\n\nCharis now has ₦12,000.00 due to you from supermarket orders.%', true, 'PM-6: a fall uses the generic first sentence, even though o3 is still due');
select is(pg_temp.ret_later('o1'), 'adjusted -400000', 'a carton of the paid-out o1 comes back: ₦4,000 owed back');
select is(pg_temp.others(), 5, 'A: a change through an adjusted order queues');
select is(((pg_temp.other_last()).payload ->> 'due_kobo')::bigint, 800000::bigint, 'for the net, ₦8,000');
select is(pg_temp.ret_later('o1'), 'adjusted -800000', 'the second carton of the already adjusted o1 comes back');
select is(pg_temp.others(), 6, 'A: one email');
select is(((pg_temp.other_last()).payload ->> 'due_kobo')::bigint, 400000::bigint, 'for the new net, ₦4,000');
select is((pg_temp.other_last()).payload ->> 'text' like E'Dear Ada other,\n\nCharis now has ₦4,000.00 due to you from supermarket orders.%', true, 'with the generic first sentence, since the order that changed is not due');
select is((select count(*)::int from public.notification_jobs where distributor_id = (pg_temp.dist('other')).id and template = 'share_due' and status = 'pending' and replaced_by is null), 1, 'the older unsent email is replaced');
select is(pg_temp.ret_later('o3'), 'nothing 0', 'the second carton of o3 comes back too');
select is(private.sm_due_total((pg_temp.dist('other')).id), 0::bigint, 'the net falls to ₦0');
select is(pg_temp.others(), 6, 'A: a fall to ₦0 sends nothing new');
select is(private.job_still_true(pg_temp.other_last()), false, 'and the unsent ₦4,000 email is not sent');

select is(pg_temp.full('o4', 1), 'done done due', 'round 3: o4 paid; the net rises to ₦4,000');
select is(pg_temp.others(), 6, 'no new email: the unsent ₦4,000 email already states the net');
select is(private.job_still_true(pg_temp.other_last()), true, 'and it is true again, so it is the one sent');
select is(pg_temp.pay_other('r4', pg_temp.line('o4', 400000)) ->> 'result', 'done', 'o4 paid out; the net is ₦0');
select is(pg_temp.others(), 6, 'nothing at ₦0');
select is(pg_temp.full('o5', 1), 'done done due', 'o5 paid; ₦4,000 due');
select is(pg_temp.others(), 7, 'one email for ₦4,000');
select is((pg_temp.other_last()).payload ->> 'text' like E'Dear Ada other,\n\nA supermarket has paid its invoice ' || (pg_temp.o('o5')).invoice_number || ' in full. Charis now has ₦4,000.00 due to you%', true, 'PM-6: a rise because o5 became due names its invoice');
select is(pg_temp.j(format('select public.void_payout_outcome(%L, %s, %L, ''received'')', (pg_temp.p('r4')).id, (pg_temp.p('r4')).version, 'recorded twice')) ->> 'result', 'done', 'the o4 payout is voided: they kept the money');
select is(private.sm_due_total((pg_temp.dist('other')).id), 400000::bigint, 'the net is unchanged at ₦4,000');
select is(pg_temp.others(), 7, 'ENGINEER-5: a kept-money void with an unchanged net sends no second email');
select is(pg_temp.full('o6', 1), 'done done due', 'o6 paid');
select is(pg_temp.full('o7', 1), 'done done due', 'o7 paid; the net is ₦12,000');
select is(pg_temp.others(), 9, 'two rises, two emails');
select is(pg_temp.pay_other('r6', pg_temp.line('o6', 400000)) ->> 'result', 'done', 'a partial payout covers o6 only');
select is(pg_temp.others(), 10, 'QA-8: a partial payout leaving ₦8,000 due sends one follow-up');
select is(((pg_temp.other_last()).payload ->> 'due_kobo')::bigint, 800000::bigint, 'for ₦8,000');
select is((pg_temp.other_last()).payload ->> 'text' like E'Dear Ada other,\n\nCharis now has ₦8,000.00 due%', true, 'with the generic sentence');
select is(pg_temp.j(format('select public.settle_sm_order(%L, %s, %L)', (pg_temp.o('o7')).id, pg_temp.v('o7'), 'Paid in cash')) ->> 'result', 'done', 'staff settle o7 outside the site while o5 stays due');
select is(pg_temp.others(), 11, 'QA-8: a direct settlement leaving ₦4,000 due sends one follow-up');
select is(((pg_temp.other_last()).payload ->> 'due_kobo')::bigint, 400000::bigint, 'for ₦4,000');

set constraints all deferred;
create temp table before_x as select pg_temp.mails() as n;
create function pg_temp.pay_raw(n text, ref text, amount bigint) returns jsonb language sql as $$
  select pg_temp.as_staff(format('select public.record_sm_payment(%L, %s, ''transfer'', %L, %s, %L, null, null, null, null, null, null, null, null, null, null, true, null)',
    (pg_temp.o(n)).id, pg_temp.v(n), '2026-10-01', amount, ref))::jsonb
$$;
select is(pg_temp.new_order('x1', 1) ->> 'result', 'done', 'order x1, deferred');
select is(pg_temp.pay_raw('x1', 'FT-X1A', 1000000) ->> 'share_status', 'pending', 'x1 part paid');
select is(pg_temp.pay_raw('x1', 'FT-X1B', 1400000) ->> 'share_status', 'due', 'x1 paid in full in a second statement');
select is(pg_temp.mails(), (select n from before_x), 'QA-3: with the triggers deferred nothing is queued before commit');
set constraints all immediate;
select is(pg_temp.mails(), (select n from before_x) + 1, 'QA-3: at commit time the two payments queue exactly one email');
select is(((pg_temp.last()).payload ->> 'due_kobo')::bigint, private.sm_due_total((pg_temp.dist('approved')).id), 'stating the net at that point');

select * from finish();
rollback;
