create or replace function private.blog_clean(v text) returns text
language sql immutable set search_path = ''
as $$ select nullif(regexp_replace(replace(v, E'\r\n', E'\n'), '^[[:space:]]+|[[:space:]]+$', '', 'g'), '') $$;

alter table public.blog_posts drop constraint blog_posts_live_complete;
alter table public.blog_posts add constraint blog_posts_live_complete check (
  status = 'draft' or coalesce(
    char_length(private.blog_clean(title)) >= 3 and char_length(private.blog_clean(summary)) >= 10
    and cover_path is not null and char_length(private.blog_clean(cover_alt)) >= 3
    and author_id is not null and topic is not null and char_length(private.blog_clean(body)) >= 200, false)
);

create or replace function private.blog_body_problem(body text) returns text
language plpgsql immutable set search_path = ''
as $$
declare
  b text := coalesce(body, '');
  without_pictures text;
  bad_link boolean;
  contact_link boolean;
  bad_picture boolean;
  picture_count int;
begin
  if char_length(b) > 20000 then return 'too_long'; end if;
  without_pictures := regexp_replace(b, private.blog_picture_lines(), '', 'gn');
  if without_pictures ~ ('!' || private.blog_link_marks()) then return 'bad_picture'; end if;
  select bool_or(not private.blog_link_ok(m[2]) and not private.blog_contact_link(m[2])), bool_or(not private.blog_link_ok(m[2]))
    into bad_link, contact_link from regexp_matches(without_pictures, private.blog_link_marks(), 'g') m;
  if bad_link then return 'bad_link'; end if;
  if contact_link then return 'contact_link'; end if;
  select bool_or(not private.blog_picture_ok(m[2]) or private.blog_clean(m[1]) is null), count(*)
    into bad_picture, picture_count from regexp_matches(b, private.blog_picture_lines(), 'gn') m;
  if bad_picture then return 'bad_picture'; end if;
  if picture_count > 10 then return 'too_many_pictures'; end if;
  return private.blog_text_problem(private.blog_visible_text(b));
end
$$;

create function private.blog_lock_post_id(id uuid) returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if id is null then perform private.refuse('id', 'required'); end if;
  perform pg_advisory_xact_lock(hashtextextended('blog_post:' || id::text, 0));
end
$$;

revoke all on function private.blog_lock_post_id(uuid) from public, anon, authenticated, service_role;

create or replace function private.blog_lock_post(id uuid) returns public.blog_posts
language plpgsql volatile security definer set search_path = ''
as $$
declare
  peek public.blog_posts;
begin
  perform private.blog_lock_post_id(id);
  select * into peek from public.blog_posts p where p.id = blog_lock_post.id;
  return peek;
end
$$;

create or replace function public.save_blog_post(id uuid, fields jsonb, expected_version int) returns jsonb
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
  if peek.id is null or (not peek.ever_published and peek.title is distinct from f ->> 'title') then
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
    new_slug := case when c.ever_published or c.title is not distinct from f ->> 'title' then c.slug else private.blog_slug(f ->> 'title', c.id, 'post') end;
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

create or replace function public.publish_blog_post(id uuid, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  adm public.admins := private.require_admin();
  c public.blog_posts;
  now_at timestamptz;
begin
  perform private.blog_lock_post_id(publish_blog_post.id);
  select * into c from public.blog_posts p where p.id = publish_blog_post.id for update;
  if c.id is null and private.blog_post_gone(publish_blog_post.id) then return jsonb_build_object('result', 'gone'); end if;
  if c.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if c.status = 'published' and c.updated_by = adm.user_id then return private.blog_post_done(c); end if;
  if c.version is distinct from expected_version then return private.blog_post_stale(c, adm.user_id); end if;
  if c.status not in ('draft', 'unpublished') then return jsonb_build_object('result', 'invalid_status', 'status', c.status); end if;
  perform private.refuse_fields(private.blog_post_problems(private.blog_post_fields(private.blog_post_view(c)), true, c.author_id));
  perform private.blog_fix_author(c.author_id);
  now_at := private.clock_now();
  update public.blog_posts p set status = 'published', ever_published = true, published_at = coalesce(p.published_at, now_at), last_published_at = now_at,
    unpublished_at = null, unpublished_by = null, version = p.version + 1, updated_at = now_at, updated_by = adm.user_id
  where p.id = c.id returning * into c;
  insert into public.blog_post_events (post_id, type, actor_id, at) values (c.id, 'published', adm.user_id, now_at);
  return private.blog_post_done(c);
end
$$;

create or replace function public.unpublish_blog_post(id uuid, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  adm public.admins := private.require_admin();
  c public.blog_posts;
  now_at timestamptz;
begin
  perform private.blog_lock_post_id(unpublish_blog_post.id);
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

create or replace function public.delete_blog_draft(id uuid, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  adm public.admins := private.require_admin();
  c public.blog_posts;
begin
  perform private.blog_lock_post_id(delete_blog_draft.id);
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
