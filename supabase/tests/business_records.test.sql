begin;
\ir helpers/world.psql

create function pg_temp.j(q text, who text default 'staff') returns jsonb language plpgsql as $$
declare r text := pg_temp.as_person(who, q);
begin
  if r like 'ERR%' then return jsonb_build_object('error', r); end if;
  return r::jsonb;
end $$;
create function pg_temp.k(n text) returns uuid language sql as $$ select md5('br-' || n)::uuid $$;
create function pg_temp.cat(g text, n text) returns uuid language sql as $$
  select c.id from public.br_categories c join public.br_category_groups x on x.id = c.group_id where x.name = g and c.name = n
$$;
create function pg_temp.entry(n text) returns public.br_entries language sql as $$ select e from public.br_entries e where e.request_key = pg_temp.k(n) order by e.created_at, e.id limit 1 $$;
create function pg_temp.loan(n text) returns public.br_loans language sql as $$ select l from public.br_loans l where l.id = (select r.record_id from public.br_requests r where r.key = pg_temp.k(n)) $$;
create function pg_temp.spend(n text, day text, amount bigint, cat uuid, payee text default null, ref text default null, note text default null, confirm boolean default false, files text default 'null', who text default 'staff') returns jsonb language sql as $$
  select pg_temp.j(format('select public.br_record_entry(%L, ''expense'', %L, %s, %L, null, %L, ''transfer'', %L, %L, null, null, %s, %L)',
    pg_temp.k(n), day, amount, cat, payee, ref, note, files, confirm), who)
$$;
create function pg_temp.file(who text, n text, size bigint default 1000, mime text default 'image/png') returns text language plpgsql as $$
declare name text := pg_temp.person(who) || '/' || pg_temp.k(n) || '/' || gen_random_uuid();
begin
  insert into storage.objects (bucket_id, name, metadata) values ('records', name, jsonb_build_object('size', size, 'mimetype', mime));
  return name;
end $$;
create function pg_temp.staff_row(n text) returns public.br_staff language sql as $$ select s from public.br_staff s join public.br_payees p on p.id = s.payee_id where p.name = n $$;
create function pg_temp.month_v(m text) returns int language sql as $$ select coalesce((select version from public.br_months where month = m::date), 0) $$;

select is((select count(*)::int from public.br_categories), 35, 'seed: the starting list of 35 categories');
select is((select count(*)::int from public.br_categories where system = 'other'), 7, 'seed: every group has an Other');
select is((select name from public.br_categories where system = 'salaries'), 'Salaries and wages', 'seed: Salaries and wages is a system category');

select is(pg_temp.as_person('approved', 'select count(*) from public.br_entries'), 'ERR permission denied for table br_entries', 'access: a distributor cannot read entries');
select is(pg_temp.as_staff('select count(*) from public.br_entries'), 'ERR permission denied for table br_entries', 'access: no direct select for an admin either');
select is(pg_temp.run_as('anon', null, 'select count(*) from public.br_payees'), 'ERR permission denied for table br_payees', 'access: anon cannot read payees');
select is(pg_temp.as_staff(format('update public.br_categories set name = %L', 'x')), 'ERR permission denied for table br_categories', 'access: no direct update on categories');
select is(pg_temp.as_staff('delete from public.br_payees'), 'ERR permission denied for table br_payees', 'access: no direct delete on payees');
select is(pg_temp.as_staff('delete from public.br_staff'), 'ERR permission denied for table br_staff', 'access: no direct delete on staff');
select is(pg_temp.as_person('approved', 'select public.admin_br_month(''2026-10-01'')'), 'ERR not_allowed', 'access: a distributor cannot open the monthly report');
select is(pg_temp.run_as('anon', null, 'select public.admin_br_month(''2026-10-01'')'), 'ERR permission denied for function admin_br_month', 'access: anon cannot call a report');
select is(pg_temp.as_person('approved', format('select public.br_record_entry(%L, ''expense'', ''2026-10-01'', 100, %L, null, null, ''cash'')', pg_temp.k('dist'), pg_temp.cat('Delivery and logistics', 'Fuel'))),
  'ERR not_allowed', 'access: a distributor cannot record');
select is(pg_temp.run_as('authenticated', (select json_build_object('role', 'authenticated', 'sub', id, 'session_id', session, 'aal', 'aal1') from pg_temp.people where who = 'staff'),
  format('select public.br_record_entry(%L, ''expense'', ''2026-10-01'', 100, %L, null, null, ''cash'')', pg_temp.k('aal1'), pg_temp.cat('Delivery and logistics', 'Fuel'))),
  'ERR not_allowed', 'access: an admin without the second factor cannot record');
select is(pg_temp.as_person('removed', format('select public.br_record_entry(%L, ''expense'', ''2026-10-01'', 100, %L, null, null, ''cash'')', pg_temp.k('removed'), pg_temp.cat('Delivery and logistics', 'Fuel'))),
  'ERR not_allowed', 'access: a removed admin cannot record');
select is((select count(*)::int from public.br_requests), 0, 'access: refused callers leave no request row');

select is(pg_temp.spend('fuel1', '2026-10-01', 2500000, pg_temp.cat('Delivery and logistics', 'Fuel'), 'Filling station, Trans-Amadi', 'REF-1') ->> 'result', 'done', 'record: an expense');
select is((select p.kind from public.br_payees p where p.name = 'Filling station, Trans-Amadi'), 'supplier', 'record: a typed payee for money out is a supplier');
select is((select count(*)::int from public.br_change_history where table_name = 'br_payees' and action = 'created'), 1, 'record: the new payee has a created history row');
select is((select action || ' ' || version || ' ' || (reason is null) from public.br_entry_versions where entry_id = (pg_temp.entry('fuel1')).id), 'recorded 1 true', 'record: version 1 is kept');
select is(pg_temp.spend('fuel1', '2026-10-01', 2500000, pg_temp.cat('Delivery and logistics', 'Fuel'), 'Filling station, Trans-Amadi', 'REF-1') ->> 'record_id', (pg_temp.entry('fuel1')).id::text, 'repeat: the same key and request returns the first result');
select is(pg_temp.spend('fuel1', '2026-10-01', 999, pg_temp.cat('Delivery and logistics', 'Fuel')), jsonb_build_object('result', 'already_recorded', 'record_id', (pg_temp.entry('fuel1')).id), 'repeat: the same key with a changed request returns already_recorded');
select is((select count(*)::int from public.br_entries where request_key = pg_temp.k('fuel1')), 1, 'repeat: one entry only');
select is(pg_temp.j(format('select public.br_void_entry(%L, %L, 1, ''x'')', pg_temp.k('fuel1'), (pg_temp.entry('fuel1')).id)) ->> 'result', 'key_in_use', 'repeat: a key used for another function is refused');
select is(pg_temp.spend('fuel1', '2026-10-01', 2500000, pg_temp.cat('Delivery and logistics', 'Fuel'), who => 'staff2') ->> 'result', 'key_in_use', 'repeat: a key used by another admin is refused');
select is(pg_temp.try(format('update public.br_requests set result = ''{}'' where key = %L', pg_temp.k('fuel1'))), 'P0001 fixed_record', 'repeat: a stored result cannot be changed');
select is(pg_temp.try(format('delete from public.br_requests where key = %L', pg_temp.k('fuel1'))), 'P0001 fixed_record', 'repeat: a request row cannot be deleted');

