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
  ('00000000-0000-4000-8000-0000000000f1', 'Wide Choice', 'Ada-George', '00000000-0000-4000-8000-0000000000e1', '1 Ada-George Road', '+2348010000001', 'draft', now(), now()),
  ('00000000-0000-4000-8000-0000000000f2', 'Wide Choice Supermarket', 'Rumuola', '00000000-0000-4000-8000-0000000000e1', '2 Rumuola Road', '+2348010000002', 'draft', now(), now());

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
create function pg_temp.new_order(n text, outlet text) returns jsonb language sql as $$
  select pg_temp.j(pg_temp.sm_order_sql(md5(n)::uuid, (select id from public.sm_accounts where name = 'Wide Choice Supermarket'), outlet,
    '[{"variant_id": "00000000-0000-4000-8000-000000000b01", "qty": 1}]', 0, 0))
$$;
create function pg_temp.pay(n text, ref text, amount bigint default 2400000) returns jsonb language sql as $$
  select pg_temp.j(format('select public.record_sm_payment(%L, %s, ''transfer'', %L, %s, %L, null, null, null, null, null, null, null, null, null, null, true, null)',
    (pg_temp.o(n)).id, pg_temp.v(n), '2026-10-01', amount, ref))
$$;
create function pg_temp.payout(key text, who text, lines jsonb) returns jsonb language sql as $$
  select pg_temp.j(format('select public.record_payout(%L, %L, %L, ''08031234567'', true, null, %L, ''2026-10-01'', ''transfer'', %L)', md5(key)::uuid, (pg_temp.dist(who)).id, lines,
    '{"bank_name": "GTBank", "account_name": "Ada", "account_number": "0123456789"}', 'REF-' || key))
$$;
create function pg_temp.line(n text, amount bigint) returns jsonb language sql as $$ select jsonb_build_array(jsonb_build_object('order_id', (pg_temp.o(n)).id, 'amount', amount)) $$;
create function pg_temp.p(key text) returns public.distributor_payouts language sql as $$ select p from public.distributor_payouts p where p.idempotency_key = md5(key)::uuid $$;
create function pg_temp.mails(who text, template text) returns int language sql as $$ select count(*)::int from public.notification_jobs where distributor_id = (pg_temp.dist(who)).id and template = mails.template $$;
create function pg_temp.last(who text, template text) returns public.notification_jobs language sql as $$
  select j from public.notification_jobs j where j.distributor_id = (pg_temp.dist(who)).id and j.template = last.template order by j.seq desc limit 1
$$;

select is(private.sm_place('REVIEW Mart', 'REVIEW Mart', 'Rumuola'), 'REVIEW Mart, Rumuola', 'item 23: a branch named like its account is named once');
select is(private.sm_place('Wide Choice Supermarket', 'Wide Choice', null), 'Wide Choice Supermarket, Wide Choice', 'a different branch name is kept');
select is(private.sm_place('Mart', ' ', ''), 'Mart', 'empty parts are left out');

select is(pg_temp.j(format('select public.save_sm_account(null, %L, null, false)', jsonb_build_object('name', 'Wide Choice Supermarket', 'billing_mode', 'head_office',
  'contact_name', 'Mr Obi', 'phone', '0801 000 0009', 'billing_address', '5 Trans Amadi', 'state', 'Rivers'))) ->> 'result', 'done', 'an account');
select is(pg_temp.mails('approved', 'branch_linked'), 0, 'no link email before a branch is linked');
select is(pg_temp.j(format('select public.add_sm_branch(%L, %L, %L, 1, false)', (select id from public.sm_accounts), '00000000-0000-4000-8000-0000000000f1', (pg_temp.dist('approved')).id)) ->> 'result', 'done', 'a branch is linked to a distributor');
select is(pg_temp.mails('approved', 'branch_linked'), 1, 'item 24: the distributor is emailed that a branch is linked');
select is((pg_temp.last('approved', 'branch_linked')).payload ->> 'subject', 'A supermarket branch is linked to you', 'with a short subject');
select is((pg_temp.last('approved', 'branch_linked')).payload ->> 'text',
  E'Dear Ada approved,\n\nCharis has linked Wide Choice Supermarket, Wide Choice, Ada-George to you. Its orders, and your share of each, will show in the portal under My supermarkets.',
  'and short words naming the branch, with no bank details');
