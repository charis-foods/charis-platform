begin;
\ir helpers/world.psql

create function pg_temp.anon(q text) returns text language sql as $$ select pg_temp.run_as('anon', null, q) $$;
create function pg_temp.aal1(q text) returns text language sql as $$
  select pg_temp.run_as('authenticated', (select json_build_object('role', 'authenticated', 'sub', id, 'session_id', session, 'aal', 'aal1') from pg_temp.people where who = 'staff'), q)
$$;
create function pg_temp.keys(j jsonb) returns text language sql as $$ select string_agg(k, ',' order by k) from jsonb_object_keys(j) k $$;
create function pg_temp.u(n int) returns uuid language sql as $$ select format('30000000-0000-4000-8000-%s', lpad(n::text, 12, '0'))::uuid $$;
create table pg_temp.who_cannot (who text primary key);
insert into pg_temp.who_cannot values ('nobody'), ('pending'), ('approved'), ('closed'), ('enrolling'), ('removed'), ('ended');

insert into public.blog_authors (user_id, name, slug, role_title, bio, photo_path, created_at, updated_at) values
  (pg_temp.person('staff'), 'Ada Obi', 'ada-obi', 'Head cook', 'Ada writes our recipes.', null, now(), now()),
  (pg_temp.person('staff2'), 'Bola Ade', 'bola-ade', '', '', null, now(), now()),
  (pg_temp.person('removed'), 'Former Writer', 'former-writer', 'Cook', 'Wrote for Charis.', 'authors/' || pg_temp.person('removed') || '/' || gen_random_uuid() || '.jpg', now(), now());
insert into public.blog_posts (id, slug, title, summary, body, cover_path, cover_alt, author_id, topic, status, ever_published, published_at, last_published_at, unpublished_at, unpublished_by, created_at, updated_at)
select pg_temp.u(n), s, t, 'A short summary of the post.', repeat('Oats make a good breakfast. ', 8), 'posts/' || gen_random_uuid() || '.jpg', 'A bowl of oats', pg_temp.person(w), 'recipes', st,
  st <> 'draft', case when st <> 'draft' then '2026-10-01T10:00:00Z'::timestamptz + make_interval(mins => n) end, case when st <> 'draft' then '2026-10-01T10:00:00Z'::timestamptz + make_interval(mins => n) end,
  case when st = 'unpublished' then now() end, case when st = 'unpublished' then pg_temp.person('staff') end, now(), now()
from (values (1, 'live-post', 'Live post', 'staff', 'published'), (2, 'draft-post', 'Draft post', 'staff', 'draft'), (3, 'down-post', 'Down post', 'staff', 'unpublished'),
  (4, 'bola-draft', 'Bola draft', 'staff2', 'draft'), (5, 'bola-down', 'Bola down', 'staff2', 'unpublished'), (6, 'former-live', 'Former live', 'removed', 'published')) x(n, s, t, w, st);
update public.blog_posts set unpublished_at = '2026-10-02T09:00:00Z' where status = 'unpublished';
update public.blog_posts set published_at = '2026-10-20T22:59:59Z', last_published_at = '2026-10-20T22:59:59Z' where slug = 'live-post';
update public.blog_posts set published_at = '2026-10-20T23:00:00Z', last_published_at = '2026-10-20T23:00:00Z' where slug = 'former-live';
insert into public.blog_post_events (post_id, type, actor_id, at) select id, 'created', pg_temp.person('staff'), now() from public.blog_posts;
insert into public.blog_author_events (user_id, type, actor_id, at) select user_id, 'created', user_id, now() from public.blog_authors;

