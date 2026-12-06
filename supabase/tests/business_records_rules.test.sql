begin;
\ir helpers/world.psql

create function pg_temp.j(q text, who text default 'staff') returns jsonb language plpgsql as $$
declare r text := pg_temp.as_person(who, q);
begin
  if r like 'ERR%' then return jsonb_build_object('error', r); end if;
  return r::jsonb;
end $$;
create function pg_temp.k(n text) returns uuid language sql as $$ select md5('rules-' || n)::uuid $$;
create function pg_temp.cat(g text, n text) returns uuid language sql as $$
  select c.id from public.br_categories c join public.br_category_groups x on x.id = c.group_id where x.name = g and c.name = n
$$;
create function pg_temp.rec(n text) returns uuid language sql as $$ select record_id from public.br_requests where key = pg_temp.k(n) $$;
create function pg_temp.e(n text) returns public.br_entries language sql as $$ select e from public.br_entries e where e.request_key = pg_temp.k(n) order by e.created_at, e.id limit 1 $$;
create function pg_temp.spend(n text, day text, amount bigint, cat uuid, payee text default null, files text default 'null') returns jsonb language sql as $$
  select pg_temp.j(format('select public.br_record_entry(%L, ''expense'', %L, %s, %L, null, %L, ''transfer'', null, ''n'', null, null, %s)', pg_temp.k(n), day, amount, cat, payee, files))
$$;
create function pg_temp.kind(n text, kind text, day text, amount bigint, cat uuid default null) returns jsonb language sql as $$
  select pg_temp.j(format('select public.br_record_entry(%L, %L, %L, %s, %L, null, null, ''transfer'')', pg_temp.k(n), kind, day, amount, cat))
$$;
create function pg_temp.file(n text) returns text language plpgsql as $$
declare name text := pg_temp.person('staff') || '/' || pg_temp.k(n) || '/' || gen_random_uuid();
begin
  insert into storage.objects (bucket_id, name, metadata) values ('records', name, '{"size": 1000, "mimetype": "image/png"}');
  return name;
end $$;
create function pg_temp.month(m text) returns jsonb language sql as $$ select pg_temp.j(format('select public.admin_br_month(%L)', m)) $$;
create function pg_temp.fig(m text, f text) returns bigint language sql as $$ select (pg_temp.month(m) ->> f)::bigint $$;
create function pg_temp.listed(m text, f text) returns bigint language sql as $$
  select (pg_temp.j(format('select public.admin_br_entries(%L, %L, 0)', jsonb_build_object('month', m), f)) -> 'totals' ->> 'counted_kobo')::bigint
$$;
create function pg_temp.twice(q text) returns boolean language sql as $$ select pg_temp.j(q) = pg_temp.j(q) and pg_temp.j(q) ->> 'result' = 'done' $$;

select is((select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
  cross join (values ('anon'), ('authenticated')) r(role) cross join (values ('select'), ('insert'), ('update'), ('delete')) p(priv)
  where n.nspname = 'public' and c.relkind = 'r' and c.relname like 'br\_%' and has_table_privilege(r.role, c.oid, p.priv)), 0, 'access: no browser role has any privilege on any business-records table');
select is((select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and c.relname like 'br\_%' and not c.relrowsecurity), 0, 'access: RLS is on for every business-records table');
select is((select count(*)::int from pg_proc f join pg_namespace n on n.oid = f.pronamespace
  where n.nspname = 'public' and (f.proname like 'br\_%' or f.proname like 'admin\_br\_%' or f.proname in ('record_file', 'can_read_record_file')) and has_function_privilege('anon', f.oid, 'execute')), 0, 'access: anon can call none of them');
select is((select count(*)::int from pg_proc f join pg_namespace n on n.oid = f.pronamespace
  where n.nspname = 'public' and f.proname like 'admin\_br\_%' and f.prosrc not like '%private.br_need_admin()%'), 0, 'access: every report and list function checks is_admin first');
select is((select count(*)::int from pg_proc f join pg_namespace n on n.oid = f.pronamespace
  where n.nspname = 'private' and f.proname in ('br_record_entry', 'br_edit_entry', 'br_void_entry', 'br_record_salaries', 'br_record_loan', 'br_edit_loan', 'br_void_loan',
    'br_add_files', 'br_remove_file', 'br_lock_month', 'br_reopen_month', 'br_save_category', 'br_save_payee', 'br_save_staff') and f.prosrc like '%private.require_admin()%'), 14, 'access: every write takes the admins lock first');
