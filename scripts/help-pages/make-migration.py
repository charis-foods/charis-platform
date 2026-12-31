# Writes supabase/migrations/20261231000300_help_page_answers.sql from answers.json (one answer per page, owner 31 December 2026).
import json, pathlib
here = pathlib.Path(__file__).parent
data = json.loads((here / 'answers.json').read_text())
q = lambda t: "E'" + t.replace('\\', '\\\\').replace("'", "\\'").replace('\n', '\\n') + "'"
rows = []
for audience, start in (('staff', 801), ('distributors', 901)):
    for n, a in enumerate(data[audience]):
        ways = 'array[' + ', '.join(q(w) for w in a['other_ways']) + ']::text[]'
        rows.append(f"  ('00000000-0000-4000-8000-000000000{start + n}', '{audience}', {q(a['question'])}, {ways}, {q(a['answer'])}, '{a['link']}')")
sql = f"""-- Help answers for every page of the staff admin and the portal (owner, 31 December 2026: "include all the questions
-- and answers for each page explaining every bit"). Written from scripts/help-pages/answers.json by make-migration.py.
-- An answer whose question staff already use is left out, so nothing staff wrote or edited is changed.

create or replace function private.help_links() returns jsonb
language sql immutable set search_path = ''
as $$
  select '{{"staff": ["outlets", "supermarkets", "supermarket_orders", "owed", "payouts", "orders", "applications", "distributors", "website_answers", "blog", "records", "settings", "help_answers", "queues", "products", "notifications"], "distributors": ["products", "orders", "supermarkets", "payouts", "profile"]}}'::jsonb
$$;
revoke all on function private.help_links() from public, anon, authenticated, service_role;

insert into public.help_answers (id, audience, question, other_ways, answer, link, suggested_order, active, created_at, updated_at)
select v.id::uuid, v.audience, v.question, v.other_ways, v.answer, v.link, null, true, private.clock_now(), private.clock_now()
from (values
{','.join(chr(10) + r for r in rows).lstrip(chr(10))}
) v(id, audience, question, other_ways, answer, link)
where not exists (select 1 from public.help_answers h where h.id = v.id::uuid or (h.audience = v.audience and private.answer_key(h.question) = private.answer_key(v.question)));

insert into public.help_answer_events (answer_id, type, actor_id, at, changes)
select a.id, 'created', null, a.created_at, private.outlet_diff('{{}}', private.help_answer_view(a)) from public.help_answers a
where a.id between '00000000-0000-4000-8000-000000000801' and '00000000-0000-4000-8000-000000000999'
  and not exists (select 1 from public.help_answer_events e where e.answer_id = a.id)
order by a.id;
"""
(here.parent.parent / 'supabase/migrations/20261231000300_help_page_answers.sql').write_text(sql)
print(len(rows))
