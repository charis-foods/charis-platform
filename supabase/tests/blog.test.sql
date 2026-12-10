begin;
\ir helpers/world.psql

create function pg_temp.call(who text, q text) returns jsonb language sql as $$
  select case when r is null then 'null'::jsonb when r like 'ERR %' then jsonb_build_object('error', r) else r::jsonb end from (select pg_temp.as_person(who, q) r) x
$$;
create function pg_temp.anon(q text) returns jsonb language sql as $$
  select case when r is null then 'null'::jsonb when r like 'ERR %' then jsonb_build_object('error', r) else r::jsonb end from (select pg_temp.run_as('anon', null, q) r) x
$$;
create function pg_temp.err(r jsonb) returns text language sql as $$ select substring(r ->> 'error' from '\{.*\}') $$;
create function pg_temp.u(n int) returns uuid language sql as $$ select format('20000000-0000-4000-8000-%s', lpad(n::text, 12, '0'))::uuid $$;
create function pg_temp.v(id uuid) returns int language sql as $$ select version from public.blog_posts where id = $1 $$;
create function pg_temp.events(id uuid) returns int language sql as $$ select count(*)::int from public.blog_post_events where post_id = $1 $$;
create function pg_temp.snap(id uuid) returns text language sql as $$
  select coalesce((select to_jsonb(p)::text from public.blog_posts p where p.id = $1), 'none') || ' events ' || pg_temp.events($1)
$$;
create function pg_temp.pic(card boolean default true, ext text default 'jpg') returns text language plpgsql as $$
declare
  n uuid := gen_random_uuid();
begin
  insert into storage.objects (bucket_id, name) values ('blog-images', 'posts/' || n || '.' || ext);
  if card then insert into storage.objects (bucket_id, name) values ('blog-images', 'posts/' || n || '-card.' || ext); end if;
  return 'posts/' || n || '.' || ext;
end $$;
create function pg_temp.f(title text, summary text default null, body text default null, cover text default null, alt text default null, author uuid default null, topic text default null) returns jsonb language sql as $$
  select jsonb_build_object('title', title, 'summary', summary, 'body', body, 'cover_path', cover, 'cover_alt', alt, 'author_id', author, 'topic', topic)
$$;
create function pg_temp.full(title text, author text default 'staff', topic text default 'recipes', body text default null) returns jsonb language sql as $$
  select pg_temp.f(title, 'A short summary of the post.', coalesce(body, repeat('Oats make a good breakfast. ', 8)), pg_temp.pic(), 'A bowl of oats', pg_temp.person(author), topic)
$$;
create function pg_temp.save(id uuid, fields jsonb, v int default null, who text default 'staff') returns jsonb language sql as $$
  select pg_temp.call(who, format('select public.save_blog_post(%L, %L, %L)::text', id, fields, v))
$$;
create function pg_temp.act(fn text, id uuid, v int default null, who text default 'staff') returns jsonb language sql as $$
  select pg_temp.call(who, format('select public.%I(%L, %L)::text', fn, id, coalesce(v, pg_temp.v(id))))
$$;
create function pg_temp.live(id uuid, title text, author text default 'staff', topic text default 'recipes', body text default null) returns uuid language plpgsql as $$
declare
  r jsonb;
begin
  r := pg_temp.save(id, pg_temp.full(title, author, topic, body));
  if r ->> 'result' <> 'done' then raise exception 'not saved: %', r; end if;
  r := pg_temp.act('publish_blog_post', id);
  if r ->> 'result' <> 'done' then raise exception 'not published: %', r; end if;
  return id;
end $$;
create function pg_temp.author(who text, fields jsonb, v int default null) returns jsonb language sql as $$
  select pg_temp.call(who, format('select public.save_blog_author(%L, %L)::text', fields, v))
$$;
create function pg_temp.a(name text, role text default '', bio text default '', photo text default null) returns jsonb language sql as $$
  select jsonb_build_object('name', name, 'role_title', role, 'bio', bio, 'photo_path', photo)
$$;
create function pg_temp.slug_of(who text) returns text language sql as $$ select slug from public.blog_authors where user_id = pg_temp.person(who) $$;
create function pg_temp.av(who text) returns int language sql as $$ select version from public.blog_authors where user_id = pg_temp.person(who) $$;

select is(pg_temp.author('staff', pg_temp.a('Ada Obi', 'Head cook', 'Ada writes our recipes.')) ->> 'result', 'done', 'staff save their blog profile');
select is(pg_temp.slug_of('staff'), 'ada-obi', 'the author address is made from the name');
select is(pg_temp.author('staff', pg_temp.a('Ada Obi', 'Head cook', 'Ada writes our recipes.')) ->> 'version', '1', 'saving it again unchanged is done with the same version');
select is((select count(*)::int from public.blog_author_events where user_id = pg_temp.person('staff')), 1, 'and writes one created event');
select is(pg_temp.author('staff', pg_temp.a('Ada Okafor', 'Head cook', 'Ada writes our recipes.'), 1) ->> 'version', '2', 'a rename adds one to the version');
select is(pg_temp.slug_of('staff'), 'ada-okafor', 'and the address follows the name before any post is live');
select is((select changes -> 'name' from public.blog_author_events where user_id = pg_temp.person('staff') and type = 'edited'), '{"after": "Ada Okafor", "before": "Ada Obi"}'::jsonb, 'the edit keeps the name before and after');
select is(pg_temp.author('staff', pg_temp.a('Ada Obi'), 1) ->> 'result', 'stale', 'an old version is stale');
select is(pg_temp.author('staff', pg_temp.a('Ada Obi'), 1) ->> 'by_me', 'true', 'and says the caller made the last change');
select is(pg_temp.author('staff2', pg_temp.a('Bola Ade', 'Sales')) ->> 'result', 'done', 'a second admin saves their own profile');
select is(pg_temp.slug_of('staff2'), 'bola-ade', 'with its own address');
select is(pg_temp.author('enrolling', pg_temp.a('Chi Eze')) ->> 'error', 'ERR not_allowed', 'a person still enrolling cannot have a profile');
select is(pg_temp.author(who, pg_temp.a('Chi Eze')) ->> 'error', 'ERR not_allowed', who || ' cannot save a profile') from unnest(array['approved', 'pending', 'nobody', 'removed', 'ended']) who;

