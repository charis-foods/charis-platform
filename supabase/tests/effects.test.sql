begin;
\ir helpers/world.psql
\ir helpers/orders.psql
create function pg_temp.all_but(n text) returns text language sql as $$ select string_agg(pg_temp.snap(x.name), '#' order by x.name) from pg_temp.named x where x.name <> n $$;
create table pg_temp.effects (n text, f text, from_status text, args text, events text, reviews text, emails text);
insert into pg_temp.effects values
  ('f1', 'flag_payment', 'payment_under_review', ', ''wrong_receipt'', ''m'', ''note''', 'payment_flagged:customer', 'flagged:wrong_receipt:note:m', 'receipt_requested'),
  ('f2', 'flag_payment', 'payment_under_review', ', ''no_payment_found'', ''m'', null', 'payment_flagged:customer', 'flagged:no_payment_found:-:m', 'money_requested'),
  ('g1', 'go_ahead_short', 'short_payment', ', ''why'', ''m''', 'payment_confirmed:customer went_ahead:customer', 'went_ahead:-:why:m', 'payment_confirmed'),
  ('c1', 'cancel_order', 'awaiting_payment', ', ''why'', ''m''', 'cancelled:customer cancel_reason:internal', null, 'order_cancelled'),
  ('o1', 'reopen_order', 'cancelled', ', ''why'', ''m''', 'reopened:customer reopen_reason:internal', 'reopened:-:why:m', 'order_reopened'),
  ('r1', 'record_refund', 'payment_confirmed', ', 100, ''2026-10-01'', ''n'', false, ''why'', ''m''', 'refund_recorded:customer refund_reason:internal', null, 'refund_recorded'),
  ('r2', 'record_refund', 'ready_for_delivery', ', 100, ''2026-10-01'', ''n'', true, ''why'', ''m''', 'refund_recorded:customer refund_reason:internal cancelled_refunded:customer', null, 'order_refunded'),
  ('p1', 'notify_can_pay', 'awaiting_payment', '', 'told_can_pay:internal', null, 'invoice_ready'),
  ('s1', 'schedule_delivery', 'payment_confirmed', ', ''2026-10-08'', null', 'delivery_scheduled:customer', null, 'delivery_date'),
  ('s2', 'reschedule_delivery', 'ready_for_delivery', ', ''2026-10-09'', ''m'', ''why''', 'delivery_rescheduled:customer reschedule_reason:internal', null, 'delivery_date'),
  ('d1', 'complete_order', 'ready_for_delivery', ', ''2026-10-01'', ''Ada'', ''note''', 'delivered:customer delivery_note:internal', null, 'delivered'),
  ('d2', 'complete_order', 'ready_for_delivery', ', ''2026-10-01'', null, null', 'delivered:customer', null, 'delivered'),
  ('d3', 'reopen_delivery', 'delivered', ', ''m'', ''why''', 'delivery_reopened:customer delivery_reopen_reason:internal', null, 'delivery_corrected'),
  ('x1', 'record', 'payment_under_review', null, 'money_recorded:internal payment_confirmed:customer', 'recorded:-:-:-', 'payment_confirmed'),
  ('x2', 'wait', 'payment_under_review', null, 'money_recorded:internal balance_pending:customer', 'recorded:-:note:m', 'balance_pending'),
  ('x3', 'new', 'payment_under_review', null, 'money_recorded:internal new_invoice:customer payment_confirmed:customer', 'recorded:-:why:-', 'payment_confirmed'),
  ('x4', 'record', 'payment_confirmed', null, 'money_recorded:internal more_money:customer', 'recorded:-:-:-', 'payment_confirmed'),
  ('x5', 'correct', 'payment_confirmed', null, 'payment_corrected:internal', 'corrected:-:Typed wrong:-', null),
  ('x6', 'void', 'ready_for_delivery', null, 'confirmation_withdrawn:customer', 'voided:-:Wrong order:Sorry', 'confirmation_withdrawn'),
  ('x7', 'submit', 'awaiting_payment', null, 'payment_submitted:customer', null, 'payment_submitted');
select pg_temp.in_status('bystander_refunded', 'refunded', 'other');
select pg_temp.in_status(n, from_status) from pg_temp.effects;
select pg_temp.in_status('bystander_' || s, s, 'other') from unnest(array['awaiting_payment', 'payment_under_review', 'short_payment', 'payment_confirmed', 'ready_for_delivery', 'delivered', 'cancelled']) s;
create function pg_temp.effect(e pg_temp.effects) returns text language plpgsql as $$
declare
  before text := pg_temp.all_but(e.n);
  o uuid := (pg_temp.ord(e.n)).id;
  ev bigint := (select coalesce(max(id), 0) from public.order_events);
  rv bigint := (select coalesce(max(id), 0) from public.payment_reviews);
  jobs uuid[] := (select coalesce(array_agg(id), '{}') from public.notification_jobs);
  v int := (pg_temp.ord(e.n)).version;
  r jsonb;
