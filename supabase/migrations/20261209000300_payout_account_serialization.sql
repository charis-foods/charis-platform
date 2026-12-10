create or replace function public.set_payout_account(bank text, name text, number text, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.approved_distributor_id();
  d public.distributors;
  pa public.payout_accounts;
  b text := private.require_text(bank, 'bank', 80);
  n text := private.require_text(name, 'name', 120);
  num text := regexp_replace(coalesce(number, ''), '\s', '', 'g');
  now_at timestamptz;
begin
  if me is null then raise exception 'not_allowed' using errcode = '42501'; end if;
  if num !~ '^[0-9]{10}$' then perform private.refuse('number', 'invalid'); end if;
  select * into d from public.distributors x
  where x.id = me and x.user_id = auth.uid() and x.approval_status = 'approved'
  for no key update;
  if d.id is null or not public.session_is_live() then raise exception 'not_allowed' using errcode = '42501'; end if;
  if not private.fresh_sign_in() then raise exception 'not_allowed' using errcode = '42501', detail = 'sign_in_again'; end if;
  now_at := private.clock_now();
  select * into pa from public.payout_accounts x where x.distributor_id = me for update;
  if pa.distributor_id is null then
    if expected_version is not null then return jsonb_build_object('result', 'stale', 'version', null); end if;
    insert into public.payout_accounts (distributor_id, bank_name, account_name, account_number, changed_at)
    values (me, b, n, num, now_at) returning * into pa;
  else
    if pa.version is distinct from expected_version then
      return jsonb_build_object('result', 'stale', 'version', pa.version, 'bank_name', pa.bank_name, 'account_name', pa.account_name, 'last4', right(pa.account_number, 4));
    end if;
    update public.payout_accounts x set bank_name = b, account_name = n, account_number = num, changed_at = now_at, version = x.version + 1
    where x.distributor_id = me returning * into pa;
  end if;
  insert into public.payout_account_history (distributor_id, version, bank_name, account_name, account_number, changed_at, session_id)
  values (me, pa.version, pa.bank_name, pa.account_name, pa.account_number, now_at, (auth.jwt() ->> 'session_id')::uuid);
  insert into public.distributor_events (distributor_id, type, actor_id, at, data) values (me, 'payout_account_changed', auth.uid(), now_at, jsonb_build_object('version', pa.version));
  perform private.distributor_email(d, 'payout_account_changed', 'payout_account', null, 'Your payout account was changed',
    'The payout bank account on your Charis distributor account was changed on ' || to_char(now_at at time zone 'Africa/Lagos', 'FMDD FMMonth YYYY') || '.'
    || case when exists (select 1 from public.notification_jobs j where j.distributor_id = d.id and j.about = 'payout_account' and j.status in ('pending', 'failed', 'unknown') and j.replaced_by is null)
      then ' It was changed more than once.' else '' end
    || E'\n\nIf this wasn''t you, contact Charis now.', '/profile', now_at);
  return jsonb_build_object('result', 'done', 'version', pa.version);
end
$$;