select is(pg_temp.err(pg_temp.author('staff2', pg_temp.a(n), pg_temp.av('staff2'))), e, 'a name of ' || coalesce(char_length(n), 0) || ' characters is refused')
from (values (null, '{"name": "required"}'), ('B', '{"name": "too_short"}'), (repeat('b', 61), '{"name": "too_long"}')) x(n, e);
select is(pg_temp.author('staff2', pg_temp.a('Bo'), pg_temp.av('staff2')) ->> 'result', 'done', 'a name of 2 characters is allowed');
select is(pg_temp.author('staff2', pg_temp.a(repeat('b', 60)), pg_temp.av('staff2')) ->> 'result', 'done', 'a name of 60 characters is allowed');
select is(pg_temp.err(pg_temp.author('staff2', pg_temp.a('Bola Ade', repeat('r', 61)), pg_temp.av('staff2'))), '{"role_title": "too_long"}', 'a role of 61 characters is refused');
select is(pg_temp.err(pg_temp.author('staff2', pg_temp.a('Bola Ade', '', repeat('b', 301)), pg_temp.av('staff2'))), '{"bio": "too_long"}', 'a bio of 301 characters is refused');
select is(pg_temp.author('staff2', pg_temp.a('Bola Ade', repeat('r', 60), repeat('b', 300)), pg_temp.av('staff2')) ->> 'result', 'done', 'a role of 60 and a bio of 300 are allowed');
select is(pg_temp.err(pg_temp.author('staff2', pg_temp.a(n, r, b), pg_temp.av('staff2'))), e, 'refused in a profile: ' || n || ' / ' || r || ' / ' || b)
from (values ('Bola @bolaade', '', '', '{"name": "no_contact"}'), ('Bola Ade', 'bola@example.com', '', '{"role_title": "no_contact"}'),
  ('Bola Ade', '', 'Call 0803 123 4567', '{"bio": "no_long_numbers"}'), ('Bola Ade', '', 'Sells 5000 each', '{"bio": "no_prices"}'),
  ('Bola Ade', '', 'Follow @bola_ade', '{"bio": "no_contact"}')) x(n, r, b, e);
select is(pg_temp.err(pg_temp.author('staff2', pg_temp.a('Bola Ade', '', '', p), pg_temp.av('staff2'))), '{"photo_path": "bad_picture"}', 'a photo at ' || p || ' is refused')
from (select 'authors/' || pg_temp.person('staff') || '/' || gen_random_uuid() || '.jpg' union all select 'posts/' || gen_random_uuid() || '.jpg'
  union all select 'authors/' || pg_temp.person('staff2') || '/' || gen_random_uuid() || '.gif') x(p);
select is(pg_temp.author('staff2', pg_temp.a('Bola Ade', 'Sales', '', 'authors/' || pg_temp.person('staff2') || '/' || gen_random_uuid() || '.jpg'), pg_temp.av('staff2')) ->> 'result', 'done', 'a photo in their own folder is allowed');
select is(pg_temp.slug_of('staff2'), 'bola-ade', 'the address followed every rename');
select is(pg_temp.author('staff2', pg_temp.a('Crème Brûlée'), pg_temp.av('staff2')) ->> 'result', 'done', 'a name with accents is saved');
select is(pg_temp.slug_of('staff2'), 'creme-brulee', 'and its address has no accents');
select is(pg_temp.author('staff2', pg_temp.a('Adébáyọ̀ Ọlá'), pg_temp.av('staff2')) ->> 'result', 'done', 'a Yoruba name with tone marks is saved');
select is(pg_temp.slug_of('staff2'), 'adebayo-ola', 'and its address has plain letters');
select is(pg_temp.author('staff2', pg_temp.a('Ada Okafor'), pg_temp.av('staff2')) ->> 'result', 'done', 'two authors may share a name');
select is(pg_temp.slug_of('staff2'), 'ada-okafor-2', 'and the second address gets -2');
select is(pg_temp.author('staff2', pg_temp.a('Bola Ade'), pg_temp.av('staff2')) ->> 'result', 'done', 'staff2 goes back to Bola Ade');
select is(pg_temp.call('staff', 'select public.my_blog_author()::text') ->> 'name', 'Ada Okafor', 'my_blog_author returns the caller''s own profile');
select is(pg_temp.call('staff', 'select public.my_blog_author()::text') ?& array['user_id', 'name', 'slug', 'slug_fixed', 'role_title', 'bio', 'photo_path', 'version'], true, 'with its fields');

insert into public.blog_authors (user_id, name, slug, created_at, updated_at) values (pg_temp.person('removed'), 'Former Writer', 'former-writer', now(), now());
insert into public.blog_authors (user_id, name, slug, created_at, updated_at) values (pg_temp.person('ended'), 'Chi Eze', 'chi-eze', now(), now());
select is((select string_agg(x ->> 'name', ',' order by x ->> 'name') from jsonb_array_elements(pg_temp.call('staff', 'select public.admin_blog_author_choices()::text')) x),
  'Ada Okafor,Bola Ade,Chi Eze', 'the Author list has the active admins with a profile, not a removed admin');

select is(pg_temp.save(pg_temp.u(1), pg_temp.full('Akamu for two', 'staff2')) ->> 'result', 'done', 'a post by a colleague is saved');
select is(pg_temp.act('publish_blog_post', pg_temp.u(1)) ->> 'result', 'done', 'and published');
select is((select slug_fixed from public.blog_authors where user_id = pg_temp.person('staff2')), true, 'the author''s address is fixed once their post is live');
select is(pg_temp.author('staff2', pg_temp.a('Bola Ade Okoro'), pg_temp.av('staff2')) ->> 'result', 'done', 'they rename themselves');
select is(pg_temp.slug_of('staff2'), 'bola-ade', 'and the address stays');
select is(pg_temp.act('unpublish_blog_post', pg_temp.u(1)) ->> 'result', 'done', 'the post is taken down');
select is(pg_temp.save(pg_temp.u(1), (select private.blog_post_view(p) || jsonb_build_object('author_id', pg_temp.person('staff')) from public.blog_posts p where p.id = pg_temp.u(1)), pg_temp.v(pg_temp.u(1))) ->> 'result', 'done', 'its author is changed while taken down');
select is((select slug_fixed from public.blog_authors where user_id = pg_temp.person('staff')), false, 'which fixes nothing yet');
select is(pg_temp.act('publish_blog_post', pg_temp.u(1)) ->> 'result', 'done', 'it is published again');
select is((select slug_fixed from public.blog_authors where user_id = pg_temp.person('staff')), true, 'and the new author''s address is fixed');
select is(pg_temp.save(pg_temp.u(1), (select private.blog_post_view(p) || jsonb_build_object('author_id', pg_temp.person('ended')) from public.blog_posts p where p.id = pg_temp.u(1)), pg_temp.v(pg_temp.u(1))) ->> 'result', 'done', 'a live post''s author is changed');
select is((select slug_fixed from public.blog_authors where user_id = pg_temp.person('ended')), true, 'and that author''s address is fixed at once');

