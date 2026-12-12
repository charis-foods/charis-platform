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

select is(pg_temp.billing('00000000-0000-4000-8000-0000000000f3', 'Corner Grocer', null, null, false) ->> 'error', 'ERR invalid_fields {"outlet_id": "not_supermarket"}', 'a shop that is not a supermarket cannot buy from Charis');
select is((select count(*) from public.sm_accounts where name in ('Corner Grocer', 'Femis Supermarket'))::int, 0, 'and nothing is saved');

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
select is((pg_temp.acct('00000000-0000-4000-8000-0000000000f1')).status, 'active', 'the head office account stays open while it has shops');
select is(pg_temp.j(format('select public.stop_outlet_billing(%L, %s, %L)', '00000000-0000-4000-8000-0000000000f1', (select version from public.sm_branches where outlet_id = '00000000-0000-4000-8000-0000000000f1'), 'Stopped buying')) ->> 'result', 'done', 'the last shop stops too');
select is((select status from public.sm_accounts where name = 'Femis Supermarket'), 'closed', 'and the account with no shops left is closed');

select * from finish();
rollback;