select is(pg_temp.spend('dup1', '2026-10-01', 2500000, pg_temp.cat('Delivery and logistics', 'Fuel'), 'filling station,  trans-amadi') ->> 'result', 'possible_duplicate', 'duplicate: same kind, date, amount and payee warns (names matched by their key)');
select is(pg_temp.spend('dup1', '2026-10-01', 2500000, pg_temp.cat('Delivery and logistics', 'Fuel'), 'filling station,  trans-amadi', confirm => true) ->> 'result', 'possible_duplicate', 'duplicate: the same key returns the stored refusal');
select is(pg_temp.spend('dup2', '2026-10-01', 2500000, pg_temp.cat('Delivery and logistics', 'Fuel'), 'filling station,  trans-amadi', confirm => true) ->> 'result', 'done', 'duplicate: a new key with the tick records it');
select is(pg_temp.spend('dup3', '2026-10-01', 2500000, pg_temp.cat('Delivery and logistics', 'Fuel'), 'Another station', 'REF-1') ->> 'result', 'done', 'duplicate: payees both set and different do not warn, even with equal references');
select is(pg_temp.spend('dup4', '2026-10-01', 2500000, pg_temp.cat('Delivery and logistics', 'Fuel'), null, 'REF-1') ->> 'result', 'possible_duplicate', 'duplicate: no payee on one side and equal references warns');
select is(pg_temp.spend('dup5', '2026-10-01', 2500000, pg_temp.cat('Delivery and logistics', 'Fuel'), null, null) ->> 'result', 'done', 'duplicate: no payee and no reference does not warn');
select is(pg_temp.spend('dup6', '2026-10-01', 2500001, pg_temp.cat('Delivery and logistics', 'Fuel'), 'Filling station, Trans-Amadi') ->> 'result', 'done', 'duplicate: a different amount does not warn');
select is(pg_temp.spend('dup7', '2026-09-30', 2500000, pg_temp.cat('Delivery and logistics', 'Fuel'), 'Filling station, Trans-Amadi') ->> 'result', 'done', 'duplicate: a different date does not warn');

select is(pg_temp.spend('bad1', '2026-10-02', 100, pg_temp.cat('Delivery and logistics', 'Fuel')), '{"result": "invalid", "fields": ["paid_on"]}', 'validation: tomorrow in Lagos is refused');
select is(pg_temp.spend('bad2', '2026-10-01', 0, pg_temp.cat('Delivery and logistics', 'Fuel')) -> 'fields', '["amount_kobo"]', 'validation: an amount of 0 is refused');
select is(pg_temp.spend('bad3', '2026-10-01', -1, pg_temp.cat('Delivery and logistics', 'Fuel')) -> 'fields', '["amount_kobo"]', 'validation: an amount of -1 is refused');
select is(pg_temp.spend('ok1', '2026-10-01', 1, pg_temp.cat('Delivery and logistics', 'Fuel')) ->> 'result', 'done', 'validation: 1 kobo is accepted');
select is(pg_temp.spend('bad4', '2026-10-01', 100, pg_temp.cat('People', 'Salaries and wages')) -> 'fields', '["category_id"]', 'validation: an expense cannot use Salaries and wages');
select is(pg_temp.spend('bad5', '2026-10-01', 100, pg_temp.cat('Other income', 'Grants')) -> 'fields', '["category_id"]', 'validation: an expense cannot use an income category');
select is(pg_temp.spend('bad6', '2026-10-01', 100, pg_temp.cat('Premises', 'Other')) -> 'fields', '["note"]', 'validation: Other needs a note');
select is(pg_temp.spend('ok2', '2026-10-01', 100, pg_temp.cat('Premises', 'Other'), note => 'Gate lock') ->> 'result', 'done', 'validation: Other with a note is accepted');
select is(pg_temp.j(format('select public.br_record_entry(%L, ''owner_in'', ''2026-10-01'', 500, %L, null, null, ''cash'')', pg_temp.k('bad7'), pg_temp.cat('Other income', 'Grants'))) -> 'fields', '["category_id"]', 'validation: owner money takes no category');
select is(pg_temp.j(format('select public.br_record_entry(%L, ''owner_in'', ''2026-10-01'', 500, null, null, ''Mr Owner'', ''cash'')', pg_temp.k('bad8'))) -> 'fields', '["payee"]', 'validation: owner money takes no payee');
select is(pg_temp.j(format('select public.br_record_entry(%L, ''owner_in'', ''2026-10-01'', 500000000, null, null, null, ''transfer'')', pg_temp.k('own1'))) ->> 'result', 'done', 'record: owner money in');
select is(pg_temp.j(format('select public.br_record_entry(%L, ''expense'', ''2026-10-01'', 100, %L, null, null, null)', pg_temp.k('bad9'), pg_temp.cat('Delivery and logistics', 'Fuel'))) -> 'fields', '["method"]', 'validation: a method is required');
select is(pg_temp.j(format('select public.br_record_entry(%L, ''salary'', ''2026-10-01'', 100, %L, null, null, ''cash'')', pg_temp.k('bad10'), pg_temp.cat('People', 'Salaries and wages'))) -> 'fields', '["kind"]', 'validation: salaries are recorded only from the salary sheet');
select is(pg_temp.j(format('select public.br_record_entry(%L, ''expense'', ''2026-10-01'', 100, %L, null, null, ''cash'', null, null, null, 5)', pg_temp.k('bad11'), pg_temp.cat('Delivery and logistics', 'Fuel'))) -> 'fields', '["interest_kobo"]', 'validation: an interest part only on a repayment');
select is((select count(*)::int from public.br_payees where name = 'Mr Owner'), 0, 'nothing partial: a refused record leaves no new payee');

