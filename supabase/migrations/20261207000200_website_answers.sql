create function private.answer_key(t text) returns text
language sql immutable set search_path = ''
as $$
  select btrim(regexp_replace(btrim(regexp_replace(lower(coalesce(t, '')), '\s+', ' ', 'g')), '[?!.]+$', ''))
$$;

create function private.answer_words(t text) returns text[]
language sql immutable set search_path = ''
as $$
  select coalesce(array_agg(w), '{}')
  from regexp_split_to_table(btrim(regexp_replace(lower(coalesce(t, '')), '[^a-z0-9₦]+', ' ', 'g')), ' ') w
  where w <> '' and w <> all (array['charis', 'chari', 'food', 'foods', 'cost', 'costs', 'the', 'a', 'an', 'is', 'are', 'do', 'does', 'i', 'how',
    'what', 'can', 'you', 'your', 'my', 'me', 'to', 'of', 'for', 'in', 'and', 'there', 'it', 'be', 'from', 'on', 'at', 'with', 'we', 'us'])
$$;

create function private.no_prices(t text) returns boolean
language plpgsql immutable set search_path = ''
as $$
declare
  s text := lower(coalesce(t, ''));
  units text := 'carton|cartons|pack|packs|bag|bags|box|boxes|dozen|bottle|bottles|tin|tins|sachet|sachets|kg';
  numre text := '(?<![0-9])(?:[0-9]{1,3}(?:[, ][0-9]{3})+(?![0-9])|[0-9]+(?![0-9]))(?:\.[0-9]+)?';
  i int := 1;
  at_pos int;
  num text;
  before text;
  after text;
begin
  if s ~ '₦' or s ~ '#\s?[0-9]' or s ~ 'naira' then return false; end if;
  if s ~ '(^|[^a-z0-9])(ngn|n) ?[0-9]' or s ~ '[0-9] ?(ngn|n)([^a-z0-9]|$)' then return false; end if;
  loop
    at_pos := regexp_instr(s, numre, 1, i);
    exit when at_pos = 0;
    num := regexp_substr(s, numre, 1, i);
    i := i + 1;
    continue when regexp_replace(split_part(num, '.', 1), '[, ]', '', 'g')::numeric < 100;
    before := substr(s, 1, at_pos - 1);
    after := substr(s, at_pos + length(num));
    if before ~ ('(^|[^a-z])(' || units || '):\s*$')
      or after ~ '^\s*((each|per|for|at|from)([^a-z]|$)|/)'
      or after ~ ('^\s*a\s+(month|week|' || units || ')([^a-z]|$)')
      or before ~ '(^|[^a-z])(earn|earns|earning|earnings|margin|commission|price|prices|cost|costs|costing|sells for|rrp)([^a-z0-9]+[a-z]+){0,3}[^a-z0-9]*$'
    then
      return false;
    end if;
  end loop;
  return true;
end
$$;

create function private.no_long_numbers(t text) returns boolean
language sql immutable set search_path = ''
as $$
  select regexp_replace(coalesce(t, ''), '(?<=[0-9])[\s./,()+-]+(?=[0-9])', '', 'g') !~ '[0-9]{8,}'
$$;

create function private.answer_text_ok(question text, other_ways text[], answer text) returns boolean
language sql immutable set search_path = ''
as $$
  select private.no_prices(question) and private.no_long_numbers(question)
    and private.no_prices(answer) and private.no_long_numbers(answer)
    and not exists (select 1 from unnest(other_ways) w where not private.no_prices(w) or not private.no_long_numbers(w))
$$;

create function private.answer_buttons() returns text[]
language sql immutable set search_path = ''
as $$
  select array['become_distributor', 'distributor_sign_in', 'contact', 'contact_supermarket', 'where_to_buy', 'distributors_page', 'supermarkets_page']
$$;

create table public.website_answers (
  id uuid primary key,
  question text not null check (char_length(question) between 3 and 120),
  other_ways text[] not null default '{}' check (cardinality(other_ways) <= 10),
  answer text not null check (char_length(answer) between 1 and 600 and answer ~ '\S'),
  buttons text[] not null default '{}' check (cardinality(buttons) <= 2 and buttons <@ private.answer_buttons()),
  topic text not null check (topic in ('distributors', 'supermarkets', 'products', 'buying', 'about', 'other')),
  show_products boolean not null default false,
  suggested_order smallint check (suggested_order between 1 and 6),
  active boolean not null default true,
  version int not null default 1,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  created_by uuid,
  updated_by uuid,
  constraint website_answers_text check (private.answer_text_ok(question, other_ways, answer))
);
create unique index website_answers_question_key on public.website_answers (private.answer_key(question));
create unique index website_answers_suggested on public.website_answers (suggested_order) where active and suggested_order is not null;

