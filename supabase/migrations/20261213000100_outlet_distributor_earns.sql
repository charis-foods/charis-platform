create or replace function public.save_outlet_billing(outlet_id uuid, fields jsonb, head_account_id uuid, expected_version int, confirm_duplicate boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  o public.outlets;
  b public.sm_branches;
  a public.sm_accounts;
  r jsonb;
  earner uuid;
  now_at timestamptz := private.clock_now();
begin
  if jsonb_typeof(fields) is distinct from 'object' then perform private.refuse('fields', 'invalid'); end if;
  select * into o from public.outlets x where x.id = save_outlet_billing.outlet_id for update;
  if o.id is null then perform private.refuse('outlet_id', 'not_found'); end if;
  select d.id into earner from public.distributors d where d.id = o.distributor_id and d.approval_status = 'approved' for share;
  select * into b from public.sm_branches x where x.outlet_id = o.id for update;
  if b.outlet_id is not null then
    select * into a from public.sm_accounts x where x.id = b.account_id;
    if head_account_id is not null and head_account_id <> a.id then perform private.refuse('head_account_id', 'already_billed'); end if;
    return public.save_sm_account(a.id, fields || jsonb_build_object('billing_mode', a.billing_mode), expected_version, confirm_duplicate);
  end if;
  begin
    if head_account_id is null then
      r := public.save_sm_account(null, fields || jsonb_build_object('billing_mode', 'branch'), null, confirm_duplicate);
      if r ->> 'result' <> 'done' then return r; end if;
      r := public.add_sm_branch((r ->> 'id')::uuid, o.id, earner, (r ->> 'version')::int, confirm_duplicate);
    else
      select * into a from public.sm_accounts x where x.id = head_account_id for update;
      if a.id is null then perform private.refuse('head_account_id', 'not_found'); end if;
      if a.status <> 'active' then perform private.refuse('head_account_id', 'closed'); end if;
      if a.billing_mode = 'branch' and exists (select 1 from public.sm_branches x where x.account_id = a.id) then
        perform private.sm_event(a.id, null, null, null, null, 'account_changed', 'internal', jsonb_build_object(
          'before', jsonb_build_object('billing_mode', 'branch'), 'after', jsonb_build_object('billing_mode', 'head_office')), now_at);
        update public.sm_accounts x set billing_mode = 'head_office', version = x.version + 1, updated_at = now_at where x.id = a.id returning * into a;
      end if;
      r := public.add_sm_branch(a.id, o.id, earner, a.version, confirm_duplicate);
    end if;
    if r ->> 'result' <> 'done' then raise exception 'not_added' using errcode = 'CH001'; end if;
  exception when sqlstate 'CH001' then
    return r;
  end;
  return r;
end
$$;

create function private.fill_branch_earners() returns int
language plpgsql security definer set search_path = ''
as $$
declare
  b record;
  n int := 0;
  now_at timestamptz := private.clock_now();
begin
  for b in
    select x.outlet_id, x.account_id, o.distributor_id from public.sm_branches x
    join public.outlets o on o.id = x.outlet_id
    join public.distributors d on d.id = o.distributor_id and d.approval_status = 'approved'
    where x.distributor_id is null
      and not exists (select 1 from public.sm_events e where e.outlet_id = x.outlet_id and e.type = 'branch_link_changed')
    order by x.outlet_id
    for update of x
  loop
    perform private.sm_event(b.account_id, null, b.outlet_id, null, null, 'branch_link_changed', 'internal',
      jsonb_build_object('from', null, 'to', b.distributor_id, 'reason', 'Copied from the shop''s linked distributor account (owner, 13 December 2026)', 'forfeited', 0, 'forfeited_kobo', 0), now_at);
    update public.sm_branches x set distributor_id = b.distributor_id, linked_since = now_at, version = x.version + 1, updated_at = now_at
    where x.outlet_id = b.outlet_id;
    n := n + 1;
  end loop;
  return n;
end
$$;
revoke all on function private.fill_branch_earners() from public, anon, authenticated, service_role;

select private.fill_branch_earners();