update public.admins set status = 'removed' where user_id = pg_temp.person('ended');
select is(pg_temp.save(pg_temp.u(1), (select private.blog_post_view(p) || '{"title": "Akamu for two people"}' from public.blog_posts p where p.id = pg_temp.u(1)), pg_temp.v(pg_temp.u(1))) ->> 'result', 'done', 'a post whose author was removed keeps that author on a save');
select is(pg_temp.err(pg_temp.save(pg_temp.u(2), pg_temp.f('New post', author => pg_temp.person('ended')))), '{"author_id": "not_allowed"}', 'a removed admin cannot be chosen as a new author');
select is(pg_temp.err(pg_temp.save(pg_temp.u(2), pg_temp.f('New post', author => pg_temp.person('removed')))), '{"author_id": "not_allowed"}', 'nor can an older removed admin');
select is(pg_temp.err(pg_temp.save(pg_temp.u(2), pg_temp.f('New post', author => pg_temp.person('approved')))), '{"author_id": "not_allowed"}', 'nor a person with no profile');
select is(pg_temp.err(pg_temp.save(pg_temp.u(2), pg_temp.f('New post', author => null) || '{"author_id": "not a uuid"}')), '{"author_id": "not_allowed"}', 'nor something that is not an id');
select is((select string_agg(x ->> 'name', ',' order by x ->> 'name') from jsonb_array_elements(pg_temp.call('staff', 'select public.admin_blog_author_choices()::text')) x),
  'Ada Okafor,Bola Ade Okoro', 'the removed admin leaves the Author list');
select is(pg_temp.anon(format('select public.blog_post(%L)::text', (select slug from public.blog_posts where id = pg_temp.u(1)))) -> 'author' ->> 'name', 'Chi Eze', 'their live post still shows their name');

select is(pg_temp.save(pg_temp.u(10), pg_temp.f('Akamu at home')) ->> 'slug', 'akamu-at-home', 'a draft needs only a title, and its address is made from it');
select is(pg_temp.save(pg_temp.u(10), pg_temp.f('Akamu at home')) ->> 'version', '1', 'a repeated create with the same fields is done');
select is(pg_temp.events(pg_temp.u(10)), 1, 'with one created event');
select is(pg_temp.save(pg_temp.u(10), pg_temp.f('Akamu at home'), who => 'staff2') ->> 'result', 'stale', 'the same create by another admin is stale');
select is(pg_temp.save(pg_temp.u(10), pg_temp.f('Akamu at home again')) ->> 'result', 'stale', 'a repeated create with other fields is stale');
select is(pg_temp.save(pg_temp.u(10), pg_temp.f('Akamu at home today'), 1) ->> 'slug', 'akamu-at-home-today', 'the address follows the title while a draft');
select is((select changes from public.blog_post_events where post_id = pg_temp.u(10) and type = 'edited'),
  '{"slug": {"after": "akamu-at-home-today", "before": "akamu-at-home"}, "title": {"after": "Akamu at home today", "before": "Akamu at home"}}'::jsonb, 'the edit keeps before and after');
select is(pg_temp.save(pg_temp.u(11), pg_temp.f('Akamu at home today')) ->> 'slug', 'akamu-at-home-today-2', 'a second post with the same title gets -2');
select is(pg_temp.save(pg_temp.u(12), pg_temp.f('Blog')) ->> 'slug', 'post-' || left(pg_temp.u(12)::text, 8), 'a reserved word becomes post- and the id');
select is(pg_temp.save('31000000-0000-4000-8000-000000000013', pg_temp.f('Hi!')) ->> 'slug', 'post-31000000', 'a 2-letter address becomes post- and the id');
select is(pg_temp.save('20000000-0000-4000-8000-0000000000ff', pg_temp.f('New')) ->> 'slug', 'post-20000000-2', 'and gets -2 when that is taken');
select is(pg_temp.save(pg_temp.u(14), pg_temp.f('Ada')) ->> 'slug', 'ada', 'a 3-letter address is kept');
select is(pg_temp.save(pg_temp.u(15), pg_temp.f(repeat('Plantain ', 10))) ->> 'slug', btrim(repeat('plantain-', 9), '-'), 'an 81-character address is cut to 80 at a hyphen');
select is(pg_temp.save(pg_temp.u(16), pg_temp.f('Crème brûlée & you')) ->> 'slug', 'creme-brulee-and-you', 'accents are removed and & is "and"');
select is(pg_temp.save(pg_temp.u(17), pg_temp.f('Mum''s best: oats, eggs (2) & tea!')) ->> 'slug', 'mums-best-oats-eggs-2-and-tea', 'apostrophes go and other marks become one hyphen');