select is((select count(*)::int from (values ('pending'), ('approved'), ('declined'), ('closed')) d(who)
  where pg_temp.as_person(d.who, 'select public.admin_br_entries(''{}'', null, 1)') = 'ERR not_allowed'
    and pg_temp.as_person(d.who, format('select public.br_record_entry(%L, ''owner_in'', ''2026-10-01'', 1, null, null, null, ''cash'')', gen_random_uuid())) = 'ERR not_allowed'), 4,
  'access: a distributor of every status is refused a list and a write');
select is(pg_temp.run_as('authenticated', (select json_build_object('role', 'authenticated', 'sub', id, 'session_id', session, 'aal', 'aal1') from pg_temp.people where who = 'staff'),
  'select public.admin_br_month(''2026-10-01'')'), 'ERR not_allowed', 'access: an admin without the second code cannot read a report');
select is(pg_temp.as_person('removed', 'select public.admin_br_loans()'), 'ERR not_allowed', 'access: a removed admin cannot read');

select is(pg_temp.j(format('select public.br_save_staff(%L, null, ''Ada Staff'', ''Packer'', 500000, ''2026-01-15'', ''2026-07-01'', null)', pg_temp.k('st1'))) ->> 'result', 'done', 'setup: Ada Staff, January to July');
select is(pg_temp.j(format('select public.br_save_staff(%L, null, ''Bayo Staff'', ''Driver'', 300000, ''2026-01-01'', null, null)', pg_temp.k('st2'))) ->> 'result', 'done', 'setup: Bayo Staff');
select is(pg_temp.spend('f1', '2026-08-03', 1000000, pg_temp.cat('Delivery and logistics', 'Fuel'), 'Fuel Depot') ->> 'result', 'done', 'setup: fuel ₦10,000');
select is(pg_temp.spend('f2', '2026-08-04', 2000000, pg_temp.cat('Premises', 'Rent'), 'Landlord') ->> 'result', 'done', 'setup: rent ₦20,000');
select is(pg_temp.spend('f3', '2026-08-05', 3000000, pg_temp.cat('Machinery and equipment', 'Generators'), 'Power Plus', format('array[%L]', pg_temp.file('f3'))) ->> 'result', 'done', 'setup: a generator ₦30,000 with its receipt');
select is(pg_temp.kind('f4', 'other_income', '2026-08-06', 400000, pg_temp.cat('Other income', 'Grants')) ->> 'result', 'done', 'setup: a grant ₦4,000');
select is(pg_temp.kind('f5', 'owner_in', '2026-08-07', 700000) ->> 'result', 'done', 'setup: owner money in ₦7,000');
select is(pg_temp.kind('f6', 'owner_out', '2026-08-08', 200000) ->> 'result', 'done', 'setup: owner money out ₦2,000');
select is(pg_temp.spend('f7', '2026-08-09', 999, pg_temp.cat('Premises', 'Water')) ->> 'result', 'done', 'setup: an entry later voided');
select is(pg_temp.j(format('select public.br_void_entry(%L, %L, 1, ''Wrong'')', pg_temp.k('f7v'), (pg_temp.e('f7')).id)) ->> 'result', 'done', 'setup: voided');
select is(pg_temp.j(format('select public.br_record_salaries(%L, ''2026-07-01'', ''2026-08-05'', ''transfer'', %L)', pg_temp.k('sal7'),
  jsonb_build_array(jsonb_build_object('staff_id', (select s.id from public.br_staff s join public.br_payees p on p.id = s.payee_id where p.name = 'Ada Staff'), 'amount_kobo', 500000)))) ->> 'result', 'done', 'setup: July salary paid on 5 August');
select is(pg_temp.j(format('select public.br_record_loan(%L, null, ''Kudi'', ''2026-08-02'', 10000000, ''transfer'')', pg_temp.k('loan1'))) ->> 'result', 'done', 'setup: a ₦100,000 loan');
select is(pg_temp.j(format('select public.br_record_entry(%L, ''loan_repayment'', ''2026-08-20'', 1100000, null, null, null, ''transfer'', null, null, %L, 100000)', pg_temp.k('rp1'), pg_temp.rec('loan1'))) ->> 'result', 'done', 'setup: a repayment of ₦11,000 with ₦1,000 interest');
select is(pg_temp.spend('y1', '2025-12-31', 100, pg_temp.cat('Delivery and logistics', 'Fuel')) ->> 'result', 'done', 'setup: 31 December 2025');
select is(pg_temp.spend('y2', '2026-01-01', 200, pg_temp.cat('Delivery and logistics', 'Fuel')) ->> 'result', 'done', 'setup: 1 January 2026');

