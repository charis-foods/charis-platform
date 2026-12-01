alter default privileges in schema public revoke all on tables from anon, authenticated, service_role;
alter default privileges in schema public revoke all on sequences from anon, authenticated, service_role;
alter default privileges in schema public revoke all on functions from anon, authenticated, service_role;
alter default privileges revoke execute on functions from public;

create schema private;
revoke all on schema private from public, anon, authenticated, service_role;

create function private.clock_now() returns timestamptz
language sql volatile set search_path = ''
as $$ select clock_timestamp() $$;

create function public.session_is_live() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from auth.sessions s
    where s.id = case
        when auth.jwt() ->> 'session_id' ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
        then (auth.jwt() ->> 'session_id')::uuid
      end
      and s.user_id::text = auth.jwt() ->> 'sub'
  )
$$;
grant execute on function public.session_is_live() to authenticated;
