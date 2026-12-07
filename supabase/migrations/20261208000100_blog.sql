create function private.blog_topics() returns text[]
language sql immutable set search_path = ''
as $$
  select array['recipes', 'our-products', 'healthy-living', 'distributors-and-supermarkets', 'news']
$$;

create function private.blog_picture_ok(a text) returns boolean
language sql immutable set search_path = ''
as $$
  select coalesce(a ~ '^posts/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png)$', false)
$$;

create function private.blog_contact_link(a text) returns boolean
language sql immutable set search_path = ''
as $$
  select coalesce(a ~* '^https://' and (substring(a from '^[A-Za-z]+://([^/?#]*)') ~ '@'
    or regexp_replace(regexp_replace(lower(substring(a from '^[A-Za-z]+://([^/?#]*)')), ':[0-9]*$', ''), '\.+$', '') ~ '(^|\.)(wa\.me|wa\.link|whatsapp\.com)$'), false)
$$;

create function private.blog_link_ok(a text) returns boolean
language sql immutable set search_path = ''
as $$
  select coalesce((a ~ '^https://[^\s()<>"''\\]+$' and not private.blog_contact_link(a)) or a ~ '^/(?![/\\])[^\s()<>"''\\]*$', false)
$$;

create function private.no_contact_text(t text) returns boolean
language sql immutable set search_path = ''
as $$
  select coalesce(t, '') !~ '[^\s@]+@[^\s@]+\.[^\s@]+' and coalesce(t, '') !~ '(^|[^A-Za-z0-9_])@[A-Za-z0-9_.]{2,}'
$$;

create function private.blog_picture_lines() returns text
language sql immutable set search_path = ''
as $$ select '^[ \t]*!\[([^]\n]*)\]\(([^)\s]+)\)[ \t]*$' $$;

create function private.blog_link_marks() returns text
language sql immutable set search_path = ''
as $$ select '\[([^]\n]+)\]\(([^)\s]+)\)' $$;

create function private.blog_visible_text(body text) returns text
language sql immutable set search_path = ''
as $$
  select regexp_replace(regexp_replace(coalesce(body, ''), private.blog_picture_lines(), '\1', 'gn'), private.blog_link_marks(), '\1', 'g')
$$;

create function private.blog_read_minutes(body text) returns int
language sql immutable set search_path = ''
as $$
  select greatest(1, ceil((select count(*) from regexp_matches(private.blog_visible_text(body), '\S+', 'g'))::numeric / 200))::int
$$;

create function private.blog_text_problem(t text) returns text
language sql immutable set search_path = ''
as $$
  select case
    when not private.no_prices(t) then 'no_prices'
    when not private.no_long_numbers(t) then 'no_long_numbers'
    when not private.no_contact_text(t) then 'no_contact'
  end
$$;

create function private.blog_body_problem(body text) returns text
language plpgsql immutable set search_path = ''
as $$
declare
  b text := coalesce(body, '');
begin
  if char_length(b) > 20000 then return 'too_long'; end if;
  if regexp_replace(b, private.blog_picture_lines(), '', 'gn') ~ ('!' || private.blog_link_marks()) then return 'bad_picture'; end if;
  if exists (select 1 from regexp_matches(regexp_replace(b, private.blog_picture_lines(), '', 'gn'), private.blog_link_marks(), 'g') m
    where not private.blog_link_ok(m[2]) and not private.blog_contact_link(m[2])) then
    return 'bad_link';
  end if;
  if exists (select 1 from regexp_matches(regexp_replace(b, private.blog_picture_lines(), '', 'gn'), private.blog_link_marks(), 'g') m where not private.blog_link_ok(m[2])) then
    return 'contact_link';
  end if;
  if exists (select 1 from regexp_matches(b, private.blog_picture_lines(), 'gn') m where not private.blog_picture_ok(m[2]) or btrim(m[1]) = '') then
    return 'bad_picture';
  end if;
  if (select count(*) from regexp_matches(b, private.blog_picture_lines(), 'gn')) > 10 then return 'too_many_pictures'; end if;
  return private.blog_text_problem(private.blog_visible_text(b));
end
$$;

create function private.blog_slug(t text, id uuid, kind text) returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  base text;
  head text;
  last_dash int;
  candidate text;
  n int := 1;