begin
  r := case e.f when 'record' then pg_temp.record(e.n) when 'wait' then pg_temp.record(e.n, jsonb_build_array(pg_temp.credit(50000000)), 'wait', message => 'm', note => 'note') when 'new' then pg_temp.record(e.n, jsonb_build_array(pg_temp.credit(50000000)), 'new_invoice', 'why')
    when 'correct' then pg_temp.correct(e.n, pg_temp.credit(50500001)) when 'void' then pg_temp.void(e.n) when 'submit' then pg_temp.submit(e.n) else pg_temp.act(e.f, e.n, e.args) end;
  if coalesce(r ->> 'result', '') not in ('done', 'submitted') then return 'not done: ' || coalesce(r::text, 'null'); end if;
  return concat_ws(' | ', (select string_agg(type || ':' || visibility, ' ' order by id) from public.order_events where order_id = o and id > ev),
    coalesce((select string_agg(concat_ws(':', outcome, coalesce(reason_category, '-'), coalesce(reason, '-'), coalesce(customer_message, '-')), ' ') from public.payment_reviews where order_id = o and id > rv), '-'),
    coalesce((select string_agg(template, ' ') from public.notification_jobs where order_id = o and audience = 'distributor' and not id = any (jobs)), '-'),
    case when (pg_temp.ord(e.n)).version = v + 1 then 'one version on' else 'version ' || (pg_temp.ord(e.n)).version - v end, case when before = pg_temp.all_but(e.n) then 'others untouched' else 'OTHERS CHANGED' end);
end $$;
select is(pg_temp.effect(e), concat_ws(' | ', e.events, coalesce(e.reviews, '-'), coalesce(e.emails, '-'), 'one version on', 'others untouched'), format('%s (%s) does exactly this', e.f, e.n)) from pg_temp.effects e order by e.n;

select is((select row(submission_id is not null, by)::text from public.payment_reviews where order_id = (pg_temp.ord('f1')).id), format('(t,%s)', pg_temp.person('staff')), 'a decision names the receipt and the person');
select is((select string_agg(distinct actor_role || ':' || (actor_id = pg_temp.person('staff')), ',') from public.order_events where order_id = (pg_temp.ord('d3')).id and type like 'delivery_reopen%'), 'admin:true', 'and each event names them');
select is((select data from public.order_events where order_id = (pg_temp.ord('c1')).id and type = 'cancelled'), '{"message": "m"}', 'a customer event holds the customer message only');
select is((select data from public.order_events where order_id = (pg_temp.ord('c1')).id and type = 'cancel_reason'), '{"reason": "why"}', 'the reason is in the internal one');
select is((select data from public.order_events where order_id = (pg_temp.ord('d1')).id and type = 'delivery_note'), '{"note": "note", "received_by": "Ada"}', 'and so is the delivery note');
select is((select string_agg(row(delivery_date, voided_at is not null)::text, ',') from public.delivery_schedules where order_id = (pg_temp.ord('r2')).id), '(2026-10-08,t)', 'closing as refunded voids the schedule');
select is((select row(note, amount_kobo, refund_date)::text from public.refunds where order_id = (pg_temp.ord('r1')).id), '(n,100,2026-10-01)', 'a refund is kept');