select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f(t))), e, 'a title of ' || coalesce(char_length(t), 0) || ' characters is refused')
from (values (null, '{"title": "required"}'), ('  ', '{"title": "required"}'), ('ab', '{"title": "too_short"}'), (repeat('t', 91), '{"title": "too_long"}')) x(t, e);
select is(pg_temp.save(gen_random_uuid(), pg_temp.f(t)) ->> 'result', 'done', 'a title of ' || char_length(t) || ' characters is allowed') from unnest(array['abc', repeat('t', 90), repeat('u', 90) || '   ']) t;
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('Summary test', repeat('s', 201)))), '{"summary": "too_long"}', 'a summary of 201 characters is refused');
select is(pg_temp.save(gen_random_uuid(), pg_temp.f('Summary test', s)) ->> 'result', 'done', 'a summary of ' || char_length(s) || ' characters is allowed in a draft') from unnest(array['s', repeat('s', 9), repeat('s', 10), repeat('s', 200)]) s;
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('Cover test', alt => repeat('c', 151)))), '{"cover_alt": "too_long"}', 'a cover description of 151 characters is refused');
select is(pg_temp.save(gen_random_uuid(), pg_temp.f('Cover test', alt => a)) ->> 'result', 'done', 'a cover description of ' || char_length(a) || ' characters is allowed in a draft') from unnest(array['a', 'ab', 'abc', repeat('c', 150)]) a;
select is(pg_temp.save(pg_temp.u(60), pg_temp.full('Short summary') || '{"summary": "Too short"}') ->> 'result', 'done', 'a draft with a 9-character summary is saved');
select is(pg_temp.err(pg_temp.act('publish_blog_post', pg_temp.u(60))), '{"summary": "too_short"}', 'but cannot be published');
select is(pg_temp.save(pg_temp.u(61), pg_temp.full('Short cover description') || '{"cover_alt": "ab"}') ->> 'result', 'done', 'a draft with a 2-character cover description is saved');
select is(pg_temp.err(pg_temp.act('publish_blog_post', pg_temp.u(61))), '{"cover_alt": "too_short"}', 'but cannot be published');
select is(pg_temp.live(pg_temp.u(62), 'Live minimums'), pg_temp.u(62), 'a live post for the minimums');
select is(pg_temp.err(pg_temp.save(pg_temp.u(62), (select private.blog_post_view(p) || jsonb_build_object(k, v) from public.blog_posts p where p.id = pg_temp.u(62)), pg_temp.v(pg_temp.u(62)))), e, 'a live post''s save refuses a short ' || k)
from (values ('summary', 'Too short', '{"summary": "too_short"}'), ('cover_alt', 'ab', '{"cover_alt": "too_short"}')) x(k, v, e);
select is(pg_temp.act('unpublish_blog_post', pg_temp.u(62)) ->> 'result', 'done', 'taken down');
select is(pg_temp.err(pg_temp.save(pg_temp.u(62), (select private.blog_post_view(p) || '{"summary": "Too short"}' from public.blog_posts p where p.id = pg_temp.u(62)), pg_temp.v(pg_temp.u(62)))), '{"summary": "too_short"}', 'and so does a taken down post''s save');
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('Body test', body => repeat('b', 20001)))), '{"body": "too_long"}', 'a post of 20,001 characters is refused');
select is(pg_temp.save(gen_random_uuid(), pg_temp.f('Body test', body => repeat('b', 20000))) ->> 'result', 'done', 'a post of 20,000 characters is allowed');
select is(pg_temp.save(gen_random_uuid(), pg_temp.f('Body test', body => repeat('b', 19998) || E'\r\n' || 'b')) ->> 'result', 'done', 'a line break counts as one character');
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('Topic test', topic => 'sports'))), '{"topic": "invalid"}', 'an unknown topic is refused');
select is(pg_temp.save(gen_random_uuid(), pg_temp.f('Topic test ' || t, topic => t)) ->> 'result', 'done', 'the topic ' || t || ' is allowed') from unnest(private.blog_topics()) t;
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('Cover path test', cover => c))), '{"cover_path": "bad_picture"}', 'a cover at ' || c || ' is refused')
from unnest(array['https://example.com/a.jpg', 'posts/../a.jpg', 'posts/' || upper(gen_random_uuid()::text) || '.jpg', 'posts/' || gen_random_uuid() || '.jpeg', 'posts/' || gen_random_uuid() || '-card.jpg']) c;
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f(t, s, b, alt => a))), e, 'refused: ' || e)
from (values ('Write to ada@example.com', null, null, null, '{"title": "no_contact"}'), ('Handle test', 'Follow @charisfoodng today', null, null, '{"summary": "no_contact"}'),
  ('Handle test', null, null, 'Photo by @charisfoodng', '{"cover_alt": "no_contact"}'), ('Handle test', null, 'Write to ada@example.com today.', null, '{"body": "no_contact"}'),
  ('Handle test', null, 'Follow @charisfoodng today.', null, '{"body": "no_contact"}'), ('Price test 5000 each', null, null, null, '{"title": "no_prices"}'),
  ('Number test', 'Call us on 0803 123 4567', null, null, '{"summary": "no_long_numbers"}'), ('Date test', null, 'Made on 06/12/2026.', null, '{"body": "no_long_numbers"}')) x(t, s, b, a, e);
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('Link test', body => b))), '{"body": "bad_link"}', 'refused as a bad link: ' || b)
from unnest(array['[x](http://example.com)', '[x](javascript:void)', '[x](//evil.com)', '[x](mailto:a)']) b;
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('Link test', body => b))), '{"body": "contact_link"}', 'refused as a contact link: ' || b)
from unnest(array['[x](https://wa.me/1)', '[x](https://x@wa.me/1)', '[x](https://wa.me@evil.com/)', '[x](https://user:pw@api.whatsapp.com/send)', '[x](https://wa.me./123)',
  '[x](https://api.whatsapp.com./send?phone=1)', '[x](https://web.whatsapp.com/send?phone=1)', '[x](https://whatsapp.com/send?phone=1)', '[x](https://wa.link/abc)',
  '[x](https://chat.whatsapp.com/AbC123)', '[x](https://WWW.WhatsApp.com/x)', '[x](https://user@example.com/)']) b;
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('Picture test', body => 'See ![A bowl](posts/' || gen_random_uuid() || '.jpg) here.'))), '{"body": "bad_picture"}', 'a picture in the middle of a line is refused');
select is(pg_temp.save(gen_random_uuid(), pg_temp.f('Link test', body => '[Where To Buy](/where) and [the BBC](https://www.bbc.co.uk/food/oats)')) ->> 'result', 'done', 'a site path and an https link are allowed');
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('Picture test', body => '![A bowl](' || p || ')'))), '{"body": "bad_picture"}', 'a picture at ' || p || ' is refused')
from unnest(array['https://example.com/a.jpg', 'posts/../x.jpg', 'posts/' || upper(gen_random_uuid()::text) || '.jpg', 'posts/' || gen_random_uuid() || '.jpeg']) p;
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('Picture test', body => '![](posts/' || gen_random_uuid() || '.jpg)'))), '{"body": "bad_picture"}', 'a picture with no description is refused');
select is(pg_temp.save(gen_random_uuid(), pg_temp.f('Ten pictures', body => (select string_agg('![Picture ' || n || '](posts/' || gen_random_uuid() || '.jpg)', E'\n') from generate_series(1, 10) n))) ->> 'result', 'done',
  'ten pictures with random ids pass the number check');
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('Eleven pictures', body => (select string_agg('![Picture ' || n || '](posts/' || gen_random_uuid() || '.jpg)', E'\n') from generate_series(1, 11) n)))), '{"body": "too_many_pictures"}',
  'eleven pictures are refused');
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('Phone test', body => E'Call 0803 123 4567\n![Our shop](posts/' || gen_random_uuid() || '.jpg)'))), '{"body": "no_long_numbers"}', 'a phone number beside a picture is refused');
select is(pg_temp.save(gen_random_uuid(), pg_temp.f('Marks test', body => b)) ->> 'result', 'done', 'marks do not trip the text rules: ' || replace(b, E'\n', ' / '))
from unnest(array['## 1. Overnight oats', '### 2. Soak them', '1. Blend it', E'1. Blend it\n2. Pour it', '- 3 cups of water', '> 4. Eat slowly', '**5.** Serve', '## **1.** Start']) b;
select is(pg_temp.err(pg_temp.save(gen_random_uuid(), pg_temp.f('Marks test', body => b))), '{"body": "no_prices"}', 'a price is still refused under a mark: ' || b)
from unnest(array['## Price #500', '- 500 naira a carton', '> N500', '# 500 people came.']) b;
select is(private.blog_visible_text(E'## 1. Overnight oats\n### **Two**\n- a\n> b\n10. c\n#### d\n![A bowl](posts/0b6c1a2e-4f3d-4c7a-9e21-5d8f7b6a3c10.jpg)\n[our oats](/product/oats)'),
  E'1. Overnight oats\nTwo\na\nb\nc\n#### d\nA bowl\nour oats', 'readers'' text drops line marks, emphasis, picture and link marks');