select is(pg_temp.spend('files1', '2026-10-01', 7000, pg_temp.cat('Premises', 'Water'), files => format('array[%L, %L, %L]', pg_temp.file('staff', 'files1'), pg_temp.file('staff', 'files1'), pg_temp.file('staff', 'files1'))) ->> 'result', 'done', 'files: 3 receipts accepted');
select is(pg_temp.spend('files2', '2026-10-01', 7001, pg_temp.cat('Premises', 'Water'), files => format('array[%L, %L, %L, %L]', pg_temp.file('staff', 'files2'), pg_temp.file('staff', 'files2'), pg_temp.file('staff', 'files2'), pg_temp.file('staff', 'files2'))) -> 'fields', '["files"]', 'files: a 4th is refused');
select is(pg_temp.spend('files3', '2026-10-01', 7002, pg_temp.cat('Premises', 'Water'), files => format('array[%L]', pg_temp.file('staff', 'files3', 10485760))) ->> 'result', 'done', 'files: 10 MB accepted');
select is(pg_temp.spend('files4', '2026-10-01', 7003, pg_temp.cat('Premises', 'Water'), files => format('array[%L]', pg_temp.file('staff', 'files4', 10485761))) -> 'fields', '["files"]', 'files: 10 MB and 1 byte refused');
select is(pg_temp.spend('files5', '2026-10-01', 7004, pg_temp.cat('Premises', 'Water'), files => format('array[%L]', pg_temp.file('staff', 'files5', 10, 'image/heic'))) -> 'fields', '["files"]', 'files: a wrong type refused');
select is(pg_temp.spend('files6', '2026-10-01', 7005, pg_temp.cat('Premises', 'Water'), files => format('array[%L]', pg_temp.file('staff2', 'files6'))) -> 'fields', '["files"]', 'files: a path under another admin refused');
select is(pg_temp.spend('files7', '2026-10-01', 7006, pg_temp.cat('Premises', 'Water'), files => format('array[%L]', pg_temp.file('staff', 'other-key'))) -> 'fields', '["files"]', 'files: a path under another request key refused');
select is((select count(*)::int from public.br_files where entry_id = (pg_temp.entry('files1')).id), 3, 'files: kept with the entry');

create temp table fr as select (pg_temp.entry('files1')).id as id, (select id from public.br_files where entry_id = (pg_temp.entry('files1')).id order by added_at, id limit 1) as file;
select is(pg_temp.j(format('select public.br_add_files(%L, %L, null, %s, array[%L])', pg_temp.k('add1'), (select id from fr), (pg_temp.entry('files1')).version, pg_temp.file('staff', 'add1'))) -> 'fields', '["files"]', 'files: a 4th added later is refused');
select is(pg_temp.j(format('select public.br_remove_file(%L, %L, %s, null)', pg_temp.k('rm0'), (select file from fr), (pg_temp.entry('files1')).version)) -> 'fields', '["reason"]', 'files: removing needs a reason');
select is(pg_temp.j(format('select public.br_remove_file(%L, %L, %s, ''Wrong photo'')', pg_temp.k('rm1'), (select file from fr), (pg_temp.entry('files1')).version)) ->> 'result', 'done', 'files: a receipt removed with a reason');
select is((select action || ' ' || reason from public.br_change_history where table_name = 'br_files' and row_id = (select file from fr) and action = 'file_removed'), 'file_removed Wrong photo', 'files: the removal is in the history');
select is((pg_temp.entry('files1')).version, 2, 'files: a file change raises the version');
select is((select count(*)::int from public.br_entry_versions where entry_id = (select id from fr)), 1, 'files: with no new version row');
select is(pg_temp.j(format('select public.br_remove_file(%L, %L, %s, ''Again'')', pg_temp.k('rm2'), (select file from fr), (pg_temp.entry('files1')).version)) ->> 'result', 'stale', 'files: removing a removed file again is stale');
select is(pg_temp.try(format('update public.br_files set remove_reason = ''changed'' where id = %L', (select file from fr))), 'P0001 fixed_record', 'files: removal columns are set once only');
select is(pg_temp.try(format('delete from public.br_files where id = %L', (select file from fr))), 'P0001 fixed_record', 'files: never deleted');
select is(pg_temp.j(format('select public.br_add_files(%L, %L, null, %s, array[%L])', pg_temp.k('add2'), (select id from fr), (pg_temp.entry('files1')).version, pg_temp.file('staff', 'add2'))) ->> 'result', 'done', 'files: a removed file frees its place');
select is((select action || ' ' || (reason is null) from public.br_change_history where table_name = 'br_files' and action = 'file_added' and after ->> 'storage_path' like '%' || pg_temp.k('add2') || '%'), 'file_added true', 'files: an added file has a history row with no reason');
select is((select count(*)::int from public.br_change_history where table_name = 'br_files' and action = 'file_added' and after ->> 'entry_id' = (select id from fr)::text), 4, 'files: receipts saved with the entry are in its history too');
select is(pg_temp.j(format('select public.admin_br_entry(%L)', (select id from fr))) -> 'last' ->> 'by', 'Person staff', 'files: the newest change names who added the file');
select is((select count(*)::int from jsonb_array_elements(pg_temp.j(format('select public.admin_br_entry(%L)', (select id from fr))) -> 'files') f where (f ->> 'present')::boolean), 3, 'files: each file is marked present');
select is(pg_temp.as_staff(format('select public.can_read_record_file(%L)', (select file from fr))), 'false', 'files: a removed file cannot be opened');
select is(pg_temp.as_staff(format('select public.can_read_record_file(%L)', (select id from public.br_files where entry_id = (select id from fr) and removed_at is null order by added_at limit 1))), 'true', 'files: an admin can open a kept file');
select is(pg_temp.as_person('approved', format('select public.can_read_record_file(%L)', (select id from public.br_files where entry_id = (select id from fr) and removed_at is null order by added_at limit 1))), 'false', 'files: a distributor cannot');
select is(pg_temp.as_staff(format('select public.record_file(%L)', (select file from fr))), 'ERR permission denied for function record_file', 'files: the path lookup is for the server only');

