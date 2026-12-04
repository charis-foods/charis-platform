begin;
\ir helpers/world.psql
\ir helpers/orders.psql
create function pg_temp.st(n text) returns text language sql as $$ select (pg_temp.ord(n)).status || coalesce(':' || (pg_temp.ord(n)).attention_category, '') $$;
create function pg_temp.fresh(n text, s text, p text default 'approved') returns text language plpgsql as $$ begin perform pg_temp.in_status(n, s, p); return n; end $$;
create function pg_temp.tell(n text) returns text language sql as $$ select string_agg(template, ',' order by created_at, id) from public.notification_jobs where order_id = (pg_temp.ord(n)).id $$;

select pg_temp.fresh('d' || x, 'payment_confirmed') from generate_series(1, 4) x;
select is(pg_temp.act('schedule_delivery', 'd1', format(', %s, null', d)), '"ERR invalid_fields {\"date\": \"invalid\"}"', 'date refused: ' || d) from unnest(array['''2026-10-07''', '''2026-09-01''', 'null']) d;
select is(pg_temp.act('schedule_delivery', 'd1', ', ''2026-10-08'', '' Call first ''') - 'version', '{"result": "done", "status": "ready_for_delivery"}', 'the earliest date is allowed');
select is(row((pg_temp.ord('d1')).delivery_date, (select customer_note from public.delivery_schedules where order_id = (pg_temp.ord('d1')).id))::text, '(2026-10-08,"Call first")', 'with the note');
select is(pg_temp.act('schedule_delivery', 'd1', ', ''2026-10-09'', null') ->> 'result', 'stale', 'not scheduled twice');
select is(pg_temp.act('reschedule_delivery', 'd1', ', ''2026-10-07'', ''m'', ''r'''), '"ERR invalid_fields {\"date\": \"invalid\"}"', 'never moved before the earliest date');
select is(pg_temp.act('reschedule_delivery', 'd1', ', ''2026-10-12'', ''Later'', ''Truck''') ->> 'status', 'ready_for_delivery', 'moved');
select is((select string_agg(row(delivery_date, voided_at is null, reason)::text, ' ' order by delivery_date) from public.delivery_schedules where order_id = (pg_temp.ord('d1')).id), '(2026-10-08,f,) (2026-10-12,t,Truck)', 'both dates are kept');
update public.settings set lead_time_days = 30 where id = 1;
select is((pg_temp.ord('d1')).earliest_delivery_date, '2026-10-08'::date, 'a later lead time never moves a confirmed order');
select pg_temp.fresh('d5', 'payment_confirmed');
select is((pg_temp.ord('d5')).earliest_delivery_date, '2026-10-31'::date, 'and applies to the next one');
update public.settings set lead_time_days = 7 where id = 1;
select pg_temp.at('2026-10-20T10:00:00Z');
select is(pg_temp.act('schedule_delivery', 'd2', ', ''2026-10-19'', null'), '"ERR invalid_fields {\"date\": \"invalid\"}"', 'not in the past, even after the earliest date');
select is(pg_temp.act('schedule_delivery', 'd2', ', ''2026-10-20'', null') ->> 'status', 'ready_for_delivery', 'today is allowed');
select is(private.wording(pg_temp.ord('d1')), 'overdue', 'a date that has passed is overdue');
select is(private.wording(pg_temp.ord('d2')), 'ready', 'today is not');
select pg_temp.at('2026-10-20T22:59:59Z');
select is(private.wording(pg_temp.ord('d2')), 'ready', 'a second before midnight in Lagos');
select pg_temp.at('2026-10-20T23:00:00Z');
select is(private.wording(pg_temp.ord('d2')), 'overdue', 'midnight in Lagos');
select pg_temp.at('2026-10-31T22:59:59Z'); select pg_temp.fresh('m1', 'payment_confirmed');
select pg_temp.at('2026-10-31T23:00:00Z'); select pg_temp.fresh('m2', 'payment_confirmed');
select is((pg_temp.ord(n)).earliest_delivery_date, d::date, n || ' at a month end') from (values ('m1', '2026-11-07'), ('m2', '2026-11-08')) v(n, d);
select pg_temp.at('2026-10-20T10:00:00Z');
select is(pg_temp.act('complete_order', 'd2', format(', %s, null, null', d)), '"ERR invalid_fields {\"delivered_on\": \"invalid\"}"', 'delivered date refused: ' || d) from unnest(array['''2026-10-21''', '''2026-09-30''', 'null']) d;
select is(pg_temp.act('complete_order', 'd2', ', ''2026-10-01'', '' Ada '', ''Signed''') ->> 'status', 'delivered', 'it may be before the earliest date');
select is((select row(delivered_on, received_by, voided_at)::text from public.delivery_completions where order_id = (pg_temp.ord('d2')).id), '(2026-10-01,Ada,)', 'the true date is kept');
select is(pg_temp.as_person('approved', format('select row(delivery_date, delivered_on)::text from public.my_deliveries where order_id = %L', (pg_temp.ord('d2')).id)), '(2026-10-20,2026-10-01)', 'the distributor sees both');
select is(pg_temp.as_person('approved', format('select count(*) from public.my_order_events where order_id = %L and data::text like ''%%Signed%%''', (pg_temp.ord('d2')).id)), '0', 'but not the internal note');
select is(pg_temp.act('complete_order', 'd2', ', ''2026-10-01'', null, null') ->> 'result', 'stale', 'not delivered twice');
select is(pg_temp.void('d2') ->> 'result', 'stale', 'a payment is not voided after delivery');
select is(pg_temp.act('reopen_delivery', 'd2', ', ''Our mistake'', ''Wrong order''') ->> 'status', 'ready_for_delivery', 'a delivery recorded by mistake');
select is(row((pg_temp.ord('d2')).delivered_on, (pg_temp.ord('d2')).delivery_date, (select row(voided_at is not null, correction_reason)::text from public.delivery_completions where order_id = (pg_temp.ord('d2')).id))::text, '(,2026-10-20,"(t,""Wrong order"")")', 'is withdrawn, kept, and the date stays');
select is(pg_temp.act('complete_order', 'd2', ', ''2026-10-20'', null, null') ->> 'status', 'delivered', 'and recorded again');
select is((select string_agg(distinct template, ',') from public.notification_jobs where order_id = (pg_temp.ord('d2')).id), 'delivered,delivery_corrected,delivery_date,invoice_ready,payment_confirmed,payment_submitted', 'each step sends its email');

