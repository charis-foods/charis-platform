begin;
\ir helpers/world.psql

create function pg_temp.call(who text, q text) returns jsonb language sql as $$
  select case when r like 'ERR %' then jsonb_build_object('error', r) else r::jsonb end from (select pg_temp.as_person(who, q) r) x
$$;
create function pg_temp.anon(q text) returns jsonb language sql as $$
  select case when r like 'ERR %' then jsonb_build_object('error', r) else r::jsonb end from (select pg_temp.run_as('anon', null, q) r) x
$$;
create function pg_temp.f(question text, answer text default 'Plain answer text.', topic text default 'other', ord int default null, active boolean default true,
  ways text[] default '{}', buttons text[] default '{}') returns jsonb language sql as $$
  select jsonb_build_object('question', question, 'answer', answer, 'topic', topic, 'suggested_order', ord, 'active', active, 'other_ways', to_jsonb(ways), 'buttons', to_jsonb(buttons))
$$;
create function pg_temp.save(id uuid, fields jsonb, v int default null, from_key text default null, who text default 'staff') returns jsonb language sql as $$
  select pg_temp.call(who, format('select public.save_website_answer(%L, %L, %L, %L)::text', id, fields, v, from_key))
$$;
create function pg_temp.v(a uuid) returns int language sql as $$ select version from public.website_answers where id = a $$;
create function pg_temp.err(r jsonb) returns text language sql as $$ select substring(r ->> 'error' from '\{.*\}') $$;
create function pg_temp.seed(n int) returns uuid language sql as $$ select format('00000000-0000-4000-8000-%s', lpad(n::text, 12, '0'))::uuid $$;

select is((select count(*)::int from public.website_answers), 49, 'the 12 starting answers and 37 more are loaded');
select is((select count(*)::int from public.website_answers where active), 49, 'all 49 start switched on');
select is((select string_agg(suggested_order::text, ',' order by suggested_order) from public.website_answers where suggested_order is not null), '1,2,3,4,5,6', 'six are suggested, 1 to 6');
select is((select count(*)::int from public.website_answers where active and topic = 'distributors'), 6, 'six Distributors answers are on');
select is((select count(*)::int from public.website_answers where question ~ ('[' || chr(8211) || chr(8212) || ']') or answer ~ ('[' || chr(8211) || chr(8212) || ']')), 0, 'no starting answer has a long dash');
select is((select count(*)::int from public.website_answers where not private.answer_text_ok(question, other_ways, answer)), 0, 'no starting answer has a price or a long number');
select is((select count(*)::int from public.website_answers where char_length(question) not between 3 and 120 or char_length(answer) > 600 or cardinality(other_ways) > 10
  or exists (select 1 from unnest(other_ways) w where char_length(w) not between 2 and 80) or not buttons <@ private.answer_buttons()), 0, 'every starting answer is within the limits');
select is((select question from public.website_answers where show_products), 'What products do you make?', 'only the products answer shows the product list');
select is((select count(*)::int from public.website_answer_events where type = 'created' and actor_id is null), 49, 'each starting answer has a created event');
select is((select id from public.website_answers where question = 'Tell me about being a distributor'), pg_temp.seed(1), 'starting answers use fixed ids');

select is(private.answer_key(k), 'how do i pay', 'the key of ' || k) from unnest(array['How do I pay?', 'how do i pay', '  How   do I pay ?', 'how do i pay??', 'how do i pay?.']) k;

select is(private.no_prices(t), false, 'refused as a price: ' || t) from unnest(array[
  '₦5,000', '#5,000', '# 500', 'N5,000', 'n 12500', 'NGN12500', '5,000 NGN', '12500 N', 'naira', '100 per carton', '100 each', '1,000 per carton', '12,500 each', '5 000 per carton',
  '10 000 a bag', '250.50 per carton', '5000 a pack', '5000 for a carton', 'Carton: 5000', '5,000 for distributors', '5,000/carton', '5,000 / carton', '5,000 a bag',
  '2026/27', 'invoice #1234', 'price 500', 'price 100', 'Distributors earn 2000 on every order', 'earn 5000 a month', 'Price: 5,000', 'it costs 5000', 'Call 0803 123 4567 for orders']) t;