select is(pg_temp.j(format('select public.br_edit_entry(%L, %L, 1, ''2026-10-01'', 2600000, %L, null, null, ''cash'', ''REF-1'', null, null, null)', pg_temp.k('ed0'), (pg_temp.entry('fuel1')).id, pg_temp.cat('Delivery and logistics', 'Fuel'))) -> 'fields', '["reason"]', 'edit: a reason is required');
select is(pg_temp.j(format('select public.br_edit_entry(%L, %L, 1, ''2026-10-01'', 2600000, %L, %L, null, ''cash'', ''REF-1'', null, null, ''Typed wrong'')', pg_temp.k('ed1'), (pg_temp.entry('fuel1')).id, pg_temp.cat('Delivery and logistics', 'Fuel'), (pg_temp.entry('fuel1')).payee_id)) ->> 'result', 'done', 'edit: amount and method changed with a reason');
select is((select string_agg(action || ':' || version || ':' || coalesce(reason, '-'), ',' order by version) from public.br_entry_versions where entry_id = (pg_temp.entry('fuel1')).id), 'recorded:1:-,edited:2:Typed wrong', 'edit: version 2 with its reason');
select is(pg_temp.j(format('select public.br_edit_entry(%L, %L, 1, ''2026-10-01'', 2700000, %L, null, null, ''cash'', null, null, null, ''Again'')', pg_temp.k('ed2'), (pg_temp.entry('fuel1')).id, pg_temp.cat('Delivery and logistics', 'Fuel'))) ->> 'result', 'stale', 'edit: an old version is stale');
select is(pg_temp.j(format('select public.br_edit_entry(%L, %L, 1, ''2026-10-01'', 2700000, %L, null, null, ''cash'', null, null, null, ''Again'')', pg_temp.k('ed2'), (pg_temp.entry('fuel1')).id, pg_temp.cat('Delivery and logistics', 'Fuel'))) ->> 'by', 'Person staff', 'edit: the stale reply names who changed it');
select is(pg_temp.j(format('select public.br_edit_entry(%L, %L, 2, ''2026-10-01'', 2600000, %L, null, ''New Fuel Co'', ''cash'', null, null, null, ''Right station'')', pg_temp.k('ed3'), (pg_temp.entry('fuel1')).id, pg_temp.cat('Delivery and logistics', 'Fuel'))) ->> 'result', 'done', 'edit: a new payee typed on an edit');
select is((select p.name from public.br_payees p where p.id = (pg_temp.entry('fuel1')).payee_id), 'New Fuel Co', 'edit: the entry uses it');
select is(pg_temp.j(format('select public.br_void_entry(%L, %L, 3, null)', pg_temp.k('vd0'), (pg_temp.entry('fuel1')).id)) -> 'fields', '["reason"]', 'void: a reason is required');
select is(pg_temp.j(format('select public.br_void_entry(%L, %L, 3, ''Entered twice'')', pg_temp.k('vd1'), (pg_temp.entry('fuel1')).id)) ->> 'result', 'done', 'void: voided with a reason');
select is((select action || ' ' || version || ' ' || reason from public.br_entry_versions where entry_id = (pg_temp.entry('fuel1')).id and version = 4), 'voided 4 Entered twice', 'void: version 4');
select is(pg_temp.j(format('select public.br_void_entry(%L, %L, 4, ''Again'')', pg_temp.k('vd2'), (pg_temp.entry('fuel1')).id)) ->> 'result', 'voided', 'void: a voided entry cannot be voided again');
select is(pg_temp.j(format('select public.br_edit_entry(%L, %L, 4, ''2026-10-01'', 1, %L, null, null, ''cash'', null, null, null, ''x'')', pg_temp.k('ed4'), (pg_temp.entry('fuel1')).id, pg_temp.cat('Delivery and logistics', 'Fuel'))) ->> 'result', 'voided', 'void: a voided entry is read-only');
select is(pg_temp.j(format('select public.br_add_files(%L, %L, null, 4, array[%L])', pg_temp.k('add3'), (pg_temp.entry('fuel1')).id, pg_temp.file('staff', 'add3'))) ->> 'result', 'voided', 'void: no files added to a voided entry');
select is(pg_temp.try(format('update public.br_entry_versions set reason = ''x'' where entry_id = %L', (pg_temp.entry('fuel1')).id)), 'P0001 fixed_record', 'append-only: versions never change');
select is(pg_temp.try('delete from public.br_change_history'), 'P0001 fixed_record', 'append-only: history is never deleted');
select is(pg_temp.spend('dup8', '2026-10-01', 2600000, pg_temp.cat('Delivery and logistics', 'Fuel'), 'New Fuel Co') ->> 'result', 'done', 'duplicate: a voided match does not warn');

select is(pg_temp.j(format('select public.br_save_category(%L, null, %L, ''  gas  '', true, null)', pg_temp.k('c1'), (select id from public.br_category_groups where name = 'Premises'))) ->> 'result', 'done', 'settings: a category added');
select is(pg_temp.j(format('select public.br_save_category(%L, null, %L, ''GAS'', true, null)', pg_temp.k('c2'), (select id from public.br_category_groups where name = 'Premises'))) ->> 'result', 'duplicate', 'settings: the same name in a group is refused by its key');
select is(pg_temp.j(format('select public.br_save_category(%L, null, %L, ''Gas'', true, null)', pg_temp.k('c3'), (select id from public.br_category_groups where name = 'Delivery and logistics'))) ->> 'result', 'done', 'settings: the same name in another group is allowed');
select is(pg_temp.j(format('select public.br_save_category(%L, %L, null, ''Gas'', false, 1)', pg_temp.k('c4'), pg_temp.cat('Premises', 'gas'))) ->> 'result', 'done', 'settings: renamed and switched off');
select is((select action from public.br_change_history where table_name = 'br_categories' and row_id = pg_temp.cat('Premises', 'Gas') order by id desc limit 1), 'switched_off', 'settings: switched off in the history');
select is(pg_temp.spend('gas1', '2026-10-01', 100, pg_temp.cat('Premises', 'Gas')) ->> 'result', 'category_off', 'settings: a switched-off category is refused for a new entry');
select is(pg_temp.j(format('select public.br_save_category(%L, %L, null, ''Gas'', true, 1)', pg_temp.k('c5'), pg_temp.cat('Premises', 'Gas'))) ->> 'result', 'stale', 'settings: an old version is stale');
select is(pg_temp.j(format('select public.br_save_category(%L, %L, null, ''Gas'', true, 2)', pg_temp.k('c6'), pg_temp.cat('Premises', 'Gas'))) ->> 'result', 'done', 'settings: switched on again');
select is((select action from public.br_change_history where table_name = 'br_categories' and row_id = pg_temp.cat('Premises', 'Gas') order by id desc limit 1), 'switched_on', 'settings: switched on in the history');
select is(pg_temp.j(format('select public.br_save_category(%L, %L, null, ''Other'', false, 1)', pg_temp.k('c7'), pg_temp.cat('Premises', 'Other'))) -> 'fields', '["active"]', 'settings: a system category cannot be switched off');
select is(pg_temp.j(format('select public.br_save_category(%L, %L, null, ''Other premises costs'', true, 1)', pg_temp.k('c8'), pg_temp.cat('Premises', 'Other'))) ->> 'result', 'done', 'settings: a system category can be renamed');
select is(pg_temp.j(format('select public.br_save_payee(%L, null, ''Ade Ltd'', ''supplier'', null, true, null)', pg_temp.k('p1'))) ->> 'result', 'done', 'settings: a payee added');
select is(pg_temp.j(format('select public.br_save_payee(%L, null, '' ade  ltd'', ''other'', null, true, null)', pg_temp.k('p2'))) ->> 'result', 'duplicate', 'settings: a duplicate payee name refused by its key');
select is(pg_temp.j(format('select public.br_save_payee(%L, %L, ''ADE LTD'', ''lender'', null, true, 1)', pg_temp.k('p3'), (select id from public.br_payees where name = 'Ade Ltd'))) ->> 'result', 'done', 'settings: renamed to its own name in other letters and given a new kind');
select is((select (before ->> 'kind') || '>' || (after ->> 'kind') from public.br_change_history where table_name = 'br_payees' and row_id = (select id from public.br_payees where name_key = 'ade ltd') order by id desc limit 1), 'supplier>lender', 'settings: the kind change is in the history with before and after');

