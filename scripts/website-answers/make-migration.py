# Writes supabase/migrations/20261231000400_more_website_answers.sql from answers.json (owner, 31 December 2026).
import json, pathlib
here = pathlib.Path(__file__).parent
data = json.loads((here / 'answers.json').read_text())
q = lambda t: "E'" + t.replace('\\', '\\\\').replace("'", "\\'").replace('\n', '\\n') + "'"
arr = lambda xs: 'array[' + ', '.join(q(x) for x in xs) + ']::text[]'
rows = [f"  ('00000000-0000-4000-8000-0000000001{n:02d}', {q(a['question'])}, {arr(a['other_ways'])}, {q(a['answer'])}, {arr(a['buttons'])}, '{a['topic']}')" for n, a in enumerate(data, start=1)]
sql = f"""-- More answers for Ask Charis on the public website (owner, 31 December 2026: "every possible question distributors or
-- people can ask"). Written from scripts/website-answers/answers.json by make-migration.py. Every fact here is already on
-- the website. Answers about distributors use the topic Other, so the For distributors page keeps its six Questions; staff
-- can move any of them there. An answer whose question staff already use is left out, so nothing staff wrote is changed.

insert into public.website_answers (id, question, other_ways, answer, buttons, topic, show_products, suggested_order, active, created_at, updated_at)
select v.id::uuid, v.question, v.other_ways, v.answer, v.buttons, v.topic, false, null, true, private.clock_now(), private.clock_now()
from (values
{(','+chr(10)).join(rows)}
) v(id, question, other_ways, answer, buttons, topic)
where not exists (select 1 from public.website_answers w where w.id = v.id::uuid or private.answer_key(w.question) = private.answer_key(v.question));

insert into public.website_answer_events (answer_id, type, actor_id, at, changes)
select a.id, 'created', null, a.created_at, private.outlet_diff('{{}}', private.answer_view(a)) from public.website_answers a
where a.id between '00000000-0000-4000-8000-000000000101' and '00000000-0000-4000-8000-000000000199'
  and not exists (select 1 from public.website_answer_events e where e.answer_id = a.id)
order by a.id;
"""
(here.parent.parent / 'supabase/migrations/20261231000400_more_website_answers.sql').write_text(sql)
print(len(rows))