select is(pg_temp.save(gen_random_uuid(), pg_temp.f('Missing test', body => '![A bowl](posts/' || gen_random_uuid() || '.jpg)', cover => 'posts/' || gen_random_uuid() || '.jpg')) ->> 'result', 'done', 'a draft may name pictures not yet uploaded');

select is(pg_temp.save(pg_temp.u(20), pg_temp.f('Publish rules', 'A short summary of the post.', repeat('b', 199), pg_temp.pic(), 'A bowl of oats', pg_temp.person('staff'), 'recipes')) ->> 'result', 'done', 'a draft of 199 characters is saved');
select is(pg_temp.err(pg_temp.act('publish_blog_post', pg_temp.u(20))), '{"body": "too_short"}', 'but cannot be published');
select is(pg_temp.events(pg_temp.u(20)), 1, 'and the refusal writes no event');
select is(pg_temp.err(pg_temp.act('publish_blog_post', pg_temp.u(20 + n))), e, 'publishing without ' || k || ' is refused')
from (values (1, 'summary', '{"summary": "required"}'), (2, 'cover_path', '{"cover_path": "required"}'), (3, 'cover_alt', '{"cover_alt": "required"}'), (4, 'author_id', '{"author_id": "required"}'),
  (5, 'topic', '{"topic": "required"}'), (6, 'body', '{"body": "too_short"}')) x(n, k, e)
cross join lateral (select pg_temp.save(pg_temp.u(20 + n), pg_temp.full('Missing ' || k) - k)) s;
select is(pg_temp.save(pg_temp.u(27), pg_temp.full('Missing card') || jsonb_build_object('cover_path', pg_temp.pic(false))) ->> 'result', 'done', 'a draft whose cover has no card copy is saved');
select is(pg_temp.err(pg_temp.act('publish_blog_post', pg_temp.u(27))), '{"cover_path": "missing_picture"}', 'but cannot be published');
select is(pg_temp.save(pg_temp.u(28), pg_temp.full('Missing body picture', body => repeat('Oats make a good breakfast. ', 8) || E'\n![A bowl](posts/' || gen_random_uuid() || '.jpg)')) ->> 'result', 'done', 'a draft with a picture not uploaded is saved');
select is(pg_temp.err(pg_temp.act('publish_blog_post', pg_temp.u(28))), '{"body": "missing_picture"}', 'but cannot be published');
select is(pg_temp.save(pg_temp.u(20), pg_temp.f('Publish rules', 'A short summary of the post.', repeat('b', 200), (select cover_path from public.blog_posts where id = pg_temp.u(20)), 'A bowl of oats', pg_temp.person('staff'), 'recipes'), pg_temp.v(pg_temp.u(20))) ->> 'result', 'done', 'with 200 characters');
select pg_temp.at('2026-10-01T09:00:00Z');
select is(pg_temp.act('publish_blog_post', pg_temp.u(20)) ->> 'result', 'done', 'it is published');
select is((select published_at || ' ' || last_published_at || ' ' || ever_published || ' ' || status from public.blog_posts where id = pg_temp.u(20)), '2026-10-01 09:00:00+00 2026-10-01 09:00:00+00 true published', 'with its first publish time');
select is(pg_temp.err(pg_temp.save(pg_temp.u(20), (select private.blog_post_view(p) - 'summary' from public.blog_posts p where p.id = pg_temp.u(20)), pg_temp.v(pg_temp.u(20)))), '{"summary": "required"}', 'a live post''s save keeps the publish rules');
select is(pg_temp.err(pg_temp.save(pg_temp.u(20), (select private.blog_post_view(p) || jsonb_build_object('body', repeat('b', 199)) from public.blog_posts p where p.id = pg_temp.u(20)), pg_temp.v(pg_temp.u(20)))), '{"body": "too_short"}', 'including the 200 characters');
select is(pg_temp.save(pg_temp.u(20), (select private.blog_post_view(p) || '{"title": "Publish rules again"}' from public.blog_posts p where p.id = pg_temp.u(20)), pg_temp.v(pg_temp.u(20))) ->> 'slug', 'publish-rules', 'a live post''s address is fixed');
select pg_temp.at('2026-10-02T09:00:00Z');
select is(pg_temp.act('unpublish_blog_post', pg_temp.u(20)) ->> 'result', 'done', 'it is taken down');
select is((select status || ' ' || unpublished_at || ' ' || (unpublished_by = pg_temp.person('staff')) from public.blog_posts where id = pg_temp.u(20)), 'unpublished 2026-10-02 09:00:00+00 true', 'with when and by whom');
select is(pg_temp.save(pg_temp.u(20), (select private.blog_post_view(p) || '{"title": "Publish rules third"}' from public.blog_posts p where p.id = pg_temp.u(20)), pg_temp.v(pg_temp.u(20))) ->> 'slug', 'publish-rules', 'a taken down post can be edited and keeps its address');
select is(pg_temp.err(pg_temp.save(pg_temp.u(20), (select private.blog_post_view(p) - 'topic' from public.blog_posts p where p.id = pg_temp.u(20)), pg_temp.v(pg_temp.u(20)))), '{"topic": "required"}', 'under the publish rules');
select pg_temp.at('2026-10-03T09:00:00Z');
select is(pg_temp.act('publish_blog_post', pg_temp.u(20)) ->> 'result', 'done', 'it is published again');
select is((select published_at || ' ' || last_published_at || ' ' || slug || ' ' || (unpublished_at is null) from public.blog_posts where id = pg_temp.u(20)), '2026-10-01 09:00:00+00 2026-10-03 09:00:00+00 publish-rules true', 'its first publish time and address stay, and the latest is recorded');
select is((select status_line from public.admin_blog_posts where id = pg_temp.u(20)), null, 'postgres is not staff, so the admin view is empty to it');
select is(pg_temp.call('staff', format('select to_jsonb(x)::text from public.admin_blog_posts x where id = %L', pg_temp.u(20))) ->> 'status_line', 'Live again since 3 October 2026', 'the admin list says live again since');
select is((select string_agg(type, ',' order by id) from public.blog_post_events where post_id = pg_temp.u(20)), 'created,edited,published,edited,unpublished,edited,published', 'each action wrote exactly one event');

