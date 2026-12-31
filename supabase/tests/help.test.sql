begin;
\ir helpers/world.psql

create function pg_temp.call(who text, q text) returns jsonb language sql as $$
  select case when r like 'ERR %' then jsonb_build_object('error', r) else r::jsonb end from (select pg_temp.as_person(who, q) r) x
$$;
create function pg_temp.aal1(q text) returns text language sql as $$
  select pg_temp.run_as('authenticated', (select json_build_object('role', 'authenticated', 'sub', id, 'session_id', session, 'aal', 'aal1') from pg_temp.people where who = 'staff'), q)
$$;
create function pg_temp.err(r jsonb) returns text language sql as $$ select substring(r ->> 'error' from '\{.*\}') $$;
create function pg_temp.seed(n int) returns uuid language sql as $$ select format('00000000-0000-4000-8000-%s', lpad((700 + n)::text, 12, '0'))::uuid $$;
create function pg_temp.qid(n int) returns uuid language sql as $$ select format('20000000-0000-4000-8000-%s', lpad(n::text, 12, '0'))::uuid $$;
create function pg_temp.ask(who text, n int, t text) returns jsonb language sql as $$
  select pg_temp.call(who, format('select public.ask_help(%L, %L)::text', pg_temp.qid(n), t))
$$;
create function pg_temp.mine(who text) returns jsonb language sql as $$ select pg_temp.call(who, 'select public.my_help_questions()::text') $$;
create function pg_temp.qv(n int) returns int language sql as $$ select version from public.help_questions where id = pg_temp.qid(n) $$;
create function pg_temp.reply(n int, t text, v int default null, who text default 'staff') returns jsonb language sql as $$
  select pg_temp.call(who, format('select public.reply_help_question(%L, %L, %s)::text', pg_temp.qid(n), t, coalesce(v, pg_temp.qv(n), 1)))
$$;
create function pg_temp.close(n int, v int default null, who text default 'staff') returns jsonb language sql as $$
  select pg_temp.call(who, format('select public.close_help_question(%L, %s)::text', pg_temp.qid(n), coalesce(v, pg_temp.qv(n), 1)))
$$;
create function pg_temp.f(question text, answer text default 'Open the page and press Save.', audience text default 'staff', ord int default null, active boolean default true,
  ways text[] default '{}', link text default null) returns jsonb language sql as $$
  select jsonb_build_object('question', question, 'answer', answer, 'audience', audience, 'suggested_order', ord, 'active', active, 'other_ways', to_jsonb(ways), 'link', link)
$$;
create function pg_temp.save(id uuid, fields jsonb, v int default null, from_q uuid default null, who text default 'staff') returns jsonb language sql as $$
  select pg_temp.call(who, format('select public.save_help_answer(%L, %L, %L, %L)::text', id, fields, v, from_q))
$$;
create function pg_temp.av(a uuid) returns int language sql as $$ select version from public.help_answers where id = a $$;
create function pg_temp.box(who text) returns jsonb language sql as $$ select pg_temp.call(who, 'select public.help_answers()::text') $$;
create function pg_temp.claim(j uuid) returns text language sql as $$
  select case when pg_temp.run_as('service_role', null, format('select public.claim_notification_job(%L)', j)) is null then 'skipped' else 'sent' end
$$;
create function pg_temp.jobs(n int) returns setof public.notification_jobs language sql as $$
  select * from public.notification_jobs where template = 'help_reply' and source_id = pg_temp.qid(n)::text order by seq
$$;

select is((select count(*)::int from public.help_answers), 74, 'the 27 starting answers and the 47 page answers are loaded');
select is((select count(*)::int from public.help_answers where audience = 'staff'), 56, '56 are for staff');
select is((select count(*)::int from public.help_answers where audience = 'distributors'), 18, '18 are for distributors');
select is((select count(*)::int from public.help_answers where active), 74, 'all start switched on');
select is((select question from public.help_answers where id = pg_temp.seed(1)), 'How do I make a shop buy from Charis?', 'staff answers use fixed ids 701 to 718');
select is((select question from public.help_answers where id = pg_temp.seed(18)), 'How do I reply to a question for the team?', 'the last staff answer is 718');
select is((select question from public.help_answers where id = pg_temp.seed(19)), 'How do I place an order?', 'distributor answers use fixed ids 719 to 727');
select is((select question from public.help_answers where id = pg_temp.seed(27)), 'How do I change my phone number or email?', 'the last distributor answer is 727');
select is((select string_agg(suggested_order::text, ',' order by suggested_order) from public.help_answers where audience = a and suggested_order is not null), '1,2,3,4,5,6', 'six ' || a || ' answers are suggested, 1 to 6')
from unnest(array['staff', 'distributors']) a;
select is((select string_agg(question, ' | ' order by suggested_order) from public.help_answers where audience = 'staff' and suggested_order is not null),
  'How do I confirm a payment? | How do I set a delivery date? | How do I approve a distributor? | How do I make a shop buy from Charis? | How do I make a shop a branch of a head office? | How do I make a supermarket order?',
  'the staff suggested order is as PRD H8');
select is((select count(*)::int from public.help_answers where question ~ ('[' || chr(8211) || chr(8212) || ']') or answer ~ ('[' || chr(8211) || chr(8212) || ']')
  or array_to_string(other_ways, ' ') ~ ('[' || chr(8211) || chr(8212) || ']')), 0, 'no starting answer has a long dash');
select is((select count(*)::int from public.help_answers where not (private.help_text_ok(question, 'answer') and private.help_text_ok(answer, 'answer') and private.help_text_ok(other_ways, 'answer'))),
  0, 'every starting answer passes the price and digit rules');
select is((select count(*)::int from public.help_answers where char_length(question) not between 3 and 120 or char_length(answer) not between 1 and 1000 or cardinality(other_ways) > 10
  or exists (select 1 from unnest(other_ways) w where char_length(w) not between 2 and 80)), 0, 'every starting answer is within the limits');
