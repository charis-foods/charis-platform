begin;
\ir helpers/world.psql
\ir helpers/orders.psql

create function pg_temp.br(q text) returns jsonb language plpgsql as $$
declare r text := pg_temp.as_staff(q);
begin
  if r like 'ERR%' then return jsonb_build_object('error', r); end if;
  return r::jsonb;
end $$;
create function pg_temp.month(m text) returns jsonb language sql as $$ select pg_temp.br(format('select public.admin_br_month(%L)', m)) $$;
create function pg_temp.lines(m text) returns jsonb language sql as $$ select pg_temp.br(format('select public.admin_br_sales_lines(%L, ''distributor'')', m)) $$;

select pg_temp.in_status('a', 'payment_confirmed');
select pg_temp.in_status('b', 'refunded');

select is((pg_temp.month('2026-10-01') ->> 'sales_distributor')::bigint, 50500000::bigint, 'sales: credits less refunds in the month (a refund takes its own credit back out)');
select is((pg_temp.lines('2026-10-01') -> 'totals' ->> 'counted_kobo')::bigint, (pg_temp.month('2026-10-01') ->> 'sales_distributor')::bigint, 'sales: the list behind the figure adds up to it');
select is((select count(*)::int from jsonb_array_elements(pg_temp.lines('2026-10-01') -> 'rows') r where (r ->> 'counted_kobo')::bigint < 0), 1, 'sales: a refund is shown as minus');
select is((pg_temp.month('2026-10-01') ->> 'cash_in')::bigint, 50500000::bigint, 'sales: sales are money in');
select is((pg_temp.month('2026-10-01') ->> 'profit')::bigint, 50500000::bigint, 'sales: and income in the profit view');
select is(pg_temp.as_person('approved', 'select public.admin_br_sales_lines(''2026-10-01'', ''distributor'')'), 'ERR not_allowed', 'sales: a distributor cannot see the lines');

select is(pg_temp.br(format('select public.br_lock_month(%L, ''2026-10-01'', 0)', md5('lock-oct')::uuid)) ->> 'result', 'done', 'lock: October locked with its sales stored');
select is(pg_temp.month('2026-10-01') -> 'changed', 'null', 'lock: nothing changed yet, so no difference');
select is(pg_temp.correct('a', pg_temp.manual(50500000, '2026-09-30'), manual_reason => 'Wrong date on the statement') ->> 'result', 'done', 'a Phase 1 credit is corrected to September, never blocked by the lock');
select is((pg_temp.month('2026-10-01') ->> 'sales_distributor')::bigint, 0::bigint, 'the corrected credit leaves October');
select is((pg_temp.month('2026-09-01') ->> 'sales_distributor')::bigint, 50500000::bigint, 'and lands in September, counted once');
select is((pg_temp.month('2026-10-01') -> 'changed' ->> 'sales_distributor')::bigint, -50500000::bigint, 'changed since locked: the fall is shown against the last lock');
select is((pg_temp.month('2026-10-01') -> 'changed' ->> 'sales_supermarket')::bigint, 0::bigint, 'changed since locked: only its own line moves');
select is((pg_temp.br('select public.admin_br_months()') -> 'rows' -> 0 -> 'changed' ->> 'sales_distributor')::bigint, -50500000::bigint, 'the Months list shows the same difference');
select is(pg_temp.br(format('select public.br_reopen_month(%L, ''2026-10-01'', 1, ''Check the sales'')', md5('reopen-oct')::uuid)) ->> 'result', 'done', 'reopened');
select is((pg_temp.month('2026-10-01') -> 'changed' ->> 'sales_distributor')::bigint, -50500000::bigint, 'a reopened month still shows the difference');
select is(pg_temp.br(format('select public.br_lock_month(%L, ''2026-10-01'', 2)', md5('relock-oct')::uuid)) ->> 'result', 'done', 'locked again');
select is(pg_temp.month('2026-10-01') -> 'changed', 'null', 'locking again clears the difference');
select is(pg_temp.month('2026-09-01') -> 'changed', 'null', 'a month never locked has no difference');
select is((pg_temp.br('select public.admin_br_months()') -> 'rows' -> -1 ->> 'month'), '2026-09', 'the Months list starts at the first month with any money');
set local session_replication_role = replica;
select is(pg_temp.try('update public.payment_credits set credit_date = ''2026-03-05'' where voided_at is not null'), 'ok', 'setup: the voided credit dated March');
set local session_replication_role = origin;
select is((select count(*)::int from public.payment_credits where voided_at is not null and credit_date = '2026-03-05'), 1, 'setup: one voided credit, in March');
select is((pg_temp.br('select public.admin_br_months()') -> 'rows' -> -1 ->> 'month'), '2026-09', 'a voided credit never starts the Months list');
select is((pg_temp.br('select public.admin_br_year(2026)') -> 'months' -> 8 ->> 'income')::bigint, 50500000::bigint, 'the year view reads the same September sales');

select * from finish();
rollback;
