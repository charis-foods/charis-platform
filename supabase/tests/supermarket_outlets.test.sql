begin;
\ir helpers/world.psql

select pg_temp.lock();
insert into public.outlet_towns (id, state, name, slug, created_at, updated_at) values ('00000000-0000-4000-8000-0000000000e1', 'Rivers', 'Testtown', 'testtown', now(), now());
insert into public.outlets (id, name, branch_label, town_id, address, phone_e164, type_id, status, created_at, updated_at) values
  ('00000000-0000-4000-8000-0000000000f1', 'Femis Supermarket', 'Lekki', '00000000-0000-4000-8000-0000000000e1', '1 Market Road', '+2348010000001', (select id from public.outlet_types where slug = 'supermarket'), 'draft', now(), now()),
  ('00000000-0000-4000-8000-0000000000f2', 'Femis Supermarket', 'Ajah', '00000000-0000-4000-8000-0000000000e1', '2 Market Road', '+2348010000002', (select id from public.outlet_types where slug = 'supermarket'), 'draft', now(), now()),
  ('00000000-0000-4000-8000-0000000000f3', 'Corner Grocer', null, '00000000-0000-4000-8000-0000000000e1', '3 Market Road', '+2348010000003', (select id from public.outlet_types where slug <> 'supermarket' order by sort_order limit 1), 'draft', now(), now());

create function pg_temp.j(q text) returns jsonb language plpgsql as $$
declare r text := pg_temp.as_staff(q);
begin
  if r like 'ERR%' then return jsonb_build_object('error', r); end if;
  return r::jsonb;
end $$;
create function pg_temp.billing(outlet text, name text, head uuid, expected int, confirm boolean) returns jsonb language sql as $$
  select pg_temp.j(format('select public.save_outlet_billing(%L, %L, %L, %s, %s)', outlet, jsonb_build_object('name', name, 'contact_name', 'Mr Femi',
    'phone', '0801 000 0001', 'billing_address', '1 Market Road', 'state', 'Rivers'), head, coalesce(expected::text, 'null'), confirm::text))
$$;
create function pg_temp.acct(outlet text) returns public.sm_accounts language sql as $$
  select a from public.sm_accounts a join public.sm_branches b on b.account_id = a.id where b.outlet_id = outlet::uuid
$$;

select is(pg_temp.j(format('select public.save_outlet_billing(%L, %L, null, null, false)', '00000000-0000-4000-8000-0000000000f3', jsonb_build_object('name', 'Corner Grocer', 'contact_name', 'Mrs Ade',
  'phone', '0803 333 3333', 'billing_address', '3 Market Road', 'state', 'Rivers'))) ->> 'result', 'done', 'a shop of any outlet type can buy from Charis (owner, 12 December 2026)');

select is(pg_temp.billing('00000000-0000-4000-8000-0000000000f1', 'Femis Supermarket', null, null, false) ->> 'result', 'done', 'a supermarket shop starts buying from Charis in one step');
select is((pg_temp.acct('00000000-0000-4000-8000-0000000000f1')).billing_mode, 'branch', 'it pays for itself');
select is((pg_temp.acct('00000000-0000-4000-8000-0000000000f1')).contact_name, 'Mr Femi', 'with the billing details typed on the shop');

select is(pg_temp.billing('00000000-0000-4000-8000-0000000000f1', 'Femis Supermarket', null, (pg_temp.acct('00000000-0000-4000-8000-0000000000f1')).version, false) ->> 'result', 'done', 'its billing details can be changed from the shop');
select is((select count(*) from public.sm_accounts where name = 'Femis Supermarket')::int, 1, 'without making a second account');
select is(pg_temp.billing('00000000-0000-4000-8000-0000000000f1', 'Femis Supermarket', null, 1, false) ->> 'result', 'stale', 'a stale change is refused');

select is(pg_temp.billing('00000000-0000-4000-8000-0000000000f2', 'ignored', (pg_temp.acct('00000000-0000-4000-8000-0000000000f1')).id, null, false) ->> 'result', 'done', 'another shop is billed to that head office');
select is((pg_temp.acct('00000000-0000-4000-8000-0000000000f2')).id, (pg_temp.acct('00000000-0000-4000-8000-0000000000f1')).id, 'both shops are billed to one account');
select is((pg_temp.acct('00000000-0000-4000-8000-0000000000f1')).billing_mode, 'head_office', 'which becomes head office billing');
select is(pg_temp.billing('00000000-0000-4000-8000-0000000000f2', 'x', gen_random_uuid(), null, false) ->> 'error', 'ERR invalid_fields {"head_account_id": "already_billed"}', 'a billed shop cannot be moved to another head office');

