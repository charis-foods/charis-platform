begin;
\ir helpers/world.psql
\ir helpers/orders.psql
create function pg_temp.st(n text) returns text language sql as $$ select (pg_temp.ord(n)).status || coalesce(':' || (pg_temp.ord(n)).attention_category, '') $$;
create function pg_temp.due(n text) returns bigint language sql as $$ select (private.money((pg_temp.ord(n)).id)).due $$;
create table pg_temp.states (s text);
insert into pg_temp.states values ('awaiting_payment'), ('payment_under_review'), ('no_payment_found'), ('wrong_receipt'), ('other'), ('short_payment'), ('payment_confirmed'), ('ready_for_delivery'), ('delivered'), ('cancelled'), ('refunded');

select pg_temp.in_status('s_' || s, s) from pg_temp.states;
select is(pg_temp.st('s_' || s), want, 'reached ' || s) from (values ('awaiting_payment', 'awaiting_payment'), ('payment_under_review', 'payment_under_review'), ('no_payment_found', 'payment_needs_attention:no_payment_found'), ('wrong_receipt', 'payment_needs_attention:wrong_receipt'),
  ('other', 'payment_needs_attention:other'), ('short_payment', 'payment_needs_attention:short_payment'), ('payment_confirmed', 'payment_confirmed'), ('ready_for_delivery', 'ready_for_delivery'), ('delivered', 'delivered'), ('cancelled', 'cancelled'), ('refunded', 'cancelled')) v(s, want);
select is(private.wording(pg_temp.ord('s_' || s)), want, 'wording in ' || s) from (values ('awaiting_payment', 'awaiting_payment'), ('payment_under_review', 'under_review'), ('no_payment_found', 'no_payment_found'), ('wrong_receipt', 'wrong_receipt'), ('other', 'other'), ('short_payment', 'short_payment'),
  ('payment_confirmed', 'confirmed'), ('ready_for_delivery', 'ready'), ('delivered', 'delivered'), ('cancelled', 'cancelled'), ('refunded', 'refunded')) v(s, want);
select is(pg_temp.j(pg_temp.as_person('approved', format('select public.my_payment_instructions(%L)', (pg_temp.ord('s_' || s)).id))) ? 'account', s in ('awaiting_payment', 'no_payment_found', 'short_payment'), 'account shown only when payable: ' || s) from pg_temp.states;
select is(pg_temp.as_person('approved', format('select public.can_read_invoice(%L)', (pg_temp.inv('s_' || s)).id)), case when s in ('cancelled', 'refunded') then 'false' else 'true' end, 'invoice download in ' || s) from pg_temp.states;

create function pg_temp.tried(f text, s text) returns text language plpgsql as $$
declare
  n text := 's_' || s;
  r jsonb;
  after text;
begin
  begin
    r := case f
      when 'submit' then pg_temp.submit(n)
      when 'flag' then pg_temp.act('flag_payment', n, ', ''other'', ''m'', null')
      when 'record' then pg_temp.record(n, jsonb_build_array(pg_temp.credit(case s when 'short_payment' then 500000 else 50500000 end)))
      when 'ahead' then pg_temp.act('go_ahead_short', n, ', ''r'', ''m''')
      when 'correct' then pg_temp.correct(n, pg_temp.credit(50500001))
      when 'void' then pg_temp.void(n)
      when 'cancel' then pg_temp.act('cancel_order', n, ', ''r'', ''m''')
      when 'refund' then pg_temp.act('record_refund', n, ', 1, ''2026-10-01'', ''n'', false, ''r'', ''m''')
      when 'refund_close' then pg_temp.act('record_refund', n, ', 1, ''2026-10-01'', ''n'', true, ''r'', ''m''')
      when 'reopen' then pg_temp.act('reopen_order', n, ', ''r'', ''m''')
      when 'revise' then pg_temp.act('issue_revised_invoice', n, ', ''r'', ''m''')
      when 'can_pay' then pg_temp.act('notify_can_pay', n)
      when 'schedule' then pg_temp.act('schedule_delivery', n, ', ''2026-10-08'', null')
      when 'reschedule' then pg_temp.act('reschedule_delivery', n, ', ''2026-10-09'', ''m'', ''r''')
      when 'complete' then pg_temp.act('complete_order', n, ', ''2026-10-01'', null, null')
      when 'undo' then pg_temp.act('reopen_delivery', n, ', ''m'', ''r''') end;
    after := case when r ->> 'result' in ('done', 'submitted') then pg_temp.st(n) else coalesce(r ->> 'result', 'unclear ' || r::text) || case when pg_temp.snap(n) = current_setting('t.snap') then '' else ' CHANGED' end end;
    raise exception 'undo';
  exception when raise_exception then
    if sqlerrm <> 'undo' then raise; end if;
  end;
  return after;
end $$;
create table pg_temp.allowed (f text, s text, want text);
insert into pg_temp.allowed values
  ('submit', 'awaiting_payment', 'payment_under_review'), ('submit', 'no_payment_found', 'payment_under_review'), ('submit', 'wrong_receipt', 'payment_under_review'), ('submit', 'other', 'payment_under_review'), ('submit', 'short_payment', 'payment_under_review'), ('submit', 'cancelled', 'cancelled'), ('submit', 'refunded', 'cancelled'),
  ('flag', 'payment_under_review', 'payment_needs_attention:other'),
  ('record', 'payment_under_review', 'payment_confirmed'), ('record', 'no_payment_found', 'payment_confirmed'), ('record', 'wrong_receipt', 'payment_confirmed'), ('record', 'other', 'payment_confirmed'), ('record', 'short_payment', 'payment_confirmed'),
  ('record', 'payment_confirmed', 'payment_confirmed'), ('record', 'ready_for_delivery', 'ready_for_delivery'), ('record', 'delivered', 'delivered'),
  ('ahead', 'short_payment', 'payment_confirmed'),
  ('correct', 'short_payment', 'payment_under_review'), ('correct', 'payment_confirmed', 'payment_confirmed'), ('correct', 'ready_for_delivery', 'ready_for_delivery'), ('correct', 'delivered', 'delivered'),
  ('void', 'short_payment', 'payment_needs_attention:short_payment'), ('void', 'payment_confirmed', 'payment_under_review'), ('void', 'ready_for_delivery', 'payment_under_review'),
  ('cancel', 'awaiting_payment', 'cancelled'), ('cancel', 'no_payment_found', 'cancelled'), ('cancel', 'wrong_receipt', 'cancelled'), ('cancel', 'other', 'cancelled'),
  ('refund', 'short_payment', 'payment_needs_attention:short_payment'), ('refund', 'payment_confirmed', 'payment_confirmed'), ('refund', 'ready_for_delivery', 'ready_for_delivery'), ('refund', 'delivered', 'delivered'),
  ('refund_close', 'short_payment', 'cancelled'), ('refund_close', 'payment_confirmed', 'cancelled'), ('refund_close', 'ready_for_delivery', 'cancelled'),
  ('reopen', 'cancelled', 'awaiting_payment'),
  ('can_pay', 'awaiting_payment', 'awaiting_payment'), ('can_pay', 'no_payment_found', 'payment_needs_attention:no_payment_found'), ('can_pay', 'short_payment', 'payment_needs_attention:short_payment'),
  ('schedule', 'payment_confirmed', 'ready_for_delivery'), ('reschedule', 'ready_for_delivery', 'ready_for_delivery'), ('complete', 'ready_for_delivery', 'delivered'), ('undo', 'delivered', 'ready_for_delivery');
create function pg_temp.matrix(f text, s text) returns text language plpgsql as $$
begin
  perform set_config('t.snap', pg_temp.snap('s_' || s), true);
  return pg_temp.tried(f, s);
end $$;
select is(pg_temp.matrix(f, s), coalesce((select want from pg_temp.allowed a where a.f = x.f and a.s = y.s), case f when 'submit' then 'not_now' else 'stale' end), f || ' in ' || s)
from unnest(array['submit', 'flag', 'record', 'ahead', 'cancel', 'refund', 'refund_close', 'reopen', 'revise', 'can_pay', 'schedule', 'reschedule', 'complete', 'undo']) x(f) cross join pg_temp.states y(s);
select is(pg_temp.matrix(f, s), coalesce((select want from pg_temp.allowed a where a.f = x.f and a.s = y.s), 'stale'), f || ' in ' || s)
from unnest(array['correct', 'void']) x(f) cross join pg_temp.states y(s) where s in ('short_payment', 'payment_confirmed', 'ready_for_delivery', 'delivered', 'refunded');