select is((select count(*)::int from public.help_answers where link is not null and not (private.help_links() -> audience ? link)), 0, 'every starting answer has no link or a link for its own audience');
select is((select count(*)::int from public.help_answers where link is null), 1, 'only the void answer has no link');
select is((select count(distinct (audience, private.answer_key(question)))::int from public.help_answers), 74, 'every main question is unique in its audience');
select is((select count(*)::int from public.help_answers where cardinality(private.answer_words(question)) = 0
  or exists (select 1 from unnest(other_ways) w where cardinality(private.answer_words(w)) = 0)), 0, 'every phrase has a word to match');
select is((select count(*)::int from public.help_answer_events where type = 'created' and actor_id is null), 74, 'each starting answer has a created event');
select is((select answer from public.help_answers where id = pg_temp.seed(19)) like E'1. Open Products.%\n2. Set the quantity%', true, 'line breaks are kept');
select is((select link from public.help_answers where id = pg_temp.seed(18)), 'help_answers', 'staff 18 links to Help answers');

select is(pg_temp.run_as('anon', null, format('select count(*) from public.%I', t)), 'ERR permission denied for ' || k || ' ' || t, 'a signed-out visitor cannot read ' || t)
from (values ('help_answers', 'table'), ('help_answer_events', 'table'), ('help_questions', 'table'), ('help_question_events', 'table'), ('admin_help_answers', 'view'), ('admin_help_answer_events', 'view')) x(t, k);
select is(pg_temp.run_as('anon', null, format('select public.%s', fn)), 'ERR permission denied for function ' || split_part(fn, '(', 1), 'a signed-out visitor cannot call ' || fn)
from unnest(array['help_answers()', 'ask_help(gen_random_uuid(), ''hello there'')', 'my_help_questions()', 'seen_help_replies(''[]'')', 'save_help_answer(gen_random_uuid(), ''{}'', null, null)',
  'admin_help_questions()', 'reply_help_question(gen_random_uuid(), ''hi'', 1)', 'close_help_question(gen_random_uuid(), 1)']) fn;
select is(pg_temp.run_as('service_role', null, 'select public.help_answers()'), 'ERR permission denied for function help_answers', 'the server key cannot call help_answers');
select is(pg_temp.as_person(who, format('select count(*) from public.%I', t)), 'ERR permission denied for table ' || t, who || ' cannot read ' || t)
from unnest(array['staff', 'approved', 'pending']) who cross join unnest(array['help_questions', 'help_question_events']) t;
select is(pg_temp.as_person(who, format('select count(*) from public.%I', t)), '0', who || ' sees no ' || t)
from unnest(array['approved', 'pending', 'declined', 'closed', 'nobody', 'enrolling', 'removed', 'ended', 'gone']) who
cross join unnest(array['help_answers', 'help_answer_events', 'admin_help_answers', 'admin_help_answer_events']) t;
select is(pg_temp.aal1(format('select count(*) from public.%I', t)), '0', 'staff with a password alone see no ' || t) from unnest(array['help_answers', 'admin_help_answers']) t;
select is(pg_temp.as_staff('select count(*) from public.admin_help_answers'), '74', 'staff see every answer');
select is(pg_temp.as_staff('select count(*) from public.admin_help_answer_events'), '74', 'and every event');
select is(pg_temp.as_person('approved', q), 'ERR permission denied for table help_answers', 'approved cannot write answers: ' || left(q, 6))
from unnest(array['insert into public.help_answers default values returning 1', 'update public.help_answers set active = false where true returning 1', 'delete from public.help_answers where true returning 1']) q;

select is(jsonb_array_length(pg_temp.box('staff')), 56, 'staff get the 56 staff answers');
select is(jsonb_array_length(pg_temp.box(who)), 18, who || ' gets the 18 distributor answers') from unnest(array['approved', 'pending']) who;
select is((select count(*)::int from jsonb_array_elements(pg_temp.box(who)) x join public.help_answers a on a.id = (x ->> 'id')::uuid where a.audience <> 'distributors'), 0, who || ' receives no staff answer')
from unnest(array['approved', 'pending']) who;
select is((select count(*)::int from jsonb_array_elements(pg_temp.box('staff')) x join public.help_answers a on a.id = (x ->> 'id')::uuid where a.audience <> 'staff'), 0, 'staff receive no distributor answer');
select is((select count(*)::int from jsonb_object_keys(pg_temp.box('approved') -> 0)), 6, 'each answer has six keys');
select is(pg_temp.box('approved') -> 0 ?& array['id', 'question', 'other_ways', 'answer', 'link', 'suggested_order'], true, 'id, question, other ways, answer, link and order');
select is((select count(*)::int from jsonb_array_elements(pg_temp.box('approved')) x where x ->> 'link' in ('orders', 'supermarkets', 'payouts')), 11, 'an approved distributor gets the order and supermarket links');
select is((select count(*)::int from jsonb_array_elements(pg_temp.box('pending')) x where x ->> 'link' in ('orders', 'supermarkets', 'payouts')), 0, 'a pending distributor gets none of them (AC-70.10)');
select is((select count(*)::int from jsonb_array_elements(pg_temp.box('pending')) x where x ->> 'link' is null), 11, 'their links are null');
select is((select count(*)::int from jsonb_array_elements(pg_temp.box('pending')) x where x ->> 'link' in ('products', 'profile')), 7, 'and the Products and Profile links stay');
select is((select x ->> 'answer' from jsonb_array_elements(pg_temp.box('pending')) x where x ->> 'id' = pg_temp.seed(20)::text), (select answer from public.help_answers where id = pg_temp.seed(20)), 'the answer text still shows');
select is((select count(*)::int from jsonb_array_elements(pg_temp.box('staff')) x where x ->> 'link' = 'orders'), 10, 'staff keep their Orders links');
select is((pg_temp.box('approved') -> 0 ->> 'question'), 'How do I place an order?', 'suggested answers come first');