create table public.website_answer_events (
  id bigint generated always as identity primary key,
  answer_id uuid not null,
  type text not null check (type in ('created', 'edited', 'switched_on', 'switched_off')),
  actor_id uuid,
  at timestamptz not null,
  changes jsonb not null default '{}'
);
create index on public.website_answer_events (answer_id);
create trigger keep_fixed before update or delete on public.website_answer_events for each row execute function private.keep_fixed('');

create table public.unanswered_questions (
  text_key text primary key,
  text text not null,
  times int not null default 1,
  first_at timestamptz not null,
  last_at timestamptz not null
);
create index on public.unanswered_questions (first_at);
create index on public.unanswered_questions (last_at);

alter table public.website_answers enable row level security;
alter table public.website_answer_events enable row level security;
alter table public.unanswered_questions enable row level security;
create policy admin_read on public.website_answers for select to authenticated using ((select public.is_admin()));
create policy admin_read on public.website_answer_events for select to authenticated using ((select public.is_admin()));
grant select on public.website_answers, public.website_answer_events to authenticated;

create function private.answer_fields(f jsonb) returns jsonb
language plpgsql immutable set search_path = ''
as $$
declare
  clean text;
  ways jsonb := '[]';
  w jsonb;
  btns jsonb := '[]';
begin
  if jsonb_typeof(f -> 'other_ways') = 'array' then
    for w in select x from jsonb_array_elements(f -> 'other_ways') x loop
      if jsonb_typeof(w) = 'string' then
        clean := btrim(replace(w #>> '{}', E'\r\n', E'\n'));
        if clean <> '' then ways := ways || to_jsonb(clean); end if;
      end if;
    end loop;
  end if;
  if jsonb_typeof(f -> 'buttons') = 'array' then
    for w in select x from jsonb_array_elements(f -> 'buttons') x loop
      if jsonb_typeof(w) = 'string' and w #>> '{}' <> 'none' then btns := btns || w; end if;
    end loop;
  end if;
  return jsonb_build_object(
    'question', btrim(replace(coalesce(f ->> 'question', ''), E'\r\n', E'\n')),
    'other_ways', ways,
    'answer', btrim(replace(coalesce(f ->> 'answer', ''), E'\r\n', E'\n')),
    'buttons', btns,
    'topic', coalesce(f ->> 'topic', ''),
    'suggested_order', f -> 'suggested_order',
    'active', coalesce(f -> 'active', 'true'));
end
$$;

create function private.answer_view(a public.website_answers) returns jsonb
language sql immutable set search_path = ''
as $$
  select jsonb_build_object('question', a.question, 'other_ways', to_jsonb(a.other_ways), 'answer', a.answer, 'buttons', to_jsonb(a.buttons),
    'topic', a.topic, 'suggested_order', to_jsonb(a.suggested_order), 'active', a.active)
$$;

create function private.answer_stale(a public.website_answers) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('result', 'stale', 'id', a.id, 'version', a.version) || coalesce((
    select jsonb_build_object('by', coalesce(x.display_name, 'Charis'), 'at', e.at)
    from public.website_answer_events e left join public.admins x on x.user_id = e.actor_id
    where e.answer_id = a.id order by e.id desc limit 1), '{}')
$$;

create function public.save_website_answer(id uuid, fields jsonb, expected_version int, from_text_key text default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  f jsonb := private.answer_fields(coalesce(fields, '{}'));
  q text := f ->> 'question';
  ans text := f ->> 'answer';
  ways text[] := array(select jsonb_array_elements_text(f -> 'other_ways'));
  btns text[] := array(select jsonb_array_elements_text(f -> 'buttons'));
  topic_in text := f ->> 'topic';
  order_in smallint;
  active_in boolean;
  errors jsonb := '{}';
  peek public.website_answers;
  c public.website_answers;
  adm public.admins;
  new_view jsonb;
  old_view jsonb;
  diff jsonb;
  now_at timestamptz;
  kind text;
begin
  if save_website_answer.id is null then perform private.refuse('id', 'required'); end if;
  if jsonb_typeof(f -> 'active') <> 'boolean' then perform private.refuse('active', 'invalid'); end if;
  active_in := (f ->> 'active')::boolean;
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

  perform pg_advisory_xact_lock(hashtextextended('answer:' || save_website_answer.id::text, 0));
  perform pg_advisory_xact_lock(hashtextextended('answer_key:' || private.answer_key(q), 0));
  select * into peek from public.website_answers x where x.id = save_website_answer.id;
  if order_in is not null or peek.suggested_order is not null then
    perform pg_advisory_xact_lock(hashtextextended('answer_suggested', 0));
  end if;
  if active_in and topic_in = 'distributors' then
    perform pg_advisory_xact_lock(hashtextextended('answer_distributors', 0));
  end if;
  adm := private.require_admin();

  select * into c from public.website_answers x where x.id = save_website_answer.id for update;
  new_view := jsonb_build_object('question', q, 'other_ways', to_jsonb(ways), 'answer', ans, 'buttons', to_jsonb(btns),
    'topic', topic_in, 'suggested_order', to_jsonb(order_in), 'active', active_in);
  if c.id is not null and private.answer_view(c) = new_view then
    if from_text_key is not null then delete from public.unanswered_questions u where u.text_key = from_text_key; end if;
    return jsonb_build_object('result', 'done', 'id', c.id, 'version', c.version);
  end if;
  if c.id is null and expected_version is not null then
    return jsonb_build_object('result', 'stale', 'id', save_website_answer.id, 'version', null);
  end if;
  if c.id is not null and c.version is distinct from expected_version then
    return private.answer_stale(c);
  end if;

  if q = '' then errors := errors || '{"question": "required"}';
  elsif char_length(q) not between 3 and 120 then errors := errors || '{"question": "length"}';
  elsif not private.no_prices(q) then errors := errors || '{"question": "no_prices"}';
  elsif not private.no_long_numbers(q) then errors := errors || '{"question": "no_long_numbers"}';
  elsif cardinality(private.answer_words(q)) = 0 then errors := errors || '{"question": "empty_phrase"}';
  elsif exists (select 1 from public.website_answers x where x.id <> save_website_answer.id and private.answer_key(x.question) = private.answer_key(q)) then
    errors := errors || '{"question": "duplicate"}';
  end if;
  if cardinality(ways) > 10 then errors := errors || '{"other_ways": "too_many"}';
  elsif exists (select 1 from unnest(ways) w where char_length(w) not between 2 and 80) then errors := errors || '{"other_ways": "length"}';
  elsif exists (select 1 from unnest(ways) w where not private.no_prices(w)) then errors := errors || '{"other_ways": "no_prices"}';
  elsif exists (select 1 from unnest(ways) w where not private.no_long_numbers(w)) then errors := errors || '{"other_ways": "no_long_numbers"}';
  elsif exists (select 1 from unnest(ways) w where cardinality(private.answer_words(w)) = 0) then errors := errors || '{"other_ways": "empty_phrase"}';
  end if;
  if ans = '' then errors := errors || '{"answer": "empty"}';
  elsif char_length(ans) > 600 then errors := errors || '{"answer": "length"}';
  elsif not private.no_prices(ans) then errors := errors || '{"answer": "no_prices"}';
  elsif not private.no_long_numbers(ans) then errors := errors || '{"answer": "no_long_numbers"}';
  end if;
  if cardinality(btns) > 2 or not (btns <@ private.answer_buttons()) then errors := errors || '{"buttons": "invalid"}';
  elsif cardinality(btns) = 2 and btns[1] = btns[2] then errors := errors || '{"buttons": "duplicate_button"}';
  end if;
  if topic_in not in ('distributors', 'supermarkets', 'products', 'buying', 'about', 'other') then errors := errors || '{"topic": "invalid"}'; end if;
  if order_in is not null and order_in not between 1 and 6 then
    errors := errors || '{"suggested_order": "invalid"}';
  elsif order_in is not null and active_in then
    if (select count(*) from public.website_answers x where x.id <> save_website_answer.id and x.active and x.suggested_order is not null) >= 6 then
      errors := errors || '{"suggested_order": "too_many_suggested"}';
    elsif exists (select 1 from public.website_answers x where x.id <> save_website_answer.id and x.active and x.suggested_order = order_in) then
      errors := errors || '{"suggested_order": "order_taken"}';
    end if;
  end if;
  if active_in and topic_in = 'distributors' and not errors ? 'topic'
    and (select count(*) from public.website_answers x where x.id <> save_website_answer.id and x.active and x.topic = 'distributors') >= 6 then
    errors := errors || '{"topic": "too_many_distributors"}';
  end if;
  perform private.refuse_fields(errors);

  now_at := private.clock_now();
  if c.id is null then
    insert into public.website_answers (id, question, other_ways, answer, buttons, topic, suggested_order, active, created_at, updated_at, created_by, updated_by)
    values (save_website_answer.id, q, ways, ans, btns, topic_in, order_in, active_in, now_at, now_at, adm.user_id, adm.user_id)
    returning * into c;
    insert into public.website_answer_events (answer_id, type, actor_id, at, changes)
    values (c.id, 'created', adm.user_id, now_at, private.outlet_diff('{}', new_view));
  else
    old_view := private.answer_view(c);
    diff := private.outlet_diff(old_view, new_view);
    kind := case when c.active and not active_in then 'switched_off' when not c.active and active_in then 'switched_on' else 'edited' end;
    update public.website_answers x set question = q, other_ways = ways, answer = ans, buttons = btns, topic = topic_in,
      suggested_order = order_in, active = active_in, version = x.version + 1, updated_at = now_at, updated_by = adm.user_id
    where x.id = c.id returning * into c;
    insert into public.website_answer_events (answer_id, type, actor_id, at, changes) values (c.id, kind, adm.user_id, now_at, diff);
  end if;
  if from_text_key is not null then delete from public.unanswered_questions u where u.text_key = from_text_key; end if;
  return jsonb_build_object('result', 'done', 'id', c.id, 'version', c.version);
end
$$;

insert into public.website_answers (id, question, other_ways, answer, buttons, topic, show_products, suggested_order, active, created_at, updated_at)
select v.id::uuid, v.question, v.other_ways, v.answer, v.buttons, v.topic, v.show_products, v.suggested_order::smallint, true, private.clock_now(), private.clock_now()
from (values
  ('00000000-0000-4000-8000-000000000001', 'Tell me about being a distributor', array['become a distributor', 'what is a distributor', 'apply', 'register', 'sign up', 'registration', 'joining fee', 'cost to join', 'sign in', 'log in']::text[], 'A Charis distributor buys Charis Foods products directly from us at distributor prices and sells them on in their area, or earns by bringing Charis to supermarkets. You can do either, or both. Anyone can become one: apply, and once Charis approves you, all you need to do is order and pay, or introduce us to a supermarket. Registering online is free. Charis reviews every application, and once you''re approved you can see prices and place orders in your distributor account. If you buy and resell, your account becomes active once you''ve placed and paid for your first order.', array['become_distributor', 'distributor_sign_in']::text[], 'distributors', false, 1),
  ('00000000-0000-4000-8000-000000000002', 'Can I buy in quantity and resell?', array['buy in bulk', 'buy wholesale', 'resell', 'buy and resell']::text[], 'Yes, that''s what distributors do. Once approved, you order at distributor prices and resell at your own price. Each product has a minimum order, which you''ll see when you order. You pay by bank transfer using your invoice, upload your receipt, and we confirm the payment. Prices are shown only to approved distributors.', array['become_distributor']::text[], 'distributors', false, 2),
  ('00000000-0000-4000-8000-000000000003', 'If I introduce a supermarket, do I make money?', array['introduce a supermarket', 'middleman', 'earn from supermarkets', 'make money']::text[], 'Yes. Register and be approved as a distributor first. Then call Charis to tell us about the supermarket and agree a deal with us. Once the supermarket''s first orders come in, we link that branch to you, and you earn on every new order Charis takes from it after that, while the branch stays linked to you and your account is open.', array['contact', 'distributors_page']::text[], 'distributors', false, 3),
  ('00000000-0000-4000-8000-000000000004', 'How do I get paid for a supermarket I introduce?', array['how do I get paid', 'how much do I earn', 'how much do I receive', 'earnings', 'payout']::text[], 'For each order to a branch linked to you, you earn (supermarket price minus distributor price) times the quantity invoiced, for each product sold above the distributor price, less the part of the delivery charge Charis sets for you. Your earnings are due once the supermarket has paid that invoice in full. Charis then calls you on the number it has confirmed with you, and pays your share by bank transfer, cash or cheque. See earnings under "My supermarkets" and payouts under "Payouts". If fewer goods are delivered or some are returned, your earnings go down.', array['distributors_page']::text[], 'distributors', false, null),
  ('00000000-0000-4000-8000-000000000005', 'How long does delivery take?', array['delivery time', 'when will my order arrive', 'how fast is delivery']::text[], 'For distributor orders, delivery is at least 7 days after we confirm your payment, depending on where you are and how much you order, so we advise ordering early. Supermarkets agree delivery dates with Charis.', array['become_distributor']::text[], 'distributors', false, 4),
  ('00000000-0000-4000-8000-000000000006', 'Is there a minimum order?', array['minimum quantity', 'smallest order', 'how much do I need to order']::text[], 'For distributor orders, yes. Each product has a minimum order, which you''ll see in your distributor account when you order. Supermarkets agree quantities with Charis.', array['become_distributor']::text[], 'distributors', false, null),
  ('00000000-0000-4000-8000-000000000007', 'How do I pay?', array['payment', 'bank transfer', 'pay for my order', 'paid for my order']::text[], 'For distributor orders: when you place an order you get an invoice with Charis''s bank details. Pay by bank transfer, putting your dealer reference and invoice number in the transfer narration (both are on your invoice), then upload your receipt in your account. We check our bank and confirm your payment. Supermarkets pay as agreed with Charis.', array['distributor_sign_in']::text[], 'buying', false, null),
  ('00000000-0000-4000-8000-000000000008', 'Do you deliver to my state?', array['do you deliver', 'delivery areas', 'which states']::text[], 'When you register, choose your state and your city or LGA, and we''ll confirm whether we deliver there.', array['become_distributor']::text[], 'buying', false, null),
  ('00000000-0000-4000-8000-000000000009', 'I own a supermarket. How can I stock Charis?', array['stock Charis', 'supply my store', 'stock my shop']::text[], 'Tell us about your store using the Supermarket form on our Contact page, and we''ll call you to agree products and quantities.', array['contact_supermarket', 'supermarkets_page']::text[], 'supermarkets', false, 5),
  ('00000000-0000-4000-8000-000000000010', 'What products do you make?', array['what do you sell', 'your products', 'products']::text[], 'Here are the Charis Foods products. Tap one to see more.', array['contact']::text[], 'products', true, null),
  ('00000000-0000-4000-8000-000000000011', 'Where can I buy Charis Foods?', array['where to buy', 'find a shop', 'stores near me', 'where is Charis sold', 'which supermarket sells']::text[], 'Find supermarkets and stores that sell Charis Foods, by town or state, on our Where To Buy page.', array['where_to_buy']::text[], 'about', false, 6),
  ('00000000-0000-4000-8000-000000000012', 'How do I contact Charis?', array['contact', 'phone number', 'talk to someone']::text[], 'Use the Contact page to send us a message, or call or email us using the details there.', array['contact']::text[], 'about', false, null)
) v(id, question, other_ways, answer, buttons, topic, show_products, suggested_order);

insert into public.website_answer_events (answer_id, type, actor_id, at, changes)
select a.id, 'created', null, a.created_at, private.outlet_diff('{}', private.answer_view(a)) from public.website_answers a order by a.id;

create function public.website_answers() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  rows jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'question', a.question, 'other_ways', to_jsonb(a.other_ways), 'answer', a.answer,
    'buttons', to_jsonb(a.buttons), 'topic', a.topic, 'show_products', a.show_products, 'suggested_order', a.suggested_order)
    order by a.suggested_order nulls last, a.question), '[]')
  into rows from public.website_answers a where a.active;
  perform set_config('response.headers', '[{"Cache-Control": "public, max-age=300"}]', true);
  return rows;