create table pg_temp.calls (f text, q text);
insert into pg_temp.calls values ('record_payment', 'select public.record_payment(gen_random_uuid(), 1, gen_random_uuid(), ''[]'', null, null, null, null, null, null, null, null, null, true)'), ('flag_payment', 'select public.flag_payment(gen_random_uuid(), 1, ''other'', ''m'', null)'),
  ('go_ahead_short', 'select public.go_ahead_short(gen_random_uuid(), 1, ''r'', ''m'')'), ('correct_payment', 'select public.correct_payment(gen_random_uuid(), 1, ''{}'', null, null, null, null, null, ''r'', true, ''m'')'), ('void_payment', 'select public.void_payment(gen_random_uuid(), 1, ''r'', ''m'')'),
  ('cancel_order', 'select public.cancel_order(gen_random_uuid(), 1, ''r'', ''m'')'), ('record_refund', 'select public.record_refund(gen_random_uuid(), 1, 1, ''2026-10-01'', ''n'', false, ''r'', ''m'')'), ('reopen_order', 'select public.reopen_order(gen_random_uuid(), 1, ''r'', ''m'')'),
  ('issue_revised_invoice', 'select public.issue_revised_invoice(gen_random_uuid(), 1, ''r'', ''m'')'), ('notify_can_pay', 'select public.notify_can_pay(gen_random_uuid(), 1)'), ('add_staff_note', 'select public.add_staff_note(gen_random_uuid(), gen_random_uuid(), ''n'')'),
  ('schedule_delivery', 'select public.schedule_delivery(gen_random_uuid(), 1, ''2026-10-08'', null)'), ('reschedule_delivery', 'select public.reschedule_delivery(gen_random_uuid(), 1, ''2026-10-08'', ''m'', ''r'')'), ('complete_order', 'select public.complete_order(gen_random_uuid(), 1, ''2026-10-01'', null, null)'), ('reopen_delivery', 'select public.reopen_delivery(gen_random_uuid(), 1, ''m'', ''r'')');
select is(pg_temp.as_person(who, q), 'ERR not_allowed', who || ' cannot ' || f) from pg_temp.calls cross join unnest(array['nobody', 'pending', 'approved', 'closed', 'gone', 'enrolling', 'removed', 'ended']) who;
select is(pg_temp.run_as(r, null, q), 'ERR permission denied for function ' || f, r || ' cannot ' || f) from pg_temp.calls cross join unnest(array['anon', 'service_role']) r;
select is(pg_temp.as_staff(q), 'ERR not_found', f || ' on nothing') from pg_temp.calls;

create function pg_temp.stale(f text, n text, args text) returns text language sql as $$ select string_agg(coalesce(pg_temp.act(f, n, args, v) ->> 'result', 'unclear'), ',') from unnest(array[(pg_temp.ord(n)).version - 1, (pg_temp.ord(n)).version + 1]) v $$;
select is(pg_temp.stale(f, n, a), 'stale,stale', f || ' with another version') from (values ('flag_payment', 's_payment_under_review', ', ''other'', ''m'', null'), ('go_ahead_short', 's_short_payment', ', ''r'', ''m'''), ('cancel_order', 's_awaiting_payment', ', ''r'', ''m'''),
  ('record_refund', 's_payment_confirmed', ', 1, ''2026-10-01'', ''n'', false, ''r'', ''m'''), ('reopen_order', 's_cancelled', ', ''r'', ''m'''), ('notify_can_pay', 's_awaiting_payment', ''), ('schedule_delivery', 's_payment_confirmed', ', ''2026-10-08'', null'),
  ('reschedule_delivery', 's_ready_for_delivery', ', ''2026-10-09'', ''m'', ''r'''), ('complete_order', 's_ready_for_delivery', ', ''2026-10-01'', null, null'), ('reopen_delivery', 's_delivered', ', ''m'', ''r''')) v(f, n, a);
