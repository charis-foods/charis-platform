begin;
\ir helpers/world.psql
\ir helpers/orders.psql
create function pg_temp.alerts(n text) returns text language sql as $$
  select coalesce(string_agg(case when a.read_at is null then 'open' else 'cleared' end, ',' order by a.id), 'none') from public.admin_notifications a where a.order_id = (pg_temp.ord(n)).id and a.type = 'payment_submitted'
$$;

select pg_temp.new_order('alert_paid');
select pg_temp.submit('alert_paid');
select is(pg_temp.alerts('alert_paid'), 'open', 'a submitted payment raises one open alert');
select is(pg_temp.record('alert_paid') ->> 'status', 'payment_confirmed', 'staff confirm the payment');
select is(pg_temp.alerts('alert_paid'), 'cleared', 'confirming the payment clears its alert');
select is(pg_temp.act('schedule_delivery', 'alert_paid', format(', %L, null', private.lagos_day(private.clock_now()) + 8)) ->> 'result', 'done', 'the delivery is scheduled');
select is(pg_temp.act('complete_order', 'alert_paid', format(', %L, null, null', private.lagos_day(private.clock_now()))) ->> 'result', 'done', 'and delivered');
select is(pg_temp.as_staff(format('select count(*) from public.admin_notifications where order_id = %L and read_at is null', (pg_temp.ord('alert_paid')).id)), '0', 'a delivered order leaves no open payment alert');

select pg_temp.new_order('alert_flag');
select pg_temp.submit('alert_flag');
select is(pg_temp.act('flag_payment', 'alert_flag', ', ''no_payment_found'', ''We cannot find it'', null') ->> 'result', 'done', 'staff flag a payment');
select is(pg_temp.alerts('alert_flag'), 'cleared', 'flagging the payment clears its alert');
select pg_temp.submit('alert_flag', key => gen_random_uuid());
select is(pg_temp.alerts('alert_flag'), 'cleared,open', 'a new receipt raises a new open alert and leaves the old one cleared');

select pg_temp.new_order('alert_waiting');
select pg_temp.submit('alert_waiting');
select is(pg_temp.alerts('alert_waiting'), 'open', 'a payment still under review keeps its alert');
select is((select count(*)::int from public.admin_notifications where read_by is not null and order_id in ((pg_temp.ord('alert_paid')).id, (pg_temp.ord('alert_flag')).id)), 0, 'an alert cleared by the order moving on names no staff member');

select is(pg_temp.as_staff(format('select public.mark_notification_read(%s)', (select id from public.admin_notifications where order_id = (pg_temp.ord('alert_waiting')).id))), 'true', 'Mark seen still works');

select pg_temp.new_order('alert_cancel');
select pg_temp.act('cancel_order', 'alert_cancel', ', ''r'', ''m''');
select pg_temp.submit('alert_cancel');
select is((select string_agg(type || ':' || case when read_at is null then 'open' else 'cleared' end, ',') from public.admin_notifications where order_id = (pg_temp.ord('alert_cancel')).id), 'receipt_after_cancel:open', 'a receipt for a cancelled order is still left for staff to mark seen');


select pg_temp.new_order('alert_cx');
select pg_temp.submit('alert_cx');
select is(pg_temp.alerts('alert_cx'), 'open', 'a payment under review has an open alert');
select is(pg_temp.act('cancel_order', 'alert_cx', ', ''r'', ''m''') ->> 'result', 'stale', 'an order under review cannot be cancelled directly');
select is(pg_temp.alerts('alert_cx'), 'open', 'so its alert stays open');
select is(pg_temp.act('flag_payment', 'alert_cx', ', ''no_payment_found'', ''We cannot find it'', null') ->> 'result', 'done', 'staff flag it first');
select is(pg_temp.act('cancel_order', 'alert_cx', ', ''No payment arrived'', ''We have cancelled this order''') ->> 'result', 'done', 'then cancel it');
select is((pg_temp.ord('alert_cx')).status, 'cancelled', 'the order is cancelled');
select is(pg_temp.alerts('alert_cx'), 'cleared', 'a cancelled order that was under review has no open "Payment submitted" alert');
select is(pg_temp.act('reopen_order', 'alert_cx', ', ''Customer asked'', ''Your order is open again''') ->> 'result', 'done', 'staff reopen it');
select is((pg_temp.ord('alert_cx')).status, 'payment_under_review', 'with its receipt it goes back to review');
select is(pg_temp.alerts('alert_cx'), 'cleared,open', 'reopening back to review with a receipt raises a new open "Payment submitted" alert (owner, 6 December 2026)');

select pg_temp.new_order('alert_void');
select pg_temp.submit('alert_void');
select is(pg_temp.record('alert_void') ->> 'status', 'payment_confirmed', 'a payment is confirmed');
select is(pg_temp.alerts('alert_void'), 'cleared', 'and its alert cleared');
select is(pg_temp.void('alert_void') ->> 'result', 'done', 'staff void the credit');
select is((pg_temp.ord('alert_void')).status, 'payment_under_review', 'the correction sends the order back to review');
select is(pg_temp.alerts('alert_void'), 'cleared,open', 'a correction back to review raises a new open alert');
select is(pg_temp.record('alert_void') ->> 'status', 'payment_confirmed', 'confirmed again');
select is(pg_temp.alerts('alert_void'), 'cleared,cleared', 'which clears it again');

select pg_temp.new_order('alert_twice');
select pg_temp.submit('alert_twice');
select pg_temp.submit('alert_twice', key => gen_random_uuid());
select is((select count(*)::int from public.admin_notifications where order_id = (pg_temp.ord('alert_twice')).id and type = 'payment_submitted' and read_at is null), 1, 'a second receipt while one alert is open adds no second open alert');
select is((select count(*)::int from public.admin_notifications where order_id = (pg_temp.ord('alert_flag')).id and type = 'payment_submitted' and read_at is null), 1, 'a resubmission after a flag leaves exactly one open alert');
select is((select title from public.admin_notifications where order_id = (pg_temp.ord('alert_cx')).id and read_at is null), 'Payment submitted: ' || (pg_temp.ord('alert_cx')).invoice_number, 'the new alert names the invoice');

select * from finish();
rollback;