select is(pg_temp.anon(format('select count(*) from public.%I', t)), 'ERR permission denied for ' || k || ' ' || t, 'a signed-out visitor cannot read ' || t)
from (values ('blog_posts', 'table'), ('blog_post_events', 'table'), ('blog_authors', 'table'), ('blog_author_events', 'table'), ('admin_blog_posts', 'view'), ('admin_blog_post_events', 'view')) x(t, k);
select is(pg_temp.as_person(w.who, format('select count(*) from public.%I', t)), '0', w.who || ' sees nothing in ' || t)
from pg_temp.who_cannot w cross join unnest(array['blog_posts', 'blog_post_events', 'blog_authors', 'blog_author_events', 'admin_blog_posts', 'admin_blog_post_events']) t;
select is(pg_temp.aal1(format('select count(*) from public.%I', t)), '0', 'an admin without the second code sees nothing in ' || t)
from unnest(array['blog_posts', 'blog_post_events', 'blog_authors', 'blog_author_events', 'admin_blog_posts', 'admin_blog_post_events']) t;
select is(pg_temp.as_staff(format('select count(*) from public.%I', t)), n::text, 'an admin sees every row of ' || t)
from (values ('blog_posts', 6), ('blog_post_events', 6), ('blog_authors', 3), ('blog_author_events', 3), ('admin_blog_posts', 6), ('admin_blog_post_events', 6)) x(t, n);
select is(pg_temp.as_staff(format(q, t, c, c)), 'ERR permission denied for table ' || t, 'an admin cannot write ' || t || ' directly: ' || left(q, 6))
from (values ('blog_posts', 'title'), ('blog_post_events', 'type'), ('blog_authors', 'name'), ('blog_author_events', 'type')) x(t, c)
cross join unnest(array['delete from public.%I where true returning 1', 'insert into public.%I default values returning 1', 'update public.%I set %I = %I where true returning 1']) q;
select is(pg_temp.as_staff('select string_agg(title || '':'' || status_line || '':'' || author_on_staff, '','' order by title) from public.admin_blog_posts'),
  'Bola down:Taken down 2 October 2026 by Person staff:true,Bola draft:Not published yet:true,Down post:Taken down 2 October 2026 by Person staff:true,'
  || 'Draft post:Not published yet:true,Former live:Live since 21 October 2026:false,Live post:Live since 20 October 2026:true',
  'the admin list has each status line in Lagos dates (22:59:59 UTC is still 20 October, 23:00 UTC is 21 October) and whether the author is still on staff');

select is(pg_temp.anon(format('select public.%s::text', f)), 'ERR permission denied for function ' || split_part(f, '(', 1), 'a signed-out visitor cannot call ' || f)
from unnest(array[format('save_blog_post(%L, ''{}'', null)', gen_random_uuid()), format('publish_blog_post(%L, 1)', pg_temp.u(2)), format('unpublish_blog_post(%L, 1)', pg_temp.u(1)),
  format('delete_blog_draft(%L, 1)', pg_temp.u(2)), 'save_blog_author(''{"name": "Someone"}'', null)', 'my_blog_author()', 'admin_blog_author_choices()']) f;
select is(pg_temp.as_person(w.who, format('select public.%s::text', f)), 'ERR not_allowed', w.who || ' cannot call ' || f)
from pg_temp.who_cannot w cross join unnest(array[format('save_blog_post(%L, ''{"title": "Nope"}'', null)', gen_random_uuid()), format('publish_blog_post(%L, 1)', pg_temp.u(2)),
  format('unpublish_blog_post(%L, 1)', pg_temp.u(1)), format('delete_blog_draft(%L, 1)', pg_temp.u(2)), 'save_blog_author(''{"name": "Someone"}'', null)', 'my_blog_author()', 'admin_blog_author_choices()']) f;
select is(pg_temp.aal1(format('select public.%s::text', f)), 'ERR not_allowed', 'an admin without the second code cannot call ' || f)
from unnest(array[format('save_blog_post(%L, ''{"title": "Nope"}'', null)', gen_random_uuid()), format('publish_blog_post(%L, 1)', pg_temp.u(2)), format('unpublish_blog_post(%L, 1)', pg_temp.u(1)),
  format('delete_blog_draft(%L, 1)', pg_temp.u(2)), 'save_blog_author(''{"name": "Someone"}'', null)', 'my_blog_author()', 'admin_blog_author_choices()']) f;
insert into public.blog_post_events (post_id, type, actor_id, at, changes) values (pg_temp.u(9), 'deleted', pg_temp.person('staff'), now(), '{}');
select is(pg_temp.as_person(w.who, format('select public.%I(%L, 1)::text', f, id)), 'ERR not_allowed', w.who || ' is refused as not staff before ' || f || ' looks for ' || n)
from pg_temp.who_cannot w cross join unnest(array['publish_blog_post', 'unpublish_blog_post', 'delete_blog_draft']) f
cross join (values (pg_temp.u(9), 'a deleted draft'), (pg_temp.u(99), 'an unknown id')) x(id, n);
select is(pg_temp.as_person(w.who, format('select public.save_blog_post(%L, ''{"title": "Nope"}'', null)::text', pg_temp.u(9))), 'ERR not_allowed', w.who || ' is refused as not staff before a save finds a deleted draft') from pg_temp.who_cannot w;
select is((select string_agg(title || ':' || status || ':' || version, ',' order by title) from public.blog_posts),
  'Bola down:unpublished:1,Bola draft:draft:1,Down post:unpublished:1,Draft post:draft:1,Former live:published:1,Live post:published:1', 'no refused call changed a post');