select is(pg_temp.j(format('select public.br_save_staff(%L, null, ''Ngozi A.'', ''Sales'', 30000000, ''2026-06-01'', null, null)', pg_temp.k('s1'))) ->> 'result', 'done', 'staff: added to the pay list');
select is(pg_temp.j(format('select public.br_save_staff(%L, null, ''Samuel I.'', ''Driver'', 20000000, ''2026-09-15'', null, null)', pg_temp.k('s2'))) ->> 'result', 'done', 'staff: another person, starting mid-September');
select is(pg_temp.j(format('select public.br_save_staff(%L, null, ''Ade Ltd'', null, 1000, ''2026-06-01'', null, null)', pg_temp.k('s3'))) ->> 'result', 'duplicate', 'staff: a name already used by a payee is refused');
select is(pg_temp.j(format('select public.br_save_staff(%L, %L, ''Ngozi A.'', ''Sales'', 32000000, ''2026-06-01'', null, 1)', pg_temp.k('s4'), (pg_temp.staff_row('Ngozi A.')).id)) -> 'fields', '["reason"]', 'staff: a pay change needs a reason');
select is(pg_temp.j(format('select public.br_save_staff(%L, %L, ''Ngozi A.'', ''Sales'', 32000000, ''2026-06-01'', null, 1, ''Raise'')', pg_temp.k('s5'), (pg_temp.staff_row('Ngozi A.')).id)) ->> 'result', 'done', 'staff: a pay change saved with the name unchanged');
select is(pg_temp.j(format('select public.br_save_staff(%L, %L, ''Ngozi A.'', ''Sales'', 32000000, ''2026-06-01'', ''2026-05-01'', 2)', pg_temp.k('s6'), (pg_temp.staff_row('Ngozi A.')).id)) -> 'fields', '["left_on"]', 'staff: left before started is refused');
select is(pg_temp.j(format('select public.br_save_payee(%L, %L, ''Ngozi'', ''other'', null, true, 1)', pg_temp.k('p4'), (pg_temp.staff_row('Ngozi A.')).payee_id)) ->> 'result', 'staff_payee', 'staff: a staff payee is changed only on Salaries');

select is(pg_temp.j(format('select public.br_record_salaries(%L, ''2026-09-01'', ''2026-10-01'', ''transfer'', %L)', pg_temp.k('sal1'),
  jsonb_build_array(jsonb_build_object('staff_id', (pg_temp.staff_row('Ngozi A.')).id, 'amount_kobo', 32000000), jsonb_build_object('staff_id', (pg_temp.staff_row('Samuel I.')).id, 'amount_kobo', 20000000)))) ->> 'result',
  'done', 'salaries: September paid on 1 October, including someone who started mid-month');
select is((select count(*)::int from public.br_entries where request_key = pg_temp.k('sal1') and kind = 'salary' and category_id = pg_temp.cat('People', 'Salaries and wages')
  and payee_id in (select payee_id from public.br_staff)), 2, 'salaries: one entry each, in Salaries and wages, paid to the staff payee');
select is(pg_temp.j(format('select public.br_record_salaries(%L, ''2026-09-01'', ''2026-10-01'', ''transfer'', %L)', pg_temp.k('sal1'),
  jsonb_build_array(jsonb_build_object('staff_id', (pg_temp.staff_row('Ngozi A.')).id, 'amount_kobo', 1)))) -> 'entry_ids' -> 0 is not null and true,
  true, 'salaries: a repeat with a different batch returns entry ids');
select is((select to_jsonb(array_agg(x order by x)) from jsonb_array_elements_text(pg_temp.j(format('select public.br_record_salaries(%L, ''2026-09-01'', ''2026-10-01'', ''transfer'', %L)', pg_temp.k('sal1'),
  jsonb_build_array(jsonb_build_object('staff_id', (pg_temp.staff_row('Ngozi A.')).id, 'amount_kobo', 1)))) -> 'entry_ids') x),
  (select to_jsonb(array_agg(id::text order by id::text)) from public.br_entries where request_key = pg_temp.k('sal1')), 'salaries: the ids of the first batch');
select is(pg_temp.j(format('select public.br_record_salaries(%L, ''2026-09-01'', ''2026-10-01'', ''transfer'', %L)', pg_temp.k('sal2'),
  jsonb_build_array(jsonb_build_object('staff_id', (pg_temp.staff_row('Ngozi A.')).id, 'amount_kobo', 5000000)))) ->> 'result', 'already_paid', 'salaries: someone already paid for the month needs Record another');
select is(pg_temp.j(format('select public.br_record_salaries(%L, ''2026-09-01'', ''2026-10-01'', ''transfer'', %L)', pg_temp.k('sal3'),
  jsonb_build_array(jsonb_build_object('staff_id', (pg_temp.staff_row('Ngozi A.')).id, 'amount_kobo', 5000000, 'confirm_second', true)))) ->> 'result', 'done', 'salaries: allowed with it');
select is(pg_temp.j(format('select public.br_record_salaries(%L, ''2026-08-01'', ''2026-10-01'', ''transfer'', %L)', pg_temp.k('sal4'),
  jsonb_build_array(jsonb_build_object('staff_id', (pg_temp.staff_row('Ngozi A.')).id, 'amount_kobo', 1), jsonb_build_object('staff_id', (pg_temp.staff_row('Samuel I.')).id, 'amount_kobo', 1)))) ->> 'result',
  'not_on_sheet', 'salaries: someone before their start month is not on the sheet');
select is((select count(*)::int from public.br_entries where request_key = pg_temp.k('sal4')), 0, 'nothing partial: the whole batch is refused');
select is(pg_temp.j(format('select public.br_record_salaries(%L, ''2026-11-01'', ''2026-10-01'', ''transfer'', %L)', pg_temp.k('sal5'),
  jsonb_build_array(jsonb_build_object('staff_id', (pg_temp.staff_row('Ngozi A.')).id, 'amount_kobo', 1)))) -> 'fields', '["salary_month"]', 'salaries: a month after this one is refused');
select is(pg_temp.j(format('select public.br_record_salaries(%L, ''2026-09-15'', ''2026-10-01'', ''transfer'', %L)', pg_temp.k('sal6'),
  jsonb_build_array(jsonb_build_object('staff_id', (pg_temp.staff_row('Ngozi A.')).id, 'amount_kobo', 1)))) -> 'fields', '["salary_month"]', 'salaries: a salary month must be a first day');
select is(pg_temp.j(format('select public.br_record_salaries(%L, ''2026-10-01'', ''2026-10-01'', ''transfer'', ''[]'')', pg_temp.k('sal7'))) -> 'fields', '["lines"]', 'salaries: an empty batch is refused');
select is(pg_temp.j(format('select public.br_record_salaries(%L, ''2026-10-01'', ''2026-10-01'', ''transfer'', %L)', pg_temp.k('sal8'),
  jsonb_build_array(jsonb_build_object('staff_id', (pg_temp.staff_row('Ngozi A.')).id, 'amount_kobo', 1), jsonb_build_object('staff_id', (pg_temp.staff_row('Ngozi A.')).id, 'amount_kobo', 2)))) -> 'fields', '["lines"]', 'salaries: two lines for one person refused');
