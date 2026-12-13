do $$
declare
  def text;
begin
  select pg_get_constraintdef(c.oid) into def from pg_constraint c where c.conrelid = 'public.notification_jobs'::regclass and c.conname = 'notification_jobs_template_check';
  execute 'alter table public.notification_jobs drop constraint notification_jobs_template_check';
  execute 'alter table public.notification_jobs add constraint notification_jobs_template_check check ((' || substr(def, 7) || ') or template in (''help_reply''))';
  select pg_get_constraintdef(c.oid) into def from pg_constraint c where c.conrelid = 'public.notification_jobs'::regclass and c.conname = 'notification_jobs_about_check';
  execute 'alter table public.notification_jobs drop constraint notification_jobs_about_check';
  execute 'alter table public.notification_jobs add constraint notification_jobs_about_check check ((' || substr(def, 7) || ') or about in (''help''))';
end
$$;

create function private.help_links() returns jsonb
language sql immutable set search_path = ''
as $$
  select '{"staff": ["outlets", "supermarkets", "supermarket_orders", "owed", "payouts", "orders", "applications", "distributors", "website_answers", "blog", "records", "settings", "help_answers"], "distributors": ["products", "orders", "supermarkets", "payouts", "profile"]}'::jsonb
$$;

create function private.help_text_ok(t text, kind text) returns boolean
language sql immutable set search_path = ''
as $$
  select case kind
    when 'answer' then private.no_prices(t) and private.no_long_numbers(t)
    when 'reply' then private.no_prices(t) and private.no_long_numbers(t)
    when 'question' then private.no_long_numbers(t) and coalesce(t, '') !~ '[^\s@]+@[^\s@]+\.[^\s@]+'
    else false
  end
$$;

create function private.help_text_ok(t text[], kind text) returns boolean
language sql immutable set search_path = ''
as $$
  select coalesce(bool_and(private.help_text_ok(x, kind)), true) from unnest(t) x
$$;

create table public.help_answers (
  id uuid primary key,
  audience text not null check (audience in ('staff', 'distributors')),
  question text not null check (char_length(question) between 3 and 120),
  other_ways text[] not null default '{}' check (cardinality(other_ways) <= 10),
  answer text not null check (char_length(answer) between 1 and 1000 and answer ~ '\S'),
  link text check (link is null or private.help_links() -> audience ? link),
  suggested_order smallint check (suggested_order between 1 and 6),
  active boolean not null default true,
  version int not null default 1,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  created_by uuid,
  updated_by uuid,
  constraint help_answers_text check (private.help_text_ok(question, 'answer') and private.help_text_ok(answer, 'answer') and private.help_text_ok(other_ways, 'answer'))
);
create unique index help_answers_question_key on public.help_answers (audience, private.answer_key(question));
create unique index help_answers_suggested on public.help_answers (audience, suggested_order) where active and suggested_order is not null;

create table public.help_answer_events (
  id bigint generated always as identity primary key,
  answer_id uuid not null,
  type text not null check (type in ('created', 'edited', 'switched_on', 'switched_off')),
  actor_id uuid,
  at timestamptz not null,
  changes jsonb not null default '{}'
);
create index on public.help_answer_events (answer_id);
create trigger keep_fixed before update or delete on public.help_answer_events for each row execute function private.keep_fixed('');

create table public.help_questions (
  id uuid primary key,
  asker_kind text not null check (asker_kind in ('admin', 'distributor')),
  asker_id uuid not null,
  text text not null check (char_length(text) between 3 and 300 and private.help_text_ok(text, 'question')),
  text_key text not null,
  status text not null check (status in ('waiting', 'answered', 'closed')),
  reply text check (char_length(reply) between 1 and 1000 and reply ~ '\S' and private.help_text_ok(reply, 'reply')),
  replied_by uuid,
  replied_at timestamptz,
  reply_seen_at timestamptz,
  version int not null default 1,
  created_at timestamptz not null,
  constraint help_questions_reply check ((status = 'answered') = (reply is not null)),
  constraint help_questions_replied check ((status = 'waiting') = (replied_at is null))
);
create unique index help_questions_waiting_text on public.help_questions (asker_id, text_key) where status = 'waiting';
create index on public.help_questions (asker_id);
create index on public.help_questions (replied_at);

create table public.help_question_events (
  id bigint generated always as identity primary key,
  question_id uuid not null references public.help_questions (id) on delete cascade,
  type text not null check (type in ('replied', 'closed')),
  actor_id uuid,
  at timestamptz not null,
  reply text
);
create index on public.help_question_events (question_id);
create trigger keep_fixed before update on public.help_question_events for each row execute function private.keep_fixed('');

alter table public.help_answers enable row level security;
alter table public.help_answer_events enable row level security;
alter table public.help_questions enable row level security;
alter table public.help_question_events enable row level security;
create policy admin_read on public.help_answers for select to authenticated using ((select public.is_admin()));
create policy admin_read on public.help_answer_events for select to authenticated using ((select public.is_admin()));
grant select on public.help_answers, public.help_answer_events to authenticated;

create function private.help_audience() returns text
language plpgsql stable security definer set search_path = ''
as $$
begin
  if public.is_admin() then return 'staff'; end if;
  if public.current_distributor_id() is not null then return 'distributors'; end if;
  raise exception 'not_allowed' using errcode = '42501';
end
$$;

create function private.help_answer_view(a public.help_answers) returns jsonb
language sql immutable set search_path = ''
as $$
  select jsonb_build_object('audience', a.audience, 'question', a.question, 'other_ways', to_jsonb(a.other_ways), 'answer', a.answer, 'link', a.link,
    'suggested_order', to_jsonb(a.suggested_order), 'active', a.active)
$$;

create function private.help_answer_stale(a public.help_answers) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('result', 'stale', 'id', a.id, 'version', a.version) || coalesce((
    select jsonb_build_object('by', coalesce(x.display_name, 'Charis'), 'at', e.at)
    from public.help_answer_events e left join public.admins x on x.user_id = e.actor_id
    where e.answer_id = a.id order by e.id desc limit 1), '{}')
$$;

create function private.help_plain(t text) returns text
language sql immutable set search_path = ''
as $$
  select lower(btrim(regexp_replace(coalesce(t, ''), '\s+', ' ', 'g')))