select pg_temp.in_status('m1', 'short_payment'), pg_temp.in_status('m2', 'short_payment'), pg_temp.in_status('m3', 'payment_confirmed'), pg_temp.in_status('m4', 'payment_confirmed'), pg_temp.in_status('m5', 'payment_confirmed'), pg_temp.in_status('m6', 'short_payment');
select pg_temp.act('record_refund', 'm1', ', 10000000, ''2026-10-01'', ''n'', false, ''r'', ''Now owe more''');
select is(row((private.money((pg_temp.ord('m1')).id)).due, (pg_temp.ord('m1')).attention_message)::text, '(10500000,"Now owe more")', 'a refund raises what is owed, and the message is replaced');
select is(pg_temp.record('m1', jsonb_build_array(pg_temp.credit(500000))) ->> 'result', 'decide', 'the old balance is no longer enough');
select is(pg_temp.record('m1', jsonb_build_array(pg_temp.credit(10500000))) ->> 'status', 'payment_confirmed', 'money after a refund counts what was refunded');
select pg_temp.act('record_refund', 'm2', ', 50000000, ''2026-10-01'', ''n'', false, ''r'', ''m''');
select is(pg_temp.act('cancel_order', 'm2', ', ''r'', ''m''') ->> 'result', 'stale', 'an order that received money is closed only as refunded');
select is(pg_temp.act('record_refund', 'm2', ', 1, ''2026-10-01'', ''n'', true, ''r'', ''m'''), '"ERR invalid_fields {\"amount_kobo\": \"invalid\"}"', 'nothing is left to refund');
select pg_temp.act('record_refund', 'm3', ', 30000000, ''2026-10-01'', ''n'', false, ''r'', ''m''');
select is(pg_temp.act('record_refund', 'm3', ', 20500001, ''2026-10-01'', ''n'', false, ''r'', ''m'''), '"ERR invalid_fields {\"amount_kobo\": \"invalid\"}"', 'one kobo more than is left');
select is(pg_temp.correct('m3', pg_temp.credit(29999999)), '"ERR invalid_fields {\"credits.0.amount_kobo\": \"invalid\"}"', 'a correction never goes below what was refunded');
select is(pg_temp.correct('m3', pg_temp.credit(30000000)) ->> 'result', 'done', 'down to it is allowed');
select is(pg_temp.void('m3'), '"ERR invalid_fields {\"credit\": \"refunded\"}"', 'money already refunded cannot be voided');
select is(pg_temp.act('record_refund', 'm4', ', 50500000, ''2026-10-01'', ''n'', false, ''r'', ''m''') ->> 'status', 'payment_confirmed', 'all of it can be refunded without closing');
select pg_temp.act('record_refund', 'm6', ', 20000000, ''2026-10-01'', ''n'', false, ''r'', ''m''');
select pg_temp.lock('5656565656'); select pg_temp.set_account('5656565656');
select pg_temp.act('issue_revised_invoice', 'm6', ', ''why'', ''m''');
select is(row((pg_temp.inv('m6')).received_at_issue_kobo, (select string_agg(type || ':' || visibility, ' ' order by id) from public.order_events where order_id = (pg_temp.ord('m6')).id and type in ('new_invoice', 'invoice_revised')))::text, '(30000000,"new_invoice:customer invoice_revised:customer")', 'a revised invoice shows what is kept, and is recorded');
select pg_temp.lock('0123456789'); select pg_temp.set_account('0123456789');
select is(pg_temp.record('m5', jsonb_build_array(pg_temp.credit(500))) ->> 'result', 'done', 'more money');
select is((select source_id from public.notification_jobs where order_id = (pg_temp.ord('m5')).id and template = 'payment_confirmed' order by created_at desc, (payload ->> 'subject') like 'Charis recorded%' desc limit 1), (select id::text from public.payment_confirmations where order_id = (pg_temp.ord('m5')).id and voided_at is null), 'its email belongs to the confirmation that stands');
select pg_temp.in_status('n1', 'payment_under_review');
select pg_temp.act('record_refund', 'n1', ', 1, ''2026-10-01'', ''n'', false, ''r'', ''m''');
select pg_temp.record('n1', jsonb_build_array(pg_temp.credit(50000000)), 'new_invoice', 'why');
select pg_temp.ready('n1');
select is((select string_agg(template, ',' order by template) from public.notification_jobs where order_id = (pg_temp.ord('n1')).id and source_id = (pg_temp.inv('n1')).id::text), 'invoice_settled', 'a new invoice with nothing to pay says so');
select is((select count(*)::int from public.order_events where order_id = (pg_temp.ord('n1')).id and type = 'invoice_ready' and actor_role = 'system' and actor_id is null), 2, 'and each PDF is recorded');
select pg_temp.in_status('n2', 'awaiting_payment');
select pg_temp.in_status('n3', 'payment_under_review');
select pg_temp.new_order('n4', pdf => false);
select pg_temp.ready('n4');
select is((select string_agg(template, ',') from public.notification_jobs where order_id = (pg_temp.ord('n4')).id), 'invoice_ready', 'a first invoice asks to be paid');
select is(pg_temp.as_person('other', format('select public.order_wording(%L)', (pg_temp.ord('n2')).id)), null, 'nobody learns the wording of another order');
select is(pg_temp.as_person('other', format('select (public.order_money(%L)).total', (pg_temp.ord('n2')).id)), null, 'or its money');
select is(pg_temp.as_person('approved', format('select public.order_wording(%L)', gen_random_uuid())), null, 'or of no order');
select is(pg_temp.as_person('approved', format('select public.my_attempt(%L, %L, %L)', k, (pg_temp.ord('n3')).id, (select idempotency_key from public.payment_submissions where order_id = (pg_temp.ord('n3')).id)))::jsonb ->> 'found', want, 'an attempt of kind ' || coalesce(k, 'none')) from (values ('payment', 'true'), ('other', 'false'), (null, 'false')) v(k, want);
select is((select sum(i.qty) from public.cart_items i join public.carts c on c.id = i.cart_id where c.distributor_id = (pg_temp.dist('other')).id), null, 'each order emptied only its own cart');
select pg_temp.in_status('k' || x, 'payment_under_review') from generate_series(1, 8) x;
select pg_temp.record('k1', jsonb_build_array(pg_temp.credit(50500000, 'SHARED', 101000000)));
select is(pg_temp.record('k2', jsonb_build_array(pg_temp.credit(20000000), pg_temp.credit(30500000, 'SHARED', 101000000))) ->> 'credit', '1', 'the refused credit is named by its place');
select is(pg_temp.record('k2', jsonb_build_array(pg_temp.credit(20000000), pg_temp.credit(20000000, 'TWICE'), pg_temp.credit(10500000, 'TWICE'))) - 'version', '{"result": "reference_twice", "credit": 1}', 'also a reference typed twice');
select is(pg_temp.record('k2', jsonb_build_array(pg_temp.credit(20000000), pg_temp.credit(30500000, 'SHARED', 101000000)), shared_with => array[(pg_temp.ord('k1')).id], shared_reason => 'x') ->> 'result', 'done', 'one part of a shared transfer');
select is(pg_temp.record('k3', jsonb_build_array(pg_temp.credit(1), pg_temp.credit(20000001, 'SHARED', 101000000)), 'wait', shared_with => array[(pg_temp.ord('k1')).id, (pg_temp.ord('k2')).id], shared_reason => 'x', message => 'm') - 'version' - 'orders', '{"result": "over_credit", "credit": 1, "left_kobo": 20000000}', 'a kobo more than is left of it');
select is(pg_temp.record('k3', jsonb_build_array(pg_temp.credit(20000000, 'SHARED', 101000000)), 'wait', shared_with => array[(pg_temp.ord('k1')).id, (pg_temp.ord('k2')).id], shared_reason => 'x', message => 'm') ->> 'result', 'done', 'exactly what is left');
select pg_temp.act('record_refund', 'k1', ', 50500000, ''2026-10-01'', ''n'', true, ''r'', ''m''');
select is(pg_temp.record('k4', jsonb_build_array(pg_temp.credit(50500000, 'SHARED', 101000000)), shared_with => array[(pg_temp.ord('k1')).id, (pg_temp.ord('k2')).id, (pg_temp.ord('k3')).id], shared_reason => 'x') ->> 'result', 'done', 'the part of an order closed as refunded is free again');
select is(pg_temp.record('k5', jsonb_build_array(pg_temp.credit(1), pg_temp.manual(100, '2026-08-01'), pg_temp.manual(100, '2026-08-01')), 'wait', manual_reason => 'x', message => 'm') - 'version', '{"result": "similar_here", "credit": 1}', 'alike by hand are named by place');
select is(pg_temp.record('k5', jsonb_build_array(pg_temp.manual(100, '2026-08-01')), 'wait', manual_reason => 'x', message => 'm') ->> 'result', 'done', 'one by hand');
select is(pg_temp.record('k5', jsonb_build_array(pg_temp.manual(100, '2026-08-01')), 'wait', manual_reason => 'x', message => 'm') ->> 'result', 'similar_here', 'another alike later needs a reason');
select is(pg_temp.correct('k5', pg_temp.manual(100, '2026-08-01'), manual_reason => 'x') ->> 'result', 'done', 'a correction is not compared with the credit it replaces');
select is(pg_temp.record('k6', jsonb_build_array(pg_temp.credit(1), pg_temp.manual(100, '2026-08-01')), 'wait', manual_reason => 'x', message => 'm') - 'version' - 'orders', '{"result": "similar", "credit": 1}', 'alike on another order is named by place');
select is(pg_temp.record('k7', jsonb_build_array(pg_temp.credit(50500000, repeat('9', 61)))), '"ERR invalid_fields {\"credits.0.bank_txn_ref\": \"invalid\"}"', 'a reference of 61');
select is(pg_temp.record('k7', jsonb_build_array(pg_temp.credit(50500000, repeat('9', 60)))) ->> 'result', 'done', 'a reference of 60');
select is((select row(payer, statement_line, manual_reason)::text from public.payment_credits where order_id = (pg_temp.ord('k7')).id), '(,,)', 'a credit with a reference keeps no hand details');
select pg_temp.at('2026-10-01T15:00:00Z');
select pg_temp.in_status('t1', 'payment_confirmed');
select pg_temp.at('2026-10-01T16:00:00Z');
select pg_temp.record('t1', jsonb_build_array(pg_temp.credit(5)));
select is((pg_temp.ord('t1')).status_changed_at, '2026-10-01T15:00:00Z'::timestamptz, 'a change that leaves the status leaves its time');
select pg_temp.act('schedule_delivery', 't1', ', ''2026-10-08'', null');
select is((pg_temp.ord('t1')).status_changed_at, '2026-10-01T16:00:00Z'::timestamptz, 'and a new status has its own');
select pg_temp.in_status('w1', 'no_payment_found');
select pg_temp.at('2026-10-01T17:00:00Z');
select pg_temp.act('cancel_order', 'w1', ', ''r'', ''m''');
select is(private.wording(pg_temp.ord('w1')), 'cancelled', 'a receipt from before closing does not count as one since');
select is(pg_temp.as_staff('select public.set_variant_restriction(''00000000-0000-4000-8000-000000000b01'', gen_random_uuid(), true)'), 'ERR not_found', 'a restriction needs a real zone');
select is(pg_temp.as_staff('select public.set_variant_restriction(gen_random_uuid(), ''00000000-0000-4000-8000-000000000c01'', true)'), 'ERR not_found', 'and a real variant');
select is(pg_temp.as_person('approved', format('select public.cart_item_allowed(%L, ''00000000-0000-4000-8000-000000000b01'')', (select c.id from public.carts c where c.distributor_id = (pg_temp.dist('other')).id))), 'false', 'a product is not allowed in another cart');
select is(pg_temp.as_person('approved', format('select public.cart_item_allowed(%L, ''00000000-0000-4000-8000-000000000b03'')', (select c.id from public.carts c where c.distributor_id = (pg_temp.dist('approved')).id))), 'false', 'nor an unavailable one in your own');
set local charis.personal_data_removal = 'on';
select is(pg_temp.try('update public.payment_submissions set payer_name = ''removed'' where true'), 'ok', 'the owner step for removing personal data is allowed');
set local charis.personal_data_removal = 'off';
select is(pg_temp.try('update public.payment_submissions set payer_name = ''x'' where true'), 'P0001 fixed_record', 'and nothing else is');
select pg_temp.in_status('y1', 'payment_under_review'), pg_temp.in_status('y2', 'payment_under_review');
select is(pg_temp.record('y1', jsonb_build_array(pg_temp.credit(50500000)), 'exact') ->> 'result', 'done', 'exact may be said out loud');
select is(pg_temp.as_person('approved', format('select public.my_attempt(''payment'', %L, %L)', (pg_temp.ord('y1')).id, (select idempotency_key from public.payment_submissions where order_id = (pg_temp.ord('y2')).id)))::jsonb ->> 'found', 'false', 'an attempt belongs to its order');
select is(pg_temp.j(pg_temp.as_person('approved', format('select public.my_payment_instructions(%L)', (pg_temp.ord('m1')).id))) - 'code', jsonb_build_object('amount_kobo', 0, 'received_kobo', 50500000), 'what is kept is what was received less what was refunded');
select is(pg_temp.act('reschedule_delivery', 's1', ', ''2026-10-08'', ''m'', ''r''') ->> 'result', 'done', 'a date may move to the earliest day itself');
select pg_temp.new_order('z1', pdf => false);
select pg_temp.lock('7878787878'); select pg_temp.set_account('7878787878');
select pg_temp.act('issue_revised_invoice', 'z1', ', ''why'', ''m''');
delete from public.notification_jobs where order_id = (pg_temp.ord('z1')).id;
select pg_temp.run_as('service_role', null, format('select public.finish_invoice_pdf(%L, %L)', (select id from public.invoices where order_id = (pg_temp.ord('z1')).id and version_no = 1), repeat('a', 64)));
select is((select count(*)::int from public.notification_jobs where order_id = (pg_temp.ord('z1')).id), 0, 'the PDF of a replaced version sends nothing');
create function pg_temp.claim_old(t text, n text) returns text language plpgsql as $$
declare j uuid;
begin
  select id into j from public.notification_jobs where template = t and order_id = (pg_temp.ord(n)).id and audience = 'distributor' order by created_at, id limit 1;
  update public.notification_jobs set status = 'pending' where id = j;
  return case when pg_temp.run_as('service_role', null, format('select public.claim_notification_job(%L)', j)) is null then 'skipped' else 'sent' end;
