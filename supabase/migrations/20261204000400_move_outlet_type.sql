create function public.move_outlet_type(id uuid, expected_version int, other_id uuid, other_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  t public.outlet_types;
  o public.outlet_types;
begin
  if move_outlet_type.id is null then perform private.refuse('id', 'required'); end if;
  if move_outlet_type.other_id is null or move_outlet_type.other_id = move_outlet_type.id then perform private.refuse('other_id', 'invalid'); end if;
  perform pg_advisory_xact_lock(hashtextextended('outlet_type:' || least(move_outlet_type.id, move_outlet_type.other_id)::text, 0));
  perform pg_advisory_xact_lock(hashtextextended('outlet_type:' || greatest(move_outlet_type.id, move_outlet_type.other_id)::text, 0));
  perform 1 from public.outlet_types x where x.id in (move_outlet_type.id, move_outlet_type.other_id) order by x.id for update;
  select * into t from public.outlet_types x where x.id = move_outlet_type.id;
  select * into o from public.outlet_types x where x.id = move_outlet_type.other_id;
  if t.id is null or o.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if t.version is distinct from expected_version then return private.setting_stale('outlet_types', t.id, t.version); end if;
  if o.version is distinct from other_version then return private.setting_stale('outlet_types', o.id, o.version); end if;
  update public.outlet_types x set sort_order = o.sort_order, version = x.version + 1 where x.id = t.id;
  update public.outlet_types x set sort_order = t.sort_order, version = x.version + 1 where x.id = o.id;
  return jsonb_build_object('result', 'done', 'id', t.id, 'version', t.version + 1);
end
$$;

revoke all on function public.move_outlet_type(uuid, int, uuid, int) from public, anon;
grant execute on function public.move_outlet_type(uuid, int, uuid, int) to authenticated;