$$;

create function private.help_names(t text, names text[]) returns boolean
language sql immutable set search_path = ''
as $$
  select exists (select 1 from unnest(names) n where n <> '' and strpos(private.help_plain(t), n) > 0)
$$;

create function public.help_answers() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  aud text := private.help_audience();
  approved boolean := aud = 'staff' or public.approved_distributor_id() is not null;
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', a.id, 'question', a.question, 'other_ways', to_jsonb(a.other_ways), 'answer', a.answer,
      'link', case when not approved and a.link in ('orders', 'supermarkets', 'payouts') then null else a.link end, 'suggested_order', a.suggested_order)
      order by a.suggested_order nulls last, a.question)
    from public.help_answers a where a.active and a.audience = aud), '[]');
end
$$;

create function public.ask_help(id uuid, text text) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  t pg_catalog.text := btrim(replace(coalesce(ask_help.text, ''), E'\r\n', E'\n'));
  k pg_catalog.text;
  aud pg_catalog.text;
  now_at timestamptz;
  q public.help_questions;
begin
  if ask_help.id is null then perform private.refuse('id', 'required'); end if;
  if t = '' then perform private.refuse('text', 'required'); end if;
  if char_length(t) not between 3 and 300 then perform private.refuse('text', 'length'); end if;
  if not private.no_long_numbers(t) then perform private.refuse('text', 'no_long_numbers'); end if;
  if not private.help_text_ok(t, 'question') then perform private.refuse('text', 'no_email'); end if;
  k := private.answer_key(t);

  perform pg_advisory_xact_lock(hashtextextended('help_ask:' || coalesce(auth.uid()::pg_catalog.text, ''), 0));
  aud := private.help_audience();

  now_at := private.clock_now();
  delete from public.help_questions x where x.status <> 'waiting' and x.replied_at <= now_at - interval '180 days';

  select * into q from public.help_questions x where x.id = ask_help.id;
  if q.id is not null then
    if q.asker_id = auth.uid() and q.text = t then
      return jsonb_build_object('result', 'done', 'id', q.id, 'status', q.status, 'created_at', q.created_at);
    end if;
    perform private.refuse('id', 'taken');
  end if;

  select * into q from public.help_questions x where x.asker_id = auth.uid() and x.status = 'waiting' and x.text_key = k;
  if q.id is not null then
    return jsonb_build_object('result', 'done', 'id', q.id, 'status', q.status, 'created_at', q.created_at);
  end if;

  if (select count(*) from public.help_questions x where x.asker_id = auth.uid() and x.status = 'waiting') >= 5 then
    perform private.refuse('text', 'too_many_waiting');
  end if;

  insert into public.help_questions (id, asker_kind, asker_id, text, text_key, status, created_at)
  values (ask_help.id, case aud when 'staff' then 'admin' else 'distributor' end, auth.uid(), t, k, 'waiting', now_at)
  returning * into q;
  return jsonb_build_object('result', 'done', 'id', q.id, 'status', q.status, 'created_at', q.created_at);
end
$$;

create function public.my_help_questions() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  aud text := private.help_audience();
  now_at timestamptz := private.clock_now();
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', q.id, 'text', q.text, 'status', q.status, 'reply', q.reply,
      'replied_by', case when q.replied_by is null then null when aud = 'staff' then coalesce(x.display_name, 'Charis team') else 'Charis team' end,
      'replied_at', q.replied_at, 'unseen', q.status = 'answered' and q.reply_seen_at is null, 'created_at', q.created_at)
      order by q.created_at desc, q.id)
    from public.help_questions q left join public.admins x on x.user_id = q.replied_by
    where q.asker_id = auth.uid() and (q.status = 'waiting' or q.replied_at > now_at - interval '180 days')), '[]');
end
$$;

create function public.seen_help_replies(shown jsonb) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  item jsonb;
  qid uuid;
  at_shown timestamptz;
  now_at timestamptz;
  n int := 0;
  m int;
begin
  perform private.help_audience();
  if jsonb_typeof(shown) is distinct from 'array' then perform private.refuse('shown', 'invalid'); end if;
  now_at := private.clock_now();
  for item in select x from jsonb_array_elements(shown) x loop
    begin
      qid := (item ->> 'id')::uuid;
      at_shown := (item ->> 'replied_at')::timestamptz;
    exception when others then
      perform private.refuse('shown', 'invalid');
    end;
    if qid is null or at_shown is null then perform private.refuse('shown', 'invalid'); end if;
    update public.help_questions q set reply_seen_at = now_at
    where q.id = qid and q.asker_id = auth.uid() and q.status = 'answered' and q.replied_at = at_shown and q.reply_seen_at is null;
    get diagnostics m = row_count;
    n := n + m;
  end loop;
  return jsonb_build_object('result', 'done', 'count', n);
end
$$;