select is(pg_temp.save(pg_temp.u(30), pg_temp.full('Status draft')) ->> 'result', 'done', 'a draft for the status table');
select is(pg_temp.act('unpublish_blog_post', pg_temp.u(30)), jsonb_build_object('result', 'invalid_status', 'status', 'draft'), 'a draft cannot be taken down');
select is(pg_temp.events(pg_temp.u(30)), 1, 'and nothing is written');
select is(pg_temp.live(pg_temp.u(31), 'Status live'), pg_temp.u(31), 'a live post for the status table');
create temp table blog_before as select pg_temp.snap(pg_temp.u(31)) s;
select is(pg_temp.act('publish_blog_post', pg_temp.u(31), who => 'staff2'), jsonb_build_object('result', 'invalid_status', 'status', 'published'), 'a live post cannot be published by another admin');
select is(pg_temp.act('delete_blog_draft', pg_temp.u(31)), jsonb_build_object('result', 'invalid_status', 'status', 'published'), 'a live post cannot be deleted');
select is(pg_temp.snap(pg_temp.u(31)), (select s from blog_before), 'and neither refusal changed anything');
select is(pg_temp.act('unpublish_blog_post', pg_temp.u(31)) ->> 'result', 'done', 'it is taken down');
delete from blog_before where true;
insert into blog_before select pg_temp.snap(pg_temp.u(31));
select is(pg_temp.act('unpublish_blog_post', pg_temp.u(31), who => 'staff2'), jsonb_build_object('result', 'invalid_status', 'status', 'unpublished'), 'a taken down post cannot be taken down by another admin');
select is(pg_temp.act('delete_blog_draft', pg_temp.u(31)), jsonb_build_object('result', 'invalid_status', 'status', 'unpublished'), 'a taken down post cannot be deleted');
select is(pg_temp.snap(pg_temp.u(31)), (select s from blog_before), 'and neither refusal changed anything');
select is(pg_temp.act('unpublish_blog_post', pg_temp.u(31)) ->> 'result', 'done', 'taking it down again by the same person is a repeat, done');
select is(pg_temp.snap(pg_temp.u(31)), (select s from blog_before), 'with no new event');
select is(pg_temp.act('publish_blog_post', pg_temp.u(31)) ->> 'result', 'done', 'it is published again');
select is(pg_temp.act('publish_blog_post', pg_temp.u(31), pg_temp.v(pg_temp.u(31)) - 1) ->> 'result', 'done', 'a repeated publish by the same person with the old version is done');
select is(pg_temp.act('publish_blog_post', pg_temp.u(31), pg_temp.v(pg_temp.u(31)) - 1, 'staff2') ->> 'result', 'stale', 'the same publish by another admin is stale, not invalid_status');
select is(pg_temp.act('publish_blog_post', pg_temp.u(31), pg_temp.v(pg_temp.u(31)) - 1, 'staff2') ->> 'by_me', 'false', 'and names someone else');
select is(pg_temp.events(pg_temp.u(31)), 4, 'only the create, the two publishes and the take down wrote events');

select is(pg_temp.save(pg_temp.u(40), pg_temp.f('Delete me')) ->> 'result', 'done', 'a draft to delete');
select is(pg_temp.act('delete_blog_draft', pg_temp.u(40), 0) ->> 'result', 'stale', 'an old version cannot delete it');
select is(pg_temp.act('delete_blog_draft', pg_temp.u(40)), jsonb_build_object('result', 'done', 'id', pg_temp.u(40)), 'it is deleted');
select is((select count(*)::int from public.blog_posts where id = pg_temp.u(40)), 0, 'the row is gone');
select is((select changes ->> 'title' from public.blog_post_events where post_id = pg_temp.u(40) and type = 'deleted'), 'Delete me', 'the deleted event keeps every last value');
select is(pg_temp.save(pg_temp.u(40), pg_temp.f('Delete me')), '{"result": "gone"}', 'a create with the deleted id is gone');
select is(pg_temp.save(pg_temp.u(40), pg_temp.f('Delete me'), 1), '{"result": "gone"}', 'a save of it is gone');
select is(pg_temp.act(fn, pg_temp.u(40), 1), '{"result": "gone"}', fn || ' of it is gone') from unnest(array['publish_blog_post', 'unpublish_blog_post', 'delete_blog_draft']) fn;
select is(pg_temp.events(pg_temp.u(40)), 2, 'and no event is written');
select is(pg_temp.act('publish_blog_post', gen_random_uuid(), 1) ->> 'error', 'ERR not_found', 'an id that never existed is not found');