select is(pg_temp.fig('2026-08-01', 'expenses'), 6500000::bigint, 'figures: August expenses are fuel, rent, the generator and the July salary paid in August');
select is(pg_temp.fig('2026-07-01', 'expenses'), 0::bigint, 'figures: the July salary is not in July');
select is(pg_temp.fig('2026-08-01', 'other_income'), 400000::bigint, 'figures: other income');
select is(pg_temp.fig('2026-08-01', 'interest'), 100000::bigint, 'figures: loan interest');
select is(pg_temp.fig('2026-08-01', 'profit'), -6200000::bigint, 'figures: a loss month: 4,000 less 65,000 less 1,000');
select is(pg_temp.fig('2026-08-01', 'cash_in'), 11100000::bigint, 'figures: cash in is income, the loan and owner money in');
select is(pg_temp.fig('2026-08-01', 'cash_out'), 7800000::bigint, 'figures: cash out is expenses, the whole repayment and owner money out');
select is(pg_temp.fig('2026-08-01', 'net_cash'), 3300000::bigint, 'figures: net cash');
select is(pg_temp.fig('2026-08-01', 'payouts') + pg_temp.fig('2026-08-01', 'sales'), 0::bigint, 'figures: no sales or payouts here');
select is((pg_temp.j('select public.admin_br_entries(''{"month":"2026-08"}'', ''expense'', 0)') -> 'totals' ->> 'counted_kobo')::bigint, 6500000::bigint, 'entries: a month filter may be YYYY-MM');
select is(pg_temp.j('select public.admin_br_entries(''{"month":"August"}'', null, 1)'), '{"result":"invalid","fields":["month"]}'::jsonb, 'entries: a month filter that is not a month is refused, not ignored');
select is(pg_temp.j('select public.admin_br_entries(''{}'', ''expense'', 1)'), '{"result":"invalid","fields":["month"]}'::jsonb, 'entries: a figure list needs a month');
select is((pg_temp.j('select public.admin_br_entries(''{"salary_month":"2026-07"}'', null, 0)') ->> 'total_rows')::int, 1, 'entries: a salary month filter may be YYYY-MM');
select is(private.br_date('2026-08'), null, 'dates: a paid date needs its day');
select is(private.br_month_arg('2026-08'), '2026-08-01'::date, 'dates: a month filter takes YYYY-MM');
select is(pg_temp.j(format('select public.br_record_entry(%L, ''expense'', ''2026-08-11'', 100, %L, %L, ''Somebody New'', ''cash'')', pg_temp.k('both1'), pg_temp.cat('Delivery and logistics', 'Fuel'), (select id from public.br_payees where name = 'Landlord'))) -> 'fields', '["payee"]', 'payee: an id and a typed name together are refused, never one dropped');
select is(pg_temp.j(format('select public.br_edit_entry(%L, %L, %s, ''2026-08-03'', 1000000, %L, %L, ''Somebody New'', ''transfer'', null, ''n'', null, ''x'')', pg_temp.k('both2'), (pg_temp.e('f1')).id, (pg_temp.e('f1')).version, pg_temp.cat('Delivery and logistics', 'Fuel'), (pg_temp.e('f1')).payee_id)) -> 'fields', '["payee"]', 'payee: the same on an edit');
select is(pg_temp.j(format('select public.br_record_loan(%L, %L, ''Somebody New'', ''2026-08-10'', 100, ''cash'')', pg_temp.k('both3'), (select lender_payee_id from public.br_loans l join public.br_payees p on p.id = l.lender_payee_id where p.name = 'Kudi'))) -> 'fields', '["lender"]', 'lender: an id and a typed name together are refused');
select is((select count(*)::int from (values ('expense'), ('other_income'), ('interest'), ('repayments'), ('loan_received'), ('owner_in'), ('owner_out')) f(fig)
  where pg_temp.listed('2026-08', f.fig) = pg_temp.fig('2026-08-01', case f.fig when 'expense' then 'expenses' else f.fig end)), 7, 'figures: every figure equals the total of the list it opens (month given as YYYY-MM)');
select is((select string_agg((r ->> 'category') || ':' || (r ->> 'share'), ',' order by ord) from jsonb_array_elements(pg_temp.j('select public.admin_br_by_category(''2026-08-01'', ''2026-08-31'')') -> 'rows') with ordinality x(r, ord)),
  'Generators:46.2,Rent:30.8,Fuel:15.4,Salaries and wages:7.7', 'by category: each share of total expenses to one decimal, highest first');