end
$$;

create function private.unanswered_old(now_at timestamptz) returns timestamptz
language sql immutable set search_path = ''
as $$
  select now_at - interval '90 days'
$$;

create function public.record_unanswered(q text) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  now_at timestamptz := private.clock_now();
  t text;
  k text;
  oldest timestamptz;
begin
  if q is null then return jsonb_build_object('result', 'done'); end if;
  t := left(q, 200);
  k := private.answer_key(t);
  if char_length(k) < 3
    or regexp_replace(t, '(?<=[0-9])[\s./,()+-]+(?=[0-9])', '', 'g') ~ '[0-9]{7,}'
    or t ~ '[^\s@]+@[^\s@]+\.[^\s@]+'
  then
    return jsonb_build_object('result', 'done');
  end if;
  select min(u.first_at) into oldest from public.unanswered_questions u;
  if oldest is not null and oldest <= private.unanswered_old(now_at) then
    delete from public.unanswered_questions u where u.first_at <= private.unanswered_old(now_at);
  end if;
  update public.unanswered_questions u set times = u.times + 1, last_at = now_at where u.text_key = k;
  if found then return jsonb_build_object('result', 'done'); end if;
  if (select count(*) from public.unanswered_questions) >= 5000 then return jsonb_build_object('result', 'done'); end if;
  perform pg_advisory_xact_lock(hashtextextended('unanswered_insert', 0));
  if not exists (select 1 from public.unanswered_questions u where u.text_key = k)
    and (select count(*) from public.unanswered_questions) >= 5000 then
    return jsonb_build_object('result', 'done');
  end if;
  insert into public.unanswered_questions (text_key, text, times, first_at, last_at) values (k, t, 1, now_at, now_at)
  on conflict (text_key) do update set times = public.unanswered_questions.times + 1, last_at = now_at;
  return jsonb_build_object('result', 'done');