create function pg_temp.claim(t text, n text) returns text language plpgsql as $$
declare
  j uuid;
  r text;
begin
  select id into j from public.notification_jobs where template = t and order_id = (pg_temp.ord(n)).id and audience = 'distributor' order by created_at desc, id limit 1;
  if j is null then return 'none'; end if;
  begin
    update public.notification_jobs set status = 'pending' where id = j;
    r := case when pg_temp.run_as('service_role', null, format('select public.claim_notification_job(%L)', j)) is null then 'skipped' else 'sent' end;
    raise exception 'undo';
  exception when raise_exception then if sqlerrm <> 'undo' then raise; end if; end;
  return r;
end $$;
create function pg_temp.claim_after(t text, n text, q text) returns text language plpgsql as $$
declare r text;
begin
  begin
    execute q;
    r := pg_temp.claim(t, n);
    raise exception 'undo2';
  exception when raise_exception then if sqlerrm <> 'undo2' then raise; end if; end;
  return r;
end $$;
select pg_temp.at('2026-10-20T10:00:00Z');
select pg_temp.fresh('e_' || s, s) from unnest(array['awaiting_payment', 'payment_under_review', 'no_payment_found', 'wrong_receipt', 'other', 'short_payment', 'payment_confirmed', 'cancelled', 'refunded']) s;
select pg_temp.at('2026-10-20T11:00:00Z');
select is(pg_temp.claim_after(t, 'e_' || s, q), want, format('%s in %s after: %s', t, s, left(q, 70))) from (values
  ('invoice_ready', 'awaiting_payment', 'select 1', 'sent'), ('invoice_ready', 'awaiting_payment', 'select pg_temp.lock(''3333333333'')', 'skipped'), ('invoice_ready', 'awaiting_payment', 'select pg_temp.submit(''e_awaiting_payment'')', 'skipped'),
  ('invoice_ready', 'awaiting_payment', 'select pg_temp.submit(''e_awaiting_payment''), pg_temp.act(''flag_payment'', ''e_awaiting_payment'', '', ''''no_payment_found'''', ''''m'''', null'')', 'skipped'),
  ('invoice_ready', 'awaiting_payment', 'select pg_temp.act(''cancel_order'', ''e_awaiting_payment'', '', ''''r'''', ''''m'''''')', 'skipped'),
  ('invoice_ready', 'awaiting_payment', 'select pg_temp.lock(''3333333333''), pg_temp.set_account(''3333333333''), pg_temp.act(''issue_revised_invoice'', ''e_awaiting_payment'', '', ''''r'''', ''''m'''''')', 'skipped'),
  ('do_not_pay', 'awaiting_payment', 'select pg_temp.lock(''3333333333'')', 'sent'), ('do_not_pay', 'awaiting_payment', 'select pg_temp.lock(''3333333333''), pg_temp.lock(''0123456789'')', 'skipped'),
  ('payment_submitted', 'payment_under_review', 'select 1', 'sent'), ('payment_submitted', 'payment_under_review', 'select pg_temp.record(''e_payment_under_review'')', 'skipped'),
  ('receipt_requested', 'wrong_receipt', 'select 1', 'sent'), ('receipt_requested', 'other', 'select 1', 'sent'), ('receipt_requested', 'wrong_receipt', 'select pg_temp.submit(''e_wrong_receipt'')', 'skipped'),
  ('receipt_requested', 'wrong_receipt', 'select pg_temp.submit(''e_wrong_receipt''), pg_temp.act(''flag_payment'', ''e_wrong_receipt'', '', ''''no_payment_found'''', ''''m'''', null'')', 'skipped'),
  ('money_requested', 'no_payment_found', 'select 1', 'sent'), ('money_requested', 'no_payment_found', 'select pg_temp.record(''e_no_payment_found'')', 'skipped'),
  ('balance_pending', 'short_payment', 'select 1', 'sent'), ('balance_pending', 'short_payment', 'select pg_temp.record(''e_short_payment'', jsonb_build_array(pg_temp.credit(500000)))', 'skipped'),
  ('payment_confirmed', 'payment_confirmed', 'select 1', 'sent'), ('payment_confirmed', 'payment_confirmed', 'select pg_temp.void(''e_payment_confirmed'')', 'skipped'), ('payment_confirmed', 'payment_confirmed', 'select pg_temp.void(''e_payment_confirmed''), pg_temp.record(''e_payment_confirmed'', jsonb_build_array(pg_temp.credit()))', 'sent'),
  ('confirmation_withdrawn', 'payment_confirmed', 'select pg_temp.void(''e_payment_confirmed'')', 'sent'), ('confirmation_withdrawn', 'payment_confirmed', 'select pg_temp.void(''e_payment_confirmed''), pg_temp.record(''e_payment_confirmed'')', 'skipped'),
  ('delivery_date', 'payment_confirmed', 'select pg_temp.act(''schedule_delivery'', ''e_payment_confirmed'', '', ''''2026-11-01'''', null'')', 'sent'), ('delivery_date', 'payment_confirmed', 'select pg_temp.act(''schedule_delivery'', ''e_payment_confirmed'', '', ''''2026-11-01'''', null''), pg_temp.void(''e_payment_confirmed'')', 'skipped'),
  ('delivered', 'payment_confirmed', 'select pg_temp.act(''schedule_delivery'', ''e_payment_confirmed'', '', ''''2026-11-01'''', null''), pg_temp.act(''complete_order'', ''e_payment_confirmed'', '', ''''2026-10-20'''', null, null'')', 'sent'),
  ('delivered', 'payment_confirmed', 'select pg_temp.act(''schedule_delivery'', ''e_payment_confirmed'', '', ''''2026-11-01'''', null''), pg_temp.act(''complete_order'', ''e_payment_confirmed'', '', ''''2026-10-20'''', null, null''), pg_temp.act(''reopen_delivery'', ''e_payment_confirmed'', '', ''''m'''', ''''r'''''')', 'skipped'),
  ('delivery_corrected', 'payment_confirmed', 'select pg_temp.act(''schedule_delivery'', ''e_payment_confirmed'', '', ''''2026-11-01'''', null''), pg_temp.act(''complete_order'', ''e_payment_confirmed'', '', ''''2026-10-20'''', null, null''), pg_temp.act(''reopen_delivery'', ''e_payment_confirmed'', '', ''''m'''', ''''r'''''')', 'sent'),
  ('delivery_corrected', 'payment_confirmed', 'select pg_temp.act(''schedule_delivery'', ''e_payment_confirmed'', '', ''''2026-11-01'''', null''), pg_temp.act(''complete_order'', ''e_payment_confirmed'', '', ''''2026-10-20'''', null, null''), pg_temp.act(''reopen_delivery'', ''e_payment_confirmed'', '', ''''m'''', ''''r''''''), pg_temp.act(''complete_order'', ''e_payment_confirmed'', '', ''''2026-10-20'''', null, null'')', 'skipped'),
  ('refund_recorded', 'payment_confirmed', 'select pg_temp.act(''record_refund'', ''e_payment_confirmed'', '', 1, ''''2026-10-20'''', ''''n'''', false, ''''r'''', ''''m'''''')', 'sent'), ('refund_recorded', 'payment_confirmed', 'select pg_temp.act(''record_refund'', ''e_payment_confirmed'', '', 1, ''''2026-10-20'''', ''''n'''', false, ''''r'''', ''''m''''''), pg_temp.act(''record_refund'', ''e_payment_confirmed'', '', 1, ''''2026-10-20'''', ''''n'''', true, ''''r'''', ''''m'''''')', 'skipped'),
  ('order_cancelled', 'cancelled', 'select 1', 'sent'), ('order_cancelled', 'cancelled', 'select pg_temp.act(''reopen_order'', ''e_cancelled'', '', ''''r'''', ''''m'''''')', 'skipped'), ('order_refunded', 'refunded', 'select 1', 'sent'),
  ('order_reopened', 'cancelled', 'select pg_temp.act(''reopen_order'', ''e_cancelled'', '', ''''r'''', ''''m'''''')', 'sent'), ('order_reopened', 'cancelled', 'select pg_temp.act(''reopen_order'', ''e_cancelled'', '', ''''r'''', ''''m''''''), pg_temp.submit(''e_cancelled'')', 'skipped'),
  ('order_reopened', 'cancelled', 'select pg_temp.act(''reopen_order'', ''e_cancelled'', '', ''''r'''', ''''m''''''), pg_temp.at(''2026-10-20T12:00:00Z''), pg_temp.act(''cancel_order'', ''e_cancelled'', '', ''''r'''', ''''m'''''')', 'skipped'),
  ('cancelled_receipt', 'cancelled', 'select pg_temp.submit(''e_cancelled'')', 'sent'), ('cancelled_receipt', 'cancelled', 'select pg_temp.submit(''e_cancelled''), pg_temp.act(''reopen_order'', ''e_cancelled'', '', ''''r'''', ''''m'''''')', 'skipped'),
  ('payment_confirmed', 'refunded', 'select 1', 'skipped'), ('payment_submitted', 'refunded', 'select 1', 'skipped')) v(t, s, q, want);
create function pg_temp.resend(t text, n text) returns text language plpgsql as $$
declare
  j uuid;
  r jsonb;
begin
  select id into j from public.notification_jobs where template = t and order_id = (pg_temp.ord(n)).id and audience = 'distributor' order by seq desc limit 1;
  update public.notification_jobs set status = 'failed' where id = j and replaced_by is null;
  r := pg_temp.j(pg_temp.as_staff(format('select public.resend_notification(%L, true)', j)));
  return case when r ->> 'result' in ('replaced', 'out_of_date') then 'refused' else (r ->> 'result') || ':' || coalesce((select template from public.notification_jobs where id = (r ->> 'id')::uuid), '-') end;
end $$;
select is(pg_temp.resend(t, n), want, format('resend %s of %s', t, n)) from (values ('invoice_ready', 'e_cancelled', 'refused'), ('order_cancelled', 'e_cancelled', 'done:order_cancelled'), ('invoice_ready', 'e_refunded', 'refused'), ('payment_submitted', 'e_refunded', 'refused'),
  ('payment_confirmed', 'e_refunded', 'refused'), ('order_refunded', 'e_refunded', 'done:order_refunded'), ('payment_confirmed', 'e_payment_confirmed', 'done:payment_confirmed'), ('invoice_ready', 'e_awaiting_payment', 'done:invoice_ready')) v(t, n, want);
select is((select original_at from public.notification_jobs where template = 'invoice_ready' and order_id = (pg_temp.ord('e_awaiting_payment')).id and replaced_by is null), '2026-10-20T10:00:00Z'::timestamptz, 'a resend keeps the first time');

delete from public.notification_jobs where replaced_by is not null; delete from public.notification_jobs where true; delete from public.admin_notifications where true;
create or replace function private.clock_now() returns timestamptz language sql volatile set search_path = '' as $$ select coalesce((select at from pg_temp.clock), now()) $$;
set local session_replication_role = replica;
truncate public.notification_jobs, public.admin_notifications, public.cart_items, public.carts, public.submission_files, public.payment_submissions, public.payment_reviews, public.staff_notes, public.payment_confirmations, public.payment_credits, public.refunds, public.order_closures, public.delivery_schedules, public.delivery_completions, public.order_events, public.invoices, public.order_items, public.orders;
set local session_replication_role = origin;
delete from pg_temp.named where true;
insert into public.carts (distributor_id) select id from public.distributors where approval_status = 'approved';
update pg_temp.clock set at = now() where true;
create function pg_temp.q() returns text language sql as $$ select pg_temp.as_staff('select string_agg(queue || count, '' '' order by queue) from public.admin_queue_counts') $$;
delete from public.distributors where approval_status = 'pending' and email = 'pending@pgtap.test';
select is(pg_temp.q(), null, 'with nothing waiting no queue is listed');
create function pg_temp.today(off int default 0) returns text language sql as $$ select ((now() at time zone 'Africa/Lagos')::date + off)::text $$;
create function pg_temp.stage(n text, s text) returns void language plpgsql as $$
begin
  perform pg_temp.new_order(n);
  if s = 'awaiting' then return; end if;
  if s = 'cancelled' then perform pg_temp.act('cancel_order', n, ', ''r'', ''m'''); return; end if;
  perform pg_temp.submit(n, day => pg_temp.today());
  if s = 'review' then return; end if;
  if s = 'attention' then perform pg_temp.act('flag_payment', n, ', ''other'', ''m'', null'); return; end if;
  perform pg_temp.record(n, jsonb_build_array(pg_temp.credit(day => pg_temp.today())));
  if s = 'confirmed' then return; end if;
  perform pg_temp.act('schedule_delivery', n, format(', %L, null', pg_temp.today(7)));
  if s = 'delivered' then perform pg_temp.act('complete_order', n, format(', %L, null, null', pg_temp.today())); end if;
end $$;
select pg_temp.stage(s || x, s) from (values ('awaiting', 1), ('review', 3), ('attention', 2), ('confirmed', 4), ('ready', 2), ('delivered', 1), ('cancelled', 1)) v(s, n) cross join lateral generate_series(1, n) x;
delete from public.notification_jobs where true;
select is(pg_temp.q(), 'attention2 completed1 review3 to_schedule4 upcoming2', 'each order is in its queue');
set local session_replication_role = replica;
update public.orders set delivery_date = (pg_temp.today(-1))::date where id = (pg_temp.ord('ready1')).id;
update public.orders set status_changed_at = now() - interval '30 days 1 minute' where id = (pg_temp.ord('delivered1')).id;
update public.orders set status_changed_at = now() - interval '26 hours' where id = (pg_temp.ord('review2')).id;
update public.invoices set pdf_status = 'pending', issued_at = now() - interval '6 minutes' where order_id = (pg_temp.ord('confirmed1')).id;
update public.invoices set pdf_status = 'pending', issued_at = now() - interval '4 minutes' where order_id = (pg_temp.ord('confirmed2')).id;
set local session_replication_role = origin;
update pg_temp.clock set at = now() + interval '1 second' where true;
select pg_temp.submit('cancelled1', day => pg_temp.today());
insert into public.notification_jobs (audience, recipient, template, payload, status, created_at) values ('admin', 'x', 'test', '{}', 'failed', now());
update public.distributors set approval_status = 'pending' where email = 'declined@pgtap.test';
select is(pg_temp.q(), 'applications1 attention3 overdue1 pdf1 review3 to_schedule4 unsent1 upcoming1', 'overdue, unseen receipt, late PDF, application and unsent email');
select is(pg_temp.as_staff('select oldest = now() - interval ''26 hours'' from public.admin_queue_counts where queue = ''review'''), 'true', 'with the age of the oldest');
select is(pg_temp.as_staff(format('select oldest = (%L::date)::timestamp at time zone ''Africa/Lagos'' from public.admin_queue_counts where queue = ''overdue''', pg_temp.today())), 'true', 'overdue counts from the day after');
select is(pg_temp.as_staff('select string_agg(coalesce(oldest::text, ''none''), '','') from public.admin_queue_counts where queue = ''upcoming'''), 'none', 'upcoming has no age');
select pg_temp.as_staff(format('select public.mark_notification_read(%s)', (select id from public.admin_notifications where type = 'receipt_after_cancel')));
select is(pg_temp.as_staff('select count from public.admin_queue_counts where queue = ''attention'''), '2', 'a receipt marked seen leaves the queue');
select pg_temp.lock('6666666666');
select is(pg_temp.as_staff('select count from public.admin_queue_counts where queue = ''new_version'''), '1', 'payable orders need a new version');
select pg_temp.lock('0123456789');
select is(pg_temp.as_staff('select count from public.admin_queue_counts where queue = ''new_version'''), '1', 'set back, the distributor still has to be told');
update pg_temp.clock set at = now() + interval '2 seconds' where true;
select is(pg_temp.act('notify_can_pay', 'awaiting1') ->> 'result', 'done', 'tell them');
select is(pg_temp.as_staff('select count from public.admin_queue_counts where queue = ''new_version'''), null, 'and it leaves the queue');
select is(pg_temp.as_person(who, 'select count(*) from public.admin_queue_counts'), '0', who || ' sees no counts') from unnest(array['approved', 'nobody', 'removed', 'ended']) who;
select is(pg_temp.as_person(who, 'select count(*) from public.admin_money_totals'), '0', who || ' sees no totals') from unnest(array['approved', 'nobody', 'removed', 'ended']) who;
select is(pg_temp.as_staff('select row(placed_kobo, cancelled_kobo, refunded_kobo, confirmed_kobo)::text from public.admin_money_totals'), format('(%s,50500000,0,%s)', 13 * 50500000::bigint, 7 * 50500000::bigint), 'this month in Lagos');
select pg_temp.void('confirmed3');
select is(pg_temp.as_staff('select confirmed_kobo from public.admin_money_totals'), (6 * 50500000::bigint)::text, 'a voided credit is taken off');
select pg_temp.act('record_refund', 'confirmed4', format(', 50500000, %L, ''n'', true, ''r'', ''m''', pg_temp.today()));
select is(pg_temp.as_staff('select row(placed_kobo, cancelled_kobo, refunded_kobo, confirmed_kobo)::text from public.admin_money_totals'), format('(%s,%s,50500000,%s)', 12 * 50500000::bigint, 2 * 50500000::bigint, 6 * 50500000::bigint), 'closed as refunded moves from placed to cancelled');
set local session_replication_role = replica;
update public.orders set issued_at = date_trunc('month', now() at time zone 'Africa/Lagos') at time zone 'Africa/Lagos' - interval '1 second' where id = (pg_temp.ord('awaiting1')).id;
update public.payment_credits set at = date_trunc('month', now() at time zone 'Africa/Lagos') at time zone 'Africa/Lagos' - interval '1 second' where order_id = (pg_temp.ord('ready1')).id;
set local session_replication_role = origin;
select is(pg_temp.as_staff('select row(placed_kobo, confirmed_kobo)::text from public.admin_money_totals'), format('(%s,%s)', 11 * 50500000::bigint, 5 * 50500000::bigint), 'a second before the month began in Lagos is last month');
select * from finish();
rollback;