select is(pg_temp.box(who) ->> 'error', 'ERR not_allowed', who || ' cannot open the box')
from unnest(array['declined', 'closed', 'nobody', 'enrolling', 'removed', 'ended', 'gone']) who;
select is(pg_temp.aal1('select public.help_answers()'), 'ERR not_allowed', 'staff with a password alone cannot open the box');
select is(pg_temp.ask(who, 90, 'How do I do this?') ->> 'error', 'ERR not_allowed', who || ' cannot send a question')
from unnest(array['declined', 'closed', 'nobody', 'enrolling', 'removed', 'ended', 'gone']) who;
select is(pg_temp.aal1(format('select public.ask_help(%L, %L)', pg_temp.qid(90), 'How do I do this?')), 'ERR not_allowed', 'staff with a password alone cannot send a question');
select is(pg_temp.mine(who) ->> 'error', 'ERR not_allowed', who || ' cannot list questions')
from unnest(array['declined', 'closed', 'nobody', 'enrolling', 'removed', 'ended', 'gone']) who;
select is(pg_temp.call(who, 'select public.seen_help_replies(''[]'')::text') ->> 'error', 'ERR not_allowed', who || ' cannot mark replies seen')
from unnest(array['declined', 'closed', 'nobody', 'enrolling', 'removed', 'ended', 'gone']) who;
select is((select count(*)::int from public.help_questions), 0, 'nothing was sent by a refused caller');

select is(pg_temp.save(gen_random_uuid(), pg_temp.f('Is this allowed?'), who => who) ->> 'error', 'ERR not_allowed', who || ' cannot save an answer')
from unnest(array['approved', 'pending', 'declined', 'nobody', 'enrolling', 'removed', 'ended']) who;
select is(pg_temp.call(who, 'select public.admin_help_questions()::text') ->> 'error', 'ERR not_allowed', who || ' cannot read the questions for the team')
from unnest(array['approved', 'pending', 'declined', 'nobody', 'enrolling', 'removed', 'ended']) who;
select is(pg_temp.aal1('select public.admin_help_questions()'), 'ERR not_allowed', 'staff with a password alone cannot read the questions for the team');

select is(pg_temp.err(pg_temp.ask('approved', 1, t)), e, 'question ' || quote_literal(t) || ' is refused') from (values
  ('', '{"text": "required"}'), ('   ', '{"text": "required"}'), ('ab', '{"text": "length"}'), ('  ab  ', '{"text": "length"}'), (repeat('a', 301), '{"text": "length"}'),
  ('Call 0803 123 4567', '{"text": "no_long_numbers"}'), ('paid on 06/12/2026', '{"text": "no_long_numbers"}'), ('(0803) 123-4567 please', '{"text": "no_long_numbers"}'),
  ('+234 803 123 4567', '{"text": "no_long_numbers"}'), ('0803.123.4567', '{"text": "no_long_numbers"}'), ('12,34,56,78', '{"text": "no_long_numbers"}'),
  ('account 01234567', '{"text": "no_long_numbers"}'), ('mail ada@example.com please', '{"text": "no_email"}')) v(t, e);
select is(pg_temp.ask('approved', 90, null) ->> 'error', 'ERR invalid_fields {"text": "required"}', 'no text is refused');
select is(pg_temp.call('approved', format('select public.ask_help(null, %L)::text', 'How do I pay?')) ->> 'error', 'ERR invalid_fields {"id": "required"}', 'no id is refused');
select is(pg_temp.ask('approved', 1, 'abc') ->> 'result', 'done', 'a question of 3 characters is sent');
select is(pg_temp.ask('approved', 2, repeat('b', 300)) ->> 'result', 'done', 'a question of 300 characters is sent');
select is(pg_temp.ask('approved', 3, 'Call 0803 123 about delivery') ->> 'result', 'done', '7 digits in a row are allowed');
select is((select text from public.help_questions where id = pg_temp.qid(1)), 'abc', 'the text is kept');
select is((select asker_kind || ' ' || status from public.help_questions where id = pg_temp.qid(1)), 'distributor waiting', 'as a distributor''s waiting question');
delete from public.help_questions where true;

select is(pg_temp.ask('approved', 1, 'How do I change my address?') ->> 'result', 'done', 'a distributor sends a question');
select is(pg_temp.ask('approved', 1, 'How do I change my address?') ->> 'id', pg_temp.qid(1)::text, 'the same send again is done with the same id');
select is(pg_temp.ask('approved', 2, '  how do I change my   address  ') ->> 'id', pg_temp.qid(1)::text, 'the same text with a new id while waiting is kept once');
select is((select count(*)::int from public.help_questions), 1, 'one question is kept');
select is(pg_temp.err(pg_temp.ask('approved', 1, 'Something else entirely')), '{"id": "taken"}', 'the same id with other text is refused');
select is(pg_temp.err(pg_temp.ask('other', 1, 'How do I change my address?')), '{"id": "taken"}', 'another person cannot use the id');
select is(pg_temp.ask('other', 3, 'How do I change my address?') ->> 'result', 'done', 'another person can ask the same text');
select pg_temp.at('2026-10-01T13:01:00Z');
select is(pg_temp.ask('approved', n, 'Question number ' || n) ->> 'result', 'done', 'waiting question ' || n || ' is sent') from generate_series(4, 7) n;
select is((select count(*)::int from public.help_questions where asker_id = pg_temp.person('approved') and status = 'waiting'), 5, 'five are waiting');
select is(pg_temp.err(pg_temp.ask('approved', 8, 'A sixth question')), '{"text": "too_many_waiting"}', 'a sixth waiting question is refused');
select is(pg_temp.ask('approved', 8, 'How do I change my address?') ->> 'id', pg_temp.qid(1)::text, 'the same text again at five is done, not refused');
select is(pg_temp.ask('approved', 4, 'Question number 4') ->> 'result', 'done', 'a repeated send of a saved question at five is done');
select is(pg_temp.ask('staff', 9, 'How do I make a refund?') ->> 'result', 'done', 'staff send a question');
select is((select asker_kind from public.help_questions where id = pg_temp.qid(9)), 'admin', 'as an admin question');
select is(pg_temp.ask('pending', 10, 'When will I be approved?') ->> 'result', 'done', 'a pending distributor sends a question');

