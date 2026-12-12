create function public.save_outlet_billing(outlet_id uuid, fields jsonb, head_account_id uuid, expected_version int, confirm_duplicate boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  o public.outlets;
  b public.sm_branches;
  a public.sm_accounts;
  r jsonb;
  now_at timestamptz := private.clock_now();
begin
  if jsonb_typeof(fields) is distinct from 'object' then perform private.refuse('fields', 'invalid'); end if;
  select * into o from public.outlets x where x.id = save_outlet_billing.outlet_id for update;
  if o.id is null then perform private.refuse('outlet_id', 'not_found'); end if;
  if not exists (select 1 from public.outlet_types t where t.id = o.type_id and t.slug = 'supermarket') then perform private.refuse('outlet_id', 'not_supermarket'); end if;
  select * into b from public.sm_branches x where x.outlet_id = o.id for update;
  if b.outlet_id is not null then
    select * into a from public.sm_accounts x where x.id = b.account_id;
    if head_account_id is not null and head_account_id <> a.id then perform private.refuse('head_account_id', 'already_billed'); end if;
    return public.save_sm_account(a.id, fields || jsonb_build_object('billing_mode', a.billing_mode), expected_version, confirm_duplicate);
  end if;
  if head_account_id is null then
    r := public.save_sm_account(null, fields || jsonb_build_object('billing_mode', 'branch'), null, confirm_duplicate);
    if r ->> 'result' <> 'done' then return r; end if;
    return public.add_sm_branch((r ->> 'id')::uuid, o.id, null, (r ->> 'version')::int, true);
  end if;
  select * into a from public.sm_accounts x where x.id = head_account_id for update;
  if a.id is null then perform private.refuse('head_account_id', 'not_found'); end if;
  if a.status <> 'active' then perform private.refuse('head_account_id', 'closed'); end if;
  if a.billing_mode = 'branch' then
    perform private.sm_event(a.id, null, null, null, null, 'account_changed', 'internal', jsonb_build_object(
      'before', jsonb_build_object('billing_mode', 'branch'), 'after', jsonb_build_object('billing_mode', 'head_office')), now_at);
    update public.sm_accounts x set billing_mode = 'head_office', version = x.version + 1, updated_at = now_at where x.id = a.id returning * into a;
  end if;
  return public.add_sm_branch(a.id, o.id, null, a.version, confirm_duplicate);
end
$$;

create function public.stop_outlet_billing(outlet_id uuid, expected_version int, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  b public.sm_branches;
  a public.sm_accounts;
  r jsonb;
begin
  select * into b from public.sm_branches x where x.outlet_id = stop_outlet_billing.outlet_id;
  if b.outlet_id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  r := public.remove_sm_branch(b.outlet_id, expected_version, reason);
  if r ->> 'result' <> 'done' then return r; end if;
  select * into a from public.sm_accounts x where x.id = b.account_id;
  if a.status = 'active' and not exists (select 1 from public.sm_branches x where x.account_id = a.id) then
    perform private.sm_set_account_status(a.id, a.version, reason, 'closed');
  end if;
  return r;
end
$$;

grant execute on function public.save_outlet_billing(uuid, jsonb, uuid, int, boolean), public.stop_outlet_billing(uuid, int, text) to authenticated;
