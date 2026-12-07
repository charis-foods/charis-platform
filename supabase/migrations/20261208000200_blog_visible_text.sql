create or replace function private.blog_visible_text(body text) returns text
language sql immutable set search_path = ''
as $$
  select replace(regexp_replace(regexp_replace(regexp_replace(coalesce(body, ''), private.blog_picture_lines(), '\1', 'gn'),
    '^(### |## |- |> |[0-9]+\. )', '', 'gn'), private.blog_link_marks(), '\1', 'g'), '*', '')
$$;