select is(pg_temp.j('select public.admin_br_by_category(''2026-09-01'', ''2026-09-30'')') -> 'rows', '[]', 'by category: no expenses gives no shares and no error');
select is(pg_temp.j('select public.admin_br_machinery(2026)') ->> 'total_kobo', '3000000', 'machinery: the generator, in full');
select is(jsonb_array_length(pg_temp.j('select public.admin_br_machinery(2026)') -> 'rows'), 1, 'machinery: one row');
select is((pg_temp.j('select public.admin_br_year(2025)') -> 'months' -> 11 ->> 'spending')::bigint, 100::bigint, 'year: 31 December lands in its own year');
select is((pg_temp.j('select public.admin_br_year(2026)') -> 'months' -> 0 ->> 'spending')::bigint, 200::bigint, 'year: 1 January lands in the new year');
select is((pg_temp.j('select public.admin_br_year(2026)') -> 'months' -> 7 ->> 'year_to_date')::bigint, -6200200::bigint, 'year: the running total adds January and August');
select is((pg_temp.j('select public.admin_br_year(2026)') -> 'totals' ->> 'profit')::bigint, -6200200::bigint, 'year: the year total');
select is((select string_agg(r ->> 'name' || ':' || jsonb_array_length(r -> 'paid'), ',' order by r ->> 'name') from jsonb_array_elements(pg_temp.j('select public.admin_br_salary_sheet(''2026-07-01'')') -> 'rows') r),
  'Ada Staff:1,Bayo Staff:0', 'salary sheet: July has both, Ada already paid');
select is((select string_agg(r ->> 'name', ',') from jsonb_array_elements(pg_temp.j('select public.admin_br_salary_sheet(''2026-08-01'')') -> 'rows') r), 'Bayo Staff', 'salary sheet: Ada left in July');
select is((select (p ->> 'out_this_year_kobo') || '/' || (p ->> 'in_this_year_kobo') from jsonb_array_elements(pg_temp.j('select public.admin_br_settings()') -> 'payees') p where p ->> 'name' = 'Kudi'), '1100000/10000000', 'settings: a payee''s money out and in this year');
select is((select (c ->> 'entries')::int from jsonb_array_elements(pg_temp.j('select public.admin_br_settings()') -> 'groups') g, jsonb_array_elements(g -> 'categories') c where c ->> 'name' = 'Generators'), 1, 'settings: a category''s number of entries');
select is((pg_temp.j('select public.admin_br_staff()') -> 0 -> 'history' -> 0 ->> 'action'), 'created', 'staff: the pay list carries each person''s history');

select is(pg_temp.spend('d1', '2026-08-03', 1000000, pg_temp.cat('Delivery and logistics', 'Fuel'), 'Fuel Depot') -> 'matches' -> 0 ->> 'by', 'Person staff', 'duplicate: the match says who recorded it');
select is(pg_temp.spend('fl1', '1999-12-31', 100, pg_temp.cat('Delivery and logistics', 'Fuel')) -> 'fields', '["paid_on"]', 'dates: before 2000 is refused');
select is(pg_temp.j(format('select public.br_record_loan(%L, null, ''Old Bank'', ''1926-11-05'', 100, ''cash'')', pg_temp.k('fl2'))) -> 'fields', '["received_on"]', 'dates: a loan before 2000 is refused');
select is(pg_temp.j(format('select public.br_save_staff(%L, null, ''Old Hand'', null, 100, ''0026-01-01'', null, null)', pg_temp.k('fl3'))) -> 'fields', '["started_on"]', 'dates: a start before 2000 is refused');
select is(pg_temp.spend('bad1', '2026-08-10', 100, pg_temp.cat('Delivery and logistics', 'Fuel'), files => format('array[%L]', pg_temp.person('staff') || '/' || pg_temp.k('bad1') || '/' || gen_random_uuid())) -> 'file' ->> 'problem', 'not_uploaded', 'files: a refusal names the file and the problem');
select is(pg_temp.j(format('select public.br_record_loan(%L, null, ''Bank Z'', ''2026-08-10'', 0, ''cash'')', pg_temp.k('v1'))) -> 'fields', '["amount_kobo"]', 'validation: a loan of 0 is refused');
select is(pg_temp.j(format('select public.br_record_loan(%L, null, ''Bank Z'', ''2026-08-10'', -1, ''cash'')', pg_temp.k('v2'))) -> 'fields', '["amount_kobo"]', 'validation: a loan of -1 is refused');
select is(pg_temp.j(format('select public.br_record_salaries(%L, ''2026-08-01'', ''2026-08-28'', ''cash'', %L)', pg_temp.k('v3'),
  jsonb_build_array(jsonb_build_object('staff_id', (select s.id from public.br_staff s join public.br_payees p on p.id = s.payee_id where p.name = 'Bayo Staff'), 'amount_kobo', 0)))) -> 'lines',
  to_jsonb(array[(select s.id::text from public.br_staff s join public.br_payees p on p.id = s.payee_id where p.name = 'Bayo Staff')]), 'validation: a salary line of 0 is refused, naming the person');