select is(jsonb_array_length(pg_temp.mine('approved')), 5, 'a distributor lists only their own questions');
select is((select count(*)::int from jsonb_array_elements(pg_temp.mine('approved')) x where (x ->> 'id')::uuid not in (select id from public.help_questions where asker_id = pg_temp.person('approved'))), 0, 'none belongs to anyone else');
select is(jsonb_array_length(pg_temp.mine('other')), 1, 'the other distributor sees only theirs');
select is(jsonb_array_length(pg_temp.mine('staff')), 1, 'staff see only their own in the box');
select is(jsonb_array_length(pg_temp.mine('staff2')), 0, 'another staff member does not see it in the box');
select is((pg_temp.mine('approved') -> 0 ->> 'created_at')::timestamptz, '2026-10-01T13:01:00Z'::timestamptz, 'newest first');
select is((select count(*)::int from jsonb_object_keys(pg_temp.mine('approved') -> 0)), 8, 'each has eight keys');
select is(pg_temp.mine('approved') -> 0 ?& array['id', 'text', 'status', 'reply', 'replied_by', 'replied_at', 'unseen', 'created_at'], true, 'id, text, status, reply, who, when, unseen and sent');

select is(pg_temp.reply(1, 'Open Profile and change it.', who => w) ->> 'error', 'ERR not_allowed', w || ' cannot reply')
from unnest(array['approved', 'pending', 'other', 'nobody', 'enrolling', 'removed', 'ended']) w;
select is(pg_temp.close(1, who => w) ->> 'error', 'ERR not_allowed', w || ' cannot close')
from unnest(array['approved', 'pending', 'other', 'nobody', 'enrolling', 'removed', 'ended']) w;
select is(pg_temp.err(pg_temp.reply(1, r)), e, 'reply ' || left(quote_literal(r), 40) || ' is refused') from (values
  ('', '{"reply": "empty"}'), ('   ', '{"reply": "empty"}'), (repeat('r', 1001), '{"reply": "length"}'), ('It costs ₦5,000.', '{"reply": "no_prices"}'), ('Pay N5,000 first.', '{"reply": "no_prices"}'),
  ('Call 0803 123 4567.', '{"reply": "no_long_numbers"}'), ('Account 0123456789.', '{"reply": "no_long_numbers"}')) v(r, e);
select is((select status from public.help_questions where id = pg_temp.qid(1)), 'waiting', 'a refused reply changes nothing');
select is(pg_temp.reply(6, repeat('r', 1000)) ->> 'result', 'done', 'a reply of 1000 characters is sent');
select is(pg_temp.reply(3, 'Open Profile and change it, 1234567.') ->> 'result', 'done', 'a reply with 7 digits is sent');
select is(pg_temp.reply(1, 'Open Profile and change it.') ->> 'result', 'done', 'staff reply to a waiting question');
select is((select status || ' ' || version || ' ' || reply from public.help_questions where id = pg_temp.qid(1)), 'answered 2 Open Profile and change it.', 'it becomes Answered');
select is(pg_temp.reply(1, 'Another reply', 1) ->> 'result', 'stale', 'a reply with an old version is stale');
select is(pg_temp.reply(1, 'Another reply', 1) ->> 'version', '2', 'and says the current version');
select is(pg_temp.close(1, 1) ->> 'result', 'stale', 'a close with an old version is stale');
select is(pg_temp.err(pg_temp.close(1)), '{"status": "answered"}', 'an answered question cannot be closed');
select is(pg_temp.reply(99, 'Hello there') ->> 'result', 'stale', 'a reply to a question that is gone is stale');
select is(pg_temp.close(99) ->> 'result', 'stale', 'and so is a close');
select is(pg_temp.close(4) ->> 'result', 'done', 'staff close a waiting question');
select is((select status || ' ' || version || ' ' || coalesce(reply, 'none') from public.help_questions where id = pg_temp.qid(4)), 'closed 2 none', 'it becomes Closed with no reply');
select is(pg_temp.err(pg_temp.close(4)), '{"status": "closed"}', 'a closed question cannot be closed again');
select is(pg_temp.reply(4, 'Here is the answer after all.') ->> 'result', 'done', 'a closed question can be replied to');
select is((select status || ' ' || version from public.help_questions where id = pg_temp.qid(4)), 'answered 3', 'which makes it Answered');
select is((select string_agg(type, ',' order by id) from public.help_question_events where question_id = pg_temp.qid(4)), 'closed,replied', 'the close and the reply are in the history');
select is(pg_temp.ask('approved', 8, 'A sixth question') ->> 'result', 'done', 'with fewer waiting, a new question is sent');

select is((select x ->> 'replied_by' from jsonb_array_elements(pg_temp.mine('approved')) x where x ->> 'id' = pg_temp.qid(1)::text), 'Charis team', 'a distributor sees the reply signed Charis team');
select is((select x ->> 'reply' from jsonb_array_elements(pg_temp.mine('approved')) x where x ->> 'id' = pg_temp.qid(1)::text), 'Open Profile and change it.', 'with the reply');
select is(pg_temp.call('staff2', format('select public.reply_help_question(%L, %L, %s)::text', pg_temp.qid(9), 'Use Record a refund on the order.', pg_temp.qv(9))) ->> 'result', 'done', 'another staff member replies to a staff question');
select is((pg_temp.mine('staff') -> 0 ->> 'replied_by'), 'Person staff2', 'staff see the name of who replied');
select is((select count(*)::int from pg_temp.jobs(9)), 0, 'a staff question''s reply sends no email');