select is(private.no_prices(t), true, 'allowed: ' || t) from unnest(array[
  '99 per carton', '99 each', 'Phone: 0803 123 4567', '99/carton', '99.50 per carton', '24/7', '10 for a carton', 'minimum 100 cartons', '2 packs', '2 a bag', '5k a carton',
  'A carton is 5,000', 'Cartons sell at 4500', 'Syrup: 5000', 'carton 5000 only', 'pay 5000 to start', 'price 5', 'price 99', 'earn 50 a month', 'costs 2 days', '7 days', '12 per carton', '10 per order']) t;
select is(private.no_long_numbers(t), false, 'refused as a long number: ' || t) from unnest(array['0123456789', '0803 123 4567', '(0803) 123 4567', '(012) 345 6789', '12, 24, 36, 48', '06/12/2026', 'Phone: 0803 123 4567']) t;
select is(private.no_long_numbers(t), true, 'allowed: ' || t) from unnest(array['7 days', 'minimum 100 cartons', '1234567', 'order 10, 20 or 30 cartons']) t;

select is(pg_temp.run_as('anon', null, format('select count(*) from public.%I', t)), 'ERR permission denied for ' || k || ' ' || t, 'a signed-out visitor cannot read ' || t)
from (values ('website_answers', 'table'), ('website_answer_events', 'table'), ('unanswered_questions', 'table'), ('admin_website_answers', 'view'), ('admin_website_answer_events', 'view')) x(t, k);
select is(pg_temp.as_person(who, format('select count(*) from public.%I', t)), '0', who || ' sees no ' || t)
from unnest(array['approved', 'pending', 'nobody', 'enrolling', 'removed', 'ended']) who cross join unnest(array['website_answers', 'website_answer_events', 'admin_website_answers', 'admin_website_answer_events']) t;
select is(pg_temp.as_staff('select count(*) from public.unanswered_questions'), 'ERR permission denied for table unanswered_questions', 'staff cannot read the unanswered table directly');
select is(pg_temp.as_staff('select count(*) from public.admin_website_answers'), '49', 'staff see every answer');

select is(pg_temp.anon('select public.website_answers()::text') -> 0 ?& array['id', 'question', 'other_ways', 'answer', 'buttons', 'topic', 'show_products', 'suggested_order'], true, 'website_answers returns the eight keys');
select is((select count(*)::int from jsonb_object_keys(pg_temp.anon('select public.website_answers()::text') -> 0)), 8, 'and no others');
select is(jsonb_array_length(pg_temp.anon('select public.website_answers()::text')), 49, 'a signed-out visitor gets the 49 answers');
select is(pg_temp.as_person('approved', 'select public.record_unanswered(''hello there'')::text'), 'ERR permission denied for function record_unanswered', 'a signed-in person cannot record a question');

select is(pg_temp.save(gen_random_uuid(), pg_temp.f('Is Charis halal?'), who => who) ->> 'error', 'ERR not_allowed', who || ' cannot save an answer')
from unnest(array['approved', 'pending', 'nobody', 'enrolling', 'removed', 'ended']) who;
select is(pg_temp.anon(format('select public.save_website_answer(%L, %L, null, null)::text', gen_random_uuid(), pg_temp.f('Is Charis halal?'))) ->> 'error', 'ERR permission denied for function save_website_answer', 'a signed-out visitor cannot save');
select is(pg_temp.call(who, 'select public.admin_unanswered_questions()::text') ->> 'error', 'ERR not_allowed', who || ' cannot read unanswered questions')
from unnest(array['approved', 'nobody', 'enrolling', 'removed', 'ended']) who;
select is(pg_temp.call(who, format('select public.%s::text', fn)) ->> 'error', 'ERR not_allowed', who || ' cannot call ' || fn)
from unnest(array['approved', 'enrolling', 'ended']) who cross join unnest(array['dismiss_unanswered(''abc'')', 'dismiss_unanswered_older(0)', 'answer_unanswered(''abc'')']) fn;