select is(pg_temp.j(format('select public.br_record_salaries(%L, ''2026-08-01'', ''2026-08-28'', ''cash'', %L)', pg_temp.k('v4'),
  jsonb_build_array(jsonb_build_object('staff_id', upper((select s.id::text from public.br_staff s join public.br_payees p on p.id = s.payee_id where p.name = 'Bayo Staff')), 'amount_kobo', 1),
    jsonb_build_object('staff_id', (select s.id from public.br_staff s join public.br_payees p on p.id = s.payee_id where p.name = 'Bayo Staff'), 'amount_kobo', 1)))) -> 'fields', '["lines"]', 'validation: one person twice in any letter case is refused');
select is(pg_temp.j(format('select public.br_save_staff(%L, %L, ''Bayo Staff'', ''Driver'', 0, ''2026-01-01'', null, 1, ''x'')', pg_temp.k('v5'), (select s.id from public.br_staff s join public.br_payees p on p.id = s.payee_id where p.name = 'Bayo Staff'))) -> 'fields', '["usual_pay_kobo"]', 'validation: a pay of 0 is refused');
select is(pg_temp.j(format('select public.br_save_staff(%L, %L, ''Ada Staff'', ''Packer'', 500000, ''2026-01-15'', ''2026-06-01'', 1)', pg_temp.k('v6'), (select s.id from public.br_staff s join public.br_payees p on p.id = s.payee_id where p.name = 'Ada Staff'))),
  '{"name": "Ada Staff", "month": "2026-07", "fields": ["started_on", "left_on"], "result": "invalid"}', 'staff: a date change that drops a paid month names the person and month');

select is(pg_temp.j(format('select public.br_record_loan(%L, null, ''Second Bank'', ''2026-09-02'', 100000, ''transfer'')', pg_temp.k('loan2'))) ->> 'result', 'done', 'setup: a second loan in September');
select is(pg_temp.j(format('select public.br_edit_entry(%L, %L, 1, ''2026-08-20'', 1100000, null, null, null, ''transfer'', null, null, 100000, ''x'')', pg_temp.k('lid'), (pg_temp.e('rp1')).id)) ->> 'result', 'done', 'repayment: edited without a loan given');
select is(pg_temp.j(format('select public.br_edit_entry(%L, %L, 2, ''2026-08-20'', 1100000, null, null, null, ''transfer'', null, null, 100000, ''x'')', pg_temp.k('lid2'), (pg_temp.e('rp1')).id)) ->> 'result', 'done', 'repayment: and again');
select is((select count(*)::int from pg_proc where proname = 'br_edit_entry' and pronamespace = 'public'::regnamespace and 'loan_id' = any (proargnames)), 0, 'repayment: an edit has no way to change its loan');
select is(pg_temp.j(format('select public.br_edit_entry(%L, %L, 1, ''2026-09-02'', 100000, null, null, null, ''transfer'', null, null, null, ''x'')', pg_temp.k('lr1'),
  (select id from public.br_entries where loan_id = pg_temp.rec('loan2') and kind = 'loan_received'))) ->> 'result', 'use_loan', 'loan received: not edited as an entry');