select is(((pg_temp.last('approved', 'branch_linked')).payload ->> 'path', (pg_temp.last('approved', 'branch_linked')).about)::text, '(/supermarkets,branch)', 'it links to My supermarkets');
select is(private.job_still_true(pg_temp.last('approved', 'branch_linked')), true, 'it is still true while the branch is linked');
select is(pg_temp.j(format('select public.add_sm_branch(%L, %L, %L, 2, false)', (select id from public.sm_accounts), '00000000-0000-4000-8000-0000000000f2', (pg_temp.dist('approved')).id)) ->> 'result', 'done', 'a second branch for the same distributor');
select is((select count(*)::int from public.notification_jobs where distributor_id = (pg_temp.dist('approved')).id and template = 'branch_linked' and replaced_by is null and status <> 'skipped'), 1, 'the newer link email replaces the older unsent one');
select is((pg_temp.last('approved', 'branch_linked')).payload ->> 'text' like '%Charis has linked Wide Choice Supermarket, Rumuola to you.%Branches linked to you now: Wide Choice Supermarket, Wide Choice, Ada-George; Wide Choice Supermarket, Rumuola.', true,
  'and it lists every branch linked now, so nothing is lost');
select is(pg_temp.j(format('select public.set_branch_distributor(%L, %L, %L, %s)', '00000000-0000-4000-8000-0000000000f2', (pg_temp.dist('other')).id, 'moved', (select version from public.sm_branches where outlet_id = '00000000-0000-4000-8000-0000000000f2'))) ->> 'result', 'done', 'the second branch moves to another distributor');
select is(private.job_still_true(pg_temp.last('approved', 'branch_linked')), false, 'the first distributor''s email about it is no longer true, so it is not sent');
select is(pg_temp.mails('other', 'branch_linked'), 1, 'and the new distributor is told');
select is(pg_temp.j(format('select public.set_branch_distributor(%L, null, %L, %s)', '00000000-0000-4000-8000-0000000000f2', 'shop sold', (select version from public.sm_branches where outlet_id = '00000000-0000-4000-8000-0000000000f2'))) ->> 'result', 'done', 'unlinking');
select is(pg_temp.mails('other', 'branch_linked'), 1, 'unlinking sends no link email');
select is(private.job_still_true(pg_temp.last('other', 'branch_linked')), false, 'and the unsent link email is not true any more');