begin
  perform pg_advisory_xact_lock(hashtextextended('blog_slug:' || kind, 0));
  base := lower(translate(regexp_replace(coalesce(t, ''), '[̀-ͯ]', '', 'g'), 'ÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖØÙÚÛÜÝÞàáâãäåçèéêëìíîïðñòóôõöøùúûüýþÿĀāĂăĄąĆćĈĉĊċČčĎďĐđĒēĔĕĖėĘęĚěĜĝĞğĠġĢģĤĥĦħĨĩĪīĬĭĮįİıĴĵĶķĹĺĻļĽľŁłŃńŅņŇňŌōŎŏŐőŔŕŖŗŘřŚśŜŝŞşŠšŢţŤťŦŧŨũŪūŬŭŮůŰűŲųŴŵŶŷŸŹźŻżŽžḀḁḂḃḄḅḆḇḈḉḊḋḌḍḎḏḐḑḒḓḔḕḖḗḘḙḚḛḜḝḞḟḠḡḢḣḤḥḦḧḨḩḪḫḬḭḮḯḰḱḲḳḴḵḶḷḸḹḺḻḼḽḾḿṀṁṂṃṄṅṆṇṈṉṊṋṌṍṎṏṐṑṒṓṔṕṖṗṘṙṚṛṜṝṞṟṠṡṢṣṤṥṦṧṨṩṪṫṬṭṮṯṰṱṲṳṴṵṶṷṸṹṺṻṼṽṾṿẀẁẂẃẄẅẆẇẈẉẊẋẌẍẎẏẐẑẒẓẔẕẖẗẘẙẠạẢảẤấẦầẨẩẪẫẬậẮắẰằẲẳẴẵẶặẸẹẺẻẼẽẾếỀềỂểỄễỆệỈỉỊịỌọỎỏỐốỒồỔổỖỗỘộỚớỜờỞởỠỡỢợỤụỦủỨứỪừỬửỮữỰựỲỳỴỵỶỷỸỹ', 'aaaaaaceeeeiiiidnoooooouuuuytaaaaaaceeeeiiiidnoooooouuuuytyaaaaaaccccccccddddeeeeeeeeeegggggggghhhhiiiiiiiiiijjkkllllllllnnnnnnoooooorrrrrrssssssssttttttuuuuuuuuuuuuwwyyyzzzzzzaabbbbbbccddddddddddeeeeeeeeeeffgghhhhhhhhhhiiiikkkkkkllllllllmmmmmmnnnnnnnnoooooooopppprrrrrrrrssssssssssttttttttuuuuuuuuuuvvvvwwwwwwwwwwxxxxyyzzzzzzhtwyaaaaaaaaaaaaaaaaaaaaaaaaeeeeeeeeeeeeeeeeiiiioooooooooooooooooooooooouuuuuuuuuuuuuuyyyyyyyy'));
  base := replace(base, '&', ' and ');
  base := regexp_replace(base, '[''`‘’ʼ]', '', 'g');
  base := btrim(regexp_replace(base, '[^a-z0-9]+', '-', 'g'), '-');
  if char_length(base) > 80 then
    head := left(base, 81);
    last_dash := strpos(reverse(head), '-');
    base := btrim(case when last_dash > 0 then left(head, char_length(head) - last_dash) else left(base, 80) end, '-');
  end if;
  if char_length(base) < 3 or base = any (array['author', 'authors', 'rss', 'feed', 'sitemap', 'page', 'topic', 'new', 'profile', 'index', 'admin', 'blog']) then
    base := kind || '-' || left(id::text, 8);
  end if;
  loop
    candidate := case when n = 1 then base else btrim(left(base, 80 - char_length('-' || n)), '-') || '-' || n end;
    exit when kind = 'post' and not exists (select 1 from public.blog_posts p where p.slug = candidate and p.id <> blog_slug.id);
    exit when kind = 'author' and not exists (select 1 from public.blog_authors a where a.slug = candidate and a.user_id <> blog_slug.id);
    n := n + 1;
  end loop;
  return candidate;
end
$$;

create function private.blog_diff(old_view jsonb, new_view jsonb) returns jsonb
language sql immutable set search_path = ''
as $$
  select coalesce(jsonb_object_agg(k, jsonb_build_object('before', coalesce(old_view -> k, 'null'), 'after', coalesce(new_view -> k, 'null'))), '{}')
  from jsonb_object_keys(new_view) k
  where coalesce(old_view -> k, 'null') is distinct from coalesce(new_view -> k, 'null')
$$;

create function private.blog_clean(v text) returns text
language sql immutable set search_path = ''
as $$ select nullif(btrim(replace(v, E'\r\n', E'\n')), '') $$;

create table public.blog_authors (
  user_id uuid primary key references public.admins (user_id),
  name text not null check (char_length(name) between 2 and 60),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 80),
  slug_fixed boolean not null default false,
  role_title text not null default '' check (char_length(role_title) <= 60),
  bio text not null default '' check (char_length(bio) <= 300),
  photo_path text check (photo_path is null or photo_path ~ ('^authors/' || user_id::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png)$')),
  version int not null default 1,
  created_at timestamptz not null,
  updated_at timestamptz not null
);