end $$;
select pg_temp.lock('0123456789'); select pg_temp.set_account('0123456789');
select pg_temp.at('2026-10-02T09:00:00Z');
select pg_temp.in_status('q1', 'no_payment_found'), pg_temp.in_status('q2', 'short_payment'), pg_temp.in_status('q3', 'wrong_receipt'), pg_temp.in_status('q4', 'short_payment');
select pg_temp.at('2026-10-02T10:00:00Z');
select pg_temp.submit('q1'), pg_temp.act('flag_payment', 'q1', ', ''no_payment_found'', ''m'', null'), pg_temp.submit('q3'), pg_temp.act('flag_payment', 'q3', ', ''wrong_receipt'', ''m'', null');
select pg_temp.record('q2', jsonb_build_array(pg_temp.credit(1)), 'wait', message => 'm');
select is(pg_temp.claim_old(t, n), 'skipped', t || ' from before a newer decision is not sent') from (values ('money_requested', 'q1'), ('balance_pending', 'q2'), ('receipt_requested', 'q3')) v(t, n);
select is(pg_temp.claim_old('balance_pending', 'q4'), 'sent', 'the latest is');
select is(pg_temp.claim_old('invoice_settled', 'n1'), 'sent', 'a settled invoice is told');
select pg_temp.void('n1');
select is(pg_temp.claim_old('invoice_settled', 'n1'), 'skipped', 'unless the payment was withdrawn');
select pg_temp.correct('q4', pg_temp.credit(2));
select is(pg_temp.claim_old('balance_pending', 'q4'), 'skipped', 'an email is not sent once the order has changed, even with no newer email');
update public.notification_jobs set status = 'failed' where order_id = (pg_temp.ord('q4')).id and template = 'balance_pending';
select is(pg_temp.as_staff(format('select public.resend_notification(%L, false)', (select id from public.notification_jobs where order_id = (pg_temp.ord('q4')).id and template = 'balance_pending')))::jsonb,
  '{"result": "out_of_date"}', 'and Resend says it is out of date');