select is(pg_temp.save(pg_temp.u(50), pg_temp.f('Repeat test')) ->> 'result', 'done', 'a draft for repeats');
select is(pg_temp.save(pg_temp.u(50), pg_temp.f('Repeat test two'), 1) ->> 'version', '2', 'an edit');
select is(pg_temp.save(pg_temp.u(50), pg_temp.f('Repeat test two'), 1), jsonb_build_object('result', 'done', 'id', pg_temp.u(50), 'version', 2, 'slug', 'repeat-test-two'), 'the same edit sent again by the same person is done');
select is(pg_temp.save(pg_temp.u(50), pg_temp.f('Repeat test two'), 1, 'staff2') ->> 'result', 'stale', 'by another admin with the old version it is stale');
select is(pg_temp.save(pg_temp.u(50), pg_temp.f('Repeat test two'), 2, 'staff2') ->> 'version', '2', 'by another admin with the current version it changes nothing and is done');
select is(pg_temp.save(pg_temp.u(50), pg_temp.f('Repeat test three'), 1) ->> 'result', 'stale', 'a different edit with the old version is stale');
select is(pg_temp.save(pg_temp.u(50), pg_temp.f('Repeat test three'), 1) ->> 'by_me', 'true', 'and says the caller made the last change');
select is(pg_temp.save(pg_temp.u(50), pg_temp.f('Repeat test three'), 1) ->> 'by', 'Person staff', 'with their name');
select is(pg_temp.events(pg_temp.u(50)), 2, 'repeats and refusals write no event');

select is(pg_temp.as_staff('update public.blog_post_events set at = now() where true returning 1'), 'ERR permission denied for table blog_post_events', 'staff cannot change post history');
select throws_ok('update public.blog_post_events set at = now() where true', 'P0001', 'fixed_record', 'post history cannot be changed even by postgres');
select throws_ok('delete from public.blog_post_events where true', 'P0001', 'fixed_record', 'or deleted');
select throws_ok('update public.blog_author_events set at = now() where true', 'P0001', 'fixed_record', 'author history cannot be changed');
select throws_ok('delete from public.blog_author_events where true', 'P0001', 'fixed_record', 'or deleted');

delete from public.blog_posts where true;
select pg_temp.at('2026-10-10T08:00:00Z');
select is((select count(*)::int from (select pg_temp.at('2026-10-10T08:00:00Z'::timestamptz + make_interval(mins => n)), pg_temp.live(pg_temp.u(100 + n), 'Paging post ' || n, case when n % 2 = 0 then 'staff' else 'staff2' end, case when n % 2 = 0 then 'recipes' else 'news' end) from generate_series(1, 14) n) x), 14, '14 live posts a minute apart');
create function pg_temp.titles(r jsonb) returns text language sql as $$ select string_agg(replace(x ->> 'title', 'Paging post ', ''), ',' order by o) from jsonb_array_elements(r -> 'posts') with ordinality p(x, o) $$;
select is(jsonb_array_length(pg_temp.anon('select public.blog_posts()::text') -> 'posts'), 13, 'the first page has 13 posts');
select is(pg_temp.titles(pg_temp.anon('select public.blog_posts()::text')), '14,13,12,11,10,9,8,7,6,5,4,3,2', 'newest first');
select is(pg_temp.anon('select public.blog_posts()::text') -> 'more', 'true', 'and says there are more');
create temp table cursor_at as select x ->> 'published_at' as at, (x ->> 'id')::uuid as id from jsonb_array_elements(pg_temp.anon('select public.blog_posts()::text') -> 'posts') with ordinality p(x, o) order by o desc limit 1;
select is(pg_temp.titles(pg_temp.anon(format('select public.blog_posts(null, %L, %L)::text', (select at from cursor_at), (select id from cursor_at)))), '1', 'the next page starts strictly after the last card');
select is(pg_temp.anon(format('select public.blog_posts(null, %L, %L)::text', (select at from cursor_at), (select id from cursor_at))) -> 'more', 'false', 'and has no more');
select pg_temp.at('2026-10-10T09:00:00Z');
select is(pg_temp.live(pg_temp.u(130), 'Paging post 15'), pg_temp.u(130), 'a newer post goes live between two loads');
select is(pg_temp.titles(pg_temp.anon(format('select public.blog_posts(null, %L, %L)::text', (select at from cursor_at), (select id from cursor_at)))), '1', 'a post published between two loads never repeats or skips a card');
select is(pg_temp.titles(pg_temp.anon('select public.blog_posts()::text')), '15,14,13,12,11,10,9,8,7,6,5,4,3', 'and leads the first page');
select is(pg_temp.anon(format('select public.blog_posts(null, %L)::text', (select at from cursor_at))), '{"more": false, "posts": []}', 'only one cursor part gives nothing');
select is(pg_temp.anon(format('select public.blog_posts(null, null, %L)::text', (select id from cursor_at))), '{"more": false, "posts": []}', 'nor does the other');
select is(pg_temp.titles(pg_temp.anon('select public.blog_posts(''news'')::text')), '13,11,9,7,5,3,1', 'a topic shows only its posts');
select is(pg_temp.titles(pg_temp.anon('select public.blog_posts(''sports'')::text')), '15,14,13,12,11,10,9,8,7,6,5,4,3', 'an unknown topic shows all posts');
select is((select count(*)::int from jsonb_array_elements(pg_temp.anon('select public.blog_posts(''healthy-living'')::text') -> 'posts')), 0, 'a topic with no posts is empty');

select is(pg_temp.anon(format('select public.blog_author(%L)::text', pg_temp.slug_of('staff'))) ->> 'post_count', '8', 'the author page counts live posts');
select is(jsonb_array_length(pg_temp.anon(format('select public.blog_author(%L)::text', pg_temp.slug_of('staff'))) -> 'posts'), 8, 'and lists them');
select is((select count(*)::int from (select pg_temp.at('2026-10-10T10:00:00Z'::timestamptz + make_interval(mins => n)), pg_temp.live(pg_temp.u(140 + n), 'Author post ' || n) from generate_series(1, 5) n) x), 5, 'five more posts by the same author');
select is(jsonb_array_length(pg_temp.anon(format('select public.blog_author(%L)::text', pg_temp.slug_of('staff'))) -> 'posts'), 12, 'an author page shows 12 at a time');
select is(pg_temp.anon(format('select public.blog_author(%L)::text', pg_temp.slug_of('staff'))) -> 'more', 'true', 'with more');
create temp table author_cursor as select x ->> 'published_at' as at, (x ->> 'id')::uuid as id
from jsonb_array_elements(pg_temp.anon(format('select public.blog_author(%L)::text', pg_temp.slug_of('staff'))) -> 'posts') with ordinality p(x, o) order by o desc limit 1;
select pg_temp.at('2026-10-10T11:00:00Z');
select is(pg_temp.live(pg_temp.u(150), 'Author post 6'), pg_temp.u(150), 'another goes live');
select is(pg_temp.titles(pg_temp.anon(format('select public.blog_author(%L, %L, %L)::text', pg_temp.slug_of('staff'), (select at from author_cursor), (select id from author_cursor)))), '2', 'the next author page is the rest, untouched by a new post');