select is(pg_temp.j(format('select public.br_save_staff(%L, %L, ''Samuel I.'', ''Driver'', 20000000, ''2026-10-01'', null, 1)', pg_temp.k('s7'), (pg_temp.staff_row('Samuel I.')).id)) ->> 'result', 'invalid', 'staff: a start date that would drop a month holding a salary is refused');
select is(pg_temp.j(format('select public.br_save_staff(%L, %L, ''Samuel I.'', ''Driver'', 20000000, ''2026-09-15'', ''2026-09-01'', 1)', pg_temp.k('s8'), (pg_temp.staff_row('Samuel I.')).id)) ->> 'result', 'done', 'staff: the month they leave stays on the sheet');
select is(pg_temp.j(format('select public.br_record_salaries(%L, ''2026-10-01'', ''2026-10-01'', ''transfer'', %L)', pg_temp.k('sal9'),
  jsonb_build_array(jsonb_build_object('staff_id', (pg_temp.staff_row('Samuel I.')).id, 'amount_kobo', 1)))) ->> 'result', 'not_on_sheet', 'salaries: the month after they left is refused');
select is(pg_temp.j(format('select public.br_edit_entry(%L, %L, 1, ''2026-10-01'', 33000000, null, %L, null, ''transfer'', null, null, null, ''x'')', pg_temp.k('ed5'),
  (select id from public.br_entries where request_key = pg_temp.k('sal1') and staff_id = (pg_temp.staff_row('Ngozi A.')).id), (pg_temp.staff_row('Samuel I.')).payee_id)) -> 'fields', '["payee"]', 'salaries: the payee of a salary cannot change');

select is(pg_temp.j(format('select public.br_record_loan(%L, null, ''Kudi Microfinance'', ''2026-09-03'', 500000000, ''transfer'', ''12 months'', null)', pg_temp.k('l1'))) ->> 'result', 'done', 'loans: a loan recorded');
select is((select kind || ' ' || direction || ' ' || amount_kobo from public.br_entries where loan_id = (pg_temp.loan('l1')).id), 'loan_received in 500000000', 'loans: with its money-in entry');
select is((select kind from public.br_payees where name = 'Kudi Microfinance'), 'lender', 'loans: a typed lender is a lender');
select is(pg_temp.j(format('select public.br_record_loan(%L, %L, null, ''2026-09-03'', 1000, ''cash'')', pg_temp.k('l2'), (pg_temp.staff_row('Ngozi A.')).payee_id)) -> 'fields', '["lender"]', 'loans: a staff payee cannot be a lender');
select is(pg_temp.j(format('select public.br_record_loan(%L, null, ''ngozi  a.'', ''2026-09-03'', 1000, ''cash'')', pg_temp.k('l3'))) -> 'fields', '["lender"]', 'loans: not by typing their name either');
select is(pg_temp.j(format('select public.br_record_loan(%L, null, ''Bank X'', ''2026-10-02'', 1000, ''cash'')', pg_temp.k('l4'))) -> 'fields', '["received_on"]', 'loans: not dated tomorrow');
create function pg_temp.repay(n text, day text, amount bigint, interest bigint, loan text default 'l1') returns jsonb language sql as $$
  select pg_temp.j(format('select public.br_record_entry(%L, ''loan_repayment'', %L, %s, null, null, null, ''transfer'', null, null, %L, %s)', pg_temp.k(n), day, amount, (pg_temp.loan(loan)).id, coalesce(interest::text, 'null')))
$$;
select is(pg_temp.repay('r0', '2026-09-02', 1000, 0) -> 'fields', '["paid_on"]', 'loans: a repayment before the loan was received is refused');
select is(pg_temp.repay('r1', '2026-09-30', 27500000, null) -> 'fields', '["interest_kobo"]', 'loans: the interest part is required');
select is(pg_temp.repay('r1', '2026-09-30', 27500000, 27500001) ->> 'result', 'invalid', 'loans: interest above the amount refused');
select is(pg_temp.repay('r2', '2026-09-30', 27500000, 7500000) ->> 'result', 'done', 'loans: a repayment with interest');
select is((pg_temp.entry('r2')).payee_id, (pg_temp.loan('l1')).lender_payee_id, 'loans: the repayment is paid to the lender');
select is((pg_temp.j('select public.admin_br_loans()') -> 'rows' -> 0 ->> 'owed_kobo')::bigint, 480000000::bigint, 'loans: still owed is the loan less the principal repaid');
select is(pg_temp.repay('r3', '2026-10-01', 480000001, 0) ->> 'result', 'loan_below_zero', 'loans: 1 kobo over what is owed is refused');
select is(pg_temp.repay('r4', '2026-10-01', 480000000, 0) ->> 'result', 'done', 'loans: exactly what is owed pays it off');
select is(pg_temp.j('select public.admin_br_loans()') -> 'rows' -> 0 ->> 'status', 'paid_off', 'loans: paid off at zero');
select is(pg_temp.repay('r5', '2026-10-01', 5000, 5000) ->> 'result', 'done', 'loans: an interest-only repayment on a paid-off loan is allowed');
select is(pg_temp.j(format('select public.br_edit_loan(%L, %L, 1, null, ''Kudi Microfinance'', ''2026-09-03'', 479999999, ''transfer'', null, ''x'')', pg_temp.k('le1'), (pg_temp.loan('l1')).id)) ->> 'result', 'below_repaid', 'loans: the amount cannot drop below the principal repaid');
select is(pg_temp.j(format('select public.br_edit_loan(%L, %L, 1, null, ''Another Bank'', ''2026-09-03'', 500000000, ''transfer'', null, ''x'')', pg_temp.k('le2'), (pg_temp.loan('l1')).id)) ->> 'result', 'has_repayments', 'loans: the lender cannot change while repayments stand');
select is((select count(*)::int from public.br_payees where name = 'Another Bank'), 0, 'nothing partial: a refused lender change leaves no new payee');
select is(pg_temp.j(format('select public.br_edit_loan(%L, %L, 1, %L, null, ''2026-10-01'', 500000000, ''transfer'', null, ''x'')', pg_temp.k('le3'), (pg_temp.loan('l1')).id, (pg_temp.loan('l1')).lender_payee_id)) -> 'fields', '["received_on"]', 'loans: the date cannot move after its first repayment');
select is(pg_temp.j(format('select public.br_void_loan(%L, %L, 1, ''x'')', pg_temp.k('lv1'), (pg_temp.loan('l1')).id)) ->> 'result', 'has_repayments', 'loans: a loan with repayments cannot be voided');
select is(pg_temp.j(format('select public.br_void_entry(%L, %L, 1, ''x'')', pg_temp.k('lv2'), (select id from public.br_entries where loan_id = (pg_temp.loan('l1')).id and kind = 'loan_received'))) ->> 'result', 'use_loan', 'loans: the money-in entry changes only through its loan');
select is(pg_temp.j(format('select public.br_edit_entry(%L, %L, 1, ''2026-09-30'', 27500000, null, null, null, ''transfer'', null, null, 7500000, ''x'')', pg_temp.k('lv3'), (pg_temp.entry('r2')).id))
  ->> 'result', 'done', 'loans: a repayment edited');