select is((select count(*)::int from public.blog_post_events), 7, 'or wrote an event');
select is(pg_temp.as_staff('select public.my_blog_author()::text')::jsonb ->> 'slug', 'ada-obi', 'an admin reads their own profile');
select is(pg_temp.as_person('staff2', 'select public.my_blog_author()::text')::jsonb ->> 'name', 'Bola Ade', 'and another admin theirs');

select is(pg_temp.as_person(w, 'select jsonb_array_length(public.blog_posts() -> ''posts'')'), '2', w || ' can read the live posts') from unnest(array['nobody', 'approved', 'removed', 'staff']) w;
select is(pg_temp.anon('select string_agg(x ->> ''slug'', '','' order by x ->> ''slug'') from jsonb_array_elements(public.blog_posts() -> ''posts'') x'), 'former-live,live-post', 'a signed-out visitor sees only live posts');
select is(pg_temp.anon(format('select coalesce(public.blog_post(%L)::text, ''none'')', s)), 'none', 'the ' || s || ' address gives null') from unnest(array['draft-post', 'down-post', 'bola-draft', 'bola-down', 'no-such-post', '']) s;
select is(pg_temp.anon('select public.blog_post(null)::text'), null, 'no address gives null');
select is(pg_temp.anon('select public.blog_post(''live-post'') ->> ''title'''), 'Live post', 'a live post is read by its address');
select is(pg_temp.anon('select public.blog_post(''former-live'') -> ''author'' ->> ''name'''), 'Former Writer', 'a removed admin''s live post still shows their name');
select is(pg_temp.anon('select (public.blog_post(''former-live'') -> ''author'' ->> ''photo_path'') is not null'), 'true', 'and photo');
select is(pg_temp.anon('select public.blog_author(''ada-obi'') ->> ''post_count'''), '1', 'an author with a post in each status counts only the live one');
select is(pg_temp.anon('select string_agg(x ->> ''slug'', '','') from jsonb_array_elements(public.blog_author(''ada-obi'') -> ''posts'') x'), 'live-post', 'and lists only the live one');
select is(pg_temp.anon(format('select coalesce(public.blog_author(%L)::text, ''none'')', s)), 'none', 'the author address ' || s || ' gives null') from unnest(array['bola-ade', 'no-such-author', '']) s;
select is(pg_temp.anon('select public.blog_author(''former-writer'') ->> ''post_count'''), '1', 'a removed admin''s author page still shows');
select is(pg_temp.anon('select string_agg(x ->> ''slug'', '','' order by x ->> ''slug'') from jsonb_array_elements(public.blog_post_slugs()) x'), 'former-live,live-post', 'the sitemap list has only live posts');

select is(pg_temp.keys(pg_temp.anon('select public.blog_posts()::text')::jsonb), 'more,posts', 'blog_posts returns posts and more');
select is(pg_temp.keys(pg_temp.anon('select public.blog_posts()::text')::jsonb -> 'posts' -> 0), 'author,cover_alt,cover_path,id,published_at,read_minutes,slug,summary,title,topic', 'each card has exactly its keys');
select is(pg_temp.keys(pg_temp.anon('select public.blog_posts()::text')::jsonb -> 'posts' -> 0 -> 'author'), 'name,photo_path,slug', 'and its author exactly these');
select is(pg_temp.keys(pg_temp.anon('select public.blog_post(''live-post'')::text')::jsonb), 'author,body,cover_alt,cover_path,id,more,published_at,read_minutes,slug,summary,title,topic,updated_at', 'blog_post has exactly its keys');
select is(pg_temp.keys(pg_temp.anon('select public.blog_post(''live-post'')::text')::jsonb -> 'author'), 'bio,name,photo_path,role_title,slug', 'and its author exactly these');
select is(pg_temp.keys(pg_temp.anon('select public.blog_post(''live-post'')::text')::jsonb -> 'more' -> 0), 'author,cover_alt,cover_path,id,published_at,read_minutes,slug,summary,title,topic', 'and each More card is a card');
select is(pg_temp.keys(pg_temp.anon('select public.blog_author(''ada-obi'')::text')::jsonb), 'bio,more,name,photo_path,post_count,posts,role_title,slug', 'blog_author has exactly its keys');
select is(pg_temp.keys(pg_temp.anon('select public.blog_post_slugs()::text')::jsonb -> 0), 'author_name,author_slug,published_at,slug,summary,title,updated_at', 'each sitemap entry has exactly its keys');
select is(pg_temp.anon('select public.blog_posts()::text')::jsonb::text ~ '(created_by|updated_by|unpublished|ever_published|"version"|"status"|user_id)', false, 'no staff field reaches the public');