create function public.save_help_answer(id uuid, fields jsonb, expected_version int, from_question_id uuid default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  f jsonb := coalesce(fields, '{}');
  q text := btrim(replace(coalesce(f ->> 'question', ''), E'\r\n', E'\n'));
  ans text := btrim(replace(coalesce(f ->> 'answer', ''), E'\r\n', E'\n'));
  aud text := coalesce(f ->> 'audience', '');
  link_in text := nullif(nullif(coalesce(f ->> 'link', ''), ''), 'none');
  ways text[] := '{}';
  w jsonb;
  clean text;
  order_in smallint;
  active_in boolean;
  errors jsonb := '{}';
  peek public.help_answers;
  c public.help_answers;
  adm public.admins;
  src public.help_questions;
  names text[] := '{}';
  new_view jsonb;
  diff jsonb;
  now_at timestamptz;
  kind text;
begin
  if save_help_answer.id is null then perform private.refuse('id', 'required'); end if;
  if f -> 'other_ways' is not null and jsonb_typeof(f -> 'other_ways') <> 'null' then
    if jsonb_typeof(f -> 'other_ways') <> 'array' then perform private.refuse('other_ways', 'invalid'); end if;
    for w in select x from jsonb_array_elements(f -> 'other_ways') x loop
      if jsonb_typeof(w) <> 'string' then perform private.refuse('other_ways', 'invalid'); end if;
      clean := btrim(replace(w #>> '{}', E'\r\n', E'\n'));
      if clean <> '' then ways := ways || clean; end if;
    end loop;
  end if;
  if jsonb_typeof(coalesce(f -> 'active', 'true')) <> 'boolean' then perform private.refuse('active', 'invalid'); end if;
  active_in := coalesce((f ->> 'active')::boolean, true);
  if f -> 'suggested_order' is null or jsonb_typeof(f -> 'suggested_order') = 'null' then
    order_in := null;
  elsif jsonb_typeof(f -> 'suggested_order') = 'number' then
    if (f ->> 'suggested_order') ~ '^-?[0-9]{1,4}$' then
      order_in := (f ->> 'suggested_order')::smallint;
    else
      order_in := 0;
    end if;
  else
    perform private.refuse('suggested_order', 'invalid');
  end if;
  if f -> 'link' is not null and jsonb_typeof(f -> 'link') not in ('string', 'null') then perform private.refuse('link', 'invalid'); end if;

  perform pg_advisory_xact_lock(hashtextextended('help_answer:' || save_help_answer.id::text, 0));
  perform pg_advisory_xact_lock(hashtextextended('help_answer_key:' || aud || ':' || private.answer_key(q), 0));
  select * into peek from public.help_answers x where x.id = save_help_answer.id;
  if (order_in is not null and aud = 'distributors') or (peek.suggested_order is not null and peek.audience = 'distributors') then
    perform pg_advisory_xact_lock(hashtextextended('help_suggested:distributors', 0));
  end if;
  if (order_in is not null and aud = 'staff') or (peek.suggested_order is not null and peek.audience = 'staff') then
    perform pg_advisory_xact_lock(hashtextextended('help_suggested:staff', 0));
  end if;
  adm := private.require_admin();

  select * into c from public.help_answers x where x.id = save_help_answer.id for update;
  if c.id is null and from_question_id is not null then active_in := false; end if;
  new_view := jsonb_build_object('audience', aud, 'question', q, 'other_ways', to_jsonb(ways), 'answer', ans, 'link', link_in,
    'suggested_order', to_jsonb(order_in), 'active', active_in);
  if c.id is not null and private.help_answer_view(c) = new_view then
    return jsonb_build_object('result', 'done', 'id', c.id, 'version', c.version);
  end if;
  if c.id is null and expected_version is not null then
    return jsonb_build_object('result', 'stale', 'id', save_help_answer.id, 'version', null);
  end if;
  if c.id is not null and c.version is distinct from expected_version then
    return private.help_answer_stale(c);
  end if;

  if from_question_id is not null then
    select * into src from public.help_questions x where x.id = from_question_id;
    if src.id is null then
      errors := errors || '{"from_question_id": "not_found"}';
    elsif src.asker_kind = 'distributor' then
      select array_remove(array[case when char_length(private.help_plain(d.business_name)) >= 4 then private.help_plain(d.business_name) end, private.help_plain(d.dealer_ref)], null)
      into names from public.distributors d where d.user_id = src.asker_id;
      names := coalesce(names, '{}');
    end if;
  end if;

  if aud not in ('staff', 'distributors') then errors := errors || '{"audience": "invalid"}'; end if;
  if q = '' then errors := errors || '{"question": "required"}';
  elsif char_length(q) not between 3 and 120 then errors := errors || '{"question": "length"}';
  elsif not private.no_prices(q) then errors := errors || '{"question": "no_prices"}';
  elsif not private.no_long_numbers(q) then errors := errors || '{"question": "no_long_numbers"}';
  elsif private.help_names(q, names) then errors := errors || '{"question": "names_asker"}';
  elsif cardinality(private.answer_words(q)) = 0 then errors := errors || '{"question": "empty_phrase"}';
  elsif exists (select 1 from public.help_answers x where x.id <> save_help_answer.id and x.audience = aud and private.answer_key(x.question) = private.answer_key(q)) then
    errors := errors || '{"question": "duplicate"}';
  end if;
  if cardinality(ways) > 10 then errors := errors || '{"other_ways": "too_many"}';
  elsif exists (select 1 from unnest(ways) x where char_length(x) not between 2 and 80) then errors := errors || '{"other_ways": "length"}';
  elsif exists (select 1 from unnest(ways) x where not private.no_prices(x)) then errors := errors || '{"other_ways": "no_prices"}';
  elsif exists (select 1 from unnest(ways) x where not private.no_long_numbers(x)) then errors := errors || '{"other_ways": "no_long_numbers"}';
  elsif exists (select 1 from unnest(ways) x where private.help_names(x, names)) then errors := errors || '{"other_ways": "names_asker"}';
  elsif exists (select 1 from unnest(ways) x where cardinality(private.answer_words(x)) = 0) then errors := errors || '{"other_ways": "empty_phrase"}';
  end if;
  if ans = '' then errors := errors || '{"answer": "empty"}';
  elsif char_length(ans) > 1000 then errors := errors || '{"answer": "length"}';
  elsif not private.no_prices(ans) then errors := errors || '{"answer": "no_prices"}';
  elsif not private.no_long_numbers(ans) then errors := errors || '{"answer": "no_long_numbers"}';
  elsif private.help_names(ans, names) then errors := errors || '{"answer": "names_asker"}';
  end if;
  if link_in is not null and not errors ? 'audience' and not (private.help_links() -> aud ? link_in) then
    errors := errors || case when exists (select 1 from jsonb_each(private.help_links()) l where l.value ? link_in)
      then '{"link": "wrong_audience"}' else '{"link": "invalid"}' end::jsonb;
  end if;
  if order_in is not null and order_in not between 1 and 6 then
    errors := errors || '{"suggested_order": "invalid"}';
  elsif order_in is not null and active_in
    and exists (select 1 from public.help_answers x where x.id <> save_help_answer.id and x.audience = aud and x.active and x.suggested_order = order_in) then
    errors := errors || '{"suggested_order": "order_taken"}';
  end if;
  perform private.refuse_fields(errors);

  now_at := private.clock_now();
  if c.id is null then
    insert into public.help_answers (id, audience, question, other_ways, answer, link, suggested_order, active, created_at, updated_at, created_by, updated_by)
    values (save_help_answer.id, aud, q, ways, ans, link_in, order_in, active_in, now_at, now_at, adm.user_id, adm.user_id)
    returning * into c;
    insert into public.help_answer_events (answer_id, type, actor_id, at, changes)
    values (c.id, 'created', adm.user_id, now_at, private.outlet_diff('{}', new_view)
      || case when from_question_id is not null then jsonb_build_object('from_question_id', jsonb_build_object('old', null, 'new', from_question_id)) else '{}' end);
  else
    diff := private.outlet_diff(private.help_answer_view(c), new_view);
    kind := case when c.active and not active_in then 'switched_off' when not c.active and active_in then 'switched_on' else 'edited' end;
    update public.help_answers x set audience = aud, question = q, other_ways = ways, answer = ans, link = link_in,
      suggested_order = order_in, active = active_in, version = x.version + 1, updated_at = now_at, updated_by = adm.user_id
    where x.id = c.id returning * into c;
    insert into public.help_answer_events (answer_id, type, actor_id, at, changes) values (c.id, kind, adm.user_id, now_at, diff);
  end if;
  return jsonb_build_object('result', 'done', 'id', c.id, 'version', c.version);
end
$$;

create function public.admin_help_questions() returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  now_at timestamptz;
begin
  perform private.require_admin();
  now_at := private.clock_now();
  delete from public.help_questions x where x.status <> 'waiting' and x.replied_at <= now_at - interval '180 days';
  return jsonb_build_object(
    'waiting', (select count(*) from public.help_questions x where x.status = 'waiting'),
    'oldest_waiting_at', (select min(x.created_at) from public.help_questions x where x.status = 'waiting'),
    'rows', coalesce((
      select jsonb_agg(jsonb_build_object('id', q.id, 'text', q.text, 'status', q.status, 'asker_kind', q.asker_kind,
        'asker_name', case when q.asker_kind = 'admin' then coalesce(a.display_name, 'Staff') else d.business_name end,
        'dealer_ref', d.dealer_ref, 'distributor_id', d.id,
        'reply', q.reply, 'replied_by', case when q.replied_by is not null then coalesce(r.display_name, 'Charis team') end, 'replied_at', q.replied_at,
        'created_at', q.created_at, 'version', q.version,
        'history', coalesce((select jsonb_agg(jsonb_build_object('type', e.type, 'reply', e.reply, 'by', coalesce(y.display_name, 'Charis team'), 'at', e.at) order by e.id)
          from public.help_question_events e left join public.admins y on y.user_id = e.actor_id where e.question_id = q.id), '[]'))
        order by case when q.status = 'waiting' then 0 else 1 end, case when q.status = 'waiting' then q.created_at end, q.replied_at desc, q.id)
      from public.help_questions q
      left join public.admins a on q.asker_kind = 'admin' and a.user_id = q.asker_id
      left join public.distributors d on q.asker_kind = 'distributor' and d.user_id = q.asker_id
      left join public.admins r on r.user_id = q.replied_by), '[]'));
end
$$;

create function public.reply_help_question(id uuid, reply text, expected_version int) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  t text := btrim(replace(coalesce(reply_help_question.reply, ''), E'\r\n', E'\n'));
  q public.help_questions;
  adm public.admins;
  d public.distributors;
  now_at timestamptz;
begin
  select * into q from public.help_questions x where x.id = reply_help_question.id for update;
  adm := private.require_admin();
  if q.id is null then return jsonb_build_object('result', 'stale', 'id', reply_help_question.id, 'version', null); end if;
  if q.version is distinct from expected_version then return jsonb_build_object('result', 'stale', 'id', q.id, 'version', q.version); end if;
  if t = '' then perform private.refuse('reply', 'empty'); end if;
  if char_length(t) > 1000 then perform private.refuse('reply', 'length'); end if;
  if not private.no_prices(t) then perform private.refuse('reply', 'no_prices'); end if;
  if not private.no_long_numbers(t) then perform private.refuse('reply', 'no_long_numbers'); end if;

  now_at := private.clock_now();
  update public.help_questions x set status = 'answered', reply = t, replied_by = adm.user_id, replied_at = now_at, reply_seen_at = null, version = x.version + 1
  where x.id = q.id returning * into q;
  insert into public.help_question_events (question_id, type, actor_id, at, reply) values (q.id, 'replied', adm.user_id, now_at, t);
  if q.asker_kind = 'distributor' then
    select * into d from public.distributors x where x.user_id = q.asker_id;
    if d.id is not null then
      insert into public.notification_jobs (distributor_id, about, audience, recipient, template, payload, source_id, created_at)
      values (d.id, 'help', 'distributor', d.email, 'help_reply', jsonb_build_object('app', 'portal', 'path', '/', 'subject', 'Charis has answered your question',
        'text', 'Dear ' || d.contact_name || E',\n\nThe Charis team has replied to a question you asked in Ask Charis. Sign in to the portal and open Ask Charis, then Your questions, to read it.'),
        q.id::text, now_at);
    end if;
  end if;
  return jsonb_build_object('result', 'done', 'id', q.id, 'version', q.version);
end
$$;

create function public.close_help_question(id uuid, expected_version int) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  q public.help_questions;
  adm public.admins;
  now_at timestamptz;
begin
  select * into q from public.help_questions x where x.id = close_help_question.id for update;
  adm := private.require_admin();
  if q.id is null then return jsonb_build_object('result', 'stale', 'id', close_help_question.id, 'version', null); end if;
  if q.version is distinct from expected_version then return jsonb_build_object('result', 'stale', 'id', q.id, 'version', q.version); end if;
  if q.status <> 'waiting' then perform private.refuse('status', q.status); end if;

  now_at := private.clock_now();
  update public.help_questions x set status = 'closed', replied_by = adm.user_id, replied_at = now_at, reply_seen_at = null, version = x.version + 1
  where x.id = q.id returning * into q;
  insert into public.help_question_events (question_id, type, actor_id, at) values (q.id, 'closed', adm.user_id, now_at);
  return jsonb_build_object('result', 'done', 'id', q.id, 'version', q.version);
end
$$;

create view public.admin_help_answers with (security_invoker = true) as
  select a.id, a.audience, a.question, a.other_ways, a.answer, a.link, a.suggested_order, a.active, a.version,
    a.created_at, a.updated_at,
    (select e.at from public.help_answer_events e where e.answer_id = a.id order by e.id desc limit 1) as last_changed_at,
    (select coalesce(x.display_name, 'Charis') from public.help_answer_events e left join public.admins x on x.user_id = e.actor_id
      where e.answer_id = a.id order by e.id desc limit 1) as last_changed_by
  from public.help_answers a
  where (select public.is_admin());

create view public.admin_help_answer_events with (security_invoker = true) as
  select e.id, e.answer_id, e.type, e.actor_id, coalesce(x.display_name, 'Charis') as actor_name, e.at, e.changes
  from public.help_answer_events e left join public.admins x on x.user_id = e.actor_id
  where (select public.is_admin());

grant select on public.admin_help_answers, public.admin_help_answer_events to authenticated;

create or replace function private.job_still_true(j public.notification_jobs) returns boolean
language plpgsql stable security definer set search_path = ''
as $$
declare
  o public.orders;
begin
  if j.audience = 'distributor' then
    if exists (select 1 from public.notification_jobs k where k.audience = 'distributor' and k.distributor_id = j.distributor_id
        and k.about is not distinct from j.about and k.order_id is not distinct from j.order_id and k.payout_id is not distinct from j.payout_id and k.seq > j.seq) then
      return false;
    end if;
    if j.about = 'payout' then
      return case j.template
        when 'payout_voided' then exists (select 1 from public.distributor_payouts p where p.id = j.payout_id and p.voided_at is not null)
        else exists (select 1 from public.distributor_payouts p where p.id = j.payout_id and p.voided_at is null) end;
    end if;
    if j.about in ('payout_account', 'phone', 'phone_trusted') then return true; end if;
    if j.about = 'branch' then
      return exists (select 1 from public.sm_branches b join public.distributors d on d.id = b.distributor_id
        where b.outlet_id::text = j.source_id and b.distributor_id = j.distributor_id and d.approval_status = 'approved');
    end if;
    if j.about = 'share_due' then
      return exists (select 1 from public.distributors d where d.id = j.distributor_id and d.approval_status = 'approved')
        and private.sm_due_total(j.distributor_id) = (j.payload ->> 'due_kobo')::bigint;
    end if;
    if j.about = 'help' then
      return exists (select 1 from public.help_questions q join public.distributors d on d.user_id = q.asker_id
        where q.id::text = j.source_id and q.status = 'answered' and q.asker_kind = 'distributor'
          and d.id = j.distributor_id and d.approval_status in ('pending', 'approved'));
    end if;
    if j.order_id is null then
      return j.source_id = (select max(r.id)::text from public.distributor_reviews r where r.distributor_id = j.distributor_id);
    end if;
    return j.order_version = (select x.version from public.orders x where x.id = j.order_id)
      and case j.template
        when 'invoice_ready' then private.account_allowed((private.current_invoice(j.order_id)).bank_snapshot)
        when 'do_not_pay' then not private.account_allowed((private.current_invoice(j.order_id)).bank_snapshot)
        when 'invoice_settled' then (select m.received - m.refunded >= m.total from private.money(j.order_id) m)
        else true
      end;
  end if;
  if j.template in ('owner_notice', 'test') then return true; end if;
  if j.template = 'new_application' then
    return exists (select 1 from public.distributors d where d.id = j.distributor_id and d.approval_status = 'pending');
  end if;
  select * into o from public.orders x where x.id = j.order_id;
  return j.source_id = (select s.id::text from public.payment_submissions s where s.order_id = o.id order by s.submitted_at desc limit 1)
    and o.status = case j.template when 'cancelled_receipt' then 'cancelled' else 'payment_under_review' end;
end
$$;

insert into public.help_answers (id, audience, question, other_ways, answer, link, suggested_order, active, created_at, updated_at)
select v.id::uuid, v.audience, v.question, v.other_ways, v.answer, v.link, v.suggested_order::smallint, true, private.clock_now(), private.clock_now()
from (values
  ('00000000-0000-4000-8000-000000000701', 'staff', 'How do I make a shop buy from Charis?', array['shop buys from charis', 'add a supermarket', 'new supermarket account', 'start billing a shop', 'supermarket customer']::text[], E'1. Open Outlets and open the shop. If it isn''t there yet, add it with + Add outlet and save it first.\n2. At the top of its page, tick This shop buys from Charis.\n3. Under How it is billed, choose Add it as a branch of a supermarket that already buys from Charis and pick the Supermarket it belongs to (that supermarket pays), or choose It is a new supermarket and pays its own invoices and check the billing details: Name on invoices, Billing contact, Billing phone, Billing address and Billing state.\n4. Press Save.\nOnly shops ticked this way take orders and show under Supermarkets. Shops supplied only by distributors stay unticked. A shop needs a name, town, street address and phone before it can take orders.', 'outlets', 4),
  ('00000000-0000-4000-8000-000000000702', 'staff', 'How do I make a shop a branch of a head office?', array['add a branch', 'branch of a supermarket', 'head office pays', 'join a supermarket', 'add shop to head office']::text[], E'1. Open Outlets and open the branch''s shop. If it isn''t there yet, add it with + Add outlet and save it first.\n2. Tick This shop buys from Charis.\n3. Choose Add it as a branch of a supermarket that already buys from Charis (that supermarket pays).\n4. In Supermarket it belongs to, pick the head office''s supermarket, then press Save.\nThe supermarket then pays for all its shops, and the branch shows on that supermarket''s Shops tab under Supermarkets.\nThe head office must already buy from Charis. If it doesn''t, first tick its own shop and choose It is a new supermarket and pays its own invoices.\nA shop that already buys from Charis can''t be moved to another supermarket from its page.', 'outlets', 5),
  ('00000000-0000-4000-8000-000000000703', 'staff', 'Why is a branch not listed on its own under Supermarkets?', array['branch not listed', 'cant find a branch', 'branch missing', 'where is the branch', 'shops billed here']::text[], E'Supermarkets lists each supermarket that buys from Charis once, not each shop. A branch billed to a head office belongs to that supermarket, so it shows on the supermarket''s page, on the Shops tab (Shops billed here), with its orders, what it owes and who earns on its orders. In the list, that supermarket shows Head office pays and its number of branches.\nTo find a branch, open Supermarkets, then Accounts, and open its supermarket. Or open the shop in Outlets: its Buys from Charis panel names the head office and has Open its orders and statement.\nA shop that isn''t ticked This shop buys from Charis isn''t under Supermarkets at all.', 'supermarkets', null),
  ('00000000-0000-4000-8000-000000000704', 'staff', 'How do I stop a shop buying from Charis?', array['stop billing a shop', 'remove a branch', 'no longer buys from charis', 'stop supplying a shop', 'untick buys from charis']::text[], E'1. Open Outlets and open the shop.\n2. In the Buys from Charis panel at the top, open Stop buying from Charis.\n3. Write the Reason, press Stop buying from Charis, then Yes, stop.\nNew orders can no longer be made for the shop. Its past orders and invoices stay, it stays in Outlets and on Where To Buy, and its supermarket stays open, so the shop can rejoin it later.\nIt can''t stop while it has orders not complete or distributor shares not yet paid out. Finish those first.\nTo close a whole supermarket, open it under Supermarkets, Accounts and use Close account. To take a shop off the website, use Hide from website on its outlet page.', 'outlets', null),
  ('00000000-0000-4000-8000-000000000705', 'staff', 'What does "earns on orders" mean?', array['earns on orders', 'link a distributor to a shop', 'who earns on a branch', 'change the distributor', 'distributor share']::text[], E'Earns on orders names the distributor who earns a share on a supermarket shop''s orders, or None. Each shop has its own, and shops of one supermarket can have different distributors.\nThe share on each order is the margin (supermarket price minus distributor price, times the quantity invoiced) less the part of the delivery charge the distributor carries. It becomes due once the supermarket has paid that invoice in full.\nTo change it: Supermarkets, Accounts, open the supermarket, Shops tab, Change under the shop. Choose the distributor or None, write the Reason, then Change link and Yes, change it. It affects new orders only, and the old distributor''s unpaid shares on that shop are forfeited.\nIt is separate from Linked distributor account on the outlet page.', 'supermarkets', null),
  ('00000000-0000-4000-8000-000000000706', 'staff', 'How do I add a shop to Where To Buy?', array['add an outlet', 'new outlet', 'add a stockist', 'publish a shop', 'where to buy']::text[], E'1. Open Outlets and press + Add outlet.\n2. Fill in Business name, Outlet type, State, Town (or add a new town) and Street address, written as you''d give it to a driver, with no map code. Branch label, area, contact details and products are optional.\n3. Press Save and publish to show it on Where To Buy, or Save draft to finish later.\nContact details are for staff only and never shown on the website. To take a shop off the website later, open it and use Hide from website.', 'outlets', null),
  ('00000000-0000-4000-8000-000000000707', 'staff', 'How do I approve a distributor?', array['approve an application', 'new distributor application', 'decline an application', 'accept a distributor', 'applications waiting']::text[], E'1. Open Applications. The Waiting tab lists new applications.\n2. Pick the applicant and check their details, and any Possible match with another account (same phone, business name or address).\n3. Add an Internal note (admin only) if you need one.\n4. Press Approve distributor, then Yes, approve.\nThey can then see prices and order, and they are emailed. Their phone on file becomes the number Charis calls before paying them supermarket shares.\nTo turn an application down, write the Message when declining (the applicant will see this), press Decline application, then Yes, decline.', 'applications', 3),
  ('00000000-0000-4000-8000-000000000708', 'staff', 'How do I confirm a payment?', array['record a payment', 'accept a payment', 'payments awaiting review', 'check a receipt', 'mark an order paid']::text[], E'1. On Queues, open Payments awaiting review and press Review on the order.\n2. Check Charis''s bank account first. Nothing is filled in for you.\n3. Under Record payment, enter the Bank reference, Credit date, Whole credit on the statement and Amount for this invoice.\n4. Tick I have checked this credit in Charis''s bank account.\n5. Press Record payment, then confirm.\nWhen the money covers the invoice, the payment is confirmed and the delivery lead time starts from that moment, not from the credit date. Next, schedule the delivery.\nIf the bank gave no reference, use the link No bank reference? Reconcile by hand, which opens its own page.', 'orders', 1),
  ('00000000-0000-4000-8000-000000000709', 'staff', 'What do I do when a payment does not match the invoice?', array['short payment', 'paid less than the invoice', 'overpaid', 'wrong amount paid', 'flag a problem', 'refund a distributor', 'record a refund']::text[], E'When you record a payment that is less or more than the invoice, the screen asks What should happen?\nLess: Create a new invoice for what was received and replace the old one (the reason you write prints on the new invoice), or Wait for the balance (with a message to the distributor).\nMore: Create a new invoice, or The customer is due a refund.\nIf you find no payment at all, or the receipt is wrong, use Flag a problem instead: choose What is wrong?, write the Message to distributor, then Flag as needing attention and Yes, flag it.\nThe order page''s Actions show what else the order allows, such as Record a refund.', 'orders', null),
  ('00000000-0000-4000-8000-000000000710', 'staff', 'How do I set a delivery date?', array['schedule a delivery', 'change the delivery date', 'reschedule a delivery', 'approve for delivery', 'delivery date']::text[], E'Distributor orders:\n1. On Queues, open Confirmed, to schedule and press Schedule.\n2. Choose a date from the Earliest allowed delivery date shown. Add a note to the distributor if you want.\n3. Press Approve for delivery, then Yes, approve. The order becomes Ready for delivery and the distributor is emailed the date.\nA date can be set only once payment is confirmed. To change it later, enter the new date with a message to the distributor and a reason, press Save new date, then Yes, change the date.\nSupermarket orders: open the order under Supermarkets, Orders, open Set delivery date, choose the Delivery date, press Set date, then Yes, save.', 'orders', 2),
  ('00000000-0000-4000-8000-000000000711', 'staff', 'How do I make a supermarket order?', array['new supermarket order', 'enter an lpo', 'order for a supermarket', 'supermarket invoice', 'create a supermarket order']::text[], E'1. Open Supermarkets, then Orders, and press + New order.\n2. Choose the Account (the supermarket) and the Branch to deliver to.\n3. Add each product with Product and size and Quantity, using + Add product for more.\n4. Fill in the Supermarket''s order number (LPO) if there is one, and the Delivery charge (Charis''s cost, not on the invoice). If a distributor earns on the shop, fill in what the Distributor carries, or leave it empty for the suggested half.\n5. Check the Summary, press Save and issue invoice, then Yes, issue the invoice.\nThen set its delivery date on the order page.', 'supermarket_orders', 6),
  ('00000000-0000-4000-8000-000000000712', 'staff', 'What does "net due" mean?', array['net due', 'due to you', 'payable now', 'owed back', 'what is an adjustment']::text[], E'Net due is what Charis will actually pay a distributor now for supermarket shares: the shares due, less any adjustments still owed back, never below zero.\nAn adjustment comes from a return after a share was paid out. The difference comes off the distributor''s next payout, with the reason shown to them.\nDistributors see the net in the portal as Due to you. Staff see it under Supermarkets, Distributor payouts as Payable now, and on a distributor''s payout screen as the payout total after adjustments.\nIf the adjustments are larger than the shares due, nothing is paid until more shares are due.', 'payouts', null),
  ('00000000-0000-4000-8000-000000000713', 'staff', 'How do I record a payout to a distributor?', array['pay a distributor', 'distributor payout', 'record a payout', 'pay supermarket shares', 'send a payout']::text[], E'Pay from the bank first, then record exactly what you sent.\n1. Open Supermarkets, then Distributor payouts, and open the distributor.\n2. Check the Payout account. If it changed since the last payout, confirm the new one by phone before paying.\n3. Under Shares due, keep ticked the shares you paid. Adjustments come off the payout: untick one only if the money was already sent without it.\n4. Call the number Charis trusts, shown on the screen.\n5. Fill in Date paid, Method, Bank reference and Number you called, and tick the box that you phoned them and confirmed this account.\n6. Press Record payout, then Yes, record it. The distributor is emailed.', 'payouts', null),
  ('00000000-0000-4000-8000-000000000714', 'staff', 'What does void mean, and when can I void?', array['void a payout', 'void a credit', 'void an entry', 'undo a payout', 'cancel a payout']::text[], E'Void takes off a record that was a mistake. You always give a reason.\nBank credit on a distributor order: on the order, under Bank credits, press Void. It is for money put on the wrong order, and isn''t offered once the order is delivered. For a typing mistake, use Correct instead.\nPayout: Supermarkets, Distributor payouts, open the distributor, then Void on the payout. Choose whether they did not get the money (their shares become due again and they are emailed) or got it and the record was wrong. A payout with a share settled outside the site can''t be voided until that settlement is undone on the order.\nBusiness records entry: open it, write Why void it? and press Void. A void can''t be undone, and nothing in a locked month can be voided.', null, null),
  ('00000000-0000-4000-8000-000000000715', 'staff', 'How do I write a website answer for Ask Charis?', array['website ask charis answer', 'add a website answer', 'questions with no answer', 'answer a visitor question', 'edit a website answer']::text[], E'1. Open Website answers and press Add answer. Or open Questions with no answer and press Write an answer next to a question visitors asked.\n2. Write the Main question, Other ways people ask (one per line, up to 10) and the Answer (up to 600 characters, plain text, no prices and no phone or bank numbers).\n3. Choose up to two buttons for links, and the Topic.\n4. To show it when the box opens, tick Show as a suggested question and give its Order (up to 6 are shown).\n5. Set Status to On, check Preview, then press Save.\nThese answers are for the public website. Help answers for the admin and portal are kept in Help answers.', 'website_answers', null),
  ('00000000-0000-4000-8000-000000000716', 'staff', 'How do I publish a blog post?', array['write a blog post', 'new blog post', 'post on the blog', 'take down a post', 'blog']::text[], E'1. Open Blog and press New post.\n2. Fill in the Title, the cover picture (Choose picture), Describe the cover picture, Short summary, Author and Topic. The Author must have a blog profile (My blog profile).\n3. Write the post and use Preview to check it. Save draft to finish later.\n4. Press Publish, read the check that opens, then press Publish in it to confirm.\nIt shows on foodsfromcharis.com/blog within about 10 minutes. Its address can''t be changed once it is published. To take it off the website, use Take down.', 'blog', null),
  ('00000000-0000-4000-8000-000000000717', 'staff', 'How do I add an expense in Business records?', array['record an expense', 'add a business expense', 'record money spent', 'expense receipt', 'business records entry']::text[], E'1. Open Business records, then Entries, and press + Record.\n2. Under What is it?, choose Expense.\n3. Fill in Date paid, Amount, Category, Paid to, How was it paid? and Reference. A Note is needed when the category is Other.\n4. Add receipts if you have them (up to 3 files: PDF, JPG or PNG).\n5. Press Save entry.\nIf it looks like a payment already recorded, check the one shown, and tick This is a different payment only if it is.\nSalaries are recorded on Salaries, and new loans on Loans. A locked month can''t take new entries.', 'records', null),
  ('00000000-0000-4000-8000-000000000718', 'staff', 'How do I reply to a question for the team?', array['reply to a question', 'questions for the team', 'answer a staff question', 'answer a distributor question']::text[], E'1. Open Help answers and choose Questions for the team. Waiting questions are at the top, oldest first.\n2. Type your reply in the Reply field and press Send reply. The person sees it in Ask Charis under Your questions, and a distributor also gets an email.\n3. Tick Also save as a Help answer if others will ask the same thing. The answer opens switched off: take out anything that names the person, then switch it on.', 'help_answers', null),
  ('00000000-0000-4000-8000-000000000719', 'distributors', 'How do I place an order?', array['how to order', 'make an order', 'add to cart', 'buy products', 'order products', 'see prices', 'why can''t I see prices']::text[], E'1. Open Products. Prices show once Charis has approved your account.\n2. Set the quantity for each product you want (each has a minimum) and press Add to cart.\n3. Open Cart. Check the items and the Deliver to address (Change address takes you to your Profile).\n4. Press Place order.\nYou''ll get an invoice with the bank account to pay. Your order isn''t paid until Charis confirms the money in its bank.', 'products', 1),
  ('00000000-0000-4000-8000-000000000720', 'distributors', 'How do I pay for an order?', array['bank transfer', 'upload my receipt', 'pay my invoice', 'i have paid', 'how to pay']::text[], E'1. Open Orders, open the order and press View invoice and pay.\n2. Under How to pay, send the Amount to pay by bank transfer, from your bank, to the exact account shown.\n3. In the transfer narration, put your dealer reference and the invoice number. Both are shown, with copy buttons.\n4. Press I have paid. Upload your receipt (PDF, JPG or PNG, up to 3 files), fill in Amount you paid, Date of payment and Payer name, then press Submit payment.\nCharis then checks its bank and confirms your payment. One transfer for each invoice is easiest.', 'orders', 2),
  ('00000000-0000-4000-8000-000000000721', 'distributors', 'When will my order be delivered?', array['when will my order come', 'delivery date', 'how long does delivery take', 'when is my delivery', 'order not delivered']::text[], E'Delivery is at least the number of days shown under How to pay on your invoice page, counted from when Charis confirms the money in its bank, not from when you upload your receipt.\nOnce your payment is confirmed, Charis sets your delivery date. You''ll get an email, and the date shows on your order in Orders.\nIf the date has passed, your order says so: contact Charis.', 'orders', 3),
  ('00000000-0000-4000-8000-000000000722', 'distributors', 'What does "Payment under review" mean?', array['under review', 'receipt under review', 'payment not confirmed yet', 'waiting for confirmation', 'payment pending']::text[], E'Charis has your receipt and is checking that the money has arrived in its bank account. Do not pay again.\nWhen the money is found, your order shows Payment confirmed and you get an email. Your delivery date is set after that.\nIf something doesn''t match, Charis will contact you, or your order will show what is needed, such as another receipt.\nPaid twice by mistake? Contact Charis.', 'orders', 4),
  ('00000000-0000-4000-8000-000000000723', 'distributors', 'What do I do if Charis needs another receipt?', array['wrong receipt', 'send another receipt', 'new receipt needed', 'cant find my payment', 'receipt rejected']::text[], E'Your order shows Charis needs another receipt, or We can''t find your payment. Do not pay again.\n1. Open Orders and open the order.\n2. Press Send corrected receipt, or Send another receipt.\n3. Upload a clear receipt: PDF, JPG or PNG, up to 3 files. On an iPhone, a screenshot works best.\n4. Check Amount you paid, Date of payment and Payer name, then press Submit payment.\nIf you have not paid yet, pay the amount shown to the exact account on your invoice first.', 'orders', 5),
  ('00000000-0000-4000-8000-000000000724', 'distributors', 'How do I earn from supermarkets?', array['introduce a supermarket', 'supermarket earnings', 'my share', 'how do i get paid', 'make money from supermarkets']::text[], E'As an approved distributor, you earn when Charis links a supermarket shop to you, for example one you introduced. Contact Charis to tell us about a supermarket.\nFor each order Charis delivers to a shop linked to you, your share is the margin (supermarket price minus distributor price) less your part of the delivery charge. It is due once the supermarket has paid that invoice in full.\nOnce a shop is linked, My supermarkets shows your shops and orders, and what is Waiting for the supermarket, Due to you and Paid to you. Payouts lists what Charis has paid you.\nAdd your payout account under Profile. Charis phones you to confirm it before paying.', 'supermarkets', 6),
  ('00000000-0000-4000-8000-000000000725', 'distributors', 'What does "net due" mean?', array['net due', 'due to you', 'owed back', 'what is an adjustment', 'why is my payout less']::text[], E'Due to you is the net: what Charis will actually pay you now. It is your shares that are due, less any adjustments you still owe back, and never below zero.\nAn adjustment comes from a return after your share was paid out. The difference comes off your next payout, with the reason shown.\nWhen something is owed back, My supermarkets shows the amount due and the amount owed back under Due to you.', 'supermarkets', null),
  ('00000000-0000-4000-8000-000000000726', 'distributors', 'How do I change my payout account?', array['change bank account', 'add payout account', 'update payout account', 'new bank details', 'payout bank']::text[], E'1. Open Profile. The Payout account card shows once a supermarket shop is linked to you.\n2. Press Change payout account (or Save payout account if you have none yet).\n3. Choose your Bank, then fill in Account name and Account number (10 digits).\n4. Press Change payout account, enter your password to sign in again, and press Yes, save.\nYou''ll get an email about the change. Charis phones you to confirm the account before paying into it.', 'profile', null),
  ('00000000-0000-4000-8000-000000000727', 'distributors', 'How do I change my phone number or email?', array['change phone number', 'change email', 'update my details', 'change delivery address', 'edit profile']::text[], E'Phone: open Profile, change the Phone number under Business details and press Save changes. You may be asked for your password to sign in again. If Charis pays you supermarket shares, it keeps calling your previous number until the team has checked the new one.\nEmail: open Profile, type the New email under Email and press Change email. A link goes to your old and new addresses, and both must be opened.\nYour business details and delivery address change the same way as your phone. Changes apply to new orders only.', 'profile', null)
) v(id, audience, question, other_ways, answer, link, suggested_order);

insert into public.help_answer_events (answer_id, type, actor_id, at, changes)
select a.id, 'created', null, a.created_at, private.outlet_diff('{}', private.help_answer_view(a)) from public.help_answers a order by a.id;

revoke all on function
  private.help_links(),
  private.help_text_ok(text, text),
  private.help_text_ok(text[], text),
  private.help_audience(),
  private.help_answer_view(public.help_answers),
  private.help_answer_stale(public.help_answers),
  private.help_plain(text),
  private.help_names(text, text[])
from public, anon, authenticated, service_role;

revoke all on function
  public.help_answers(),
  public.ask_help(uuid, text),
  public.my_help_questions(),
  public.seen_help_replies(jsonb),
  public.save_help_answer(uuid, jsonb, int, uuid),
  public.admin_help_questions(),
  public.reply_help_question(uuid, text, int),
  public.close_help_question(uuid, int)
from public, anon, authenticated, service_role;

grant execute on function
  public.help_answers(),
  public.ask_help(uuid, text),
  public.my_help_questions(),
  public.seen_help_replies(jsonb),
  public.save_help_answer(uuid, jsonb, int, uuid),
  public.admin_help_questions(),
  public.reply_help_question(uuid, text, int),
  public.close_help_question(uuid, int)
to authenticated;