select is(pg_temp.j(format('select public.br_edit_entry(%L, %L, 2, ''2026-09-30'', 27500000, null, null, null, ''transfer'', null, null, 0, ''x'')', pg_temp.k('lv4'), (pg_temp.entry('r2')).id))
  ->> 'result', 'loan_below_zero', 'loans: lowering the interest part so the loan would owe below zero is refused');

select is(pg_temp.j(format('select public.br_record_loan(%L, %L, null, ''2026-09-10'', 100000000, ''cash'')', pg_temp.k('l5'), (select id from public.br_payees where name_key = 'ade ltd'))) ->> 'result', 'done', 'loans: a supplier can lend');
select is(pg_temp.repay('r6', '2026-09-20', 10000000, 0, 'l5') ->> 'result', 'done', 'loans: a repayment on it');
select is(pg_temp.j(format('select public.br_void_entry(%L, %L, 1, ''Wrong loan'')', pg_temp.k('r6v'), (pg_temp.entry('r6')).id)) ->> 'result', 'done', 'loans: its only repayment voided');
select is(pg_temp.j(format('select public.br_edit_loan(%L, %L, 1, null, ''Second Lender'', ''2026-09-10'', 100000000, ''cash'', null, ''Wrong lender'')', pg_temp.k('l5e'), (pg_temp.loan('l5')).id)) ->> 'result', 'done', 'loans: with only voided repayments the lender can change');
select is((select (after ->> 'lender_payee_id')::uuid from public.br_change_history where table_name = 'br_loans' and row_id = (pg_temp.loan('l5')).id and action = 'edited'), (select id from public.br_payees where name = 'Second Lender'), 'loans: the edit is in the history');
select is((select payee_id from public.br_entries where loan_id = (pg_temp.loan('l5')).id and kind = 'loan_received'), (select id from public.br_payees where name = 'Second Lender'), 'loans: the money-in entry follows the lender');
select is(pg_temp.j(format('select public.br_void_loan(%L, %L, 2, ''Never taken'')', pg_temp.k('l5v'), (pg_temp.loan('l5')).id)) ->> 'result', 'done', 'loans: then it can be voided');
select is((select voided_at is not null from public.br_entries where loan_id = (pg_temp.loan('l5')).id and kind = 'loan_received'), true, 'loans: its money-in entry is voided too');
select is(pg_temp.j(format('select public.admin_br_loan(%L)', (pg_temp.loan('l5')).id)) ->> 'owed_kobo', '0', 'loans: a voided loan owes nothing');
select is(pg_temp.repay('r7', '2026-09-25', 1000, 0, 'l5') ->> 'result', 'loan_voided', 'loans: a repayment on a voided loan is refused');
select is(pg_temp.j(format('select public.br_edit_loan(%L, %L, 3, null, ''Second Lender'', ''2026-09-10'', 1000, ''cash'', null, ''x'')', pg_temp.k('l5e2'), (pg_temp.loan('l5')).id)) ->> 'result', 'voided', 'loans: a voided loan is read-only');

select is(pg_temp.j(format('select public.br_lock_month(%L, ''2026-11-01'', 0)', pg_temp.k('m0'))) -> 'fields', '["month"]', 'months: a future month cannot be locked');
select is(pg_temp.j(format('select public.br_reopen_month(%L, ''2026-09-01'', 0, ''x'')', pg_temp.k('m1'))) ->> 'result', 'stale', 'months: an open month cannot be reopened');
select is(pg_temp.j(format('select public.br_reopen_month(%L, ''2026-09-01'', 0, ''x'')', pg_temp.k('m1'))) ? 'by', true, 'months: the stale reply is well-formed for a month never locked');
select is(pg_temp.j(format('select public.br_lock_month(%L, ''2026-09-01'', 0)', pg_temp.k('m2'))) ->> 'result', 'done', 'months: September locked');
select is(pg_temp.j(format('select public.br_lock_month(%L, ''2026-09-01'', 1)', pg_temp.k('m3'))) ->> 'result', 'stale', 'months: a locked month cannot be locked again');
select is(pg_temp.spend('lk1', '2026-09-30', 100, pg_temp.cat('Premises', 'Water')), '{"month": "2026-09", "result": "month_locked"}', 'months: a new entry in a locked month is refused');
select is(pg_temp.j(format('select public.br_edit_entry(%L, %L, 1, ''2026-09-30'', 100, %L, null, null, ''cash'', null, null, null, ''x'')', pg_temp.k('lk2'), (pg_temp.entry('ok1')).id, pg_temp.cat('Delivery and logistics', 'Fuel'))) ->> 'result', 'month_locked', 'months: an edit moving an entry into a locked month is refused');
select is(pg_temp.j(format('select public.br_void_entry(%L, %L, 1, ''x'')', pg_temp.k('lk3'), (pg_temp.entry('dup7')).id)) ->> 'result', 'month_locked', 'months: a void in a locked month is refused');
select is(pg_temp.j(format('select public.br_add_files(%L, %L, null, 1, array[%L])', pg_temp.k('lk4'), (pg_temp.entry('dup7')).id, pg_temp.file('staff', 'lk4'))) ->> 'result', 'month_locked', 'months: a file added in a locked month is refused');
select is(pg_temp.j(format('select public.br_void_entry(%L, %L, 1, ''x'')', pg_temp.k('lk5'), (select id from public.br_entries where request_key = pg_temp.k('sal3')))) ->> 'month', '2026-09', 'months: a salary whose salary month is locked is refused, naming the salary month');
select is(pg_temp.j(format('select public.br_record_salaries(%L, ''2026-09-01'', ''2026-10-01'', ''transfer'', %L)', pg_temp.k('sal10'),
  jsonb_build_array(jsonb_build_object('staff_id', (pg_temp.staff_row('Ngozi A.')).id, 'amount_kobo', 1, 'confirm_second', true)))) ->> 'result', 'month_locked', 'months: a salary for a locked month paid in an open one is refused');