select is(
  (select string_agg(format('%s:%s', r, p.proname), ' ' order by p.proname, r) from pg_proc p cross join unnest(array['anon', 'authenticated', 'service_role']) r
   where p.pronamespace = 'public'::regnamespace and p.proname like '%blog%' and has_function_privilege(r, p.oid, 'execute')),
  'authenticated:admin_blog_author_choices anon:blog_author authenticated:blog_author anon:blog_post authenticated:blog_post anon:blog_post_slugs authenticated:blog_post_slugs anon:blog_posts authenticated:blog_posts '
  || 'authenticated:delete_blog_draft authenticated:my_blog_author authenticated:publish_blog_post authenticated:save_blog_author authenticated:save_blog_post authenticated:unpublish_blog_post',
  'these are the only grants on the blog functions');
select is((select string_agg(proname || ':' || provolatile::text || ':' || prosecdef, ',' order by proname) from pg_proc where pronamespace = 'public'::regnamespace and proname in ('blog_posts', 'blog_post', 'blog_author', 'blog_post_slugs')),
  'blog_author:s:true,blog_post:s:true,blog_post_slugs:s:true,blog_posts:s:true', 'the four public functions are stable and security definer');
select is((select count(*)::int from pg_proc where pronamespace in ('public'::regnamespace, 'private'::regnamespace) and proname like '%blog%' and coalesce(array_to_string(proconfig, ','), '') <> 'search_path=""'), 0, 'every blog function has an empty search path');
select ok(not has_function_privilege(r, p.oid, 'execute'), r || ' cannot execute private.' || p.proname)
from unnest(array['anon', 'authenticated', 'service_role']) r cross join pg_proc p where p.pronamespace = 'private'::regnamespace and (p.proname like '%blog%' or p.proname = 'no_contact_text');
select is((select coalesce(string_agg(relname, ','), '') from pg_class where relnamespace = 'public'::regnamespace and relname like 'blog%' and relkind = 'r' and not relrowsecurity), '', 'row security is on for every blog table');

select is(pg_temp.as_person(w, format('insert into storage.objects (bucket_id, name) values (''blog-images'', %L) returning 1', 'posts/' || gen_random_uuid() || '.jpg')) like 'ERR new row violates%', true, w || ' cannot add a blog picture')
from unnest(array['approved', 'nobody', 'enrolling', 'removed', 'ended']) w;
select is(pg_temp.aal1(format('insert into storage.objects (bucket_id, name) values (''blog-images'', %L) returning 1', 'posts/' || gen_random_uuid() || '.jpg')) like 'ERR new row violates%', true, 'an admin without the second code cannot add a blog picture');
select is(pg_temp.as_staff(format('insert into storage.objects (bucket_id, name) values (''blog-images'', %L) returning 1', n)), '1', 'an admin adds ' || n)
from unnest(array['posts/' || gen_random_uuid() || '.jpg', 'posts/' || gen_random_uuid() || '-card.png', 'authors/' || pg_temp.person('staff') || '/' || gen_random_uuid() || '.png']) n;
select is(pg_temp.as_staff(format('insert into storage.objects (bucket_id, name) values (''blog-images'', %L) returning 1', n)) like 'ERR new row violates%', true, 'an admin cannot add ' || n)
from unnest(array['authors/' || pg_temp.person('staff2') || '/' || gen_random_uuid() || '.jpg', 'posts/' || gen_random_uuid() || '.gif', 'posts/' || gen_random_uuid() || '.jpeg', 'posts/x.jpg', 'other/' || gen_random_uuid() || '.jpg']) n;
select is(pg_temp.as_staff('with x as (update storage.objects set name = name where bucket_id = ''blog-images'' returning 1) select count(*) from x'), '0', 'an admin cannot change a blog picture');
select is((select count(*)::int from storage.objects where bucket_id = 'blog-images'), 3, 'so the three pictures stay');

select * from finish();
rollback;