select is((select count(*)::int from pg_temp.jobs(1)), 1, 'a reply to a distributor queues one email');
select is((select about || ' ' || audience || ' ' || recipient from pg_temp.jobs(1)), 'help distributor approved@pgtap.test', 'about help, to the distributor');
select is((select payload ->> 'subject' from pg_temp.jobs(1)), 'Charis has answered your question', 'with the subject of FR-74');
select is((select payload ->> 'text' from pg_temp.jobs(1)),
  E'Dear Ada approved,\n\nThe Charis team has replied to a question you asked in Ask Charis. Sign in to the portal and open Ask Charis, then Your questions, to read it.', 'and its text');
select is((select (payload ->> 'app') || (payload ->> 'path') from pg_temp.jobs(1)), 'portal/', 'linking to the portal');
select is((select count(*)::int from public.notification_jobs j, public.help_questions q where j.template = 'help_reply' and q.id::text = j.source_id
  and (strpos(j.payload::text, q.text) > 0 or strpos(j.payload::text, q.reply) > 0)), 0, 'no email holds the question or the reply');
select is(pg_temp.reply(1, 'Open Profile, then Business details.') ->> 'result', 'done', 'a second reply corrects the first');
select is((select count(*)::int from public.help_question_events where question_id = pg_temp.qid(1) and type = 'replied'), 2, 'the history keeps both replies');
select is((select reply from public.help_questions where id = pg_temp.qid(1)), 'Open Profile, then Business details.', 'the asker sees the latest');
select is((select string_agg(status, ',' order by seq) from pg_temp.jobs(1)), 'skipped,pending', 'two quick replies: the newer email replaces the older');
select is((select pg_temp.claim(id) from pg_temp.jobs(1) where status = 'pending'), 'sent', 'and one email is sent');
select is(pg_temp.run_as('service_role', null, format('select public.finish_notification_job(%L, ''sent'', null)', (select id from pg_temp.jobs(1) where status = 'sending'))), 'true', 'it is finished as sent');
select is(pg_temp.reply(1, 'Open Profile, then Delivery address.') ->> 'result', 'done', 'a reply after the email was sent');
select is((select pg_temp.claim(id) from pg_temp.jobs(1) where status = 'pending'), 'sent', 'sends another email');
select is((select count(*)::int from pg_temp.jobs(1)), 3, 'three emails were queued for three replies');
select is(pg_temp.reply(10, 'The team reviews applications within a few days.') ->> 'result', 'done', 'staff reply to a pending distributor');
select is((select count(*)::int from pg_temp.jobs(10)), 1, 'which queues an email');
update public.distributors set approval_status = 'declined' where id = (pg_temp.dist('pending')).id;
select is((select pg_temp.claim(id) from pg_temp.jobs(10)), 'skipped', 'once the distributor is declined, the email is skipped');
update public.distributors set approval_status = 'pending' where id = (pg_temp.dist('pending')).id;
select is(pg_temp.reply(10, 'Again: the team reviews applications within a few days.') ->> 'result', 'done', 'a reply to a pending distributor again');
select is((select pg_temp.claim(id) from pg_temp.jobs(10) where status = 'pending'), 'sent', 'is sent while they are pending');

select is((select x ->> 'unseen' from jsonb_array_elements(pg_temp.mine('approved')) x where x ->> 'id' = pg_temp.qid(1)::text), 'true', 'an answered question is unseen');
select is((select x ->> 'unseen' from jsonb_array_elements(pg_temp.mine('approved')) x where x ->> 'id' = pg_temp.qid(5)::text), 'false', 'a waiting one is not');
create temp table shown as select jsonb_agg(jsonb_build_object('id', x ->> 'id', 'replied_at', x -> 'replied_at')) filter (where x ->> 'status' = 'answered') v from jsonb_array_elements(pg_temp.mine('approved')) x;
select pg_temp.at('2026-10-01T13:05:00Z');
select is(pg_temp.reply(1, 'Open Profile; this reply came after the list was read.') ->> 'result', 'done', 'a reply arrives after the list was read');
select is(pg_temp.call('approved', format('select public.seen_help_replies(%L)::text', (select v from shown))) ->> 'count', '2', 'marking seen what was shown marks the two unchanged replies');
select is((select x ->> 'unseen' from jsonb_array_elements(pg_temp.mine('approved')) x where x ->> 'id' = pg_temp.qid(1)::text), 'true', 'the newer reply stays unseen');
select is((select x ->> 'unseen' from jsonb_array_elements(pg_temp.mine('approved')) x where x ->> 'id' = pg_temp.qid(6)::text), 'false', 'the replies shown are seen');
select is(pg_temp.call('other', format('select public.seen_help_replies(%L)::text', (select jsonb_agg(jsonb_build_object('id', x ->> 'id', 'replied_at', x -> 'replied_at')) from jsonb_array_elements(pg_temp.mine('approved')) x where x ->> 'status' = 'answered'))) ->> 'count',
  '0', 'nobody can mark another person''s reply seen');
select is(pg_temp.call('approved', format('select public.seen_help_replies(%L)::text', (select jsonb_agg(jsonb_build_object('id', x ->> 'id', 'replied_at', x -> 'replied_at')) from jsonb_array_elements(pg_temp.mine('approved')) x where x ->> 'unseen' = 'true'))) ->> 'count',
  '1', 'opening Your questions again marks the newer reply seen');
select is((select count(*)::int from jsonb_array_elements(pg_temp.mine('approved')) x where x ->> 'unseen' = 'true'), 0, 'nothing is unseen');
select is(pg_temp.reply(6, 'A changed reply.') ->> 'result', 'done', 'a changed reply');
select is((select x ->> 'unseen' from jsonb_array_elements(pg_temp.mine('approved')) x where x ->> 'id' = pg_temp.qid(6)::text), 'true', 'is unseen again');
select is(pg_temp.err(pg_temp.call('approved', format('select public.seen_help_replies(%L)::text', s))), '{"shown": "invalid"}', 'seen with ' || s || ' is refused')
from unnest(array['{}', '"x"', '[{"id": "x", "replied_at": "2026-10-01"}]', '[{"id": "20000000-0000-4000-8000-000000000001", "replied_at": "soon"}]', '[{"id": "20000000-0000-4000-8000-000000000001"}]']) s;
select is(pg_temp.call('approved', 'select public.seen_help_replies(''[]'')::text') ->> 'count', '0', 'an empty list marks nothing');