select is(pg_temp.j(format('select public.br_add_files(%L, %L, null, 1, array[%L])', pg_temp.k('lr2'), (select id from public.br_entries where loan_id = pg_temp.rec('loan2') and kind = 'loan_received'), pg_temp.file('lr2'))) ->> 'result', 'use_loan', 'loan received: files go on the loan');
select is(pg_temp.j(format('select public.br_add_files(%L, null, %L, 1, array[%L])', pg_temp.k('lf1'), pg_temp.rec('loan2'), pg_temp.file('lf1'))) ->> 'result', 'done', 'loan files: an agreement added to a loan');
select is(pg_temp.j(format('select public.br_remove_file(%L, %L, 2, ''Wrong file'')', pg_temp.k('lf2'), (select id from public.br_files where loan_id = pg_temp.rec('loan2')))) ->> 'result', 'done', 'loan files: and removed with a reason');
select is((select count(*)::int from jsonb_array_elements(pg_temp.j(format('select public.admin_br_loan(%L)', pg_temp.rec('loan2'))) -> 'history') h where h ->> 'action' in ('file_added', 'file_removed')), 2, 'loan files: both are in the loan''s history');
select is(pg_temp.fig('2026-09-01', 'loan_received'), 100000::bigint, 'loan edit: cash in starts in September');
select is(pg_temp.j(format('select public.br_edit_loan(%L, %L, 3, null, ''Second Bank'', ''2026-10-01'', 100000, ''transfer'', null, ''Received in October'')', pg_temp.k('le1'), pg_temp.rec('loan2'))) ->> 'result', 'done', 'loan edit: the date moved to October');
select is(pg_temp.fig('2026-09-01', 'loan_received') || '/' || pg_temp.fig('2026-10-01', 'loan_received'), '0/100000', 'loan edit: cash in moves with it');
select is(pg_temp.j(format('select public.br_void_loan(%L, %L, 4, ''Never taken'')', pg_temp.k('lv1'), pg_temp.rec('loan2'))) ->> 'result', 'done', 'loan: voided');
select is(pg_temp.j(format('select public.br_add_files(%L, null, %L, 5, array[%L])', pg_temp.k('lf3'), pg_temp.rec('loan2'), pg_temp.file('lf3'))) ->> 'result', 'voided', 'loan files: none added to a voided loan');
select is(pg_temp.fig('2026-10-01', 'loan_received'), 0::bigint, 'loan: a voided loan leaves cash in');

select is(pg_temp.twice(format('select public.br_record_salaries(%L, ''2026-08-01'', ''2026-08-28'', ''cash'', %L)', pg_temp.k('rep1'),
  jsonb_build_array(jsonb_build_object('staff_id', (select s.id from public.br_staff s join public.br_payees p on p.id = s.payee_id where p.name = 'Bayo Staff'), 'amount_kobo', 300000)))), true, 'repeat: a salary batch');
select is(pg_temp.twice(format('select public.br_record_loan(%L, null, ''Repeat Bank'', ''2026-09-05'', 5000, ''cash'')', pg_temp.k('rep2'))), true, 'repeat: a loan');
select is(pg_temp.twice(format('select public.br_add_files(%L, %L, null, %s, array[%L])', pg_temp.k('rep3'), (pg_temp.e('f1')).id, (pg_temp.e('f1')).version, pg_temp.file('rep3'))), true, 'repeat: a file added');
select is(pg_temp.twice(format('select public.br_edit_entry(%L, %L, %s, ''2026-08-03'', 1000000, %L, null, null, ''cash'', null, ''n'', null, ''Cash, not transfer'')', pg_temp.k('rep4'), (pg_temp.e('f2')).id, (pg_temp.e('f2')).version, pg_temp.cat('Premises', 'Rent'))), true, 'repeat: an edit');
select is(pg_temp.twice(format('select public.br_void_entry(%L, %L, %s, ''Twice'')', pg_temp.k('rep5'), (pg_temp.e('y2')).id, (pg_temp.e('y2')).version)), true, 'repeat: a void');
select is(pg_temp.twice(format('select public.br_save_category(%L, null, %L, ''Cleaning'', true, null)', pg_temp.k('rep6'), (select id from public.br_category_groups where name = 'Premises'))), true, 'repeat: a category');
select is(pg_temp.twice(format('select public.br_save_payee(%L, null, ''Repeat Supplier'', ''supplier'', null, true, null)', pg_temp.k('rep7'))), true, 'repeat: a payee');
select is(pg_temp.twice(format('select public.br_save_staff(%L, null, ''Repeat Person'', null, 100, ''2026-01-01'', null, null)', pg_temp.k('rep8'))), true, 'repeat: a staff member');
select is(pg_temp.twice(format('select public.br_lock_month(%L, ''2026-06-01'', 0)', pg_temp.k('rep9'))), true, 'repeat: a lock');
select is(pg_temp.twice(format('select public.br_reopen_month(%L, ''2026-06-01'', 1, ''Late bill'')', pg_temp.k('rep10'))), true, 'repeat: a reopen');
select is(pg_temp.j(format('select public.br_save_category(%L, %L, null, ''Cleaning and pest control'', null, 1)', pg_temp.k('cat2'), pg_temp.cat('Premises', 'Cleaning'))) ->> 'result', 'done', 'settings: renamed with no on or off given');
select is(pg_temp.j(format('select public.br_save_category(%L, %L, null, ''Cleaning and pest control'', false, 2)', pg_temp.k('cat3'), pg_temp.cat('Premises', 'Cleaning and pest control'))) ->> 'result', 'done', 'settings: switched off');
select is(pg_temp.j(format('select public.br_save_category(%L, %L, null, ''Cleaning'', null, 3)', pg_temp.k('cat4'), pg_temp.cat('Premises', 'Cleaning and pest control'))) ->> 'result', 'done', 'settings: renamed again with no on or off given');
select is((select active from public.br_categories where id = pg_temp.cat('Premises', 'Cleaning')), false, 'settings: a rename never switches it back on');