create table public.blog_posts (
  id uuid primary key,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 80),
  title text not null check (char_length(title) between 3 and 90),
  summary text check (summary is null or char_length(summary) between 1 and 200),
  body text not null default '' check (char_length(body) <= 20000),
  cover_path text check (cover_path is null or private.blog_picture_ok(cover_path)),
  cover_alt text check (cover_alt is null or char_length(cover_alt) between 1 and 150),
  author_id uuid references public.blog_authors (user_id),
  topic text check (topic is null or topic = any (private.blog_topics())),
  status text not null default 'draft' check (status in ('draft', 'published', 'unpublished')),
  ever_published boolean not null default false,
  published_at timestamptz,
  last_published_at timestamptz,
  unpublished_at timestamptz,
  unpublished_by uuid,
  version int not null default 1,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  created_by uuid,
  updated_by uuid,
  constraint blog_posts_draft_never_published check (status <> 'draft' or not ever_published),
  constraint blog_posts_first_publish check (ever_published = (published_at is not null) and ever_published = (last_published_at is not null)),
  constraint blog_posts_taken_down check ((status = 'unpublished') = (unpublished_at is not null)),
  constraint blog_posts_live_complete check (status = 'draft' or (char_length(summary) >= 10 and cover_path is not null and char_length(cover_alt) >= 3
    and author_id is not null and topic is not null and char_length(body) >= 200))
);
create index on public.blog_posts (status, published_at desc);
create index on public.blog_posts (status, topic, published_at desc);
create index on public.blog_posts (author_id, status, published_at desc);

create table public.blog_post_events (
  id bigint generated always as identity primary key,
  post_id uuid not null,
  type text not null check (type in ('created', 'edited', 'published', 'unpublished', 'deleted')),
  actor_id uuid,
  at timestamptz not null,
  changes jsonb not null default '{}'
);
create index on public.blog_post_events (post_id);
create trigger keep_fixed before update or delete on public.blog_post_events for each row execute function private.keep_fixed('');

create table public.blog_author_events (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  type text not null check (type in ('created', 'edited')),
  actor_id uuid,
  at timestamptz not null,
  changes jsonb not null default '{}'
);
create index on public.blog_author_events (user_id);
create trigger keep_fixed before update or delete on public.blog_author_events for each row execute function private.keep_fixed('');

alter table public.blog_authors enable row level security;
alter table public.blog_posts enable row level security;
alter table public.blog_post_events enable row level security;
alter table public.blog_author_events enable row level security;
create policy admin_read on public.blog_authors for select to authenticated using ((select public.is_admin()));
create policy admin_read on public.blog_posts for select to authenticated using ((select public.is_admin()));
create policy admin_read on public.blog_post_events for select to authenticated using ((select public.is_admin()));
create policy admin_read on public.blog_author_events for select to authenticated using ((select public.is_admin()));
grant select on public.blog_authors, public.blog_posts, public.blog_post_events, public.blog_author_events to authenticated;

create function private.blog_post_view(p public.blog_posts) returns jsonb
language sql immutable set search_path = ''
as $$
  select jsonb_build_object('title', p.title, 'summary', p.summary, 'body', p.body, 'cover_path', p.cover_path, 'cover_alt', p.cover_alt,
    'author_id', p.author_id, 'topic', p.topic)
$$;

create function private.blog_post_fields(f jsonb) returns jsonb
language sql immutable set search_path = ''
as $$
  select jsonb_build_object('title', private.blog_clean(f ->> 'title'), 'summary', private.blog_clean(f ->> 'summary'),
    'body', coalesce(private.blog_clean(f ->> 'body'), ''), 'cover_path', private.blog_clean(f ->> 'cover_path'),
    'cover_alt', private.blog_clean(f ->> 'cover_alt'), 'author_id', private.blog_clean(f ->> 'author_id'), 'topic', private.blog_clean(f ->> 'topic'))
$$;

create function private.blog_stored(path text) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from storage.objects o where o.bucket_id = 'blog-images' and o.name = blog_stored.path) $$;