delete from public.blog_posts where true;
select pg_temp.at('2026-10-20T22:59:59.999999Z');
select is(pg_temp.live(pg_temp.u(200), 'Before Lagos midnight'), pg_temp.u(200), 'a post a microsecond before midnight in Lagos');
select pg_temp.at('2026-10-20T23:00:00Z');
select is(pg_temp.live(pg_temp.u(201), 'At Lagos midnight'), pg_temp.u(201), 'a post at midnight in Lagos');
select is(pg_temp.live(pg_temp.u(202), 'At Lagos midnight too'), pg_temp.u(202), 'and another at the same time');
select is((select string_agg(x ->> 'title', ',' order by o) from jsonb_array_elements(pg_temp.anon('select public.blog_posts()::text') -> 'posts') with ordinality p(x, o)),
  (select string_agg(title, ',' order by published_at desc, id desc) from public.blog_posts), 'posts a microsecond apart and at the same time are ordered by time, then id');
select is((select string_agg(x ->> 'published_at', ',' order by o) from jsonb_array_elements(pg_temp.anon('select public.blog_posts()::text') -> 'posts') with ordinality p(x, o)),
  '2026-10-20T23:00:00+00:00,2026-10-20T23:00:00+00:00,2026-10-20T22:59:59.999999+00:00', 'published_at is sent with its microseconds');
select is(pg_temp.titles(pg_temp.anon(format('select public.blog_posts(null, %L, %L)::text', '2026-10-20T22:59:59.999999+00:00', pg_temp.u(200)))), null, 'a cursor at the oldest post returns nothing after it');
select is(pg_temp.anon(format('select public.blog_posts(null, %L, %L)::text', '2026-10-20T23:00:00+00:00', (select id from public.blog_posts where published_at = '2026-10-20T23:00:00Z' order by id limit 1))) -> 'posts' -> 0 ->> 'title', 'Before Lagos midnight', 'a cursor on a tie moves to the next id, then the older post');
select is(pg_temp.anon(format('select public.blog_post(%L)::text', 'at-lagos-midnight')) -> 'more' -> 0 ->> 'title', 'At Lagos midnight too', 'More from Charis shows the newest other post first');
select is(jsonb_array_length(pg_temp.anon(format('select public.blog_post(%L)::text', 'at-lagos-midnight')) -> 'more'), 2, 'and never the post itself');

select is(pg_temp.live(pg_temp.u(210 + n), 'Read time ' || n, body => btrim(repeat('word ', n))), pg_temp.u(210 + n), 'a live post of ' || n || ' words') from unnest(array[199, 200, 201]) n;
select is(pg_temp.anon(format('select public.blog_post(%L)::text', 'read-time-' || n)) ->> 'read_minutes', m::text, n || ' words is ' || m || ' minute read') from (values (199, 1), (200, 1), (201, 2)) x(n, m);
select is(pg_temp.save(pg_temp.u(220), pg_temp.full('More topic', topic => 'news')) ->> 'result', 'done', 'a news post');
select is(pg_temp.act('publish_blog_post', pg_temp.u(220)) ->> 'result', 'done', 'goes live');
select is(pg_temp.save(pg_temp.u(221), pg_temp.full('Older news', topic => 'news')) ->> 'result', 'done', 'and an older one');
update public.blog_posts set status = 'published', ever_published = true, published_at = '2026-01-01T00:00:00Z', last_published_at = '2026-01-01T00:00:00Z' where id = pg_temp.u(221);
select is((select string_agg(x ->> 'title', ',' order by o) from jsonb_array_elements(pg_temp.anon(format('select public.blog_post(%L)::text', 'more-topic')) -> 'more') with ordinality p(x, o)),
  'Older news,Read time 201,Read time 200', 'More from Charis puts the same topic first, then the newest others');

select is((select count(*)::int from pg_proc where pronamespace in ('public'::regnamespace, 'private'::regnamespace) and (proname like '%blog%' or proname = 'no_contact_text')
  and coalesce(array_to_string(proconfig, ','), '') <> 'search_path=""'), 0, 'every Phase 6 function has an empty search path');

select is(private.blog_clean(E' \t\r\n '), null, 'tabs and line breaks are empty blog text');
select is(private.blog_clean(E'\t First\r\n\r\nSecond \n'), E'First\n\nSecond', 'cleaning keeps paragraph breaks inside the text');
select is(pg_temp.err(pg_temp.save(pg_temp.u(900), pg_temp.f(E'\t\n '))), '{"title": "required"}', 'a whitespace-only title cannot be saved');
select is(pg_temp.err(pg_temp.author('staff2', pg_temp.a(E'\t\n '), pg_temp.av('staff2'))), '{"name": "required"}', 'a whitespace-only author name cannot be saved');
select is(private.blog_body_problem(E'![\t ](posts/20000000-0000-4000-8000-000000000001.jpg)'), 'bad_picture', 'a picture description made of whitespace is refused');
select is(private.blog_text_problem('Heat to 180 degrees'), null, 'a cooking temperature is allowed');
select is(private.blog_text_problem('Dated 2026-12-09'), 'no_long_numbers', 'a numeric date is refused by the long-number rule');
select throws_ok(format('update public.blog_posts set %I = %L where id = %L', field, value, pg_temp.u(220)), '23514',
  'new row for relation "blog_posts" violates check constraint "blog_posts_live_complete"', 'live ' || field || ' cannot be missing or whitespace')
from (values ('summary', null), ('cover_alt', null), ('summary', E'\t\n\t\n\t\n\t\n\t\n'), ('cover_alt', E'\t\n\t'), ('body', repeat(E'\t\n', 100))) x(field, value);
select is(pg_temp.act('unpublish_blog_post', pg_temp.u(220)) ->> 'result', 'done', 'take down the completeness test post');
select throws_ok(format('update public.blog_posts set summary = null where id = %L', pg_temp.u(220)), '23514',
  'new row for relation "blog_posts" violates check constraint "blog_posts_live_complete"', 'taken-down posts keep their required fields');

select * from finish();
rollback;