select is(pg_temp.spend('pre', '2026-08-25', 4000, pg_temp.cat('Premises', 'Water')) ->> 'result', 'done', 'setup: a write before the lock');
select is(pg_temp.j(format('select public.br_lock_month(%L, ''2026-07-01'', 0)', pg_temp.k('lockjul'))) ->> 'result', 'done', 'lock: July locked');
select is(pg_temp.j(format('select public.br_lock_month(%L, ''2026-08-01'', 0)', pg_temp.k('lockaug'))) ->> 'result', 'done', 'lock: August locked');
select is(pg_temp.spend('pre', '2026-08-25', 4000, pg_temp.cat('Premises', 'Water')) ->> 'result', 'done', 'lock: a retry after the lock returns the first outcome, not month_locked');
select is(pg_temp.j(format('select public.br_record_loan(%L, null, ''Kudi'', ''2026-08-10'', 1000, ''cash'')', pg_temp.k('lk1'))) ->> 'result', 'month_locked', 'lock: a loan in a locked month');
select is(pg_temp.j(format('select public.br_edit_loan(%L, %L, 1, null, ''Kudi'', ''2026-08-02'', 10000000, ''cash'', null, ''x'')', pg_temp.k('lk2'), pg_temp.rec('loan1'))) ->> 'result', 'month_locked', 'lock: a loan edit in a locked month');
select is(pg_temp.j(format('select public.br_void_loan(%L, %L, 1, ''x'')', pg_temp.k('lk3'), pg_temp.rec('loan1'))) ->> 'result', 'month_locked', 'lock: a loan void in a locked month');
select is(pg_temp.j(format('select public.br_remove_file(%L, %L, %s, ''x'')', pg_temp.k('lk4'), (select id from public.br_files where entry_id = (pg_temp.e('f3')).id), (pg_temp.e('f3')).version)) ->> 'result', 'month_locked', 'lock: removing a receipt in a locked month');
select is(pg_temp.j(format('select public.br_edit_entry(%L, %L, %s, ''2026-09-03'', 1000000, %L, null, null, ''transfer'', null, ''n'', null, ''Wrong month'')', pg_temp.k('lk5'), (pg_temp.e('f1')).id, (pg_temp.e('f1')).version, pg_temp.cat('Delivery and logistics', 'Fuel'))) ->> 'result', 'month_locked', 'lock: moving an entry out of a locked month');
select is(pg_temp.j(format('select public.br_record_salaries(%L, ''2026-09-01'', ''2026-08-31'', ''cash'', %L)', pg_temp.k('lk6'),
  jsonb_build_array(jsonb_build_object('staff_id', (select s.id from public.br_staff s join public.br_payees p on p.id = s.payee_id where p.name = 'Bayo Staff'), 'amount_kobo', 1)))), '{"month": "2026-08", "result": "month_locked"}', 'lock: a salary paid in a locked month, for an open one');
select is(pg_temp.j(format('select public.br_record_salaries(%L, ''2026-07-01'', ''2026-08-31'', ''cash'', %L)', pg_temp.k('lk7'),
  jsonb_build_array(jsonb_build_object('staff_id', (select s.id from public.br_staff s join public.br_payees p on p.id = s.payee_id where p.name = 'Bayo Staff'), 'amount_kobo', 1)))) ->> 'month', '2026-07', 'lock: both months locked names the lower');