select is((select status || ': ' || last_error from public.notification_jobs where order_id = (pg_temp.ord('q4')).id and template = 'balance_pending'), 'skipped: The order changed', 'which takes it off the unsent list');
select is(pg_temp.as_staff('select count(*) from public.admin_unsent_jobs where order_id = ''' || (pg_temp.ord('q4')).id || ''' and template = ''balance_pending'''), '0', 'and out of the home count');
select pg_temp.in_status('q5', 'short_payment');
update public.notification_jobs set status = 'failed' where order_id = (pg_temp.ord('q5')).id and template = 'balance_pending';
select pg_temp.act('record_refund', 'q5', ', 1, ''2026-10-02'', ''n'', false, ''r'', ''m''');
select is((select row(j.status, n.template)::text from public.notification_jobs j join public.notification_jobs n on n.id = j.replaced_by where j.order_id = (pg_temp.ord('q5')).id and j.template = 'balance_pending'),
  '(failed,refund_recorded)', 'a newer email replaces an unsent one');
select is(pg_temp.as_staff('select count(*) from public.admin_unsent_jobs where template = ''balance_pending'' and order_id = ''' || (pg_temp.ord('q5')).id || ''''), '0', 'and leaves the unsent list');
select pg_temp.in_status('q6', 'payment_under_review');
select pg_temp.record('q6', jsonb_build_array(pg_temp.credit(50000000)), 'new_invoice', 'why');
select pg_temp.ready('q6');
update public.notification_jobs set status = 'sent' where order_id = (pg_temp.ord('q6')).id and template = 'invoice_settled';
select pg_temp.act('record_refund', 'q6', ', 1, ''2026-10-02'', ''n'', false, ''r'', ''m''');
select is((select row(status, replaced_by)::text from public.notification_jobs where order_id = (pg_temp.ord('q6')).id and template = 'invoice_settled'), '(sent,)', 'a sent email stays in the history as it was');
select is(pg_temp.claim_old('invoice_settled', 'q6'), 'skipped', 'and "nothing more to pay" is not sent again after a refund');
select pg_temp.in_status('q7', 'payment_under_review');
select pg_temp.record('q7', jsonb_build_array(pg_temp.credit(50000000)), 'new_invoice', 'why');
select pg_temp.act('record_refund', 'q7', ', 1, ''2026-10-02'', ''n'', false, ''r'', ''m''');
select pg_temp.ready('q7');
select is((select count(*)::int from public.notification_jobs where order_id = (pg_temp.ord('q7')).id and template = 'invoice_settled'), 0, '"nothing more to pay" is not written while money is owed');
select is((select replaced_by from public.notification_jobs where order_id = (pg_temp.ord('q7')).id and template = 'refund_recorded'), null, 'so the refund email is not replaced');
select pg_temp.in_status('q8', 'short_payment');
select pg_temp.lock('3333333333'), pg_temp.set_account('3333333333');
select pg_temp.act('issue_revised_invoice', 'q8', ', ''r'', ''m''');
select pg_temp.act('go_ahead_short', 'q8', ', ''r'', ''m''');
select pg_temp.ready('q8');
select is(row((pg_temp.ord('q8')).status, (pg_temp.inv('q8')).version_no, (pg_temp.inv('q8')).pdf_status)::text, '(payment_confirmed,2,ready)', 'the order went ahead on a revised invoice');
select is((select count(*)::int from public.notification_jobs where order_id = (pg_temp.ord('q8')).id and template = 'invoice_settled'), 0, 'nor after going ahead without the balance');
select pg_temp.lock('0123456789'), pg_temp.set_account('0123456789');
select pg_temp.in_status('q9', 'payment_confirmed');
select pg_temp.act('schedule_delivery', 'q9', ', ''2026-11-01'', null');
select is((select string_agg(template, ',') from public.notification_jobs where order_id = (pg_temp.ord('q9')).id and audience = 'distributor' and status = 'pending' and replaced_by is null), 'delivery_date', 'confirm then schedule, before the first email goes, leaves only the newer one');
select is((select n.template from public.notification_jobs j join public.notification_jobs n on n.id = j.replaced_by where j.order_id = (pg_temp.ord('q9')).id and j.template = 'payment_confirmed'), 'delivery_date', 'which replaced it');
select is(pg_temp.run_as('service_role', null, 'select public.claim_notification_job(gen_random_uuid())'), null, 'no such email claims nothing');
insert into public.variant_restrictions (variant_id, zone_id) select v, '00000000-0000-4000-8000-000000000c01' from unnest(array['00000000-0000-4000-8000-000000000b01', '00000000-0000-4000-8000-000000000b02']::uuid[]) v;
select pg_temp.as_staff('select public.set_variant_restriction(''00000000-0000-4000-8000-000000000b01'', ''00000000-0000-4000-8000-000000000c01'', false)');
select is((select string_agg(right(variant_id::text, 3), ',') from public.variant_restrictions), 'b02', 'lifting one restriction leaves the others');
select pg_temp.lock('1212121212');
select is((select row(old_value ->> 'account_number', new_value ->> 'account_number')::text from private.bank_account_lock_history order by id desc limit 1), '(0123456789,1212121212)', 'the lock keeps what it was before');
select pg_temp.lock('0123456789'); select pg_temp.set_account('0123456789');
select pg_temp.in_status('v1', 'cancelled');
update public.notification_jobs set status = 'pending', created_at = private.clock_now() - interval '6 minutes' where order_id = (pg_temp.ord('v1')).id and template = 'invoice_ready';
select is(pg_temp.j(pg_temp.as_staff(format('select public.resend_notification(%L, false)', (select id from public.notification_jobs where order_id = (pg_temp.ord('v1')).id and template = 'invoice_ready')))) ->> 'result', 'replaced', 'a stuck email of a closed order is already replaced by the closing email');
select is((select row(j.status, j.last_error, n.template)::text from public.notification_jobs j join public.notification_jobs n on n.id = j.replaced_by where j.order_id = (pg_temp.ord('v1')).id and j.template = 'invoice_ready'), '(pending,"A newer email replaced it",order_cancelled)', 'and is linked to it');
update public.settings set notification_recipients = '{}' where id = 1;
insert into public.notification_jobs (id, audience, recipient, template, payload, status, created_at) values ('00000000-0000-4000-8000-0000000000e9', 'admin', '', 'payment_submitted', '{}', 'failed', now());
select is(pg_temp.as_staff('select public.resend_notification(''00000000-0000-4000-8000-0000000000e9'', true)')::jsonb, '{"result": "no_recipient"}', 'with no recipients there is nobody to send to');
select is((select replaced_by from public.notification_jobs where id = '00000000-0000-4000-8000-0000000000e9'), null, 'and nothing is replaced');
create function pg_temp.mail(n text, t text) returns text language sql as $$
  select substr(payload ->> 'text', position(E',\n\n' in payload ->> 'text') + 3) from public.notification_jobs where order_id = (pg_temp.ord(n)).id and template = t and audience = 'distributor' order by seq desc limit 1
$$;
select pg_temp.at('2026-10-01T13:00:00Z');
update public.settings set lead_time_days = 7 where id = 1;
select pg_temp.in_status('em1', 'payment_confirmed');
select pg_temp.record('em1', jsonb_build_array(pg_temp.credit(500)));
select is(pg_temp.mail('em1', 'payment_confirmed'), 'Charis has recorded a further payment for order ' || (pg_temp.ord('em1')).order_number || '. Check the portal for your balance. Your payment is confirmed. Delivery is from 8 October 2026. Charis will set your date.', 'a further payment restates the confirmation and the earliest date');
select pg_temp.act('schedule_delivery', 'em1', ', ''2026-10-20'', null');
select is(pg_temp.mail('em1', 'delivery_date'), 'Order ' || (pg_temp.ord('em1')).order_number || ' will be delivered on Tuesday 20 October 2026. Your payment is confirmed.', '"delivery date set" says the payment is confirmed');
select pg_temp.act('record_refund', 'em1', ', 1, ''2026-10-01'', ''n'', false, ''r'', ''Sent back''');
select is(pg_temp.mail('em1', 'refund_recorded'), 'Charis has recorded a refund of ₦0.01 for order ' || (pg_temp.ord('em1')).order_number || E'. Your payment is confirmed. Delivery is set for Tuesday 20 October 2026.\n\nFrom Charis: Sent back', 'a refund restates the confirmation and the delivery date');
select pg_temp.act('reschedule_delivery', 'em1', ', ''2026-10-21'', ''Later'', ''Truck''');
select is(pg_temp.mail('em1', 'delivery_date'), 'Order ' || (pg_temp.ord('em1')).order_number || E' will now be delivered on Wednesday 21 October 2026. Your payment is confirmed.\n\nFrom Charis: Later', 'a new delivery date says the payment is confirmed');
select pg_temp.at('2026-10-21T10:00:00Z');
select pg_temp.act('complete_order', 'em1', ', ''2026-10-21'', null, null');
select is(pg_temp.mail('em1', 'delivered'), 'Order ' || (pg_temp.ord('em1')).order_number || ' was delivered on Wednesday 21 October 2026. Your payment is confirmed.', '"delivered" says the payment is confirmed');
select pg_temp.record('em1', jsonb_build_array(pg_temp.credit(500)));
select is(pg_temp.mail('em1', 'payment_confirmed'), 'Charis has recorded a further payment for order ' || (pg_temp.ord('em1')).order_number || '. Check the portal for your balance. Your payment is confirmed. The order was delivered on Wednesday 21 October 2026.', 'a further payment after delivery restates the delivery');
select pg_temp.act('reopen_delivery', 'em1', ', ''Our mistake'', ''Wrong''');
select is(pg_temp.mail('em1', 'delivery_corrected'), 'Charis has corrected the delivery record of order ' || (pg_temp.ord('em1')).order_number || E'. It is not marked delivered. Your payment is confirmed.\n\nFrom Charis: Our mistake', 'a corrected delivery says the payment is confirmed');
select pg_temp.at('2026-10-01T13:00:00Z');
select pg_temp.in_status('em2', 'payment_under_review');
select pg_temp.record('em2', jsonb_build_array(pg_temp.credit(50000000)), 'new_invoice', 'why');
select pg_temp.ready('em2');
select is(pg_temp.mail('em2', 'invoice_settled'), 'A new version of invoice ' || (pg_temp.ord('em2')).invoice_number || ' for order ' || (pg_temp.ord('em2')).order_number || ' replaces the earlier one. You have nothing more to pay. Your payment is confirmed. Delivery is from 8 October 2026. Charis will set your date.', '"nothing more to pay" says the payment is confirmed');
select is((select row(j.status, n.template)::text from public.notification_jobs j join public.notification_jobs n on n.id = j.replaced_by where j.order_id = (pg_temp.ord('em2')).id and j.template = 'payment_confirmed'), '(skipped,invoice_settled)', 'so the confirmation it replaced is not lost');
select pg_temp.in_status('em3', 'short_payment');
select pg_temp.act('record_refund', 'em3', ', 1, ''2026-10-01'', ''n'', false, ''r'', ''Sent back''');
select is(pg_temp.mail('em3', 'refund_recorded'), 'Charis has recorded a refund of ₦0.01 for order ' || (pg_temp.ord('em3')).order_number || E'. Check the portal for what Charis needs from you.\n\nFrom Charis: Sent back', 'a refund while waiting on the distributor says to check the portal');
select pg_temp.in_status('em4', 'short_payment');
select pg_temp.act('notify_can_pay', 'em4');
select is(pg_temp.mail('em4', 'invoice_ready'), 'Your invoice ' || (pg_temp.ord('em4')).invoice_number || ' for order ' || (pg_temp.ord('em4')).order_number || ' is ready to pay. Sign in to the portal to see how. Check the portal for what is pending before you pay. Always check the portal before paying. Charis never sends account details by email.', '"you can pay" on a short payment says to check what is pending');
select pg_temp.in_status('em5', 'no_payment_found');
select pg_temp.lock('4444444444'), pg_temp.set_account('4444444444');
select pg_temp.act('issue_revised_invoice', 'em5', ', ''r'', ''m''');
select pg_temp.ready('em5');
select is(pg_temp.mail('em5', 'invoice_ready'), 'Your invoice ' || (pg_temp.ord('em5')).invoice_number || ' for order ' || (pg_temp.ord('em5')).order_number || ' is ready. Sign in to the portal to download it and see how to pay. If you have already paid, do not pay again: send another receipt. Always check the portal before paying. Charis never sends account details by email.', 'a revised invoice when no payment was found keeps "do not pay again"');
select pg_temp.lock('0123456789'), pg_temp.set_account('0123456789');
select pg_temp.in_status('em6', 'awaiting_payment');
select is(pg_temp.mail('em6', 'invoice_ready'), 'Your invoice ' || (pg_temp.ord('em6')).invoice_number || ' for order ' || (pg_temp.ord('em6')).order_number || ' is ready. Sign in to the portal to download it and see how to pay. Always check the portal before paying. Charis never sends account details by email.', 'a first invoice is unchanged');
create function pg_temp.subject(n text, t text) returns text language sql as $$
  select payload ->> 'subject' from public.notification_jobs where order_id = (pg_temp.ord(n)).id and template = t and audience = 'distributor' order by seq desc limit 1
$$;
select pg_temp.in_status('em7', 'short_payment');
select is(pg_temp.void('em7') ->> 'status', 'payment_needs_attention', 'a credit voided while waiting on the distributor keeps the order waiting');
select is(pg_temp.subject('em7', 'confirmation_withdrawn') || ' | ' || pg_temp.mail('em7', 'confirmation_withdrawn'), 'Payment removed for ' || (pg_temp.ord('em7')).invoice_number || ' | Charis has removed a payment recorded for order ' || (pg_temp.ord('em7')).order_number || E'. Check the portal for what is pending before you pay.\n\nFrom Charis: Sorry', 'and its email says the payment was removed and to check what is pending, never to do nothing');
select is((select n.template from public.notification_jobs j join public.notification_jobs n on n.id = j.replaced_by where j.order_id = (pg_temp.ord('em7')).id and j.template = 'balance_pending'), 'confirmation_withdrawn', 'it replaces the unsent balance email');
select pg_temp.in_status('em8', 'payment_confirmed');
select is(pg_temp.void('em8') ->> 'status', 'payment_under_review', 'a credit voided on a confirmed order goes back to review');
select is(pg_temp.subject('em8', 'confirmation_withdrawn') || ' | ' || pg_temp.mail('em8', 'confirmation_withdrawn'), 'Charis is checking your payment for ' || (pg_temp.ord('em8')).invoice_number || ' | Charis is checking the payment for order ' || (pg_temp.ord('em8')).order_number || E' again. You do not need to do anything now.\n\nFrom Charis: Sorry', 'and its email is unchanged');
select pg_temp.in_status('em9', 'payment_confirmed');
select pg_temp.act('record_refund', 'em9', ', 1, ''2026-10-01'', ''n'', false, ''r'', ''Sent back''');
select is(pg_temp.mail('em9', 'refund_recorded'), 'Charis has recorded a refund of ₦0.01 for order ' || (pg_temp.ord('em9')).order_number || E'. Your payment is confirmed. Delivery is from 8 October 2026. Charis will set your date. You still owe Charis money. Check the portal for your balance.\n\nFrom Charis: Sent back', 'a refund that leaves a balance on a confirmed order says money is still owed, with no amount');
select pg_temp.in_status('em10', 'short_payment');
select pg_temp.act('go_ahead_short', 'em10', ', ''r'', ''m''');
select pg_temp.act('schedule_delivery', 'em10', ', ''2026-10-20'', null');
select is(pg_temp.mail('em10', 'delivery_date'), 'Order ' || (pg_temp.ord('em10')).order_number || ' will be delivered on Tuesday 20 October 2026. Your payment is confirmed. You still owe Charis money. Check the portal for your balance.', 'a delivery date after going ahead without the balance says money is still owed');
select pg_temp.record('em10', jsonb_build_array(pg_temp.credit(500)));
select is(pg_temp.mail('em10', 'payment_confirmed'), 'Charis has recorded a further payment for order ' || (pg_temp.ord('em10')).order_number || '. Your payment is confirmed. Delivery is set for Tuesday 20 October 2026. You still owe Charis money. Check the portal for your balance.', 'a further payment that leaves a balance says to check the balance once');
select pg_temp.in_status('em12', 'short_payment');
select pg_temp.correct('em12', pg_temp.credit(50500000));
select pg_temp.act('record_refund', 'em12', ', 1, ''2026-10-01'', ''n'', false, ''r'', ''Sent back''');
select is(pg_temp.mail('em12', 'refund_recorded'), 'Charis has recorded a refund of ₦0.01 for order ' || (pg_temp.ord('em12')).order_number || E'. Charis is checking your payment.\n\nFrom Charis: Sent back', 'a refund under review says Charis is checking');
select pg_temp.new_order('em11', pdf => false);
select pg_temp.lock('6666666666');
select pg_temp.ready('em11');
select is((select string_agg(template, ',' order by seq) from public.notification_jobs where order_id = (pg_temp.ord('em11')).id and audience = 'distributor'), 'do_not_pay', 'a PDF finished after the bank changed writes no invoice email, so "do not pay" stays the newest');
select is(pg_temp.as_staff(format('select string_agg(j.template, %L) from public.notification_jobs j where j.order_id = %L and j.audience = %L and public.can_resend(j)', ',', (pg_temp.ord('em1')).id, 'distributor')), (select template from public.notification_jobs where order_id = (pg_temp.ord('em1')).id and audience = 'distributor' order by seq desc limit 1), 'only the newest email of an order can be resent');
select is(pg_temp.as_person('nobody', format('select count(*) from public.notification_jobs j where public.can_resend(j) and j.order_id = %L', (pg_temp.ord('em1')).id)), '0', 'and nobody but staff is told it can');
update public.notification_jobs set status = 'sent' where id = (select id from public.notification_jobs where order_id = (pg_temp.ord('em1')).id and audience = 'distributor' order by seq desc limit 1);
select is(pg_temp.as_staff(format('select count(*) from public.notification_jobs j where public.can_resend(j) and j.order_id = %L', (pg_temp.ord('em1')).id)), '0', 'once that email is sent it is history and cannot be resent');
select is(pg_temp.j(pg_temp.as_staff(format('select public.resend_notification(%L, true)', (select id from public.notification_jobs where order_id = (pg_temp.ord('em1')).id and audience = 'distributor' order by seq desc limit 1)))) ->> 'result', 'sent', 'and resending it is refused');
update public.notification_jobs set status = 'failed', last_error = 'The email provider answered 422' where order_id = (pg_temp.ord('em9')).id and template = 'refund_recorded';
select is(pg_temp.as_staff(format('select count(*) from public.admin_unsent_jobs where order_id = %L', (pg_temp.ord('em9')).id)), '1', 'a failed email that is still the position is unsent');
select pg_temp.correct('em9', pg_temp.credit(50400000));
select is((select status from public.orders where id = (pg_temp.ord('em9')).id), 'payment_confirmed', 'a correction on a confirmed order keeps it confirmed');
select is(pg_temp.as_staff(format('select count(*) from public.admin_unsent_jobs where order_id = %L', (pg_temp.ord('em9')).id)) || pg_temp.as_staff(format('select count(*) from public.notification_jobs j where public.can_resend(j) and j.order_id = %L', (pg_temp.ord('em9')).id)), '00', 'once the order has moved on it leaves the unsent list and cannot be resent');
select pg_temp.lock('0123456789');
select is((select count(*)::int from public.notification_jobs j join pg_temp.named x on x.id = j.order_id where x.name like 'em%' and j.audience = 'distributor' and j.template <> 'refund_recorded' and j.payload ->> 'text' ~ '₦'), 0, 'no restated email states an amount');
select is((select count(*)::int from public.notification_jobs j join pg_temp.named x on x.id = j.order_id where x.name like 'em%' and j.payload::text ~ '0123456789|4444444444|Test Bank|Charis Test Account'), 0, 'or an account');
select * from finish();
rollback;
