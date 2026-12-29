begin;
\ir helpers/world.psql

-- Owner, 29 December 2026: a supermarket's billing contact and billing phone are optional.
select pg_temp.lock();
select pg_temp.set_account();
update auth.sessions set created_at = '2026-10-01T13:00:00Z' where true;

create function pg_temp.j(q text) returns jsonb language plpgsql as $$
declare r text := pg_temp.as_staff(q);
begin
  if r like 'ERR%' then return jsonb_build_object('error', r); end if;
  return r::jsonb;
end $$;
create function pg_temp.save(fields jsonb) returns jsonb language sql as $$
  select pg_temp.j(format('select public.save_sm_account(null, %L, null, true)', fields))
$$;

select is(pg_temp.save(jsonb_build_object('name', 'Blank Contact Mart', 'billing_mode', 'head_office', 'billing_address', '9 Aba Road', 'state', 'Rivers')) ->> 'result', 'done',
  'an account saves with no billing contact and no billing phone');
select is((select contact_name from public.sm_accounts where name = 'Blank Contact Mart'), null, 'the contact is left empty');
select is((select phone_e164 from public.sm_accounts where name = 'Blank Contact Mart'), null, 'the phone is left empty');
select is(pg_temp.save(jsonb_build_object('name', 'Spaces Mart', 'billing_mode', 'head_office', 'contact_name', '   ', 'phone', ' ', 'billing_address', '10 Aba Road', 'state', 'Rivers')) ->> 'result', 'done',
  'blank or spaces count as empty');
select is((select contact_name is null and phone_e164 is null from public.sm_accounts where name = 'Spaces Mart'), true, 'and are stored as empty');
select is(pg_temp.save(jsonb_build_object('name', 'Filled Mart', 'billing_mode', 'head_office', 'contact_name', 'Mrs Ada', 'phone', '0803 123 4567', 'billing_address', '11 Aba Road', 'state', 'Rivers')) ->> 'result', 'done',
  'filled values still save');
select is((select phone_e164 from public.sm_accounts where name = 'Filled Mart'), '+2348031234567', 'with the phone in the usual form');
select is(pg_temp.save(jsonb_build_object('name', 'Bad Phone Mart', 'billing_mode', 'head_office', 'phone', '1234', 'billing_address', '12 Aba Road', 'state', 'Rivers')) ->> 'error',
  'ERR invalid_fields {"phone": "invalid"}', 'a phone that is typed is still checked');
select is(pg_temp.save(jsonb_build_object('name', 'Long Name Mart', 'billing_mode', 'head_office', 'contact_name', repeat('a', 121), 'billing_address', '13 Aba Road', 'state', 'Rivers')) ->> 'error',
  'ERR invalid_fields {"contact_name": "invalid"}', 'a contact that is typed is still checked');
select is(pg_temp.save(jsonb_build_object('name', 'No Address Mart', 'billing_mode', 'head_office', 'state', 'Rivers')) ->> 'error',
  'ERR invalid_fields {"billing_address": "invalid"}', 'the billing address is still required');

select * from finish();
rollback;
