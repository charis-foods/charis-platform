import { z } from 'zod'
import { sql } from '../../auth/local'
import { afterTest } from './cleanup'

const safeToken = z.string().regex(/^[A-Za-z0-9-]{6,64}$/)

const cleanSql = (token: string): string => {
  const like = `'%${safeToken.parse(token)}%'`
  return `begin;
    set local charis.personal_data_removal = 'on';
    set local storage.allow_delete_query = 'true';
    create temp table gone on commit drop as
      select p.id, p.cover_path, p.body from public.blog_posts p where p.title like ${like}
      union
      select e.post_id, e.changes ->> 'cover_path', coalesce(e.changes ->> 'body', '') from public.blog_post_events e
      where e.type = 'deleted' and e.changes ->> 'title' like ${like};
    create temp table gone_files on commit drop as
      select g.cover_path as name from gone g where g.cover_path is not null
      union select regexp_replace(g.cover_path, '\\.(jpg|png)$', '-card.\\1') from gone g where g.cover_path is not null
      union select m[2] from gone g, regexp_matches(g.body, private.blog_picture_lines(), 'gn') m;
    delete from storage.objects where bucket_id = 'blog-images' and name in (select name from gone_files);
    delete from public.blog_post_events where post_id in (select id from gone);
    delete from public.blog_posts where id in (select id from gone);
    commit;`
}

export const blogDb = {
  clean: (token: string): void => { sql(cleanSql(token)) },
  forget: (token: string): void => { afterTest(() => { sql(cleanSql(token)) }) },
  status: (token: string): string => sql(`select coalesce(string_agg(status, ',' order by created_at), 'none') from public.blog_posts where title like '%${safeToken.parse(token)}%'`),
  events: (token: string): string => sql(`select count(*) from public.blog_post_events e where e.post_id in (select id from public.blog_posts where title like '%${safeToken.parse(token)}%')`),
}