select is(pg_temp.save('10000000-0000-4000-8000-000000000001', pg_temp.f('How do I add a town?', 'Open Outlets, then Towns.'), from_q => pg_temp.qid(98)) ->> 'error',
  'ERR invalid_fields {"from_question_id": "not_found"}', 'an answer from a question that is gone is refused');
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('How do I change my address?', a, 'distributors'), from_q => pg_temp.qid(1))), e, 'names_asker: ' || why)
from (values
  ('Ask approved Foods to open Profile.', '{"answer": "names_asker"}', 'the exact business name'),
  ('Ask APPROVED   foods to open Profile.', '{"answer": "names_asker"}', 'the name in another case with extra spaces'),
  ('Use reference ' || (pg_temp.dist('approved')).dealer_ref || ' on Profile.', '{"answer": "names_asker"}', 'the reference only'),
  ('use reference ' || lower((pg_temp.dist('approved')).dealer_ref) || ' on Profile.', '{"answer": "names_asker"}', 'the reference in lower case')) v(a, e, why);
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('How does approved foods change address?', 'Open Profile.', 'distributors'), from_q => pg_temp.qid(1))), '{"question": "names_asker"}', 'names_asker: the main question');
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('How do I change my address?', 'Open Profile.', 'distributors', ways => array['address for approved foods']), from_q => pg_temp.qid(1))), '{"other_ways": "names_asker"}', 'names_asker: an other way');
select is(pg_temp.save('10000000-0000-4000-8000-000000000002', pg_temp.f('How do I change my address?', 'Open Profile and change the Delivery address.', 'distributors', ways => array['change address']), from_q => pg_temp.qid(1)) ->> 'result',
  'done', 'names_asker: a clean answer is saved');
select is((select active from public.help_answers where id = '10000000-0000-4000-8000-000000000002'), false, 'switched off, though sent as on');
select is((select changes -> 'from_question_id' ->> 'new' from public.help_answer_events where answer_id = '10000000-0000-4000-8000-000000000002'), pg_temp.qid(1)::text, 'the created event records where it came from');
select is((select status || ' ' || version from public.help_questions where id = pg_temp.qid(1)), 'answered 5', 'the question is unchanged');
select is(pg_temp.save('10000000-0000-4000-8000-000000000002', pg_temp.f('How do I change my address?', 'Open Profile and change the Delivery address.', 'distributors', ways => array['change address']), from_q => pg_temp.qid(1)) ->> 'version',
  '1', 'a repeated save from the question is the same answer');
select is(pg_temp.save('10000000-0000-4000-8000-000000000003', pg_temp.f('How do I make a refund?', 'Person staff, use Record a refund on the order.'), from_q => pg_temp.qid(9)) ->> 'result', 'done', 'an answer from a staff question has no names check');
update public.distributors set business_name = 'Ada' where id = (pg_temp.dist('other')).id;
select is(pg_temp.save('10000000-0000-4000-8000-000000000004', pg_temp.f('How do I change my address today?', 'Ada, open Profile.', 'distributors'), from_q => pg_temp.qid(3)) ->> 'result', 'done', 'a business name under 4 characters is not checked');
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('How do I change my address now?', 'Open Profile, ' || (pg_temp.dist('other')).dealer_ref || '.', 'distributors'), from_q => pg_temp.qid(3))), '{"answer": "names_asker"}', 'but its reference is');

select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f(q))), e, 'main question ' || left(quote_literal(q), 30) || ' is refused') from (values
  ('', '{"question": "required"}'), ('ab', '{"question": "length"}'), ('How ' || repeat('a', 117), '{"question": "length"}'), ('Does it cost ₦500?', '{"question": "no_prices"}'),
  ('Is 0803 123 4567 yours?', '{"question": "no_long_numbers"}'), ('How do I?', '{"question": "empty_phrase"}'),
  ('how do i confirm a payment', '{"question": "duplicate"}'), ('  HOW DO I CONFIRM A PAYMENT?? ', '{"question": "duplicate"}')) v(q, e);
select is(pg_temp.save(gen_random_uuid(), pg_temp.f('Where ' || repeat('b', 114))) ->> 'result', 'done', 'a main question of 120 characters is saved');
select is(pg_temp.save(gen_random_uuid(), pg_temp.f('How do I confirm a payment?', 'Open Orders.', 'distributors', link => 'orders')) ->> 'result', 'done', 'the same main question is allowed in the other audience');
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('How do I go home?', 'Press Home.', ways => w))), e, 'other ways ' || left(array_to_string(w, ';'), 30) || ' are refused') from (values
  (array['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'], '{"other_ways": "too_many"}'), (array['x'], '{"other_ways": "length"}'),
  (array['go ' || repeat('h', 78)], '{"other_ways": "length"}'), (array['naira prices'], '{"other_ways": "no_prices"}'), (array['call 0803 123 4567'], '{"other_ways": "no_long_numbers"}'),
  (array['how do i'], '{"other_ways": "empty_phrase"}')) v(w, e);
select is(pg_temp.save(gen_random_uuid(), pg_temp.f('How do I go home?', 'Press Home.', ways => array['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ab', 'go ' || repeat('h', 77)])) ->> 'error',
  'ERR invalid_fields {"other_ways": "too_many"}', 'eleven other ways are refused');