end
$$;

create function public.admin_unanswered_questions(count_only boolean default false) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  now_at timestamptz := private.clock_now();
  kept int;
begin
  perform private.require_admin();
  delete from public.unanswered_questions u where u.first_at <= private.unanswered_old(now_at);
  select count(*) into kept from public.unanswered_questions;
  if coalesce(count_only, false) then return jsonb_build_object('count', kept); end if;
  return jsonb_build_object('count', kept, 'rows', coalesce((
    select jsonb_agg(jsonb_build_object('text_key', r.text_key, 'text', r.text, 'times', r.times, 'first_at', r.first_at, 'last_at', r.last_at)
      order by r.times desc, r.last_at desc, r.text_key)
    from (select * from public.unanswered_questions u order by u.times desc, u.last_at desc, u.text_key limit 500) r), '[]'));
end
$$;

create function public.dismiss_unanswered(text_key text) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
begin
  perform private.require_admin();
  delete from public.unanswered_questions u where u.text_key = dismiss_unanswered.text_key;
  return jsonb_build_object('result', 'done');
end
$$;

create function public.dismiss_unanswered_older(days int) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  gone int;
begin
  perform private.require_admin();
  if days is null or days not between 0 and 90 then perform private.refuse('days', 'invalid'); end if;
  delete from public.unanswered_questions u where u.last_at <= private.clock_now() - make_interval(days => days);
  get diagnostics gone = row_count;
  return jsonb_build_object('result', 'done', 'count', gone);