select is(pg_temp.j(format('select public.stop_outlet_billing(%L, %s, %L)', '00000000-0000-4000-8000-0000000000f2', (select version from public.sm_branches where outlet_id = '00000000-0000-4000-8000-0000000000f2'), 'Stopped buying')) ->> 'result', 'done', 'a shop can stop buying from Charis');
select is(pg_temp.j(format('select public.stop_outlet_billing(%L, %s, %L)', '00000000-0000-4000-8000-0000000000f1', (select version from public.sm_branches where outlet_id = '00000000-0000-4000-8000-0000000000f1'), 'Stopped buying')) ->> 'result', 'done', 'the last shop stops too');
select is((select status from public.sm_accounts where name = 'Femis Supermarket'), 'active', 'and the account stays open with no shops (owner, 12 December 2026)');
select is(pg_temp.billing('00000000-0000-4000-8000-0000000000f1', 'x', (select id from public.sm_accounts where name = 'Femis Supermarket'), null, false) ->> 'result', 'done', 'so the shop can come back to the same account');


select is(pg_temp.as_person('approved', format('select public.save_outlet_billing(%L, %L, null, null, false)', '00000000-0000-4000-8000-0000000000f2', '{}')), 'ERR not_allowed', 'a distributor cannot bill a shop');
select is(pg_temp.j(format('select public.stop_outlet_billing(%L, %s, %L)', '00000000-0000-4000-8000-0000000000f2', 99, 'Stopped')) ->> 'error', 'ERR not_found', 'stopping a shop that is not billed is refused');
update public.sm_accounts set status = 'closed' where name = 'Corner Grocer';
select is(pg_temp.billing('00000000-0000-4000-8000-0000000000f2', 'x', (select id from public.sm_accounts where name = 'Corner Grocer'), null, false) ->> 'error', 'ERR invalid_fields {"head_account_id": "closed"}', 'a shop cannot join a closed supermarket');
update public.sm_accounts set status = 'active' where name = 'Corner Grocer';

insert into public.sm_accounts (name, billing_mode, contact_name, phone_e164, billing_address, state, created_at, updated_at) values ('Other Business', 'branch', 'Test', '+2348010000002', '9 Road', 'Rivers', now(), now());
select is(pg_temp.billing('00000000-0000-4000-8000-0000000000f2', 'x', (select id from public.sm_accounts where name = 'Corner Grocer'), null, false) ->> 'result', 'duplicate', 'joining a supermarket when the shop phone matches another business asks first');
select is((select billing_mode from public.sm_accounts where name = 'Corner Grocer'), 'branch', 'and changes nothing: the supermarket still pays for itself');
select is(pg_temp.j(format('select public.save_outlet_billing(%L, %L, null, null, false)', '00000000-0000-4000-8000-0000000000f2', jsonb_build_object('name', 'Brand New Mart', 'contact_name', 'Mr New',
  'phone', '0809 999 9999', 'billing_address', '2 Market Road', 'state', 'Rivers'))) ->> 'result', 'duplicate', 'a new supermarket whose shop phone matches another business asks first, even with a different billing phone');
select is((select count(*) from public.sm_accounts where name = 'Brand New Mart')::int, 0, 'and saves no account');
select is(pg_temp.billing('00000000-0000-4000-8000-0000000000f2', 'x', (select id from public.sm_accounts where name = 'Corner Grocer'), null, true) ->> 'result', 'done', 'confirmed, the shop joins');
select is((select billing_mode from public.sm_accounts where name = 'Corner Grocer'), 'head_office', 'and the supermarket switches to head office billing');

insert into public.outlets (id, name, town_id, address, phone_e164, type_id, status, distributor_id, created_at, updated_at) values
  ('00000000-0000-4000-8000-0000000000f4', 'Linked Mart', '00000000-0000-4000-8000-0000000000e1', '4 Market Road', '+2348010000004', (select id from public.outlet_types where slug = 'supermarket'), 'draft',
    (select id from public.distributors where business_name = 'approved Foods'), now(), now()),
  ('00000000-0000-4000-8000-0000000000f5', 'Pending Mart', '00000000-0000-4000-8000-0000000000e1', '5 Market Road', '+2348010000005', (select id from public.outlet_types where slug = 'supermarket'), 'draft',
    (select id from public.distributors where business_name = 'pending Foods'), now(), now());
select is(pg_temp.billing('00000000-0000-4000-8000-0000000000f4', 'Linked Mart', null, null, true) ->> 'result', 'done', 'a shop with a linked distributor starts buying from Charis');
select is((select distributor_id from public.sm_branches where outlet_id = '00000000-0000-4000-8000-0000000000f4'), (select id from public.distributors where business_name = 'approved Foods'),
  'its linked distributor earns on its orders (owner, 13 December 2026)');
select is(pg_temp.billing('00000000-0000-4000-8000-0000000000f5', 'ignored', (pg_temp.acct('00000000-0000-4000-8000-0000000000f4')).id, null, true) ->> 'result', 'done', 'a shop linked to a pending distributor joins a head office');
select is((select distributor_id from public.sm_branches where outlet_id = '00000000-0000-4000-8000-0000000000f5'), null, 'a distributor not yet approved is not made the earner');

select * from finish();
rollback;