create function private.blog_post_problems(v jsonb, publish boolean, old_author uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  errors jsonb := '{}';
  t text := v ->> 'title';
  s text := v ->> 'summary';
  b text := coalesce(v ->> 'body', '');
  cp text := v ->> 'cover_path';
  ca text := v ->> 'cover_alt';
  au text := v ->> 'author_id';
  tp text := v ->> 'topic';
  problem text;
begin
  if t is null then problem := 'required';
  elsif char_length(t) < 3 then problem := 'too_short';
  elsif char_length(t) > 90 then problem := 'too_long';
  else problem := private.blog_text_problem(t);
  end if;
  if problem is not null then errors := errors || jsonb_build_object('title', problem); end if;

  problem := null;
  if s is null then problem := case when publish then 'required' end;
  elsif publish and char_length(s) < 10 then problem := 'too_short';
  elsif char_length(s) > 200 then problem := 'too_long';
  else problem := private.blog_text_problem(s);
  end if;
  if problem is not null then errors := errors || jsonb_build_object('summary', problem); end if;

  problem := private.blog_body_problem(b);
  if problem is null and publish and char_length(b) < 200 then problem := 'too_short'; end if;
  if problem is null and publish and exists (select 1 from regexp_matches(b, private.blog_picture_lines(), 'gn') m where not private.blog_stored(m[2])) then
    problem := 'missing_picture';
  end if;
  if problem is not null then errors := errors || jsonb_build_object('body', problem); end if;

  problem := null;
  if cp is null then problem := case when publish then 'required' end;
  elsif not private.blog_picture_ok(cp) then problem := 'bad_picture';
  elsif publish and not (private.blog_stored(cp) and private.blog_stored(regexp_replace(cp, '\.(jpg|png)$', '-card.\1'))) then problem := 'missing_picture';
  end if;
  if problem is not null then errors := errors || jsonb_build_object('cover_path', problem); end if;

  problem := null;
  if ca is null then problem := case when publish then 'required' end;
  elsif publish and char_length(ca) < 3 then problem := 'too_short';
  elsif char_length(ca) > 150 then problem := 'too_long';
  else problem := private.blog_text_problem(ca);
  end if;
  if problem is not null then errors := errors || jsonb_build_object('cover_alt', problem); end if;

  problem := null;
  if au is null then problem := case when publish then 'required' end;
  elsif au !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then problem := 'not_allowed';
  elsif au::uuid is distinct from old_author and not exists (select 1 from public.blog_authors a join public.admins x on x.user_id = a.user_id
    where a.user_id = au::uuid and x.status = 'active') then problem := 'not_allowed';
  end if;
  if problem is not null then errors := errors || jsonb_build_object('author_id', problem); end if;

  problem := null;
  if tp is null then problem := case when publish then 'required' end;
  elsif not tp = any (private.blog_topics()) then problem := 'invalid';
  end if;
  if problem is not null then errors := errors || jsonb_build_object('topic', problem); end if;
  return errors;
end
$$;

create function private.blog_post_stale(p public.blog_posts, caller uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('result', 'stale', 'id', p.id, 'version', p.version) || coalesce((
    select jsonb_build_object('by', coalesce(x.display_name, 'Charis'), 'by_me', e.actor_id is not distinct from caller, 'at', e.at)
    from public.blog_post_events e left join public.admins x on x.user_id = e.actor_id
    where e.post_id = p.id order by e.id desc limit 1), '{}')
$$;

create function private.blog_post_done(p public.blog_posts) returns jsonb
language sql immutable set search_path = ''
as $$ select jsonb_build_object('result', 'done', 'id', p.id, 'version', p.version, 'slug', p.slug) $$;

create function private.blog_post_gone(id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.blog_post_events e where e.post_id = blog_post_gone.id and e.type = 'deleted') $$;

create function private.blog_lock_post(id uuid) returns public.blog_posts
language plpgsql volatile security definer set search_path = ''
as $$
declare
  peek public.blog_posts;
begin
  if id is null then perform private.refuse('id', 'required'); end if;
  perform pg_advisory_xact_lock(hashtextextended('blog_post:' || id::text, 0));
  select * into peek from public.blog_posts p where p.id = blog_lock_post.id;
  return peek;
end
$$;

create function private.blog_fix_author(author uuid) returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('blog_slug:author', 0));
  update public.blog_authors a set slug_fixed = true where a.user_id = blog_fix_author.author and not a.slug_fixed;
end
$$;

create function public.save_blog_post(id uuid, fields jsonb, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  f jsonb := private.blog_post_fields(coalesce(fields, '{}'));
  adm public.admins := private.require_admin();
  peek public.blog_posts := private.blog_lock_post(save_blog_post.id);
  c public.blog_posts;
  old_view jsonb;
  new_slug text;
  now_at timestamptz;
begin
  if peek.id is null or not peek.ever_published then
    perform pg_advisory_xact_lock(hashtextextended('blog_slug:post', 0));
  end if;
  select * into c from public.blog_posts p where p.id = save_blog_post.id for update;
  if c.id is null and private.blog_post_gone(save_blog_post.id) then return jsonb_build_object('result', 'gone'); end if;
  if c.id is not null and private.blog_post_view(c) = f and (c.updated_by = adm.user_id or c.version = expected_version) then
    return private.blog_post_done(c);
  end if;
  if c.id is null and expected_version is not null then
    return jsonb_build_object('result', 'stale', 'id', save_blog_post.id, 'version', null);
  end if;
  if c.id is not null and c.version is distinct from expected_version then
    return private.blog_post_stale(c, adm.user_id);
  end if;
  perform private.refuse_fields(private.blog_post_problems(f, c.id is not null and c.status <> 'draft', c.author_id));

  now_at := private.clock_now();
  if c.id is null then
    new_slug := private.blog_slug(f ->> 'title', save_blog_post.id, 'post');
    insert into public.blog_posts (id, slug, title, summary, body, cover_path, cover_alt, author_id, topic, created_at, updated_at, created_by, updated_by)
    values (save_blog_post.id, new_slug, f ->> 'title', f ->> 'summary', f ->> 'body', f ->> 'cover_path', f ->> 'cover_alt', (f ->> 'author_id')::uuid,
      f ->> 'topic', now_at, now_at, adm.user_id, adm.user_id)
    returning * into c;
    insert into public.blog_post_events (post_id, type, actor_id, at, changes)
    values (c.id, 'created', adm.user_id, now_at, private.blog_diff('{}', private.blog_post_view(c) || jsonb_build_object('slug', c.slug)));
  else
    old_view := private.blog_post_view(c) || jsonb_build_object('slug', c.slug);
    new_slug := case when c.ever_published then c.slug else private.blog_slug(f ->> 'title', c.id, 'post') end;
    if c.status = 'published' and (f ->> 'author_id')::uuid is distinct from c.author_id then
      perform private.blog_fix_author((f ->> 'author_id')::uuid);
    end if;
    update public.blog_posts p set slug = new_slug, title = f ->> 'title', summary = f ->> 'summary', body = f ->> 'body', cover_path = f ->> 'cover_path',
      cover_alt = f ->> 'cover_alt', author_id = (f ->> 'author_id')::uuid, topic = f ->> 'topic', version = p.version + 1, updated_at = now_at, updated_by = adm.user_id
    where p.id = c.id returning * into c;
    insert into public.blog_post_events (post_id, type, actor_id, at, changes)
    values (c.id, 'edited', adm.user_id, now_at, private.blog_diff(old_view, private.blog_post_view(c) || jsonb_build_object('slug', c.slug)));
  end if;
  return private.blog_post_done(c);
end
$$;

create function public.publish_blog_post(id uuid, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  adm public.admins := private.require_admin();
  peek public.blog_posts := private.blog_lock_post(publish_blog_post.id);
  c public.blog_posts;
  now_at timestamptz;
begin
  select * into c from public.blog_posts p where p.id = publish_blog_post.id for update;
  if c.id is null and private.blog_post_gone(publish_blog_post.id) then return jsonb_build_object('result', 'gone'); end if;
  if c.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if c.status = 'published' and c.updated_by = adm.user_id then return private.blog_post_done(c); end if;
  if c.version is distinct from expected_version then return private.blog_post_stale(c, adm.user_id); end if;
  if c.status not in ('draft', 'unpublished') then return jsonb_build_object('result', 'invalid_status', 'status', c.status); end if;
  perform private.refuse_fields(private.blog_post_problems(private.blog_post_view(c), true, c.author_id));
  perform private.blog_fix_author(c.author_id);
  now_at := private.clock_now();
  update public.blog_posts p set status = 'published', ever_published = true, published_at = coalesce(p.published_at, now_at), last_published_at = now_at,
    unpublished_at = null, unpublished_by = null, version = p.version + 1, updated_at = now_at, updated_by = adm.user_id
  where p.id = c.id returning * into c;
  insert into public.blog_post_events (post_id, type, actor_id, at) values (c.id, 'published', adm.user_id, now_at);
  return private.blog_post_done(c);
end
$$;

create function public.unpublish_blog_post(id uuid, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  adm public.admins := private.require_admin();
  peek public.blog_posts := private.blog_lock_post(unpublish_blog_post.id);
  c public.blog_posts;
  now_at timestamptz;
begin
  select * into c from public.blog_posts p where p.id = unpublish_blog_post.id for update;
  if c.id is null and private.blog_post_gone(unpublish_blog_post.id) then return jsonb_build_object('result', 'gone'); end if;
  if c.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if c.status = 'unpublished' and c.updated_by = adm.user_id then return private.blog_post_done(c); end if;
  if c.version is distinct from expected_version then return private.blog_post_stale(c, adm.user_id); end if;
  if c.status <> 'published' then return jsonb_build_object('result', 'invalid_status', 'status', c.status); end if;
  now_at := private.clock_now();
  update public.blog_posts p set status = 'unpublished', unpublished_at = now_at, unpublished_by = adm.user_id, version = p.version + 1, updated_at = now_at, updated_by = adm.user_id
  where p.id = c.id returning * into c;
  insert into public.blog_post_events (post_id, type, actor_id, at) values (c.id, 'unpublished', adm.user_id, now_at);
  return private.blog_post_done(c);
end
$$;

create function public.delete_blog_draft(id uuid, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  adm public.admins := private.require_admin();
  peek public.blog_posts := private.blog_lock_post(delete_blog_draft.id);
  c public.blog_posts;
begin
  select * into c from public.blog_posts p where p.id = delete_blog_draft.id for update;
  if c.id is null and private.blog_post_gone(delete_blog_draft.id) then return jsonb_build_object('result', 'gone'); end if;
  if c.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if c.version is distinct from expected_version then return private.blog_post_stale(c, adm.user_id); end if;
  if c.status <> 'draft' then return jsonb_build_object('result', 'invalid_status', 'status', c.status); end if;
  delete from public.blog_posts p where p.id = c.id;
  insert into public.blog_post_events (post_id, type, actor_id, at, changes) values (c.id, 'deleted', adm.user_id, private.clock_now(), to_jsonb(c));
  return jsonb_build_object('result', 'done', 'id', c.id);
end
$$;

create function private.blog_author_view(a public.blog_authors) returns jsonb
language sql immutable set search_path = ''
as $$ select jsonb_build_object('name', a.name, 'role_title', a.role_title, 'bio', a.bio, 'photo_path', a.photo_path) $$;

create function public.save_blog_author(fields jsonb, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  f jsonb := coalesce(fields, '{}');
  nm text := private.blog_clean(f ->> 'name');
  rt text := coalesce(private.blog_clean(f ->> 'role_title'), '');
  bi text := coalesce(private.blog_clean(f ->> 'bio'), '');
  ph text := private.blog_clean(f ->> 'photo_path');
  new_view jsonb := jsonb_build_object('name', nm, 'role_title', rt, 'bio', bi, 'photo_path', ph);
  adm public.admins;
  c public.blog_authors;
  errors jsonb := '{}';
  problem text;
  old_view jsonb;
  new_slug text;
  now_at timestamptz;
begin
  adm := private.require_admin();
  perform pg_advisory_xact_lock(hashtextextended('blog_author:' || adm.user_id::text, 0));
  perform pg_advisory_xact_lock(hashtextextended('blog_slug:author', 0));
  select * into c from public.blog_authors a where a.user_id = adm.user_id for update;
  if c.user_id is not null and private.blog_author_view(c) = new_view then
    return jsonb_build_object('result', 'done', 'id', c.user_id, 'version', c.version);
  end if;
  if c.user_id is null and expected_version is not null then
    return jsonb_build_object('result', 'stale', 'id', adm.user_id, 'version', null);
  end if;
  if c.user_id is not null and c.version is distinct from expected_version then
    return jsonb_build_object('result', 'stale', 'id', c.user_id, 'version', c.version) || coalesce((
      select jsonb_build_object('by', coalesce(x.display_name, 'Charis'), 'by_me', e.actor_id is not distinct from adm.user_id, 'at', e.at)
      from public.blog_author_events e left join public.admins x on x.user_id = e.actor_id
      where e.user_id = c.user_id order by e.id desc limit 1), '{}');
  end if;

  if nm is null then problem := 'required';
  elsif char_length(nm) < 2 then problem := 'too_short';
  elsif char_length(nm) > 60 then problem := 'too_long';
  else problem := private.blog_text_problem(nm);
  end if;
  if problem is not null then errors := errors || jsonb_build_object('name', problem); end if;
  problem := case when char_length(rt) > 60 then 'too_long' else private.blog_text_problem(rt) end;
  if problem is not null then errors := errors || jsonb_build_object('role_title', problem); end if;
  problem := case when char_length(bi) > 300 then 'too_long' else private.blog_text_problem(bi) end;
  if problem is not null then errors := errors || jsonb_build_object('bio', problem); end if;
  if ph is not null and ph !~ ('^authors/' || adm.user_id::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png)$') then
    errors := errors || '{"photo_path": "bad_picture"}';
  end if;
  perform private.refuse_fields(errors);

  now_at := private.clock_now();
  if c.user_id is null then
    insert into public.blog_authors (user_id, name, slug, role_title, bio, photo_path, created_at, updated_at)
    values (adm.user_id, nm, private.blog_slug(nm, adm.user_id, 'author'), rt, bi, ph, now_at, now_at)
    returning * into c;
    insert into public.blog_author_events (user_id, type, actor_id, at, changes) values (c.user_id, 'created', adm.user_id, now_at, private.blog_diff('{}', new_view));
  else
    old_view := private.blog_author_view(c);
    new_slug := case when c.slug_fixed then c.slug else private.blog_slug(nm, c.user_id, 'author') end;
    update public.blog_authors a set name = nm, slug = new_slug, role_title = rt, bio = bi, photo_path = ph, version = a.version + 1, updated_at = now_at
    where a.user_id = c.user_id returning * into c;
    insert into public.blog_author_events (user_id, type, actor_id, at, changes) values (c.user_id, 'edited', adm.user_id, now_at, private.blog_diff(old_view, new_view));
  end if;
  return jsonb_build_object('result', 'done', 'id', c.user_id, 'version', c.version);
end
$$;

create function public.my_blog_author() returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  adm public.admins := private.require_admin();
begin
  return (select jsonb_build_object('user_id', a.user_id, 'name', a.name, 'slug', a.slug, 'slug_fixed', a.slug_fixed, 'role_title', a.role_title,
    'bio', a.bio, 'photo_path', a.photo_path, 'version', a.version) from public.blog_authors a where a.user_id = adm.user_id);
end
$$;

create function public.admin_blog_author_choices() returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_admin();
  return coalesce((select jsonb_agg(jsonb_build_object('user_id', a.user_id, 'name', a.name, 'slug', a.slug, 'photo_path', a.photo_path) order by a.name, a.user_id)
    from public.blog_authors a join public.admins x on x.user_id = a.user_id where x.status = 'active'), '[]');
end
$$;

create view public.admin_blog_posts with (security_invoker = true) as
  select p.id, p.slug, p.title, p.summary, p.body, p.cover_path, p.cover_alt, p.author_id, a.name as author_name,
    coalesce(ax.status = 'active', false) as author_on_staff, p.topic, p.status,
    case
      when p.status = 'draft' then 'Not published yet'
      when p.status = 'published' and p.last_published_at > p.published_at then 'Live again since ' || to_char(p.last_published_at at time zone 'Africa/Lagos', 'FMDD FMMonth YYYY')
      when p.status = 'published' then 'Live since ' || to_char(p.published_at at time zone 'Africa/Lagos', 'FMDD FMMonth YYYY')
      else 'Taken down ' || to_char(p.unpublished_at at time zone 'Africa/Lagos', 'FMDD FMMonth YYYY') || ' by ' || coalesce(ux.display_name, 'Charis')
    end as status_line,
    p.ever_published, p.published_at, p.last_published_at, p.unpublished_at, p.unpublished_by, ux.display_name as unpublished_by_name,
    p.version, p.created_at, p.updated_at, p.created_by, p.updated_by,
    (select e.at from public.blog_post_events e where e.post_id = p.id order by e.id desc limit 1) as last_changed_at,
    (select coalesce(x.display_name, 'Charis') from public.blog_post_events e left join public.admins x on x.user_id = e.actor_id
      where e.post_id = p.id order by e.id desc limit 1) as last_changed_by
  from public.blog_posts p
  left join public.blog_authors a on a.user_id = p.author_id
  left join public.admins ax on ax.user_id = p.author_id
  left join public.admins ux on ux.user_id = p.unpublished_by
  where (select public.is_admin());

create view public.admin_blog_post_events with (security_invoker = true) as
  select e.id, e.post_id, e.type, e.actor_id, coalesce(x.display_name, 'Charis') as actor_name, e.at, e.changes
  from public.blog_post_events e left join public.admins x on x.user_id = e.actor_id
  where (select public.is_admin());

grant select on public.admin_blog_posts, public.admin_blog_post_events to authenticated;

create function private.blog_card(p public.blog_posts) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('id', p.id, 'slug', p.slug, 'title', p.title, 'summary', p.summary, 'topic', p.topic, 'cover_path', p.cover_path, 'cover_alt', p.cover_alt,
    'published_at', p.published_at, 'read_minutes', private.blog_read_minutes(p.body),
    'author', (select jsonb_build_object('slug', a.slug, 'name', a.name, 'photo_path', a.photo_path) from public.blog_authors a where a.user_id = p.author_id))
$$;

create function private.blog_page(topic text, author uuid, before_at timestamptz, before_id uuid, page int) returns jsonb
language sql stable security definer set search_path = ''
as $$
  with found as (
    select p, row_number() over (order by p.published_at desc, p.id desc) as n
    from public.blog_posts p
    where p.status = 'published' and (blog_page.topic is null or p.topic = blog_page.topic) and (blog_page.author is null or p.author_id = blog_page.author)
      and (blog_page.before_at is null or (p.published_at, p.id) < (blog_page.before_at, blog_page.before_id))
    order by p.published_at desc, p.id desc
    limit page + 1)
  select jsonb_build_object('posts', coalesce(jsonb_agg(private.blog_card(f.p) order by f.n) filter (where f.n <= page), '[]'), 'more', count(*) > page)
  from found f
$$;

create function private.blog_cache() returns void
language sql volatile set search_path = ''
as $$ select set_config('response.headers', '[{"Cache-Control": "public, max-age=300"}]', true) $$;

create function public.blog_posts(topic text default null, before_at timestamptz default null, before_id uuid default null) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  t text := case when blog_posts.topic = any (private.blog_topics()) then blog_posts.topic end;
begin
  perform private.blog_cache();
  if (before_at is null) <> (before_id is null) then return jsonb_build_object('posts', '[]'::jsonb, 'more', false); end if;
  return private.blog_page(t, null, before_at, before_id, case when before_at is null then 13 else 12 end);
end
$$;

create function public.blog_post(slug text) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  p public.blog_posts;
begin
  perform private.blog_cache();
  select * into p from public.blog_posts x where x.slug = blog_post.slug and x.status = 'published';
  if p.id is null then return null; end if;
  return private.blog_card(p) || jsonb_build_object('body', p.body, 'updated_at', p.updated_at,
    'author', (select jsonb_build_object('slug', a.slug, 'name', a.name, 'role_title', a.role_title, 'bio', a.bio, 'photo_path', a.photo_path)
      from public.blog_authors a where a.user_id = p.author_id),
    'more', (select coalesce(jsonb_agg(private.blog_card(o.x) order by o.n), '[]')
      from (select x, row_number() over (order by x.topic = p.topic desc, x.published_at desc, x.id desc) as n
        from public.blog_posts x where x.status = 'published' and x.id <> p.id order by n limit 3) o));
end
$$;

create function public.blog_author(slug text, before_at timestamptz default null, before_id uuid default null) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  a public.blog_authors;
  live int;
begin
  perform private.blog_cache();
  select * into a from public.blog_authors x where x.slug = blog_author.slug;
  if a.user_id is null then return null; end if;
  select count(*) into live from public.blog_posts p where p.author_id = a.user_id and p.status = 'published';
  if live = 0 then return null; end if;
  return jsonb_build_object('slug', a.slug, 'name', a.name, 'role_title', a.role_title, 'bio', a.bio, 'photo_path', a.photo_path, 'post_count', live)
    || case when (before_at is null) <> (before_id is null) then jsonb_build_object('posts', '[]'::jsonb, 'more', false)
      else private.blog_page(null, a.user_id, before_at, before_id, 12) end;
end
$$;

create function public.blog_post_slugs() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.blog_cache();
  return coalesce((select jsonb_agg(jsonb_build_object('slug', r.slug, 'title', r.title, 'summary', r.summary, 'published_at', r.published_at,
      'updated_at', r.updated_at, 'author_slug', r.author_slug, 'author_name', r.author_name) order by r.published_at desc, r.id desc)
    from (select p.id, p.slug, p.title, p.summary, p.published_at, p.updated_at, a.slug as author_slug, a.name as author_name
      from public.blog_posts p join public.blog_authors a on a.user_id = p.author_id
      where p.status = 'published' order by p.published_at desc, p.id desc limit 5000) r), '[]');
end
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('blog-images', 'blog-images', true, 5242880, '{image/jpeg,image/png}');
create policy blog_images_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'blog-images' and (select public.is_admin()) and (
    name ~ '^posts/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(-card)?\.(jpg|png)$'
    or name ~ ('^authors/' || (select auth.uid())::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png)$')));
create policy blog_images_admin_select on storage.objects for select to authenticated
  using (bucket_id = 'blog-images' and (select public.is_admin()));

grant execute on function
  public.save_blog_post(uuid, jsonb, int),
  public.publish_blog_post(uuid, int),
  public.unpublish_blog_post(uuid, int),
  public.delete_blog_draft(uuid, int),
  public.save_blog_author(jsonb, int),
  public.my_blog_author(),
  public.admin_blog_author_choices()
to authenticated;
grant execute on function
  public.blog_posts(text, timestamptz, uuid),
  public.blog_post(text),
  public.blog_author(text, timestamptz, uuid),
  public.blog_post_slugs()
to anon, authenticated;