select is(pg_temp.j(format('select public.set_sm_price(%L, 2400000, null)', '00000000-0000-4000-8000-000000000b01')) ->> 'result', 'done', 'a supermarket price giving a ₦4,000 margin');
select is(pg_temp.new_order('d1', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order d1');
select is(pg_temp.pay('d1', 'FT-D1A', 1000000) ->> 'share_status', 'pending', 'part paid: the share is pending');
select is(pg_temp.mails('approved', 'share_due'), 0, 'item 24: nothing is due, so no share email');
select is(pg_temp.pay('d1', 'FT-D1B', 1400000) ->> 'share_status', 'due', 'paid in full: the share is due');
select is(pg_temp.mails('approved', 'share_due'), 1, 'item 24: the distributor is emailed that money is due');
select is((pg_temp.last('approved', 'share_due')).payload ->> 'text',
  E'Dear Ada approved,\n\nA supermarket has paid its invoice ' || (pg_temp.o('d1')).invoice_number || E' in full. Charis now has ₦4,000.00 due to you from supermarket orders.\n\nCharis pays it into your payout account and will phone you to confirm this account before paying. Add your payout account under Profile in the portal so Charis can pay you.\n\nSee the details in the portal under My supermarkets.',
  'with short words, the amount due, how Charis pays, and no bank details');
select is(((pg_temp.last('approved', 'share_due')).payload ->> 'due_kobo')::bigint, 400000::bigint, 'it records the amount it states');
select is(private.job_still_true(pg_temp.last('approved', 'share_due')), true, 'it is true while that amount is due');
select is(pg_temp.new_order('d2', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order d2');
select is(pg_temp.pay('d2', 'FT-D2') ->> 'share_status', 'due', 'd2 paid in full');
select is((pg_temp.last('approved', 'share_due')).payload ->> 'text' like '%Charis now has ₦8,000.00 due to you%', true, 'the next email states the new total');
select is((select count(*)::int from public.notification_jobs where distributor_id = (pg_temp.dist('approved')).id and template = 'share_due' and replaced_by is null and status <> 'skipped'), 1, 'and replaces the older unsent one');
select is(pg_temp.payout('s1', 'approved', pg_temp.line('d1', 400000)) ->> 'result', 'done', 'd1 is paid out');
select is(private.job_still_true((select j from public.notification_jobs j where j.distributor_id = (pg_temp.dist('approved')).id and j.template = 'share_due' and (j.payload ->> 'due_kobo')::bigint = 800000 order by j.seq limit 1)), false, 'item 24: an email stating more than is now due is not sent');
select is(pg_temp.mails('approved', 'share_due'), 3, 'after the payout the net falls to ₦4,000 but stays above ₦0, so a follow-up is queued (owner, 6 December 2026)');
select is((pg_temp.last('approved', 'share_due')).payload ->> 'text' like E'Dear Ada approved,\n\nCharis now has ₦4,000.00 due to you from supermarket orders.%', true, 'with the generic first sentence, since no order became due');
select is(pg_temp.j(format('select public.void_payout_outcome(%L, %s, %L, ''not_received'')', (pg_temp.p('s1')).id, (pg_temp.p('s1')).version, 'never sent')) ->> 'result', 'done', 'the payout is voided, so d1 is due again');
select is(pg_temp.mails('approved', 'share_due'), 4, 'the net rises back to ₦8,000, which differs from the last email (₦4,000), so one more is queued');
update public.distributors set approval_status = 'closed' where email = 'other@pgtap.test';
select is(pg_temp.j(format('select public.add_sm_branch(%L, %L, %L, 1, false)', (select id from public.sm_accounts), '00000000-0000-4000-8000-0000000000f2', (pg_temp.dist('other')).id)) ->> 'error' is not null
  or pg_temp.mails('other', 'branch_linked') = 1, true, 'a distributor who is not approved is never sent a link email');

select is(private.contact_words(), ' on 08010000000 or help@pgtap.test', 'item 25: the contact words use the phone and email in settings');
select private.distributor_email(pg_temp.dist('approved'), 'phone_changed', 'phone', null, 'Your phone number was changed', E'Changed.\n\nIf this wasn''t you, contact Charis now.', '/profile', now());
select is((pg_temp.last('approved', 'phone_changed')).payload ->> 'text', E'Dear Ada approved,\n\nChanged.\n\nIf this wasn''t you, contact Charis now on 08010000000 or help@pgtap.test.', 'item 25: "contact Charis now" carries the phone and email');
select is(pg_temp.j(format('select public.trust_distributor_phone(%L, ''08125550000'', ''in_person'', ''checked'', %s)', (pg_temp.dist('approved')).id, (pg_temp.dist('approved')).version)) ->> 'result', 'done', 'staff mark a trusted phone');
select is((pg_temp.last('approved', 'phone_trusted')).payload ->> 'text' like '%If this wasn''t you, contact Charis now on 08010000000 or help@pgtap.test.', true, 'and that email carries them too');
update public.settings set contact_phone = null;
select is(private.contact_words(), ' at help@pgtap.test', 'only an email');
update public.settings set contact_phone = '08010000000', contact_email = null;
select is(private.contact_words(), ' on 08010000000', 'only a phone');
update public.settings set contact_phone = null;
select is(private.contact_words(), ' through foodsfromcharis.com/contact', 'neither: the contact page');

select is(pg_temp.new_order('g1', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order g1');
select is(pg_temp.pay('g1', 'FT-G1') ->> 'share_status', 'due', 'g1 due');
select is(pg_temp.new_order('g2', '00000000-0000-4000-8000-0000000000f1') ->> 'result', 'done', 'order g2');
select is(pg_temp.pay('g2', 'FT-G2') ->> 'share_status', 'due', 'g2 due');
select is(pg_temp.payout('pg', 'approved', pg_temp.line('g1', 400000) || pg_temp.line('g2', 400000)) ->> 'result', 'done', 'one payout for both');
select is(pg_temp.j(format('select public.void_payout_outcome(%L, %s, %L, ''received'')', (pg_temp.p('pg')).id, (pg_temp.p('pg')).version, 'kept')) ->> 'result', 'done', 'voided: they kept the money');
select is(pg_temp.j(format('select public.undo_sm_settlement(%L, %s, %L)', (select s.id from public.sm_adjustment_settlements s where s.order_id = (pg_temp.o('g1')).id and s.undone_at is null), pg_temp.v('g1'), 'not kept')) ->> 'result', 'done', 'one settlement is undone');
select is(pg_temp.as_person('approved', format('select total_kobo || '' '' || part_settled || '' '' || settled_kobo from public.my_voided_payouts where id = %L', (pg_temp.p('pg')).id)), '800000 true 400000',
  '#41 ADMIN-2: the distributor sees how much of a part-settled void is still settled outside the site');

select * from finish();
rollback;