select is(pg_temp.record('s_payment_under_review', v => 1) ->> 'result', 'stale', 'record with another version');
select is(pg_temp.record('s_payment_under_review', i => gen_random_uuid()) ->> 'result', 'stale', 'record against another invoice version');
select is(pg_temp.void('s_payment_confirmed', v => 1) ->> 'result', 'stale', 'void with another version');
select is(pg_temp.correct('s_payment_confirmed', pg_temp.credit(1), v => 1) ->> 'result', 'stale', 'correct with another version');
select is(pg_temp.record('s_payment_confirmed', v => (pg_temp.ord('s_payment_confirmed')).version - 1) #>> '{last,by}', 'Person staff', 'a late press says who already did it');
select is(pg_temp.record('s_payment_confirmed', v => (pg_temp.ord('s_payment_confirmed')).version - 1) #>> '{last,type}', 'payment_confirmed', 'and what');

create function pg_temp.needs(f text, n text, args text, field text) returns text language plpgsql as $$
declare
  before text := pg_temp.snap(n);
  r jsonb := pg_temp.act(f, n, args);
begin
  return case when r = to_jsonb(format('ERR invalid_fields {"%s": "invalid"}', field)) or r = to_jsonb(format('ERR invalid_fields {"%s": "required"}', field)) then case when before = pg_temp.snap(n) then 'refused' else 'CHANGED' end else r::text end;
end $$;
select is(pg_temp.needs(f, n, format(a, case when e = 'null' then 'null' else quote_literal(e) end), field), 'refused', format('%s needs %s (%s)', f, field, left(e, 5))) from (values
  ('flag_payment', 's_payment_under_review', ', ''other'', %s, null', 'customer_message'), ('flag_payment', 's_payment_under_review', ', %s, ''m'', null', 'reason_category'), ('go_ahead_short', 's_short_payment', ', %s, ''m''', 'reason'), ('go_ahead_short', 's_short_payment', ', ''r'', %s', 'customer_message'),
  ('cancel_order', 's_awaiting_payment', ', %s, ''m''', 'reason'), ('cancel_order', 's_awaiting_payment', ', ''r'', %s', 'customer_message'), ('record_refund', 's_payment_confirmed', ', 1, ''2026-10-01'', %s, false, ''r'', ''m''', 'note'),
  ('record_refund', 's_payment_confirmed', ', 1, ''2026-10-01'', ''n'', false, %s, ''m''', 'reason'), ('record_refund', 's_payment_confirmed', ', 1, ''2026-10-01'', ''n'', false, ''r'', %s', 'customer_message'), ('reopen_order', 's_cancelled', ', %s, ''m''', 'reason'), ('reopen_order', 's_cancelled', ', ''r'', %s', 'customer_message'),
  ('reschedule_delivery', 's_ready_for_delivery', ', ''2026-10-09'', %s, ''r''', 'customer_note'), ('reschedule_delivery', 's_ready_for_delivery', ', ''2026-10-09'', ''m'', %s', 'reason'), ('reopen_delivery', 's_delivered', ', %s, ''r''', 'customer_message'), ('reopen_delivery', 's_delivered', ', ''m'', %s', 'reason')) v(f, n, a, field)
cross join unnest(array['', '  ', '--', 'null', repeat('x', 1001)]) e;
select is(pg_temp.act('flag_payment', 's_payment_under_review', ', ''short_payment'', ''m'', null'), '"ERR invalid_fields {\"reason_category\": \"required\"}"', 'a short payment is never flagged by hand');
select is(pg_temp.void('s_payment_confirmed', a), to_jsonb('ERR invalid_fields {"' || f || '": "invalid"}'), 'void needs ' || f) from (values (', '''', ''m''', 'reason'), (', ''r'', '' ''', 'customer_message')) v(a, f);
select is(pg_temp.correct('s_payment_confirmed', pg_temp.credit(), reason => ' '), '"ERR invalid_fields {\"reason\": \"invalid\"}"', 'correct needs a reason');
select is(pg_temp.correct('s_payment_confirmed', pg_temp.credit(), checked => false), '"ERR invalid_fields {\"bank_checked\": \"required\"}"', 'and the bank tick');
select is(pg_temp.record('s_payment_under_review', c, checked => k), to_jsonb('ERR invalid_fields ' || want), want) from (values
  (jsonb_build_array(pg_temp.credit()), false, '{"bank_checked": "required"}'), (jsonb_build_array(pg_temp.credit()), null, '{"bank_checked": "required"}'), ('[]'::jsonb, true, '{"credits": "required"}'), ('{}'::jsonb, true, '{"credits": "required"}'), ('null'::jsonb, true, '{"credits": "required"}'),
  (jsonb_build_array(pg_temp.credit() || '{"bank_txn_ref": "--"}'), true, '{"credits.0.bank_txn_ref": "invalid"}'), (jsonb_build_array(pg_temp.credit() || '{"credit_date": "2026-10-02"}'), true, '{"credits.0.credit_date": "invalid"}'), (jsonb_build_array(pg_temp.credit() || '{"credit_date": "2026-02-30"}'), true, '{"credits.0.credit_date": "invalid"}'),
  (jsonb_build_array(pg_temp.credit() - 'credit_date'), true, '{"credits.0.credit_date": "required"}'), (jsonb_build_array(pg_temp.credit() || '{"amount_kobo": 0}'), true, '{"amount_kobo": "invalid"}'), (jsonb_build_array(pg_temp.credit() || '{"amount_kobo": -5}'), true, '{"amount_kobo": "invalid"}'), (jsonb_build_array(pg_temp.credit() || '{"amount_kobo": 1.5}'), true, '{"amount_kobo": "invalid"}'),
  (jsonb_build_array(pg_temp.credit() - 'bank_amount_kobo'), true, '{"bank_amount_kobo": "required"}'), (jsonb_build_array(pg_temp.credit(100, whole => 99)), true, '{"credits.0.amount_kobo": "invalid"}'), (jsonb_build_array(pg_temp.manual()), true, '{"manual_reason": "invalid"}'), (jsonb_build_array(pg_temp.manual() - 'payer'), true, '{"credits.0.payer": "invalid"}'),
  (jsonb_build_array(pg_temp.manual() - 'statement_line'), true, '{"credits.0.statement_line": "invalid"}')) v(c, k, want);
select is((select count(*)::int from public.payment_credits where order_id = (pg_temp.ord('s_payment_under_review')).id), 0, 'none of them was saved');

create function pg_temp.fresh(n text, s text default 'payment_under_review', p text default 'approved') returns text language plpgsql as $$ begin perform pg_temp.in_status(n, s, p); return n; end $$;
select pg_temp.fresh('a' || x) from generate_series(1, 9) x;
select is(pg_temp.record('a1') - 'version', '{"result": "done", "status": "payment_confirmed"}', 'exact: confirmed');
select is((select row(confirmed_at, lead_time_days, lead_time_basis, voided_at, short_reason)::text from public.payment_confirmations where order_id = (pg_temp.ord('a1')).id), '("2026-10-01 13:00:00+00",7,calendar,,)', 'the clock starts at the acceptance');
select is(row((pg_temp.ord('a1')).payment_confirmed_at, (pg_temp.ord('a1')).lead_time_days_applied, (pg_temp.ord('a1')).earliest_delivery_date)::text, '("2026-10-01 13:00:00+00",7,2026-10-08)', 'and the earliest date is 7 days on');
select is((select row(outcome, decision, by)::text from public.payment_reviews where order_id = (pg_temp.ord('a1')).id), format('(recorded,exact,%s)', pg_temp.person('staff')), 'the decision is kept');
select is(pg_temp.record('a2', jsonb_build_array(pg_temp.credit(50500000 + d))) ->> 'result', 'decide', format('%s kobo: the admin must choose', d)) from unnest(array[-1, 1]) d;
select is(pg_temp.record('a2', jsonb_build_array(pg_temp.credit(50500000 + d)), decision, 'why', message => 'm'), '"ERR invalid_fields {\"decision\": \"invalid\"}"', format('%s kobo and %s is refused', d, decision)) from (values (-1, 'exact'), (-1, 'refund_due'), (1, 'exact'), (1, 'wait'), (0, 'wait'), (0, 'new_invoice'), (0, 'refund_due'), (0, 'other')) v(d, decision);
select is(pg_temp.record('a2', jsonb_build_array(pg_temp.credit(50499999)), 'wait'), '"ERR invalid_fields {\"customer_message\": \"invalid\"}"', 'waiting needs a message');
select is(pg_temp.record('a2', jsonb_build_array(pg_temp.credit(50499999)), 'new_invoice'), '"ERR invalid_fields {\"adjustment_reason\": \"invalid\"}"', 'a new invoice needs a reason');
select is(pg_temp.record('a2', jsonb_build_array(pg_temp.credit(50000000)), 'wait', message => 'Please send the rest') ->> 'status', 'payment_needs_attention', 'less: wait');
select is(row(pg_temp.st('a2'), (pg_temp.ord('a2')).attention_message, pg_temp.due('a2'), (pg_temp.ord('a2')).payment_confirmed_at)::text, '(payment_needs_attention:short_payment,"Please send the rest",500000,)', 'shows what is pending and starts no clock');
select is(pg_temp.j(pg_temp.as_person('approved', format('select public.my_payment_instructions(%L)', (pg_temp.ord('a2')).id))) - 'account', '{"code": "short_payment", "amount_kobo": 500000, "received_kobo": 50000000}', 'only the pending amount is asked for');
select is(pg_temp.record('a2', jsonb_build_array(pg_temp.credit(100000)), 'wait', message => 'Still short') ->> 'status', 'payment_needs_attention', 'still short');
select is((pg_temp.ord('a2')).attention_message, 'Still short', 'the message is replaced');
select is(pg_temp.record('a2', jsonb_build_array(pg_temp.credit(400000))) ->> 'status', 'payment_confirmed', 'the rest arrives');
select is(row(pg_temp.due('a2'), (pg_temp.ord('a2')).attention_message, (pg_temp.ord('a2')).attention_category)::text, '(0,,)', 'nothing is owed and the message is gone');
select is(pg_temp.record('a3', jsonb_build_array(pg_temp.credit(50000000)), 'new_invoice', 'Agreed by phone') ->> 'status', 'payment_confirmed', 'less: a new invoice');
select is((select string_agg(row(version_no, total_kobo, adjustment_kobo, adjustment_reason, received_at_issue_kobo, superseded_at is null)::text, ' ' order by version_no) from public.invoices where order_id = (pg_temp.ord('a3')).id), '(1,50500000,0,,0,f) (2,50000000,-500000,"Agreed by phone",50000000,t)', 'for exactly what was received');
select is(row(pg_temp.due('a3'), (pg_temp.ord('a3')).total_kobo)::text, '(0,50500000)', 'nothing is owed, and the order keeps its own total');
select is(pg_temp.as_person('approved', format('select public.can_read_invoice(%L)', id)), case when superseded_at is null then 'false' else 'false' end, 'version ' || version_no || ' before its PDF') from public.invoices where order_id = (pg_temp.ord('a3')).id;
select pg_temp.ready('a3');
select is(pg_temp.as_person('approved', format('select public.can_read_invoice(%L)', id)), case when version_no = 2 then 'true' else 'false' end, 'the distributor downloads only the current version: ' || version_no) from public.invoices where order_id = (pg_temp.ord('a3')).id;
select is(pg_temp.as_staff(format('select public.can_read_invoice(%L)', id)), 'true', 'staff any: ' || version_no) from public.invoices where order_id = (pg_temp.ord('a3')).id;
select is(pg_temp.record('a4', jsonb_build_array(pg_temp.credit(51000000)), 'new_invoice', 'Agreed') ->> 'status', 'payment_confirmed', 'more: a new invoice');
select is(row((pg_temp.inv('a4')).total_kobo, (pg_temp.inv('a4')).adjustment_kobo, pg_temp.due('a4'))::text, '(51000000,500000,0)', 'for more');
select is(pg_temp.record('a5', jsonb_build_array(pg_temp.credit(51000000)), 'refund_due') ->> 'status', 'payment_confirmed', 'more: a refund is due');
select is(row((pg_temp.inv('a5')).version_no, pg_temp.due('a5'))::text, '(1,-500000)', 'Charis owes the customer');
select is(pg_temp.act('record_refund', 'a5', ', 500001 + 50500000, ''2026-10-01'', ''n'', false, ''r'', ''m'''), '"ERR invalid_fields {\"amount_kobo\": \"invalid\"}"', 'never more than was received');
select is(pg_temp.act('record_refund', 'a5', ', 500000, ''2026-10-02'', ''n'', false, ''r'', ''m'''), '"ERR invalid_fields {\"refund_date\": \"invalid\"}"', 'not in the future');
select is(pg_temp.act('record_refund', 'a5', format(', %s, ''2026-10-01'', ''n'', false, ''r'', ''m''', x)), '"ERR invalid_fields {\"amount_kobo\": \"invalid\"}"', 'refund refused: ' || x) from unnest(array['0', '-1', 'null']) x;
select is(pg_temp.act('record_refund', 'a5', ', 1, null, ''n'', false, ''r'', ''m'''), '"ERR invalid_fields {\"refund_date\": \"invalid\"}"', 'a refund needs a date');
select is(pg_temp.act('record_refund', 'a5', ', 1, ''2026-10-01'', ''n'', null, ''r'', ''m'''), '"ERR invalid_fields {\"close\": \"required\"}"', 'and an answer about closing');
select is(pg_temp.act('record_refund', 'a5', ', 500000, ''2026-10-01'', ''n'', false, ''r'', ''m''') ->> 'status', 'payment_confirmed', 'the refund is recorded');
select is(pg_temp.due('a5'), 0::bigint, 'and the balance is level');
select is(pg_temp.act('record_refund', 'a5', ', 50500000, ''2026-10-01'', ''n'', true, ''r'', ''All sent back''') ->> 'status', 'cancelled', 'refund the rest and close');
select is(pg_temp.act('reopen_order', 'a5', ', ''r'', ''m''') ->> 'result', 'stale', 'closed as refunded is final');
select is(pg_temp.as_person('approved', format('select row(kind, refunded_kobo, customer_message, receipt_since)::text from public.my_closures where order_id = %L', (pg_temp.ord('a5')).id)), '(refunded,51000000,"All sent back",f)', 'the distributor sees what was refunded');
select is(pg_temp.record('a6', jsonb_build_array(pg_temp.credit(20500000), pg_temp.credit(30000000))) ->> 'status', 'payment_confirmed', 'two credits together');
select is(pg_temp.record('a6', jsonb_build_array(pg_temp.credit(100))) ->> 'status', 'payment_confirmed', 'more money after confirming only moves the balance');
select is(row(pg_temp.due('a6'), (select count(*) from public.payment_confirmations where order_id = (pg_temp.ord('a6')).id))::text, '(-100,1)', 'and starts no second clock');
select is(pg_temp.record('a6', jsonb_build_array(pg_temp.credit(100)), 'refund_due'), '"ERR invalid_fields {\"decision\": \"invalid\"}"', 'and takes no decision');
select is(pg_temp.record('a7', jsonb_build_array(pg_temp.credit(1000)), 'wait', message => 'm') ->> 'status', 'payment_needs_attention', 'a small part');
select is(pg_temp.act('schedule_delivery', 'a7', ', ''2026-10-08'', null') ->> 'result', 'stale', 'a short order cannot be scheduled');
select is(pg_temp.act('go_ahead_short', 'a7', ', ''Trusted'', ''Pay the rest soon''') ->> 'status', 'payment_confirmed', 'unless staff go ahead');
select is(row(pg_temp.due('a7'), (select short_reason from public.payment_confirmations where order_id = (pg_temp.ord('a7')).id))::text, '(50499000,Trusted)', 'and the balance is still owed');
select is(pg_temp.record('a7', jsonb_build_array(pg_temp.credit(50499000))) ->> 'status', 'payment_confirmed', 'a late balance');
select is(pg_temp.due('a7'), 0::bigint, 'settles it');

create function pg_temp.payment_state(n text) returns jsonb language sql as $$
  select jsonb_build_array(o.version, o.status,
    (select count(*) from public.payment_credits where order_id = o.id),
    (select count(*) from public.payment_reviews where order_id = o.id),
    (select count(*) from public.payment_confirmations where order_id = o.id),
    (select count(*) from public.order_events where order_id = o.id),
    (select count(*) from public.notification_jobs where order_id = o.id))
  from public.orders o where o.id = (pg_temp.ord(n)).id
$$;
select pg_temp.fresh('r' || x) from generate_series(1, 9) x;
create temp table acknowledgement_baseline as
  select n, pg_temp.payment_state(n) as state from (values ('r2'), ('r4')) targets(n);
select is(pg_temp.record('r1', jsonb_build_array(pg_temp.credit(50500000, 'ft-26/273 xk91', 101000000))) ->> 'result', 'done', 'a reference');
select is((pg_temp.cred('r1')).ref_key, 'FT26273XK91', 'is compared without case, spaces and punctuation');
select is(pg_temp.record('r2', jsonb_build_array(pg_temp.credit(50500000, r, 101000000))) ->> 'result', 'reference_used', 'used before: ' || r) from unnest(array['ft-26/273 xk91', 'FT26273XK91', ' f t 2 6 2 7 3 x k 9 1 ']) r;
select is(pg_temp.record('r2', jsonb_build_array(pg_temp.credit(50500000, 'FT26273XK91', 101000000))) - 'version' - 'credit', jsonb_build_object('result', 'reference_used', 'left_kobo', 50500000, 'orders', jsonb_build_array(jsonb_build_object('order_id', (pg_temp.ord('r1')).id, 'invoice_number', (pg_temp.ord('r1')).invoice_number, 'used_kobo', 50500000, 'whole_kobo', 101000000, 'kind', 'distributor'))), 'the other order is named with what is left');
select is(pg_temp.record('r2', jsonb_build_array(pg_temp.credit(50500000, 'FT26273XK91', 101000000)), shared_with => array[(pg_temp.ord('r1')).id]) ->> 'result', 'reference_used', 'a tick without a reason is refused');
select is(private.sm_ref_check(gen_random_uuid(), private.ref_key('ft 26273 xk91'), 100, 101000000, null, null, null) ->> 'result', 'reference_used', 'a supermarket payment cannot reuse a distributor payment''s reference');
select is(private.sm_ref_check(gen_random_uuid(), private.ref_key('FT26273XK91'), 100, 101000000, null, null, null) -> 'orders' -> 0 ->> 'kind', 'distributor', 'and it names the distributor order');
select is(private.sm_ref_check(gen_random_uuid(), private.ref_key('FT26273XK91'), 50500000, 101000000, null, array[(pg_temp.ord('r1')).id], 'one transfer paid both') ->> 'result', null, 'a supermarket part of a shared transfer is accepted up to what is left');
select is(private.sm_ref_check(gen_random_uuid(), private.ref_key('FT26273XK91'), 50500001, 101000000, null, array[(pg_temp.ord('r1')).id], 'one transfer paid both') ->> 'result', 'over_credit', 'and refused above it, counting the distributor part');
select is(pg_temp.record('r2', jsonb_build_array(pg_temp.credit(50500000, 'FT26273XK91', 101000000)), shared_with => array[(pg_temp.ord('r3')).id], shared_reason => 'one transfer') ->> 'result', 'reference_used', 'naming another order is refused');
select is(pg_temp.record('r2', jsonb_build_array(pg_temp.credit(50500000, 'FT26273XK91', 101000000)), shared_with => array[null::uuid], shared_reason => 'One transfer') ->> 'result', 'reference_used', 'a null reference acknowledgement with a reason is refused');
select is(pg_temp.payment_state('r2'), (select state from acknowledgement_baseline where n = 'r2'), 'the refused reference changes no distributor payment, review, event or email');
select is(pg_temp.record('r2', jsonb_build_array(pg_temp.credit(50500000, 'FT26273XK91', 101000000)), shared_with => array[(pg_temp.ord('r1')).id], shared_reason => 'one transfer') ->> 'result', 'done', 'one transfer for two invoices, acknowledged');
select is((select row(shared_with, shared_reason)::text from public.payment_credits where order_id = (pg_temp.ord('r2')).id), format('({%s},"one transfer")', (pg_temp.ord('r1')).id), 'is kept');
select is(pg_temp.record('r3', jsonb_build_array(pg_temp.credit(50500000, 'FT26273XK91', 101000000)), shared_with => array[(pg_temp.ord('r1')).id], shared_reason => 'x') ->> 'result', 'reference_used', 'a third order must name both');
select is(pg_temp.record('r3', jsonb_build_array(pg_temp.credit(50500000, 'FT26273XK91', w)), shared_with => array[(pg_temp.ord('r1')).id, (pg_temp.ord('r2')).id], shared_reason => 'x') ->> 'result', 'over_credit', 'the parts never pass the whole, even if it is retyped as ' || w) from unnest(array[101000000, 900000000]) w;
select is(pg_temp.record('r3', jsonb_build_array(pg_temp.credit(20000000, 'AAA'), pg_temp.credit(30500000, 'a a a'))) ->> 'result', 'reference_twice', 'the same reference twice in one go');
select is(pg_temp.record('r1', jsonb_build_array(pg_temp.credit(100, 'FT26273XK91'))) ->> 'result', 'reference_twice', 'or twice on one order');
select is(pg_temp.record('r3', jsonb_build_array(pg_temp.manual(50500000, '2026-09-30')), manual_reason => 'No reference') ->> 'result', 'done', 'by hand');
select is((select row(manual, manual_reason, payer, statement_line, ref_key)::text from public.payment_credits where order_id = (pg_temp.ord('r3')).id), '(t,"No reference",Ada,"TRF ADA",)', 'with who and what');
select is(pg_temp.record('r4', c, manual_reason => 'x') ->> 'result', 'similar', 'the same date and amount elsewhere: ' || w) from (values ('by hand', jsonb_build_array(pg_temp.manual(50500000, '2026-09-30'))), ('with a reference', jsonb_build_array(pg_temp.credit(50500000, day => '2026-09-30')))) v(w, c);
select is(pg_temp.record('r4', jsonb_build_array(pg_temp.manual(50500000, '2026-09-30')), manual_reason => 'x', similar_to => array[(pg_temp.ord('r3')).id]) ->> 'result', 'similar', 'a tick without a reason is refused');
select is(pg_temp.record('r4', jsonb_build_array(pg_temp.manual(50500000, '2026-09-30')), manual_reason => 'x', similar_to => array[null::uuid], similar_reason => 'Two transfers that day') ->> 'result', 'similar', 'a null similarity acknowledgement with a reason is refused');
select is(pg_temp.payment_state('r4'), (select state from acknowledgement_baseline where n = 'r4'), 'the refused lookalike changes no distributor payment, review, event or email');
select is(pg_temp.record('r4', jsonb_build_array(pg_temp.manual(50500000, '2026-09-30')), manual_reason => 'x', similar_to => array[(pg_temp.ord('r3')).id], similar_reason => 'Two transfers that day') ->> 'result', 'done', 'acknowledged as a different credit');
select is(pg_temp.record('r5', jsonb_build_array(pg_temp.manual(25250000, '2026-09-29'), pg_temp.manual(25250000, '2026-09-29')), manual_reason => 'x') ->> 'result', 'similar_here', 'two alike by hand on one order');
select is(pg_temp.record('r5', jsonb_build_array(pg_temp.manual(25250000, '2026-09-29'), pg_temp.manual(25250000, '2026-09-29')), manual_reason => 'x', similar_reason => 'Two') ->> 'result', 'done', 'unless acknowledged');
select is(pg_temp.record('r6', jsonb_build_array(pg_temp.manual(50500000, '2026-09-29')), manual_reason => 'x') ->> 'result', 'done', 'another amount is not alike');
select is(pg_temp.record('r7', jsonb_build_array(pg_temp.credit(50500000, 'OLD', day => '2026-09-01'))) ->> 'result', 'done', 'a credit from 30 days back');
select is((pg_temp.ord('r7')).earliest_delivery_date, '2026-10-08'::date, 'still starts the clock now');
select is(pg_temp.void('r7') ->> 'status', 'payment_under_review', 'void: back to review');
select is(row((pg_temp.ord('r7')).payment_confirmed_at, (pg_temp.ord('r7')).earliest_delivery_date, (select count(*) from public.payment_confirmations where order_id = (pg_temp.ord('r7')).id and voided_at is not null))::text, '(,,1)', 'the clock is withdrawn and kept');
select is(pg_temp.record('r8', jsonb_build_array(pg_temp.credit(50500000, 'OLD', day => '2026-09-01'))) ->> 'result', 'done', 'a voided credit never blocks the right order');
select pg_temp.at('2026-10-03T10:00:00Z');
select is(pg_temp.record('r7') ->> 'status', 'payment_confirmed', 'accepted again');
select is(row((pg_temp.ord('r7')).payment_confirmed_at, (pg_temp.ord('r7')).earliest_delivery_date)::text, '("2026-10-03 10:00:00+00",2026-10-10)', 'a new clock');
select pg_temp.act('schedule_delivery', 'r7', ', ''2026-10-12'', null');
select is(pg_temp.correct('r7', pg_temp.credit(50400000, 'FIXED')) ->> 'status', 'ready_for_delivery', 'correct a typing mistake');
select is(row(pg_temp.due('r7'), (pg_temp.ord('r7')).payment_confirmed_at, (pg_temp.ord('r7')).delivery_date)::text, '(100000,"2026-10-03 10:00:00+00",2026-10-12)', 'the balance follows; the clock and date stay');
select is((select string_agg(row(amount_kobo, voided_at is null, correction_reason, corrects is not null)::text, ' ' order by at, voided_at is null) from public.payment_credits where order_id = (pg_temp.ord('r7')).id and ref_key <> 'OLD'), '(50500000,f,"Typed wrong",f) (50400000,t,,t)', 'the original is kept');
select is(pg_temp.correct('r7', pg_temp.credit(1, 'FT26273XK91')) ->> 'result', 'reference_used', 'a correction follows the same rules');
select is(pg_temp.correct('r7', pg_temp.credit(50500000, 'fixed')) ->> 'result', 'done', 'and may keep its own reference');
select is(pg_temp.void('r7') ->> 'status', 'payment_under_review', 'void from ready');
select is(row((pg_temp.ord('r7')).delivery_date, (select count(*) from public.delivery_schedules where order_id = (pg_temp.ord('r7')).id and voided_at is null))::text, '(,0)', 'the delivery date is withdrawn');
select pg_temp.at('2026-10-01T13:00:00Z');
select is(pg_temp.try('update public.payment_confirmations set confirmed_at = now() where true'), 'P0001 fixed_record', 'the confirmation time can never change');
select is(pg_temp.try(format('update public.%I set %s where true', t, x)), 'P0001 fixed_record', t || ' are fixed') from (values ('payment_submissions', 'reported_amount_kobo = 1'), ('submission_files', 'mime_type = ''x'''), ('payment_reviews', 'reason = ''x'''), ('payment_credits', 'amount_kobo = 1'), ('refunds', 'amount_kobo = 1'), ('order_closures', 'reason = ''x'''), ('delivery_schedules', 'delivery_date = ''2030-01-01''')) v(t, x);

select pg_temp.fresh('c1', 'awaiting_payment'), pg_temp.fresh('c2', 'no_payment_found');
select pg_temp.act('cancel_order', n, ', ''internal why'', ''Closed at your request''') from unnest(array['c1', 'c2']) n;
select pg_temp.at('2026-10-01T13:01:00Z');
select is(pg_temp.submit('c1') - 'status', '{"result": "submitted"}', 'a receipt for a cancelled order is kept');
select is(row(pg_temp.st('c1'), private.wording(pg_temp.ord('c1')))::text, '(cancelled,cancelled_receipt)', 'and the order stays cancelled');
select is((select string_agg(type || ':' || (read_at is null), ',') from public.admin_notifications where order_id = (pg_temp.ord('c1')).id), 'receipt_after_cancel:true', 'staff are alerted');
select is(pg_temp.as_staff(format('select unseen_receipt from public.admin_order_list where id = %L', (pg_temp.ord('c1')).id)), 'true', 'and it waits in the queue');
select is((select string_agg(template || ':' || audience, ',' order by audience, recipient) from public.notification_jobs where order_id = (pg_temp.ord('c1')).id and template like '%receipt'), 'cancelled_receipt:admin,cancelled_receipt:admin,cancelled_receipt:distributor', 'with its own emails');
select is((select payload ->> 'text' from public.notification_jobs where order_id = (pg_temp.ord('c1')).id and template = 'cancelled_receipt' and audience = 'distributor'), E'Dear Ada approved,\n\nReceived. This order was cancelled. Do not pay. Charis will check.', 'that never ask for payment');
select is(pg_temp.act('reopen_order', 'c1', ', ''r'', ''m''') ->> 'status', 'payment_under_review', 'reopened with a receipt goes to review');
select is(pg_temp.act('reopen_order', 'c2', ', ''r'', ''m''') ->> 'status', 'payment_under_review', 'also with an older receipt');
select is((select row(reopened_by, reopened_at is not null)::text from public.order_closures where order_id = (pg_temp.ord('c2')).id), format('(%s,t)', pg_temp.person('staff')), 'the closing is kept with who reopened it');
select is((pg_temp.ord('c2')).attention_message, null, 'the old message is gone');

select pg_temp.fresh('b1', 'awaiting_payment'), pg_temp.fresh('b2', 'short_payment');
select is(pg_temp.act('issue_revised_invoice', 'b1', ', ''r'', ''m''') ->> 'result', 'stale', 'no revision while the account is the same');
select pg_temp.lock('2222222222');
select is(pg_temp.act('issue_revised_invoice', 'b1', ', ''r'', ''m''') ->> 'result', 'bank_not_ready', 'none until the account is ready');
select is(pg_temp.record('a8', jsonb_build_array(pg_temp.credit(5)), 'new_invoice', 'w') ->> 'result', 'bank_not_ready', 'nor any new invoice');
select is(pg_temp.record('a8') ->> 'status', 'payment_confirmed', 'but money can be recorded');
select pg_temp.set_account('2222222222');
select is(pg_temp.as_staff('select string_agg(invoice_number, '','') from public.admin_order_list where payable and not account_allowed') like '%' || (pg_temp.ord('b1')).invoice_number || '%', true, 'payable orders with the old account are listed');
select is(pg_temp.needs('issue_revised_invoice', 'b1', a, f), 'refused', 'revision needs ' || f) from (values (', '''', ''m''', 'reason'), (', ''r'', '' ''', 'customer_message')) v(a, f);
select is(pg_temp.act('issue_revised_invoice', 'b1', ', ''r'', ''New account''') - 'version', '{"result": "done", "status": "awaiting_payment"}', 'a revised invoice');
select is(row((pg_temp.inv('b1')).version_no, (pg_temp.inv('b1')).total_kobo, (pg_temp.inv('b1')).adjustment_kobo, (pg_temp.inv('b1')).bank_snapshot ->> 'account_number')::text, '(2,50500000,0,2222222222)', 'has the same total and the new account');
select is(private.wording(pg_temp.ord('b1')), 'preparing', 'and waits for its PDF');
select is(pg_temp.submit('b1') ->> 'result', 'submitted', 'a payment made from version 1 can still be reported');
select is(pg_temp.act('issue_revised_invoice', 'b2', ', ''r'', ''New account''') ->> 'result', 'done', 'also while a balance is pending');
select is(row((pg_temp.inv('b2')).received_at_issue_kobo, pg_temp.due('b2'))::text, '(50000000,500000)', 'with what was received');
select pg_temp.ready('b2');
select is((select string_agg(template, ',' order by created_at, id) is not null from public.notification_jobs where order_id = (pg_temp.ord('b2')).id and template = 'invoice_ready' and source_id = (pg_temp.inv('b2')).id::text), true, 'and the distributor is told when it is ready');
select pg_temp.lock('0123456789'); select pg_temp.set_account('0123456789');

create function pg_temp.sub(x text, v text) returns jsonb language plpgsql as $$
declare
  k uuid := gen_random_uuid();
  before text := pg_temp.snap('sub');
  r jsonb;
begin
  r := case x when 'amount' then pg_temp.submit('sub', amount => v, key => k) when 'day' then pg_temp.submit('sub', day => v, key => k) when 'payer' then pg_temp.submit('sub', payer => v, key => k) when 'ref' then pg_temp.submit('sub', ref => v, key => k)
    when 'note' then pg_temp.submit('sub', note => v, key => k) end;
  return case when r ->> 'result' = 'submitted' then r when before <> pg_temp.snap('sub') then '"CHANGED"' else r end;
end $$;
select pg_temp.new_order('nopdf', pdf => false);
select is(pg_temp.submit('nopdf') ->> 'result', 'not_now', 'nothing can be reported before a PDF was ready');
select pg_temp.new_order('sub');
select is(pg_temp.sub(x, v), to_jsonb('ERR invalid_fields {"' || f || '": "invalid"}'), f || ' refused: ' || left(v, 12)) from (values ('amount', '0', 'amount'), ('amount', '-1', 'amount'), ('amount', 'null', 'amount'), ('amount', '505000001', 'amount'), ('day', '2026-10-02', 'payment_date'), ('day', 'null', 'payment_date'),
  ('day', '2026-07-02', 'payment_date'), ('payer', ' ', 'payer'), ('payer', '--', 'payer'), ('payer', repeat('x', 121), 'payer'), ('ref', repeat('x', 61), 'bank_ref'), ('note', repeat('x', 501), 'note')) v(x, v, f);
create function pg_temp.sub_ok(x text, v text) returns text language plpgsql as $$
declare r text;
begin
  begin
    r := pg_temp.sub(x, v) ->> 'result';
    raise exception 'undo';
  exception when raise_exception then if sqlerrm <> 'undo' then raise; end if; end;
  return r;
end $$;
select is(pg_temp.sub_ok(x, v), 'submitted', x || ' allowed: ' || left(v, 12)) from (values ('amount', '1'), ('amount', '505000000'), ('day', '2026-10-01'), ('day', '2026-07-03'), ('payer', repeat('x', 120)), ('ref', repeat('x', 60)), ('ref', ''), ('note', repeat('x', 500))) v(x, v);
create function pg_temp.files(q text) returns jsonb language plpgsql as $$
declare
  k uuid := gen_random_uuid();
  list text[];
begin
  execute 'select ' || q into list using 'approved'::text, k;
  return pg_temp.submit('sub', key => k, files => coalesce(list, '{}'));
end $$;
select is(pg_temp.files(q), '"ERR invalid_fields {\"files\": \"invalid\"}"', 'files refused: ' || q) from unnest(array['''{}''::text[]', 'array[pg_temp.file($1, $2), pg_temp.file($1, $2), pg_temp.file($1, $2), pg_temp.file($1, $2)]', 'array_fill(pg_temp.file($1, $2), array[2])', 'array[(pg_temp.dist($1)).id || ''/'' || $2 || ''/missing'']',
  'array[pg_temp.file(''other'', $2)]', 'array[pg_temp.file($1, gen_random_uuid())]', 'array[pg_temp.file($1, $2, ''0'')]', 'array[pg_temp.file($1, $2, ''10485761'')]', 'array[pg_temp.file($1, $2, ''10'', ''image/heic'')]', 'array[pg_temp.file($1, $2), null]',
  'array[(select storage_path from public.submission_files limit 1)]']) q;
select is((select count(*)::int from public.payment_submissions where order_id = (pg_temp.ord('sub')).id), 0, 'nothing was submitted');
select is(pg_temp.submit('sub', p => who), '"ERR not_allowed"', who || ' cannot report it') from unnest(array['other', 'pending', 'closed', 'gone', 'declined']) who;
select is(pg_temp.j(pg_temp.as_person('staff', format('select public.submit_payment(%L, gen_random_uuid(), 1, ''2026-10-01'', ''A'', '''', '''', ''{}'')', (pg_temp.ord('sub')).id))), '"ERR not_allowed"', 'nor staff');
create table pg_temp.k as select gen_random_uuid() as k;
create table pg_temp.f as select array[pg_temp.file('approved', k, '10485760', 'image/png'), pg_temp.file('approved', k, '1', 'image/jpeg'), pg_temp.file('approved', k)] as f from pg_temp.k;
select is(pg_temp.submit('sub', payer => ' Ada ', ref => ' ', note => ' hi ', key => (select k from pg_temp.k), files => (select f from pg_temp.f)), '{"result": "submitted", "status": "payment_under_review"}', 'three files, exactly 10 MB');
select is((select row(reported_amount_kobo, payment_date, payer_name, bank_txn_ref, note)::text || (select string_agg(mime_type || size_bytes, ',' order by size_bytes) from public.submission_files f where f.submission_id = s.id) from public.payment_submissions s where order_id = (pg_temp.ord('sub')).id), '(50500000,2026-10-01,Ada,,hi)image/jpeg1,application/pdf1000,image/png10485760', 'saved as reported');
select is((pg_temp.ord('sub')).payment_confirmed_at, null, 'reporting never starts the clock');
select is(pg_temp.submit('sub', payer => ' Ada ', ref => ' ', note => ' hi ', key => (select k from pg_temp.k), files => (select f from pg_temp.f)) ->> 'result', 'submitted', 'the same request again is the same submission');
select is(pg_temp.submit('sub', payer => 'Bola', ref => ' ', note => ' hi ', key => (select k from pg_temp.k), files => (select f from pg_temp.f)) ->> 'result', 'different', 'the same key with other content is refused');
select is((select count(*)::int from public.payment_submissions where order_id = (pg_temp.ord('sub')).id), 1, 'one submission');
select is(pg_temp.as_person('approved', format('select public.my_attempt(''payment'', %L, %L)', (pg_temp.ord('sub')).id, (select k from pg_temp.k)))::jsonb ->> 'found', 'true', 'the attempt is found');
select is((select string_agg(template || ':' || audience, ',' order by audience, recipient) from public.notification_jobs where order_id = (pg_temp.ord('sub')).id and template = 'payment_submitted'), 'payment_submitted:admin,payment_submitted:admin', 'staff are emailed; the distributor sees it on the site');
select is(pg_temp.as_person(who, format('select public.can_read_receipt(%L)', (select f.id from public.submission_files f join public.payment_submissions s on s.id = f.submission_id where s.order_id = (pg_temp.ord('sub')).id limit 1))), want, who || ' reading the receipt') from (values ('approved', 'true'), ('other', 'false'), ('pending', 'false'), ('gone', 'false'), ('nobody', 'false'), ('staff', 'true'), ('removed', 'false'), ('ended', 'false')) v(who, want);
select is(pg_temp.as_person(who, 'select count(*) from storage.objects'), '0', who || ' cannot list receipts') from unnest(array['approved', 'other', 'nobody']) who;
select is(pg_temp.as_person(who, format('insert into storage.objects (bucket_id, name) values (%L, %L) returning 1', b, n)) like 'ERR new row violates%', true, who || ' cannot upload ' || b || ' ' || w) from (values ('approved', 'receipts', (pg_temp.dist('other')).id || '/' || gen_random_uuid() || '/' || gen_random_uuid(), 'in another folder'),
  ('approved', 'receipts', (pg_temp.dist('approved')).id || '/x/' || gen_random_uuid(), 'with a bad attempt'), ('approved', 'receipts', (pg_temp.dist('approved')).id || '/' || gen_random_uuid() || '/x.pdf', 'with its own name'), ('approved', 'receipts', (pg_temp.dist('approved')).id || '/' || gen_random_uuid(), 'without an attempt'),
  ('pending', 'receipts', (pg_temp.dist('pending')).id || '/' || gen_random_uuid() || '/' || gen_random_uuid(), 'before approval'), ('gone', 'receipts', (pg_temp.dist('gone')).id || '/' || gen_random_uuid() || '/' || gen_random_uuid(), 'after signing out'), ('approved', 'invoices', gen_random_uuid() || '.pdf', 'at all'), ('staff', 'invoices', 'x.pdf', 'at all'),
  ('approved', 'product-images', 'x.png', 'at all'), ('removed', 'product-images', 'x.png', 'at all')) v(who, b, n, w);
select is(pg_temp.as_person('approved', format('with x as (update storage.objects set name = ''x'' where bucket_id = ''receipts'' returning 1) select count(*) from x')), '0', 'a receipt cannot be overwritten');

select is(pg_temp.as_staff(format('select public.add_staff_note(%L, %L, %L)', '00000000-0000-4000-8000-0000000000aa', (pg_temp.ord('a1')).id, ' Call them ')), 'true', 'a staff note');
select is(pg_temp.as_staff(format('select public.add_staff_note(%L, %L, %L)', '00000000-0000-4000-8000-0000000000aa', (pg_temp.ord('a1')).id, 'Again')), 'false', 'the same note twice adds nothing');
select is(pg_temp.as_staff(format('select public.add_staff_note(gen_random_uuid(), %L, '' '')', (pg_temp.ord('a1')).id)), 'ERR invalid_fields {"note": "invalid"}', 'an empty note is refused');
select is((select string_agg(note, ',') from public.staff_notes where order_id = (pg_temp.ord('a1')).id), 'Call them', 'one note');
select is(pg_temp.as_person('approved', 'select count(*) from public.my_order_events where type in (''staff_note'', ''money_recorded'', ''cancel_reason'', ''payment_corrected'', ''told_can_pay'', ''refund_reason'', ''reopen_reason'')'), '0', 'internal events never reach the distributor');
select pg_temp.in_status('cm1', 'short_payment');
select is(pg_temp.correct('cm1', pg_temp.credit(49000000), message => m), '"ERR invalid_fields {\"customer_message\": \"invalid\"}"', 'a correction while waiting on the distributor needs a message of up to 1000 characters: ' || coalesce(quote_literal(left(m, 12)), 'null') || ' (' || coalesce(length(m), 0) || ')')
from unnest(array['', '  ', null, repeat('x', 1001)]) m;
select is((pg_temp.ord('cm1')).attention_message, 'Send the rest', 'a refused correction changes nothing');
select is((select string_agg(amount_kobo || ':' || (voided_at is null), ',' order by at, id) from public.payment_credits where order_id = (pg_temp.ord('cm1')).id), '50000000:true', 'and leaves the credit as it was');
select is(pg_temp.correct('cm1', pg_temp.credit(49000000), message => 'Sorry, we misread the bank statement. Please pay the rest.') ->> 'status', 'payment_needs_attention', 'with a message it is saved');
select is((pg_temp.ord('cm1')).attention_message, 'Sorry, we misread the bank statement. Please pay the rest.', 'the new message replaces the old one');
select is((select string_agg(amount_kobo || ':' || (voided_at is null), ',' order by (voided_at is null), id) from public.payment_credits where order_id = (pg_temp.ord('cm1')).id), '50000000:false,49000000:true', 'the old credit is voided and the corrected one counts');
select is((select customer_message from public.payment_reviews where order_id = (pg_temp.ord('cm1')).id and outcome = 'corrected'), 'Sorry, we misread the bank statement. Please pay the rest.', 'the review keeps what the distributor was told');
select is((select string_agg(type || ':' || visibility, ',' order by id) from public.order_events where order_id = (pg_temp.ord('cm1')).id and type in ('payment_corrected', 'correction_message')), 'payment_corrected:internal,correction_message:customer', 'the distributor sees the message, not the reason');
select is((select string_agg(template || ':' || status, ',' order by seq) from public.notification_jobs where order_id = (pg_temp.ord('cm1')).id and audience = 'distributor' and template in ('balance_pending', 'payment_corrected')),
  'balance_pending:skipped,payment_corrected:pending', 'the distributor is emailed, and the older balance email is replaced');
select is((select payload ->> 'subject' || ' | ' || (payload ->> 'text') from public.notification_jobs where order_id = (pg_temp.ord('cm1')).id and template = 'payment_corrected'),
  'Payment corrected for ' || (pg_temp.ord('cm1')).invoice_number || ' | Dear ' || (select d.contact_name from public.distributors d where d.id = (pg_temp.ord('cm1')).distributor_id) || E',\n\nCharis has corrected the payment recorded for order ' || (pg_temp.ord('cm1')).order_number
  || E'. Check the portal for what is pending before you pay.\n\nFrom Charis: Sorry, we misread the bank statement. Please pay the rest.', 'the email says what changed and never an amount');
select pg_temp.in_status('cm2', 'payment_confirmed');
select is(pg_temp.correct('cm2', pg_temp.credit(50500000, 'FIXED2'), message => null) ->> 'status', 'payment_confirmed', 'a confirmed order needs no message');
select is((select count(*)::int from public.notification_jobs where order_id = (pg_temp.ord('cm2')).id and template = 'payment_corrected'), 0, 'and nobody is emailed about it');
select is((pg_temp.ord('cm2')).attention_message, null, 'and no message is shown');
select pg_temp.in_status('cb1', 'short_payment');
select is(pg_temp.correct('cb1', pg_temp.credit(50500000), message => 'Sorry, we misread the bank statement. You have paid in full.') ->> 'status', 'payment_under_review', 'a correction that covers the invoice goes back to review');
select is(row((pg_temp.ord('cb1')).attention_category, (pg_temp.ord('cb1')).attention_message, (pg_temp.ord('cb1')).payment_confirmed_at)::text, '(,,)', 'with no message or reason left from waiting, and not confirmed');
select is(private.wording(pg_temp.ord('cb1')), 'under_review', 'the distributor is told it is under review, never asked for nothing');
select is((select count(*)::int from public.payment_confirmations where order_id = (pg_temp.ord('cb1')).id), 0, 'the correction does not accept the payment');
select is((select payload ->> 'text' from public.notification_jobs where order_id = (pg_temp.ord('cb1')).id and template = 'payment_corrected'),
  'Dear ' || (select d.contact_name from public.distributors d where d.id = (pg_temp.ord('cb1')).distributor_id) || E',\n\nCharis has corrected the payment recorded for order ' || (pg_temp.ord('cb1')).order_number
  || E' and is checking it again. You do not need to do anything now.\n\nFrom Charis: Sorry, we misread the bank statement. You have paid in full.', 'the email says Charis is checking, and asks for nothing');
select is((select string_agg(type || ':' || visibility, ',' order by id) from public.order_events where order_id = (pg_temp.ord('cb1')).id and type in ('payment_corrected', 'correction_message')), 'payment_corrected:internal,correction_message:customer', 'the distributor sees the message, not the reason');
select is(pg_temp.record('cb1', '[]', decision => 'refund_due'), '"ERR invalid_fields {\"decision\": \"invalid\"}"', 'with nothing new, an exact payment allows no other choice');
select is(pg_temp.record('cb1', '[]') ->> 'status', 'payment_confirmed', 'staff then accept the money already recorded');
select is((select count(*)::int || ':' || coalesce(sum(amount_kobo), 0) from public.payment_credits where order_id = (pg_temp.ord('cb1')).id and voided_at is null), '1:50500000', 'without adding a credit');
select is((select count(*)::int from public.payment_confirmations where order_id = (pg_temp.ord('cb1')).id and voided_at is null), 1, 'the clock starts only at that acceptance');
select pg_temp.in_status('cb2', 'short_payment');
select is(pg_temp.correct('cb2', pg_temp.credit(51000000)) ->> 'status', 'payment_under_review', 'a correction that pays more than the invoice also goes back to review');
select is(pg_temp.record('cb2', '[]') ->> 'result', 'decide', 'staff are asked what should happen to the extra');
select is(pg_temp.record('cb2', '[]', decision => 'refund_due') ->> 'status', 'payment_confirmed', 'and can choose a refund due');
select is((select due from private.money((pg_temp.ord('cb2')).id)), -500000::bigint, 'so Charis owes the customer the extra');
select pg_temp.in_status('cb3', 'short_payment');
select is(pg_temp.correct('cb3', pg_temp.credit(51000000)) ->> 'status', 'payment_under_review', 'another overpaid correction goes back to review');
select is(pg_temp.record('cb3', '[]', decision => 'new_invoice', adjust => 'Agreed new total') ->> 'status', 'payment_confirmed', 'staff can issue a new invoice instead');
select is((pg_temp.inv('cb3')).total_kobo, 51000000::bigint, 'for the money received');
select pg_temp.in_status('cb4', 'short_payment');
select is(pg_temp.correct('cb4', pg_temp.credit(49500000)) ->> 'status', 'payment_needs_attention', 'a correction that still leaves money owed keeps waiting');
select is(private.wording(pg_temp.ord('cb4')), 'short_payment', 'and still shows what is pending');
select is((select payload ->> 'text' from public.notification_jobs where order_id = (pg_temp.ord('cb4')).id and template = 'payment_corrected') like '%Check the portal for what is pending before you pay.%', true, 'and its email says to check what is pending');
select is(pg_temp.record('cb4', '[]'), '"ERR invalid_fields {\"credits\": \"required\"}"', 'nothing new can be recorded only from review');
select pg_temp.in_status('cr1', 'payment_under_review');
select is(pg_temp.record('cr1', jsonb_build_array(pg_temp.credit(50000000)), 'new_invoice', 'Agreed lower total') ->> 'status', 'payment_confirmed', 'a lower new invoice');
select pg_temp.ready('cr1');
select is(pg_temp.void('cr1') ->> 'status', 'payment_under_review', 'then the credit is voided');
select is(pg_temp.record('cr1', jsonb_build_array(pg_temp.credit(45000000)), 'wait', message => 'Send the rest') ->> 'status', 'payment_needs_attention', 'and a short payment is recorded against it');
select is(row((pg_temp.inv('cr1')).total_kobo, (pg_temp.ord('cr1')).total_kobo)::text, '(50000000,50500000)', 'the current invoice differs from the original order total');
select is(pg_temp.correct('cr1', pg_temp.credit(50000000)) ->> 'status', 'payment_under_review', 'a correction that covers the current invoice but not the original goes back to review');
select pg_temp.in_status('cr2', 'payment_under_review');
select is(pg_temp.record('cr2', jsonb_build_array(pg_temp.credit(51000000)), 'new_invoice', 'Agreed higher total') ->> 'status', 'payment_confirmed', 'a higher new invoice');
select pg_temp.ready('cr2');
select is(pg_temp.void('cr2') ->> 'status', 'payment_under_review', 'then the credit is voided');
select is(pg_temp.record('cr2', jsonb_build_array(pg_temp.credit(50000000)), 'wait', message => 'Send the rest') ->> 'status', 'payment_needs_attention', 'and a short payment is recorded against it');
select is(pg_temp.correct('cr2', pg_temp.credit(50700000)) ->> 'status', 'payment_needs_attention', 'a correction that covers the original but not the current invoice keeps waiting');
select is(private.wording(pg_temp.ord('cr2')), 'short_payment', 'and still asks only for what is pending on the current invoice');
select pg_temp.in_status('cb7', 'short_payment');
select is(pg_temp.correct('cb7', pg_temp.credit(50499999)) ->> 'status', 'payment_needs_attention', 'one kobo short of the invoice keeps waiting');
select pg_temp.in_status('cb8', 'short_payment');
select is(pg_temp.correct('cb8', pg_temp.credit(50500001)) ->> 'status', 'payment_under_review', 'one kobo over goes back to review');
select is(pg_temp.record('cb8', '[]', v => 1) ->> 'result', 'stale', 'deciding on the money already recorded still needs the version shown');
select pg_temp.in_status('cb5', 'payment_under_review');
select is(pg_temp.record('cb5', '[]'), '"ERR invalid_fields {\"credits\": \"required\"}"', 'nor when no money has been recorded yet');
select pg_temp.in_status('cb6', 'payment_confirmed');
select is(pg_temp.record('cb6', '[]'), '"ERR invalid_fields {\"credits\": \"required\"}"', 'nor on a confirmed order');
select is((select count(*)::int from public.notification_jobs where payload::text ~ 'internal why|Trusted|Typed wrong|Wrong order'), 0, 'internal reasons are never emailed');
select is((select count(*)::int from public.notification_jobs where payload::text ~ '0123456789|2222222222|Test Bank|Charis Test Account'), 0, 'no email names the account');
select is((select string_agg(distinct template, ',') from public.notification_jobs where payload ->> 'text' ~ '₦' and audience = 'distributor'), 'order_refunded,refund_recorded', 'only refunds state an amount to a distributor');
select is((select count(*)::int from public.notification_jobs where audience = 'admin' and template in ('payment_submitted', 'cancelled_receipt')
  and payload ->> 'text' !~ '^Dealer [A-Z0-9-]+, .+, sent a receipt for invoice .+\. Reported amount \(not confirmed\): ₦[0-9,]+\.[0-9]{2}\.'), 0, 'every staff receipt email names the dealer and the reported amount, marked not confirmed');
select isnt((select count(*)::int from public.notification_jobs where audience = 'admin' and template = 'payment_submitted'), 0, 'staff receipt emails exist to check');
select pg_temp.in_status('ow_exact', 'payment_confirmed');
select pg_temp.in_status('ow_short', 'short_payment');
select pg_temp.new_order('ow_over');
select pg_temp.submit('ow_over');
select pg_temp.record('ow_over', jsonb_build_array(pg_temp.credit(50600000)), 'refund_due');
select pg_temp.in_status('ow_cancel', 'cancelled');
select pg_temp.in_status('ow_held', 'payment_confirmed');
select pg_temp.act('record_refund', 'ow_held', ', 50000000, ''2026-10-01'', ''n'', true, ''r'', ''m''');
select is(pg_temp.as_staff(format('select owes from public.admin_order_list where id = %L', (pg_temp.ord(n)).id)), want, 'who owes: ' || n || ' is ' || want)
from (values ('ow_exact', 'nobody'), ('ow_short', 'customer'), ('ow_over', 'charis'), ('ow_cancel', 'nobody'), ('ow_held', 'charis')) v(n, want);
select is((pg_temp.ord(n)).status, s, n || ' is ' || s) from (values ('ow_over', 'payment_confirmed'), ('ow_cancel', 'cancelled'), ('ow_held', 'cancelled')) v(n, s);
select * from finish();
rollback;
