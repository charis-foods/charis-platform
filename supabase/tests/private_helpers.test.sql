begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.try(q text) returns text language plpgsql as $$
declare
  d text;
  r text;
begin
  execute q into r;
  return coalesce(r, 'null');
exception when others then
  get stacked diagnostics d = pg_exception_detail;
  return rtrim(sqlstate || ' ' || sqlerrm || ' ' || coalesce(d, ''));
end $$;

select is(private.naira(k), want, 'naira ' || k) from (values (0::bigint, '₦0.00'), (5, '₦0.05'), (100, '₦1.00'), (10250000, '₦102,500.00'), (100000099, '₦1,000,000.99')) v(k, want);

select is(private.normal_phone(v), '08031234567', 'phone ' || v) from unnest(array['08031234567', '0803 123 4567', '+234 803 123 4567', '2348031234567', '+2340803 123 4567', '(0803) 123-4567', '0803.123.4567']) v;

select is(private.lagos_day(at), want, 'Lagos day of ' || at) from (values ('2026-12-01 22:59:59+00'::timestamptz, '2026-12-01'::date), ('2026-12-01 23:00:00+00', '2026-12-02'), ('2026-12-31 23:30:00+00', '2027-01-01')) v(at, want);

select is(private.ref_key(v), want, 'reference key ' || v) from (values ('ft-12 ab/3', 'FT12AB3'), ('FT12AB3', 'FT12AB3'), ('  ', ''), ('ñ-1', '1')) v(v, want);

select is(private.plain(v), 'multi grain cereal', 'plain form, case ' || n) from unnest(array['Multi Grain Cereal', '  multi   GRAIN' || E'\t' || 'cereal ', E'\nMulti Grain Cereal\r']) with ordinality x(v, n);

select is(pg_temp.try(format('select private.require_text(%L, %L, 5)', v, 'note')), want, 'required text ' || coalesce(v, 'null')) from (values ('  hi  ', 'hi'), ('abcde', 'abcde'), ('abcdef', 'P0001 invalid_fields {"note": "invalid"}'), ('', 'P0001 invalid_fields {"note": "invalid"}'), ('---', 'P0001 invalid_fields {"note": "invalid"}'), (null, 'P0001 invalid_fields {"note": "invalid"}')) v(v, want);

select is(pg_temp.try(format('select private.optional_text(%L, %L, 5)', v, 'note')), want, 'optional text ' || coalesce(quote_literal(replace(replace(v, E'\t', '\t'), E'\n', '\n')), 'null')) from (values ('', 'null'), (E' \t\n', 'null'), (null, 'null'), (' x ', 'x'), ('---', 'P0001 invalid_fields {"note": "invalid"}'), ('abcdef', 'P0001 invalid_fields {"note": "invalid"}')) v(v, want);

select is(pg_temp.try(format('select private.whole_number(%L::jsonb, %L, 0, 10, %L)', f, 'n', req)), want, 'whole number ' || f || ' required ' || req) from (values
  ('{"n": 5}', true, '5'), ('{"n": 0}', true, '0'), ('{"n": 10}', true, '10'), ('{}', false, 'null'),
  ('{}', true, 'P0001 invalid_fields {"n": "required"}'), ('{"n": 11}', true, 'P0001 invalid_fields {"n": "invalid"}'), ('{"n": -1}', true, 'P0001 invalid_fields {"n": "invalid"}'),
  ('{"n": 5.5}', true, 'P0001 invalid_fields {"n": "invalid"}'), ('{"n": "5"}', true, 'P0001 invalid_fields {"n": "invalid"}'), ('{"n": true}', true, 'P0001 invalid_fields {"n": "invalid"}')
) v(f, req, want);

select is(pg_temp.try(format('select private.yes_no(%L::jsonb, %L)', f, 'b')), want, 'yes or no ' || f) from (values ('{"b": true}', 'true'), ('{"b": false}', 'false'), ('{"b": "true"}', 'P0001 invalid_fields {"b": "invalid"}'), ('{"b": 1}', 'P0001 invalid_fields {"b": "invalid"}'), ('{}', 'P0001 invalid_fields {"b": "invalid"}')) v(f, want);

create sequence pg_temp.counter;
select is(private.next_number('X-', 'pg_temp.counter'), 'X-00001', 'numbers have at least five digits');
select setval('pg_temp.counter', 99998);
select is(private.next_number('X-', 'pg_temp.counter'), 'X-99999', 'the last five-digit number');
select is(private.next_number('X-', 'pg_temp.counter'), 'X-100000', 'then they grow, never wrap');

select is(private.stale(3), '{"result": "stale", "version": 3}'::jsonb, 'a stale reply names the version');

select is(private.job_is_stuck(jsonb_populate_record(null::public.notification_jobs, jsonb_build_object('status', s, 'created_at', '2026-12-01 12:00:00+00', 'claimed_at', claimed)), '2026-12-01 12:10:00+00'), want, 'stuck: ' || s || ' claimed ' || coalesce(claimed, 'never'))
from (values ('pending', null, true), ('sending', '2026-12-01 12:00:00+00', true), ('sending', '2026-12-01 12:00:01+00', false), ('sent', '2026-12-01 11:00:00+00', false), ('failed', null, false)) v(s, claimed, want);
select is(private.job_is_stuck(jsonb_populate_record(null::public.notification_jobs, '{"status": "pending", "created_at": "2026-12-01 12:05:01+00"}'), '2026-12-01 12:10:00+00'), false, 'a pending email younger than five minutes is not stuck');

select is((private.zone_for((select id from public.locations where state = 'Lagos' and city_lga = 'Ikeja'))).location_id, null, 'Ikeja falls in the whole-state Lagos zone');
insert into public.delivery_zones (state, location_id, charge_kobo, enabled) select 'Lagos', id, 123400, true from public.locations where state = 'Lagos' and city_lga = 'Ikeja';
select is((private.zone_for((select id from public.locations where state = 'Lagos' and city_lga = 'Ikeja'))).charge_kobo, 123400::bigint, 'a zone for the place itself wins over the whole state');
select is((private.zone_for((select min(id) from public.locations where state = 'Yobe'))).id, null, 'a place with no zone has none');

select * from finish();
rollback;