select is(pg_temp.save('10000000-0000-4000-8000-000000000001', pg_temp.f('Is Charis halal?')) ->> 'result', 'done', 'staff add an answer');
select is(pg_temp.save('10000000-0000-4000-8000-000000000001', pg_temp.f('Is Charis halal?')) ->> 'result', 'done', 'a repeated create with the same fields is done');
select is((select count(*)::int from public.website_answer_events where answer_id = '10000000-0000-4000-8000-000000000001'), 1, 'and writes one created event');
select is(pg_temp.save('10000000-0000-4000-8000-000000000001', pg_temp.f('Is Charis halal? Really')) ->> 'result', 'stale', 'a repeated create with different fields is stale');
select is(pg_temp.save('10000000-0000-4000-8000-000000000001', pg_temp.f('Is Charis halal?'), 1) ->> 'version', '1', 'a save with nothing changed keeps the version');
select is(pg_temp.save('10000000-0000-4000-8000-000000000001', pg_temp.f('Is Charis halal?', 'Yes, all of it.'), 1) ->> 'version', '2', 'an edit adds one to the version');
select is(pg_temp.save('10000000-0000-4000-8000-000000000001', pg_temp.f('Is Charis halal?', 'Again'), 1) ->> 'result', 'stale', 'an old version is stale');
select is(pg_temp.save('10000000-0000-4000-8000-000000000001', pg_temp.f('Is Charis halal?', 'Yes, all of it.', active => false), 2) ->> 'result', 'done', 'staff switch it off');
select is(pg_temp.save('10000000-0000-4000-8000-000000000001', pg_temp.f('Is Charis halal?', 'Yes, all of it.'), 3) ->> 'result', 'done', 'and on again');
select is((select string_agg(type, ',' order by id) from public.website_answer_events where answer_id = '10000000-0000-4000-8000-000000000001'), 'created,edited,switched_off,switched_on', 'each event type is written once');
select is(pg_temp.save('10000000-0000-4000-8000-000000000099', pg_temp.f('Never made'), 1) ->> 'result', 'stale', 'an update of an unknown id is stale');
select is(jsonb_array_length(pg_temp.anon('select public.website_answers()::text')), 50, 'the new answer is on the website');
select is(pg_temp.save(pg_temp.seed(10), (select jsonb_set(private.answer_view(a), '{answer}', '"Our products:"') from public.website_answers a where a.id = pg_temp.seed(10)), 1) ->> 'result', 'done', 'staff edit the products answer');
select is((select show_products from public.website_answers where id = pg_temp.seed(10)), true, 'and it still shows the product list');

select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f(q))), e, 'question ' || quote_literal(q) || ' is refused')
from (values ('ab', '{"question": "length"}'), (repeat('a', 121), '{"question": "length"}'), ('', '{"question": "required"}'), ('how do I', '{"question": "empty_phrase"}'),
  ('How do I pay', '{"question": "duplicate"}'), ('Is it 5,000 per carton?', '{"question": "no_prices"}'), ('Call 08031234567?', '{"question": "no_long_numbers"}')) x(q, e);
select is(pg_temp.save(gen_random_uuid(), pg_temp.f('abc')) ->> 'result', 'done', 'a 3-character question is allowed');
select is(pg_temp.save(gen_random_uuid(), pg_temp.f(repeat('b', 120))) ->> 'result', 'done', 'a 120-character question is allowed');
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('Way test one', ways => w))), e, 'other ways ' || w::text || ' are refused')
from (values (array['a'], '{"other_ways": "length"}'), (array[repeat('c', 81)], '{"other_ways": "length"}'), (array['how do'], '{"other_ways": "empty_phrase"}'),
  (array['1','2','3','4','5','6','7','8','9','10','11']::text[], '{"other_ways": "too_many"}'), (array['5000 each'], '{"other_ways": "no_prices"}')) x(w, e);
select is(pg_temp.save(gen_random_uuid(), pg_temp.f('Way test two', ways => array['ab', repeat('d', 80), 'cc', 'dd', 'ee', 'ff', 'gg', 'hh', 'ii', 'jj'])) ->> 'result', 'done', '10 ways of 2 and 80 characters are allowed');
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('Answer test', a))), e, 'answer ' || left(a, 20) || ' is refused')
from (values ('   ', '{"answer": "empty"}'), (repeat('e', 601), '{"answer": "length"}'), ('It is ₦500.', '{"answer": "no_prices"}'), ('Call 0803 123 4567.', '{"answer": "no_long_numbers"}')) x(a, e);
select is(pg_temp.save(gen_random_uuid(), pg_temp.f('Answer test two', repeat('f', 600) || ' ')) ->> 'result', 'done', '600 characters and a trailing space are allowed');
select is(pg_temp.save(gen_random_uuid(), pg_temp.f('Answer test three', repeat('g', 598) || E'\r\n' || 'h')) ->> 'result', 'done', 'a line break counts as one character');
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('Button test', buttons => b))), e, 'buttons ' || b::text || ' are refused')
from (values (array['contact', 'contact'], '{"buttons": "duplicate_button"}'), (array['contact', 'where_to_buy', 'distributors_page'], '{"buttons": "invalid"}'), (array['phone'], '{"buttons": "invalid"}')) x(b, e);
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('Topic test', topic => 'news'))), '{"topic": "invalid"}', 'an unknown topic is refused');