select is(pg_temp.save(gen_random_uuid(), pg_temp.f('How do I go home?', 'Press Home.', ways => array['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'ab', 'go ' || repeat('h', 77), '', '  '])) ->> 'result',
  'done', 'ten other ways, of 2 and 80 characters, are saved, and blank ones dropped');
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('How do I go out?', a))), e, 'answer ' || left(quote_literal(a), 30) || ' is refused') from (values
  ('', '{"answer": "empty"}'), ('   ', '{"answer": "empty"}'), (repeat('a', 1001), '{"answer": "length"}'), ('A carton is ₦5,000.', '{"answer": "no_prices"}'), ('Pay #5,000 first.', '{"answer": "no_prices"}'),
  ('It is 5,000 per carton.', '{"answer": "no_prices"}'), ('Call 0803 123 4567.', '{"answer": "no_long_numbers"}')) v(a, e);
select is(pg_temp.save(gen_random_uuid(), pg_temp.f('How do I go out?', repeat('a', 1000))) ->> 'result', 'done', 'an answer of 1000 characters is saved');
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('How do I go in?', 'Press In.', aud, link => l))), e, aud || ' link ' || l || ' is refused') from (values
  ('distributors', 'notifications', '{"link": "wrong_audience"}'), ('staff', 'profile', '{"link": "wrong_audience"}'), ('distributors', 'outlets', '{"link": "wrong_audience"}'),
  ('distributors', 'help_answers', '{"link": "wrong_audience"}'), ('staff', 'nowhere', '{"link": "invalid"}')) v(aud, l, e);
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('How do I go in?', 'Press In.', 'everyone'))), '{"audience": "invalid"}', 'an unknown audience is refused');
select is(pg_temp.save(gen_random_uuid(), pg_temp.f('How do I go in?', 'Press In.', 'distributors', link => 'payouts')) ->> 'result', 'done', 'a link of its own audience is saved');
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('How do I go up?', 'Press Up.', ord => o))), e, 'suggested order ' || o || ' is refused') from (values
  (0, '{"suggested_order": "invalid"}'), (7, '{"suggested_order": "invalid"}'), (3, '{"suggested_order": "order_taken"}')) v(o, e);
select is(pg_temp.save('10000000-0000-4000-8000-000000000005', pg_temp.f('How do I go up?', 'Press Up.', ord => 3, active => false)) ->> 'result', 'done', 'a switched-off answer can hold a taken place');
select is(pg_temp.save('10000000-0000-4000-8000-000000000005', pg_temp.f('How do I go up?', 'Press Up.', ord => 3), 1) ->> 'error', 'ERR invalid_fields {"suggested_order": "order_taken"}',
  'switching it on while the place is taken is refused');
select is(pg_temp.save(pg_temp.seed(10), (select private.help_answer_view(a) || '{"active": false}' from public.help_answers a where a.id = pg_temp.seed(10)), 1) ->> 'result', 'done', 'staff switch off a suggested answer');
select is(pg_temp.save('10000000-0000-4000-8000-000000000006', pg_temp.f('How do I go down?', 'Press Down.', ord => 2)) ->> 'result', 'done', 'its place can be given to another (the sixth suggested)');
select is(pg_temp.save('10000000-0000-4000-8000-000000000005', pg_temp.f('How do I go up?', 'Press Up.', ord => 2), 1) ->> 'error', 'ERR invalid_fields {"suggested_order": "order_taken"}', 'a seventh is refused');
select is(pg_temp.err(pg_temp.save(pg_temp.seed(10), (select private.help_answer_view(a) || '{"active": true}' from public.help_answers a where a.id = pg_temp.seed(10)), 2)), '{"suggested_order": "order_taken"}',
  'switching the old one back on is refused');
select is(pg_temp.save('10000000-0000-4000-8000-000000000006', pg_temp.f('How do I go down?', 'Press Down.', ord => 2, audience => 'staff'), 1) ->> 'version', '1', 'a save with nothing changed keeps the version');
select is(pg_temp.save('10000000-0000-4000-8000-000000000006', pg_temp.f('How do I go down?', 'Press Down twice.', ord => 2), 1) ->> 'version', '2', 'an edit adds one to the version');
select is(pg_temp.save('10000000-0000-4000-8000-000000000006', pg_temp.f('How do I go down?', 'Press Down again.', ord => 2), 1) ->> 'result', 'stale', 'an old version is stale');
select is(pg_temp.save('10000000-0000-4000-8000-000000000006', pg_temp.f('How do I go down?', 'Press Down again.', ord => 2), 1) ->> 'by', 'Person staff', 'and says who changed it');
select is(pg_temp.save('10000000-0000-4000-8000-000000000006', pg_temp.f('How do I go down?', 'Press Down twice.', ord => 2, active => false), 2) ->> 'result', 'done', 'staff switch it off');
select is(pg_temp.save('10000000-0000-4000-8000-000000000006', pg_temp.f('How do I go down?', 'Press Down twice.', ord => 2), 3) ->> 'result', 'done', 'and on again');
select is((select string_agg(type, ',' order by id) from public.help_answer_events where answer_id = '10000000-0000-4000-8000-000000000006'), 'created,edited,switched_off,switched_on', 'each event type is written once');
select is(pg_temp.save('10000000-0000-4000-8000-000000000099', pg_temp.f('Never made here'), 1) ->> 'result', 'stale', 'an update of an unknown id is stale');
select is(pg_temp.save('10000000-0000-4000-8000-000000000006', pg_temp.f('How do I go down?', 'Changed by staff2.', ord => 2), 4, who => 'staff2') ->> 'result', 'done', 'another staff member edits it');
select is(pg_temp.as_staff('select last_changed_by from public.admin_help_answers where id = ''10000000-0000-4000-8000-000000000006'''), 'Person staff2', 'the list shows who changed it last');
select is((select count(*)::int from jsonb_array_elements(pg_temp.box('staff')) x where x ->> 'id' = '10000000-0000-4000-8000-000000000006'), 1, 'a new staff answer shows in the staff box');
select is((select count(*)::int from jsonb_array_elements(pg_temp.box('approved')) x where x ->> 'id' = '10000000-0000-4000-8000-000000000006'), 0, 'and not in the portal');
select is((select count(*)::int from jsonb_array_elements(pg_temp.box('staff')) x where x ->> 'id' = pg_temp.seed(10)::text), 0, 'a switched-off answer is not in the box');
select is((select count(*)::int from jsonb_array_elements(pg_temp.box('approved')) x where x ->> 'id' = '10000000-0000-4000-8000-000000000002'), 0, 'an answer saved off from a question is not in the box');
select is(pg_temp.try('update public.help_answer_events set changes = ''{}'' where true'), 'P0001 fixed_record', 'the answer history cannot be changed');
select is(pg_temp.try('delete from public.help_answer_events where true'), 'P0001 fixed_record', 'or deleted');
select is(pg_temp.try('update public.help_question_events set reply = ''x'' where true'), 'P0001 fixed_record', 'the question history cannot be changed');