select is(pg_temp.repay('r8', '2026-10-01', 1000, 1000) ->> 'result', 'done', 'months: a repayment in an open month on a loan received in a locked month is accepted');
select is(pg_temp.repay('r9', '2026-09-30', 1000, 1000) ->> 'result', 'month_locked', 'months: one dated in the locked month is refused');
select is(pg_temp.j(format('select public.br_lock_month(%L, ''2026-09-01'', 0)', pg_temp.k('m2'))) ->> 'result', 'done', 'months: a retry of the lock after it committed returns the first outcome, not stale');
select is(pg_temp.j(format('select public.br_reopen_month(%L, ''2026-09-01'', 1, null)', pg_temp.k('m4'))) -> 'fields', '["reason"]', 'months: reopening needs a reason');
select is(pg_temp.j(format('select public.br_reopen_month(%L, ''2026-09-01'', 1, ''A late receipt'')', pg_temp.k('m5'))) ->> 'result', 'done', 'months: reopened with a reason');
select is(pg_temp.j('select public.admin_br_months()') -> 'rows' -> 1 ->> 'status', 'reopened', 'months: shown as reopened');
select is(pg_temp.spend('lk6', '2026-09-30', 100, pg_temp.cat('Premises', 'Water')) ->> 'result', 'done', 'months: records go in again after a reopen');
select is(pg_temp.j(format('select public.br_lock_month(%L, ''2026-09-01'', 2)', pg_temp.k('m6'))) ->> 'result', 'done', 'months: locked again');
select is((select string_agg(action, ',' order by id) from public.br_month_events where month = '2026-09-01'), 'locked,reopened,locked', 'months: every event is kept');
select is(pg_temp.try('update public.br_month_events set reason = ''x'''), 'P0001 fixed_record', 'append-only: month events never change');

select pg_temp.at('2026-09-30T22:59:00Z');
select is(pg_temp.j(format('select public.br_lock_month(%L, ''2026-10-01'', 0)', pg_temp.k('m7'))) -> 'fields', '["month"]', 'lock clock: at 23:59 Lagos on 30 September, October cannot be locked');
select is(pg_temp.spend('clk1', '2026-10-01', 100, pg_temp.cat('Premises', 'Water')) -> 'fields', '["paid_on"]', 'lock clock: and 1 October is still tomorrow');
select pg_temp.at('2026-09-30T23:00:00Z');
select is(pg_temp.spend('clk2', '2026-10-01', 100, pg_temp.cat('Premises', 'Water')) ->> 'result', 'done', 'lock clock: at 00:00 Lagos on 1 October it is today');
select pg_temp.at('2026-10-01T13:00:00Z');

select is((pg_temp.j(format('select public.admin_br_entries(%L, ''expense'', 1)', '{"month": "2026-10-01"}')) -> 'totals' ->> 'counted_kobo')::bigint,
  (pg_temp.j('select public.admin_br_month(''2026-10-01'')') ->> 'expenses')::bigint, 'figures: the expense list total equals the expense figure');
select is((pg_temp.j(format('select public.admin_br_entries(%L, ''interest'', 1)', '{"month": "2026-10-01"}')) -> 'totals' ->> 'counted_kobo')::bigint,
  (pg_temp.j('select public.admin_br_month(''2026-10-01'')') ->> 'interest')::bigint, 'figures: the interest list total equals the interest figure');
select is((pg_temp.j(format('select public.admin_br_entries(%L, ''repayments'', 1)', '{"month": "2026-10-01"}')) -> 'totals' ->> 'counted_kobo')::bigint,
  (pg_temp.j('select public.admin_br_month(''2026-10-01'')') ->> 'repayments')::bigint, 'figures: the repayments list total equals the cash-view figure');
select is((pg_temp.j(format('select public.admin_br_entries(%L, ''owner_in'', 1)', '{"month": "2026-10-01"}')) -> 'totals' ->> 'counted_kobo')::bigint, 500000000::bigint, 'figures: owner money in');
select is((pg_temp.j('select public.admin_br_month(''2026-10-01'')') ->> 'profit')::bigint,
  -((pg_temp.j('select public.admin_br_month(''2026-10-01'')') ->> 'expenses')::bigint + (pg_temp.j('select public.admin_br_month(''2026-10-01'')') ->> 'interest')::bigint),
  'figures: owner money and the repaid principal never change profit');
select is((pg_temp.j('select public.admin_br_month(''2026-10-01'')') ->> 'expenses')::bigint,
  (select sum(amount_kobo) from public.br_entries where voided_at is null and kind in ('expense', 'salary') and paid_on between '2026-10-01' and '2026-10-31')::bigint,
  'figures: a salary counts in the month it was paid');
select is((pg_temp.j('select public.admin_br_entries(''{"month": "2026-10-01", "show_voided": true}'', null, 1)') -> 'totals' ->> 'out_kobo')::bigint,
  (select sum(amount_kobo) from public.br_entries where voided_at is null and direction = 'out' and paid_on between '2026-10-01' and '2026-10-31')::bigint, 'figures: voided rows count 0 in the totals');
select is((select count(*)::int from generate_series(1, 6) n where pg_temp.spend('page' || n, '2026-10-01', 300 + n, pg_temp.cat('Running the business', 'Travel')) ->> 'result' = 'done'), 6, 'lists: six more entries for paging');
select is(jsonb_array_length(pg_temp.j('select public.admin_br_entries(''{"show_voided": true}'', null, 1)') -> 'rows'), 25, 'lists: 25 a page');
select is(jsonb_array_length(pg_temp.j('select public.admin_br_entries(''{"show_voided": true}'', null, 2)') -> 'rows'), (select count(*)::int - 25 from public.br_entries), 'lists: the rest on page 2');
select is((pg_temp.j('select public.admin_br_entries(''{}'', null, 1)') ->> 'total_rows')::int, (select count(*)::int from public.br_entries where voided_at is null), 'lists: the total counts every matching row');
select is((pg_temp.j('select public.admin_br_year(2026)') -> 'months' -> 9 ->> 'profit')::bigint, (pg_temp.j('select public.admin_br_month(''2026-10-01'')') ->> 'profit')::bigint, 'year: each month equals the monthly report');
select is(pg_temp.j('select public.admin_br_by_category(''2026-10-02'', ''2026-10-01'')'), '{"result":"invalid","fields":["to_day"]}'::jsonb, 'by category: from after to is refused as a value');
select is(pg_temp.j('select public.admin_br_year(1999)'), '{"result":"invalid","fields":["year"]}'::jsonb, 'year: before 2000 is refused as a value');
select is(pg_temp.j('select public.admin_br_month(null)'), '{"result":"invalid","fields":["month"]}'::jsonb, 'month: no month is refused as a value');
select is(pg_temp.j('select public.admin_br_by_category(''2025-01-01'', ''2025-01-31'')') -> 'rows', '[]', 'by category: an empty range returns no rows');
select is((pg_temp.j('select public.admin_br_by_category(''2026-10-01'', ''2026-10-01'')') ->> 'total_kobo')::bigint,
  (select sum(amount_kobo) from public.br_entries where voided_at is null and kind in ('expense', 'salary') and paid_on = '2026-10-01')::bigint, 'by category: both ends of the range included');

select * from finish();
rollback;