select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('Order test', ord => o))), '{"suggested_order": "invalid"}', 'order ' || o || ' is refused') from unnest(array[0, 7]) o;
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('Order test', ord => 1))), '{"suggested_order": "too_many_suggested"}', 'a 7th suggested answer is refused');
select is(pg_temp.save(pg_temp.seed(11), (select jsonb_set(private.answer_view(a), '{suggested_order}', 'null') from public.website_answers a where a.id = pg_temp.seed(11)), 1) ->> 'result', 'done', 'staff untick suggested 6');
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('Order test', ord => 1))), '{"suggested_order": "order_taken"}', 'a number already used is taken');
select is(pg_temp.save('10000000-0000-4000-8000-000000000002', pg_temp.f('Order test', ord => 6, active => false)) ->> 'result', 'done', 'an off answer may hold a number');
select is(pg_temp.save(pg_temp.seed(11), (select jsonb_set(private.answer_view(a), '{suggested_order}', '6') from public.website_answers a where a.id = pg_temp.seed(11)), 2) ->> 'result', 'done', 'another on answer takes 6');
select is(pg_temp.err(pg_temp.save('10000000-0000-4000-8000-000000000002', pg_temp.f('Order test', ord => 6), 1)), '{"suggested_order": "too_many_suggested"}', 'switching on a 7th suggested answer is refused');
select is(pg_temp.save(pg_temp.seed(9), (select jsonb_set(private.answer_view(a), '{suggested_order}', 'null') from public.website_answers a where a.id = pg_temp.seed(9)), 1) ->> 'result', 'done', 'staff untick suggested 5');
select is(pg_temp.err(pg_temp.save('10000000-0000-4000-8000-000000000002', pg_temp.f('Order test', ord => 6), 1)), '{"suggested_order": "order_taken"}', 'switching on with a taken number is refused');
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('Distributor test', topic => 'distributors'))), '{"topic": "too_many_distributors"}', 'a 7th Distributors answer that is on is refused');
select is(pg_temp.save(gen_random_uuid(), pg_temp.f('Distributor test off', topic => 'distributors', active => false)) ->> 'result', 'done', 'an off Distributors answer is allowed');

insert into public.unanswered_questions (text_key, text, times, first_at, last_at) values ('old one', 'Old one', 3, '2026-07-01T10:00:00Z', '2026-09-30T10:00:00Z'), ('fresh one', 'Fresh one', 1, '2026-09-30T10:00:00Z', '2026-09-30T10:00:00Z');
select is(pg_temp.anon('select public.record_unanswered(''Fresh one?'')::text') ->> 'result', 'done', 'a repeat is recorded');
select is((select times from public.unanswered_questions where text_key = 'fresh one'), 2, 'and counts twice');
select is((select count(*)::int from public.unanswered_questions where text_key = 'old one'), 0, 'a text first asked 92 days ago is deleted at the next question');
select is(pg_temp.anon(format('select public.record_unanswered(%L)::text', q)) ->> 'result', 'done', 'answers done for ' || coalesce(q, 'null')) from unnest(array[null, 'ab', 'call 0803 123 4567', 'mail me at a@b.co', '+234 803 123 4567', '(0803) 123-4567', '0803.123.4567']) q;
select is((select count(*)::int from public.unanswered_questions), 1, 'but keeps none of them');
select is(pg_temp.anon('select public.record_unanswered(''I need 3 cartons and 4 packs'')::text') ->> 'result', 'done', 'short numbers are fine');
select is(pg_temp.anon(format('select public.record_unanswered(%L)::text', repeat('x', 10000))) ->> 'result', 'done', 'a long text is cut');
select is((select char_length(text) from public.unanswered_questions where text_key like 'xxx%'), 200, 'to 200 characters');
select is((select count(*)::int from public.unanswered_questions), 3, 'three questions kept');

