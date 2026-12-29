begin;
\ir helpers/world.psql

-- Owner, 29 December 2026: a shop needs a name, a town and a street address to take supermarket orders; a phone is optional.
select pg_temp.lock();
insert into public.outlet_towns (id, state, name, slug, created_at, updated_at) values ('00000000-0000-4000-8000-0000000000e9', 'Rivers', 'Phonetown', 'phonetown', now(), now());

create function pg_temp.problem(fields jsonb) returns text language sql as $$
  select private.sm_branch_problem(jsonb_populate_record(null::public.outlets, fields))
$$;

select is(pg_temp.problem('{}'), 'branch_incomplete', 'an empty shop cannot take orders');
select is(pg_temp.problem(jsonb_build_object('name', 'No Phone Mart', 'town_id', '00000000-0000-4000-8000-0000000000e9', 'address', '1 Aba Road')), null,
  'a shop with a name, town and street address but no phone can take orders');
select is(pg_temp.problem(jsonb_build_object('name', 'No Address Mart', 'town_id', '00000000-0000-4000-8000-0000000000e9', 'phone_e164', '+2348010000001')), 'branch_incomplete',
  'a shop with no street address still cannot');
select is(pg_temp.problem(jsonb_build_object('name', 'No Town Mart', 'address', '1 Aba Road', 'phone_e164', '+2348010000001')), 'branch_incomplete',
  'a shop with no town still cannot');

select * from finish();
rollback;
