-- Part P, PR 3b (PRD AC-77 and AC-78.1): a new customer's own prices are saved together with its approval or its first
-- billing, so if either is refused, nothing is saved. Own prices set here are first prices, so no reason is needed.
-- New functions: the live screens keep calling approve_distributor and save_outlet_billing as they are.

-- prices: [{variant_id, kind (wholesale or middleman), price_kobo}].
create function public.approve_distributor_with_prices(id uuid, expected_version int, customer_message text, internal_note text, prices jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  r jsonb;
  saved jsonb;
begin
  if jsonb_typeof(prices) is distinct from 'array' or jsonb_array_length(prices) > 500 then perform private.refuse('prices', 'invalid'); end if;
  begin
  r := public.approve_distributor(approve_distributor_with_prices.id, expected_version, customer_message, internal_note);
  if r ->> 'result' is distinct from 'done' or jsonb_array_length(prices) = 0 then return r; end if;
  if exists (select 1 from jsonb_array_elements(prices) p where jsonb_typeof(p) <> 'object' or p ->> 'kind' not in ('wholesale', 'middleman')) then
    perform private.refuse('prices', 'invalid');
  end if;
  saved := public.save_prices((select jsonb_agg(jsonb_build_object('variant_id', p -> 'variant_id', 'kind', p -> 'kind', 'scope', 'own',
    'distributor_id', approve_distributor_with_prices.id, 'price_kobo', p -> 'price_kobo', 'expected_version', null) order by n)
    from jsonb_array_elements(prices) with ordinality x(p, n)), null);
  -- A price saved by someone else in the same moment: undo the approval too, so the screen can try again.
  if saved ->> 'result' = 'stale' then raise exception 'prices changed' using errcode = 'CP002'; end if;
  exception when sqlstate 'CP002' then
    return jsonb_build_object('result', 'stale');
  end;
  return r;
end
$$;
revoke all on function public.approve_distributor_with_prices(uuid, int, text, text, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.approve_distributor_with_prices(uuid, int, text, text, jsonb) to authenticated;

-- prices: [{variant_id, price_kobo}], the new supermarket's own supermarket prices. Only for a shop that starts paying its
-- own invoices; a shop added as a branch pays its head office's prices (AC-78.2).
create function public.save_outlet_billing_with_prices(outlet_id uuid, fields jsonb, head_account_id uuid, expected_version int, confirm_duplicate boolean, prices jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  r jsonb;
  saved jsonb;
  account uuid;
  was_billed boolean;
begin
  if jsonb_typeof(prices) is distinct from 'array' or jsonb_array_length(prices) > 500 then perform private.refuse('prices', 'invalid'); end if;
  if jsonb_array_length(prices) > 0 and head_account_id is not null then perform private.refuse('prices', 'head_office_prices'); end if;
  begin
  was_billed := exists (select 1 from public.sm_branches b where b.outlet_id = save_outlet_billing_with_prices.outlet_id);
  r := public.save_outlet_billing(save_outlet_billing_with_prices.outlet_id, fields, head_account_id, expected_version, confirm_duplicate);
  if r ->> 'result' is distinct from 'done' or jsonb_array_length(prices) = 0 then return r; end if;
  if was_billed then perform private.refuse('prices', 'already_billed'); end if;
  select b.account_id into account from public.sm_branches b where b.outlet_id = save_outlet_billing_with_prices.outlet_id;
  if exists (select 1 from jsonb_array_elements(prices) p where jsonb_typeof(p) <> 'object') then perform private.refuse('prices', 'invalid'); end if;
  saved := public.save_prices((select jsonb_agg(jsonb_build_object('variant_id', p -> 'variant_id', 'kind', 'supermarket', 'scope', 'own',
    'sm_account_id', account, 'price_kobo', p -> 'price_kobo', 'expected_version', null) order by n)
    from jsonb_array_elements(prices) with ordinality x(p, n)), null);
  if saved ->> 'result' = 'stale' then raise exception 'prices changed' using errcode = 'CP002'; end if;
  exception when sqlstate 'CP002' then
    return jsonb_build_object('result', 'stale');
  end;
  return r;
end
$$;
revoke all on function public.save_outlet_billing_with_prices(uuid, jsonb, uuid, int, boolean, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.save_outlet_billing_with_prices(uuid, jsonb, uuid, int, boolean, jsonb) to authenticated;