select is(pg_temp.as_staff('select public.answer_unanswered(''fresh one'')::text')::jsonb, '{"result": "done", "text": "Fresh one"}', 'Write an answer reads the text');
select is(pg_temp.as_staff('select public.answer_unanswered(''never asked'')::text')::jsonb, '{"result": "gone"}', 'a gone text says so');
select is(pg_temp.save('10000000-0000-4000-8000-000000000003', pg_temp.f('Fresh one'), null, 'fresh one') ->> 'result', 'done', 'staff answer it');
select is((select count(*)::int from public.unanswered_questions where text_key = 'fresh one'), 0, 'and the row is removed');
select is(pg_temp.save('10000000-0000-4000-8000-000000000004', pg_temp.f('Gone already'), null, 'gone already') ->> 'result', 'done', 'answering a gone row still saves');
select is(pg_temp.as_staff('select public.dismiss_unanswered(''i need 3 cartons and 4 packs'')::text')::jsonb ->> 'result', 'done', 'staff dismiss a row');
select is(pg_temp.as_staff('select public.dismiss_unanswered(''i need 3 cartons and 4 packs'')::text')::jsonb ->> 'result', 'done', 'and again harmlessly');
select is(pg_temp.err(pg_temp.call('staff', format('select public.dismiss_unanswered_older(%s)::text', d))), '{"days": "invalid"}', 'dismissing older than ' || d || ' is refused') from unnest(array[-1, 91]) d;
select is(pg_temp.as_staff('select public.dismiss_unanswered_older(90)::text')::jsonb ->> 'count', '0', 'nothing is 90 days old');
select is(pg_temp.as_staff('select public.dismiss_unanswered_older(0)::text')::jsonb ->> 'count', '1', 'all clears every row');

insert into public.unanswered_questions (text_key, text, times, first_at, last_at)
select 'q' || n, 'Q' || n, 1, '2026-09-01T10:00:00Z', '2026-09-01T10:00:00Z' from generate_series(1, 1500) n;
select is(pg_temp.as_staff('select public.admin_unanswered_questions()::text')::jsonb ->> 'count', '1500', 'the list counts 1,500');
select is(jsonb_array_length(pg_temp.as_staff('select public.admin_unanswered_questions()::text')::jsonb -> 'rows'), 500, 'and returns the top 500');
select is(pg_temp.as_staff('select public.admin_unanswered_questions(true)::text')::jsonb, '{"count": 1500}', 'the home tile gets the count only');
select pg_temp.at('2026-11-30T09:59:00Z');
select is(pg_temp.as_staff('select public.admin_unanswered_questions(true)::text')::jsonb, '{"count": 1500}', 'a row first asked 89 days 23 hours ago is kept');
select pg_temp.at('2026-11-30T10:00:00Z');
select is(pg_temp.as_staff('select public.admin_unanswered_questions(true)::text')::jsonb, '{"count": 0}', 'and deleted at 90 days');

select pg_temp.at('2026-10-01T13:00:00Z');
delete from public.unanswered_questions where true;
insert into public.unanswered_questions (text_key, text, times, first_at, last_at)
select 'r' || n, 'R' || n, 1, '2026-09-20T10:00:00Z', '2026-09-20T10:00:00Z' from generate_series(1, 4999) n;
select is(pg_temp.anon('select public.record_unanswered(''one more question'')::text') ->> 'result', 'done', 'the 5,000th is kept');
select is(pg_temp.anon('select public.record_unanswered(''one too many'')::text') ->> 'result', 'done', 'the 5,001st answers done');
select is((select count(*)::int from public.unanswered_questions), 5000, 'but the list stops at 5,000');
select is(pg_temp.anon('select public.record_unanswered(''one more question'')::text') ->> 'result', 'done', 'a repeat still counts when full');
select is((select times from public.unanswered_questions where text_key = 'one more question'), 2, 'twice');
select is(pg_temp.as_staff('select public.admin_unanswered_questions(true)::text')::jsonb, '{"count": 5000}', 'the tile sees a full list');

select is(pg_temp.as_staff('update public.website_answer_events set at = now() where true returning 1'), 'ERR permission denied for table website_answer_events', 'staff cannot change history');
select throws_ok('update public.website_answer_events set at = now() where true', 'P0001', 'fixed_record', 'history cannot be changed even by postgres');
select throws_ok('delete from public.website_answer_events where true', 'P0001', 'fixed_record', 'or deleted');

select is((select count(*)::int from pg_proc where pronamespace = 'public'::regnamespace and proname in ('website_answers', 'record_unanswered', 'save_website_answer', 'admin_unanswered_questions', 'dismiss_unanswered', 'dismiss_unanswered_older', 'answer_unanswered')
  and coalesce(array_to_string(proconfig, ','), '') <> 'search_path=""'), 0, 'every Phase 4 function has an empty search path');

select * from finish();
rollback;