end
$$;

create function public.answer_unanswered(text_key text) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  t text;
begin
  perform private.require_admin();
  select u.text into t from public.unanswered_questions u
  where u.text_key = answer_unanswered.text_key and u.first_at > private.unanswered_old(private.clock_now());
  if t is null then return jsonb_build_object('result', 'gone'); end if;
  return jsonb_build_object('result', 'done', 'text', left(t, 120));
end
$$;

create view public.admin_website_answers with (security_invoker = true) as
  select a.id, a.question, a.other_ways, a.answer, a.buttons, a.topic, a.show_products, a.suggested_order, a.active, a.version,
    a.created_at, a.updated_at,
    (select e.at from public.website_answer_events e where e.answer_id = a.id order by e.id desc limit 1) as last_changed_at,
    (select coalesce(x.display_name, 'Charis') from public.website_answer_events e left join public.admins x on x.user_id = e.actor_id
      where e.answer_id = a.id order by e.id desc limit 1) as last_changed_by
  from public.website_answers a
  where (select public.is_admin());

create view public.admin_website_answer_events with (security_invoker = true) as
  select e.id, e.answer_id, e.type, e.actor_id, coalesce(x.display_name, 'Charis') as actor_name, e.at, e.changes
  from public.website_answer_events e left join public.admins x on x.user_id = e.actor_id
  where (select public.is_admin());

grant select on public.admin_website_answers, public.admin_website_answer_events to authenticated;

grant execute on function
  public.save_website_answer(uuid, jsonb, int, text),
  public.admin_unanswered_questions(boolean),
  public.dismiss_unanswered(text),
  public.dismiss_unanswered_older(int),
  public.answer_unanswered(text)
to authenticated;
grant execute on function public.website_answers() to anon, authenticated;
grant execute on function public.record_unanswered(text) to anon;