select is(pg_temp.try('update public.br_entry_versions set reason = ''x'''), 'P0001 fixed_record', 'append-only: versions are never updated');
select is(pg_temp.try('delete from public.br_entry_versions'), 'P0001 fixed_record', 'append-only: or deleted');
select is(pg_temp.try('update public.br_change_history set reason = ''x'''), 'P0001 fixed_record', 'append-only: history is never updated');
select is(pg_temp.try('delete from public.br_month_events'), 'P0001 fixed_record', 'append-only: month events are never deleted');
select is(pg_temp.try('update public.br_requests set record_id = null'), 'P0001 fixed_record', 'append-only: a request is never changed once answered');
select is(pg_temp.try('delete from public.br_categories'), 'P0001 fixed_record', 'never deleted: br_categories');
select is(pg_temp.try('delete from public.br_payees'), 'P0001 fixed_record', 'never deleted: br_payees');
select is(pg_temp.try('delete from public.br_staff'), 'P0001 fixed_record', 'never deleted: br_staff');
select is(pg_temp.try('delete from public.br_loans'), 'P0001 fixed_record', 'never deleted: br_loans');
select is(pg_temp.try('delete from public.br_entries'), 'P0001 fixed_record', 'never deleted: br_entries');
select is(pg_temp.try('delete from public.br_months'), 'P0001 fixed_record', 'never deleted: br_months');
select is(pg_temp.as_staff('update public.br_change_history set reason = ''x'''), 'ERR permission denied for table br_change_history', 'append-only: an admin has no direct way in at all');
select set_config('charis.personal_data_removal', 'on', true);
select is(pg_temp.try(format('update public.br_payees set name = %L, name_key = %L where name = ''Fuel Depot''', 'Removed x', 'removed x')), 'ok', 'owner step: the removal setting lets the owner replace a name');
select is(pg_temp.try('update public.br_change_history set before = null where table_name = ''br_payees'' and after ->> ''name'' = ''Fuel Depot'''), 'ok', 'owner step: and its copies in the history');
select set_config('charis.personal_data_removal', 'off', true);
select is(pg_temp.try('update public.br_change_history set reason = ''y'''), 'P0001 fixed_record', 'owner step: only while the setting is on');

select is(pg_temp.j('select public.admin_br_entries(''{"month":"2026-08-15"}'', null, 1)'), '{"result":"invalid","fields":["month"]}'::jsonb, 'entries: a mid-month date is not a month');
select is(pg_temp.j('select public.admin_br_entries(''{"salary_month":"2026-07-15"}'', null, 1)'), '{"result":"invalid","fields":["salary_month"]}'::jsonb, 'entries: nor a salary month');
select is((pg_temp.j('select public.admin_br_entries(''{"search":"%"}'', null, 0)') ->> 'total_rows')::int, 0, 'entries: a typed % is plain text, not a wildcard');
select is((pg_temp.j('select public.admin_br_entries(''{"search":"_"}'', null, 0)') ->> 'total_rows')::int, 0, 'entries: so is _');
select is(pg_temp.j(format('select public.br_save_staff(%L, null, ''Cara Staff'', null, 100, ''2026-01-01'', null, null)', pg_temp.k('cara1'))) ->> 'result', 'done', 'setup: Cara Staff');
select is(pg_temp.j(format('select public.br_save_staff(%L, %L, ''Cara Okafor'', null, 100, ''2026-01-01'', null, 1)', pg_temp.k('cara2'), pg_temp.rec('cara1'))) ->> 'result', 'done', 'staff: renamed');
select is((select (h.before ->> 'name') || '>' || (h.after ->> 'name') from public.br_change_history h join public.br_payees p on p.id = h.row_id where h.table_name = 'br_payees' and h.action = 'edited' and p.name = 'Cara Okafor'),
  'Cara Staff>Cara Okafor', 'staff: a rename is in the payee''s own history too');
select is(pg_temp.j('select public.admin_br_sales_lines(null, ''distributor'')'), '{"result":"invalid","fields":["month"]}'::jsonb, 'sales lines: no month is refused as a value');
select is(pg_temp.j('select public.admin_br_sales_lines(''2026-08-01'', ''shop'')'), '{"result":"invalid","fields":["kind"]}'::jsonb, 'sales lines: an unknown kind is refused as a value');
select is(pg_temp.j('select public.admin_br_payout_lines(null)'), '{"result":"invalid","fields":["month"]}'::jsonb, 'payout lines: no month is refused as a value');
select is(pg_temp.j('select public.admin_br_salary_sheet(null)'), '{"result":"invalid","fields":["month"]}'::jsonb, 'salary sheet: no month is refused as a value');
select is(pg_temp.j('select public.admin_br_machinery(1999)'), '{"result":"invalid","fields":["year"]}'::jsonb, 'machinery: a year before 2000 is refused as a value');
select * from finish();
rollback;