select is((pg_temp.call('staff', 'select public.admin_help_questions()::text') ->> 'waiting')::int, (select count(*)::int from public.help_questions where status = 'waiting'), 'the list says how many are waiting');
select is((pg_temp.call('staff', 'select public.admin_help_questions()::text') ->> 'oldest_waiting_at')::timestamptz, (select min(created_at) from public.help_questions where status = 'waiting'), 'and since when');
select is((select jsonb_agg(x ->> 'status') from jsonb_array_elements(pg_temp.call('staff', 'select public.admin_help_questions()::text') -> 'rows') x)
  = (select jsonb_agg(s order by s <> 'waiting') from (select x ->> 'status' s from jsonb_array_elements(pg_temp.call('staff', 'select public.admin_help_questions()::text') -> 'rows') x) y), true, 'waiting questions come first');
select is((select x ->> 'asker_name' || ' ' || (x ->> 'dealer_ref') || ' ' || (x ->> 'distributor_id') from jsonb_array_elements(pg_temp.call('staff', 'select public.admin_help_questions()::text') -> 'rows') x where x ->> 'id' = pg_temp.qid(1)::text),
  'approved Foods ' || (pg_temp.dist('approved')).dealer_ref || ' ' || (pg_temp.dist('approved')).id, 'a distributor''s question shows the business, reference and id');
select is((select x ->> 'asker_name' || ' ' || (x ->> 'asker_kind') || ' ' || (x ->> 'replied_by') from jsonb_array_elements(pg_temp.call('staff', 'select public.admin_help_questions()::text') -> 'rows') x where x ->> 'id' = pg_temp.qid(9)::text),
  'Person staff admin Person staff2', 'a staff question shows the staff member and who replied');
select is((select jsonb_array_length(x -> 'history') from jsonb_array_elements(pg_temp.call('staff', 'select public.admin_help_questions()::text') -> 'rows') x where x ->> 'id' = pg_temp.qid(1)::text), 4, 'with every reply in the history');

create temp table waiting_before as select count(*)::int n from public.help_questions where status = 'waiting';
select pg_temp.at('2026-11-01T13:00:00Z');
select is(pg_temp.ask('approved', 11, 'Kept a long time') ->> 'result', 'done', 'a question sent on 1 November');
select is(pg_temp.reply(11, 'Here you are.') ->> 'result', 'done', 'and answered the same day');
select is(pg_temp.ask('other', 12, 'Closed a long time') ->> 'result', 'done', 'another question');
select pg_temp.at('2026-11-02T13:00:00Z');
select is(pg_temp.close(12) ->> 'result', 'done', 'closed the next day');
select pg_temp.at('2027-04-29T13:00:00Z');
select is((select count(*)::int from jsonb_array_elements(pg_temp.mine('approved')) x where x ->> 'id' = pg_temp.qid(11)::text), 1, 'after 179 days the asker still sees it');
select is(pg_temp.call('staff', 'select public.admin_help_questions()::text') ->> 'error', null, 'staff open the list at 179 days');
select is((select count(*)::int from public.help_questions where id = pg_temp.qid(11)), 1, 'and it is not deleted');
select pg_temp.at('2027-04-30T13:00:00Z');
select is((select count(*)::int from jsonb_array_elements(pg_temp.mine('approved')) x where x ->> 'id' = pg_temp.qid(11)::text), 0, 'at 180 days the asker no longer sees it');
select is((select count(*)::int from public.help_questions where id = pg_temp.qid(11)), 1, 'even before it is deleted');
select is((select count(*)::int from jsonb_array_elements(pg_temp.mine('other')) x where x ->> 'id' = pg_temp.qid(12)::text), 1, 'a question closed a day later is still shown');
select is(pg_temp.call('staff', 'select public.admin_help_questions()::text') ->> 'error', null, 'staff open the list at 180 days');
select is((select count(*)::int from public.help_questions where id = pg_temp.qid(11)), 0, 'which deletes the answered question');
select is((select count(*)::int from public.help_question_events where question_id = pg_temp.qid(11)), 0, 'with its history');
select is((select count(*)::int from public.help_questions where id = pg_temp.qid(12)), 1, 'and keeps the one closed at 179 days');
select pg_temp.at('2027-05-01T13:00:00Z');
select is((select count(*)::int from jsonb_array_elements(pg_temp.mine('other')) x where x ->> 'id' = pg_temp.qid(12)::text), 0, 'at 180 days a closed question is hidden too');
select is(pg_temp.ask('staff2', 13, 'Anything new today?') ->> 'result', 'done', 'someone sends a question');
select is((select count(*)::int from public.help_questions where id = pg_temp.qid(12)), 0, 'which deletes the closed question past 180 days');
select is((select count(*)::int from public.help_question_events where question_id = pg_temp.qid(12)), 0, 'with its history');
select is((select count(*)::int from public.help_questions where status = 'waiting'), (select n + 1 from waiting_before), 'waiting questions are kept however old');

select * from finish();
rollback;
