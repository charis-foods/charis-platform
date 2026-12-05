alter table public.distributor_events drop constraint distributor_events_type_check;
alter table public.distributor_events add constraint distributor_events_type_check
  check (type in ('registered', 'profile_changed', 'email_changed', 'approved', 'declined', 'closed', 'reopened',
    'phone_changed', 'phone_trusted', 'shares_forfeited', 'shares_restored', 'payout_account_changed'));

alter table public.notification_jobs
  add column payout_id uuid references public.distributor_payouts,
  add column about text check (about in ('order', 'review', 'payout', 'payout_account', 'phone', 'phone_trusted'));
create index on public.notification_jobs (payout_id);
update public.notification_jobs set about = case when order_id is not null then 'order' else 'review' end where audience = 'distributor';

alter table public.notification_jobs drop constraint notification_jobs_template_check;
alter table public.notification_jobs add constraint notification_jobs_template_check check (template in (
  'new_application', 'owner_notice', 'application_approved', 'application_declined', 'account_closed', 'account_reopened', 'test',
  'invoice_ready', 'invoice_settled', 'do_not_pay', 'payment_submitted', 'cancelled_receipt', 'receipt_requested', 'money_requested', 'balance_pending',
  'payment_confirmed', 'confirmation_withdrawn', 'refund_recorded', 'delivery_date', 'delivered', 'delivery_corrected',
  'order_cancelled', 'order_refunded', 'order_reopened', 'payment_corrected',
  'payout_recorded', 'payout_voided', 'payout_corrected', 'payout_account_changed', 'phone_changed', 'phone_trusted'));

create or replace function private.stamp_email() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.audience = 'distributor' then
    new.about := coalesce(new.about, case when new.payout_id is not null then 'payout' when new.order_id is not null then 'order' else 'review' end);
    if new.order_id is not null then
      new.order_version := (select o.version from public.orders o where o.id = new.order_id);
    end if;
  end if;
  return new;
end
$$;

create or replace function private.replace_older_emails() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.notification_jobs j set
    replaced_by = new.id,
    status = case when j.status = 'pending' then 'skipped' else j.status end,
    last_error = case when j.status = 'pending' then 'A newer email replaced it' else j.last_error end
  where j.audience = 'distributor' and j.id <> new.id and j.replaced_by is null and j.status in ('pending', 'failed', 'unknown')
    and j.distributor_id = new.distributor_id and j.about is not distinct from new.about
    and j.order_id is not distinct from new.order_id and j.payout_id is not distinct from new.payout_id;
  return null;
end
$$;

create or replace function private.job_still_true(j public.notification_jobs) returns boolean
language plpgsql stable security definer set search_path = ''
as $$
declare
  o public.orders;
begin
  if j.audience = 'distributor' then
    if exists (select 1 from public.notification_jobs k where k.audience = 'distributor' and k.distributor_id = j.distributor_id
        and k.about is not distinct from j.about and k.order_id is not distinct from j.order_id and k.payout_id is not distinct from j.payout_id and k.seq > j.seq) then
      return false;
    end if;
    if j.about = 'payout' then
      return case j.template
        when 'payout_voided' then exists (select 1 from public.distributor_payouts p where p.id = j.payout_id and p.voided_at is not null)
        else exists (select 1 from public.distributor_payouts p where p.id = j.payout_id and p.voided_at is null) end;
    end if;
    if j.about in ('payout_account', 'phone', 'phone_trusted') then return true; end if;
    if j.order_id is null then
      return j.source_id = (select max(r.id)::text from public.distributor_reviews r where r.distributor_id = j.distributor_id);
    end if;
    return j.order_version = (select x.version from public.orders x where x.id = j.order_id)
      and case j.template
        when 'invoice_ready' then private.account_allowed((private.current_invoice(j.order_id)).bank_snapshot)
        when 'do_not_pay' then not private.account_allowed((private.current_invoice(j.order_id)).bank_snapshot)
        when 'invoice_settled' then (select m.received - m.refunded >= m.total from private.money(j.order_id) m)
        else true
      end;
  end if;
  if j.template in ('owner_notice', 'test') then return true; end if;
  if j.template = 'new_application' then
    return exists (select 1 from public.distributors d where d.id = j.distributor_id and d.approval_status = 'pending');
  end if;
  select * into o from public.orders x where x.id = j.order_id;
  return j.source_id = (select s.id::text from public.payment_submissions s where s.order_id = o.id order by s.submitted_at desc limit 1)
    and o.status = case j.template when 'cancelled_receipt' then 'cancelled' else 'payment_under_review' end;
end
$$;

create or replace function public.resend_notification(job_id uuid, confirm_possible_duplicate boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  j public.notification_jobs;
  now_at timestamptz;
  to_send text[];
  recipients text[];
  new_id uuid;
  first_id uuid;
  r text;
begin
  perform 1 from public.orders x where x.id = (select y.order_id from public.notification_jobs y where y.id = job_id) for update;
  select * into j from public.notification_jobs where id = job_id for update;
  if j.id is null then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  if j.replaced_by is not null then
    return jsonb_build_object('result', 'replaced');
  end if;
  if j.status = 'skipped' then
    return jsonb_build_object('result', 'skipped', 'reason', j.last_error);
  end if;
  if j.status = 'sent' then
    return jsonb_build_object('result', 'sent');
  end if;
  now_at := private.clock_now();
  if j.status in ('pending', 'sending') and not private.job_is_stuck(j, now_at) then
    return jsonb_build_object('result', 'in_progress');
  end if;
  if not private.job_still_true(j) then
    update public.notification_jobs set status = 'skipped', last_error = 'The order changed' where id = j.id and status <> 'sent';
    return jsonb_build_object('result', 'out_of_date');
  end if;
  if j.status in ('unknown', 'sending', 'sent') and confirm_possible_duplicate is not true then
    return jsonb_build_object('result', 'confirm');
  end if;
  if j.audience = 'owner' or j.template = 'test' then
    to_send := array[j.recipient];
  elsif j.audience = 'distributor' then
    to_send := array[(select d.email from public.distributors d where d.id = j.distributor_id)];
  else
    select s.notification_recipients into recipients from public.settings s;
    to_send := case when j.recipient = any (recipients) then array[j.recipient] when j.recipient = '' then recipients else recipients[1:1] end;
  end if;
  if coalesce(cardinality(to_send), 0) = 0 then
    return jsonb_build_object('result', 'no_recipient');
  end if;
  if j.status = 'pending' then
    update public.notification_jobs set status = 'failed', last_error = 'It was never picked up' where id = j.id;
  end if;
  foreach r in array to_send loop
    insert into public.notification_jobs (distributor_id, order_id, payout_id, about, audience, recipient, template, payload, source_id, original_at, created_at)
    values (j.distributor_id, j.order_id, j.payout_id, j.about, j.audience, r, j.template, j.payload, j.source_id, coalesce(j.original_at, j.created_at), now_at)
    returning id into new_id;
    first_id := coalesce(first_id, new_id);
  end loop;
  update public.notification_jobs set replaced_by = first_id where id = j.id;
  return jsonb_build_object('result', 'done', 'id', first_id);
end
$$;

create function private.distributor_email(d public.distributors, template text, about text, payout uuid, subject text, body text, path text, now_at timestamptz) returns void
language sql security definer set search_path = ''
as $$
  insert into public.notification_jobs (distributor_id, payout_id, about, audience, recipient, template, payload, source_id, created_at)
  values (d.id, payout, about, 'distributor', d.email, template, jsonb_build_object('app', 'portal', 'path', path, 'subject', subject,
    'text', 'Dear ' || d.contact_name || E',\n\n' || body), coalesce(payout::text, template || ':' || now_at::text), now_at)
$$;

create or replace function private.check_credits(target uuid, list private.credit[], without uuid, shared_with uuid[], shared_reason text, similar_to uuid[], similar_reason text) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  c private.credit;
  others jsonb;
  used bigint;
  whole bigint;
begin
  for n in 1 .. cardinality(list) loop
    c := list[n];
    if not c.manual then
      if exists (select 1 from public.payment_credits x where x.order_id = target and x.voided_at is null and x.id is distinct from without and x.ref_key = c.ref_key)
        or exists (select 1 from unnest(list) with ordinality l(a, b, d, e, f, g, h, i, k) where l.k <> n and l.b = c.ref_key) then
        return jsonb_build_object('result', 'reference_twice', 'credit', n - 1);
      end if;
      select jsonb_agg(y.x order by y.x ->> 'invoice_number') into others from (
        select jsonb_build_object('order_id', o.id, 'invoice_number', o.invoice_number, 'kind', 'distributor', 'used_kobo', x.amount_kobo, 'whole_kobo', x.bank_amount_kobo) as x
        from public.payment_credits x join public.orders o on o.id = x.order_id
        where x.voided_at is null and x.ref_key = c.ref_key and x.order_id <> target
        union all
        select jsonb_build_object('order_id', o.id, 'invoice_number', o.invoice_number, 'kind', 'supermarket', 'used_kobo', p.amount_kobo, 'whole_kobo', p.bank_amount_kobo)
        from public.sm_payments p join public.sm_orders o on o.id = p.order_id
        where p.voided_at is null and p.ref_key = c.ref_key) y;
      if others is not null then
        select sum(z.amount), min(z.whole) into used, whole from (
          select x.amount_kobo as amount, x.bank_amount_kobo as whole from public.payment_credits x where x.voided_at is null and x.ref_key = c.ref_key and x.order_id <> target
            and not exists (select 1 from public.order_closures k where k.order_id = x.order_id and k.kind = 'refunded' and k.reopened_at is null)
          union all
          select p.amount_kobo, p.bank_amount_kobo from public.sm_payments p join public.sm_orders o on o.id = p.order_id
          where p.voided_at is null and p.ref_key = c.ref_key and o.status <> 'cancelled') z;
        if exists (select 1 from jsonb_array_elements(others) y where not (y ->> 'order_id')::uuid = any (coalesce(shared_with, '{}')))
          or coalesce(btrim(shared_reason), '') = '' then
          return jsonb_build_object('result', 'reference_used', 'credit', n - 1, 'orders', others, 'left_kobo', greatest(least(coalesce(whole, c.bank_amount_kobo), c.bank_amount_kobo) - coalesce(used, 0), 0));
        end if;
        if coalesce(used, 0) + c.amount_kobo > least(coalesce(whole, c.bank_amount_kobo), c.bank_amount_kobo) then
          return jsonb_build_object('result', 'over_credit', 'credit', n - 1, 'orders', others, 'left_kobo', greatest(least(coalesce(whole, c.bank_amount_kobo), c.bank_amount_kobo) - coalesce(used, 0), 0));
        end if;
      end if;
    end if;
    if c.manual and coalesce(btrim(similar_reason), '') = '' and (
      exists (select 1 from public.payment_credits x where x.order_id = target and x.voided_at is null and x.id is distinct from without and x.manual
        and x.credit_date = c.credit_date and x.bank_amount_kobo = c.bank_amount_kobo)
      or exists (select 1 from unnest(list) with ordinality l(a, b, d, e, f, g, h, i, k) where l.k <> n and l.d and l.e = c.credit_date and l.f = c.bank_amount_kobo)) then
      return jsonb_build_object('result', 'similar_here', 'credit', n - 1);
    end if;
    select jsonb_agg(distinct y.x) into others from (
      select jsonb_build_object('order_id', o.id, 'invoice_number', o.invoice_number) as x
      from public.payment_credits x join public.orders o on o.id = x.order_id
      where x.voided_at is null and x.order_id <> target and x.credit_date = c.credit_date and x.bank_amount_kobo = c.bank_amount_kobo and (x.manual or c.manual)
      union all
      select jsonb_build_object('order_id', o.id, 'invoice_number', o.invoice_number)
      from public.sm_payments p join public.sm_orders o on o.id = p.order_id
      where p.voided_at is null and p.method = 'transfer' and p.received_on = c.credit_date and p.bank_amount_kobo = c.bank_amount_kobo and (p.ref_key is null or c.manual)) y;
    if others is not null and (exists (select 1 from jsonb_array_elements(others) y where not (y ->> 'order_id')::uuid = any (coalesce(similar_to, '{}')))
      or coalesce(btrim(similar_reason), '') = '') then
      return jsonb_build_object('result', 'similar', 'credit', n - 1, 'orders', others);
    end if;
  end loop;
  return null;
end
$$;

create or replace function private.decide_distributor(target uuid, expected_version int, allowed text[], new_status text, outcome text, message text, note text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  d public.distributors;
  review public.distributor_reviews;
  checked_message text;
  checked_note text := private.optional_text(note, 'internal_note', 2000);
  now_at timestamptz;
begin
  perform 1 from auth.users u join public.distributors x on x.user_id = u.id where x.id = target for update of u;
  select * into d from public.distributors where id = target for update;
  if d.id is null then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  if d.version is distinct from expected_version or d.approval_status <> all (allowed) then
    return jsonb_build_object('result', 'stale', 'status', d.approval_status, 'version', d.version) || coalesce((
      select jsonb_build_object('by', x.display_name, 'at', r.at)
      from public.distributor_reviews r left join public.admins x on x.user_id = r.by
      where r.distributor_id = d.id order by r.id desc limit 1), '{}');
  end if;
  checked_message := case when outcome in ('declined', 'closed')
    then private.require_text(message, 'customer_message', 1000)
    else private.optional_text(message, 'customer_message', 1000) end;
  now_at := private.clock_now();
  update public.distributors set
    approval_status = new_status, status_message = checked_message, version = version + 1, updated_at = now_at,
    trusted_phone = case when decide_distributor.outcome = 'approved' and trusted_phone is null then phone else trusted_phone end,
    trusted_phone_set_at = case when decide_distributor.outcome = 'approved' and trusted_phone is null then now_at else trusted_phone_set_at end,
    trusted_phone_reason = case when decide_distributor.outcome = 'approved' and trusted_phone is null then 'Phone on file at approval' else trusted_phone_reason end
  where id = d.id returning * into d;
  insert into public.distributor_reviews (distributor_id, outcome, customer_message, internal_note, by, at)
  values (d.id, decide_distributor.outcome, checked_message, checked_note, a.user_id, now_at) returning * into review;
  insert into public.distributor_events (distributor_id, type, actor_id, at, data)
  values (d.id, decide_distributor.outcome, a.user_id, now_at, jsonb_build_object('message', checked_message));
  if d.user_id is not null then
    if outcome = 'closed' then
      perform private.clear_login(d.user_id);
      update auth.users set banned_until = now_at + interval '100 years' where id = d.user_id;
    elsif outcome = 'reopened' then
      perform private.clear_login(d.user_id);
      update auth.users set banned_until = null where id = d.user_id;
    end if;
  end if;
  perform private.queue_distributor_email(
    case outcome when 'approved' then 'application_approved' when 'declined' then 'application_declined' when 'closed' then 'account_closed' else 'account_reopened' end,
    d, jsonb_strip_nulls(jsonb_build_object(
      'app', 'portal',
      'path', case when outcome = 'closed' then null when outcome = 'reopened' then '/reset-password' else '/' end,
      'subject', case outcome when 'approved' then 'Your Charis distributor account is approved' when 'declined' then 'Your Charis distributor application'
        when 'closed' then 'Your Charis distributor account is closed' else 'Your Charis distributor account is open again' end,
      'text', concat_ws(E'\n\n',
        'Dear ' || d.contact_name || ',',
        case outcome when 'approved' then 'Charis has approved your distributor account. You can now see prices and place orders.'
          when 'declined' then 'Charis could not approve your distributor application.'
          when 'closed' then 'Your Charis distributor account is closed. You can no longer sign in.'
          else 'Your Charis distributor account is open again. Use "Forgot password" to set a new password before you sign in.' end,
        'From Charis: ' || checked_message))), review.id::text, now_at);
  return jsonb_build_object('result', 'done', 'status', d.approval_status, 'version', d.version);
end
$$;

create function private.fresh_sign_in() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from auth.sessions s
    where s.id::text = auth.jwt() ->> 'session_id' and s.user_id = auth.uid()
      and greatest(s.created_at, coalesce((select max(f.created_at) from auth.mfa_amr_claims f where f.session_id = s.id), s.created_at)) > private.clock_now() - interval '10 minutes')
$$;

create or replace function public.update_profile(fields jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  d public.distributors;
  before jsonb;
  checked record;
  now_at timestamptz;
begin
  select * into d from public.distributors where user_id = auth.uid() for update;
  if d.id is null or d.id is distinct from public.current_distributor_id() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  select * into checked from private.read_profile(fields);
  perform private.refuse_fields(checked.errors);
  before := jsonb_build_object('contact_name', d.contact_name, 'business_name', d.business_name, 'phone', d.phone,
    'location_id', d.location_id, 'delivery_address', d.delivery_address);
  if before <> checked.profile then
    if checked.profile ->> 'phone' <> d.phone and not private.fresh_sign_in() then
      raise exception 'not_allowed' using errcode = '42501', detail = 'sign_in_again';
    end if;
    now_at := private.clock_now();
    update public.distributors set
      contact_name = checked.profile ->> 'contact_name',
      business_name = checked.profile ->> 'business_name',
      phone = checked.profile ->> 'phone',
      location_id = (checked.profile ->> 'location_id')::bigint,
      delivery_address = checked.profile ->> 'delivery_address',
      version = version + 1,
      updated_at = now_at
    where id = d.id returning * into d;
    insert into public.distributor_events (distributor_id, type, actor_id, at, data)
    values (d.id, 'profile_changed', auth.uid(), now_at, jsonb_build_object('before', before, 'after', checked.profile));
    if before ->> 'phone' <> d.phone then
      insert into public.distributor_events (distributor_id, type, actor_id, at, data)
      values (d.id, 'phone_changed', auth.uid(), now_at, jsonb_build_object('before', before ->> 'phone', 'after', d.phone));
      perform private.distributor_email(d, 'phone_changed', 'phone', null, 'Your phone number was changed',
        'The phone number on your Charis distributor account was changed on ' || to_char(now_at at time zone 'Africa/Lagos', 'FMDD FMMonth YYYY') || '.'
        || E'\n\nIf this wasn''t you, contact Charis now.', '/profile', now_at);
    end if;
  end if;
  return checked.profile;
end
$$;

create or replace function public.delete_draft_outlet(id uuid, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  peek public.outlets;
  c public.outlets;
  last_view jsonb;
begin
  select * into peek from public.outlets x where x.id = delete_draft_outlet.id;
  perform private.lock_outlet_links(peek, peek);
  select * into c from public.outlets x where x.id = delete_draft_outlet.id for update;
  if c.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if c.version is distinct from expected_version or c.version is distinct from peek.version then return private.outlet_stale(c); end if;
  if c.ever_published or c.status <> 'draft' then
    raise exception 'wrong_status' using errcode = 'P0001', detail = jsonb_build_object('status', c.status)::text;
  end if;
  if exists (select 1 from public.sm_branches b where b.outlet_id = c.id) or exists (select 1 from public.sm_orders o where o.outlet_id = c.id) then
    raise exception 'is_a_branch' using errcode = 'P0001';
  end if;
  last_view := private.outlet_view(c);
  delete from public.outlets x where x.id = c.id;
  insert into public.outlet_events (outlet_id, type, actor_id, at, changes) values (c.id, 'deleted', a.user_id, private.clock_now(), last_view);
  return jsonb_build_object('result', 'done', 'id', c.id);
end
$$;

create function private.sm_unpaid_forfeitable(o public.sm_orders) returns boolean
language sql stable security definer set search_path = ''
as $$ select o.status <> 'cancelled' and o.forfeited_unlinked_at is null and o.written_off_at is null and private.sm_share(o) > private.sm_paid_out(o.id) $$;

create function public.admin_sm_forfeit_preview(distributor_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  return (select jsonb_build_object('count', count(*), 'total_kobo', coalesce(sum(private.sm_share(o) - private.sm_paid_out(o.id)), 0))
    from public.sm_orders o where o.distributor_id = admin_sm_forfeit_preview.distributor_id and o.forfeited_closed_at is null and private.sm_unpaid_forfeitable(o));
end
$$;

drop function public.close_distributor(uuid, int, text, text, boolean, uuid[]);
create function public.close_distributor(id uuid, expected_version int, customer_message text, internal_note text,
  hide_linked_outlets boolean default false, shown_outlet_ids uuid[] default null, shown_forfeit_kobo bigint default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  current_ids uuid[];
  r jsonb;
  now_at timestamptz;
  ev bigint;
  preview jsonb;
begin
  if coalesce(hide_linked_outlets, false) and shown_outlet_ids is null then perform private.refuse('shown_outlet_ids', 'required'); end if;
  if array_position(shown_outlet_ids, null) is not null then perform private.refuse('shown_outlet_ids', 'invalid'); end if;
  perform 1 from auth.users u join public.distributors x on x.user_id = u.id where x.id = close_distributor.id for update of u;
  perform 1 from public.distributors x where x.id = close_distributor.id for update;
  if not exists (select 1 from public.distributors x where x.id = close_distributor.id and x.version = expected_version and x.approval_status = 'approved') then
    return private.decide_distributor(close_distributor.id, expected_version, '{approved}', 'closed', 'closed', customer_message, internal_note);
  end if;
  perform 1 from public.sm_orders o where o.distributor_id = close_distributor.id order by o.id for update;
  preview := public.admin_sm_forfeit_preview(close_distributor.id);
  if shown_forfeit_kobo is not null and (preview ->> 'total_kobo')::bigint <> shown_forfeit_kobo then
    return jsonb_build_object('result', 'forfeit_changed', 'forfeit', preview);
  end if;
  if shown_outlet_ids is not null then
    current_ids := coalesce((select array_agg(o.id order by o.id) from public.outlets o
      where o.distributor_id = close_distributor.id and o.status = 'published'), '{}');
    if not (current_ids @> shown_outlet_ids and current_ids <@ shown_outlet_ids) then
      return jsonb_build_object('result', 'outlets_changed', 'outlets', private.linked_outlets(close_distributor.id));
    end if;
  end if;
  r := private.decide_distributor(close_distributor.id, expected_version, '{approved}', 'closed', 'closed', customer_message, internal_note);
  if r ->> 'result' = 'done' then
    now_at := private.clock_now();
    ev := private.sm_event(null, null, null, close_distributor.id, null, 'shares_forfeited', 'internal', preview, now_at);
    update public.sm_orders o set forfeited_closed_at = now_at, forfeited_close_event = ev, version = o.version + 1, updated_at = now_at
    where o.distributor_id = close_distributor.id and o.forfeited_closed_at is null and o.status <> 'cancelled';
    if (preview ->> 'count')::int > 0 then
      insert into public.distributor_events (distributor_id, type, actor_id, at, data)
      values (close_distributor.id, 'shares_forfeited', a.user_id, now_at, preview || jsonb_build_object('event', ev));
    end if;
    if coalesce(hide_linked_outlets, false) and cardinality(current_ids) > 0 then
      perform 1 from public.outlets o where o.id = any (current_ids) order by o.id for update;
      insert into public.outlet_events (outlet_id, type, actor_id, at, reason)
      select o.id, 'hidden', a.user_id, now_at, 'Distributor account closed' from public.outlets o where o.id = any (current_ids) and o.status = 'published';
      update public.outlets o set status = 'hidden', hidden_reason = 'Distributor account closed', version = o.version + 1, updated_at = now_at
      where o.id = any (current_ids) and o.status = 'published';
    end if;
  end if;
  return r;
end
$$;
grant execute on function public.close_distributor(uuid, int, text, text, boolean, uuid[], bigint) to authenticated;

create function public.restore_forfeited_shares(distributor_id uuid, close_event_id bigint, parts jsonb, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  d public.distributors := private.sm_lock_distributor(restore_forfeited_shares.distributor_id, true);
  ev public.sm_events;
  why text := private.sm_reason(reason, 'reason');
  restored int;
  given int := 0;
  o public.sm_orders;
  part bigint;
  now_at timestamptz := private.clock_now();
begin
  if d.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if d.approval_status <> 'approved' then raise exception 'not_approved' using errcode = 'P0001'; end if;
  select * into ev from public.sm_events e where e.id = close_event_id and e.type = 'shares_forfeited' and e.distributor_id = d.id;
  if ev.id is null then perform private.refuse('close_event_id', 'invalid'); end if;
  if jsonb_typeof(coalesce(parts, '{}')) <> 'object' then perform private.refuse('parts', 'invalid'); end if;
  perform 1 from public.sm_orders x where x.forfeited_close_event = ev.id or (x.distributor_id is null and x.outlet_id in (
    select b.outlet_id from public.sm_branches b where b.distributor_id = d.id)) order by x.id for update;
  update public.sm_orders x set forfeited_closed_at = null, forfeited_close_event = null, version = x.version + 1, updated_at = now_at
  where x.forfeited_close_event = ev.id;
  get diagnostics restored = row_count;
  for o in select x.* from public.sm_orders x join public.sm_branches b on b.outlet_id = x.outlet_id and b.distributor_id = d.id
    where x.distributor_id is null and x.status <> 'cancelled' and x.created_at >= ev.at
      and x.created_at <= coalesce((select min(e.at) from public.distributor_events e where e.distributor_id = d.id and e.type = 'reopened' and e.at >= ev.at), 'infinity')
      and not exists (select 1 from public.payout_lines l where l.order_id = x.id) order by x.id loop
    part := coalesce(private.whole_number(coalesce(parts, '{}'), o.id::text, 0, 100000000000, false), least(o.delivery_charge_kobo / 2, private.sm_margin(o.id)));
    if part > o.delivery_charge_kobo or part > private.sm_margin(o.id) then perform private.refuse('parts.' || o.id, 'invalid'); end if;
    update public.sm_orders x set distributor_id = d.id, distributor_part_kobo = part, version = x.version + 1, updated_at = now_at where x.id = o.id;
    perform private.sm_event(o.account_id, o.id, null, d.id, null, 'distributor_given', 'internal', jsonb_build_object('part_kobo', part, 'reason', why), now_at);
    given := given + 1;
  end loop;
  perform private.sm_event(null, null, null, d.id, null, 'shares_restored', 'internal', jsonb_build_object('close_event', ev.id, 'restored', restored, 'given', given, 'reason', why), now_at);
  insert into public.distributor_events (distributor_id, type, actor_id, at, data)
  values (d.id, 'shares_restored', me.user_id, now_at, jsonb_build_object('close_event', ev.id, 'restored', restored, 'given', given, 'reason', why));
  return jsonb_build_object('result', 'done', 'restored', restored, 'given', given);
end
$$;

create function public.restore_unlinked_shares(outlet_id uuid, unlink_event_id bigint, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  ev public.sm_events;
  d public.distributors;
  why text := private.sm_reason(reason, 'reason');
  restored int;
  now_at timestamptz := private.clock_now();
begin
  select * into ev from public.sm_events e where e.id = unlink_event_id and e.type = 'branch_link_changed' and e.outlet_id = restore_unlinked_shares.outlet_id;
  if ev.id is null then perform private.refuse('unlink_event_id', 'invalid'); end if;
  d := private.sm_lock_distributor(ev.distributor_id, true);
  if d.id is null or d.approval_status <> 'approved' then raise exception 'not_approved' using errcode = 'P0001'; end if;
  perform 1 from public.sm_orders x where x.forfeited_unlink_event = ev.id order by x.id for update;
  update public.sm_orders x set forfeited_unlinked_at = null, forfeited_unlink_event = null, version = x.version + 1, updated_at = now_at
  where x.forfeited_unlink_event = ev.id;
  get diagnostics restored = row_count;
  perform private.sm_event(ev.account_id, null, ev.outlet_id, d.id, null, 'unlink_restored', 'internal', jsonb_build_object('event', ev.id, 'restored', restored, 'reason', why), now_at);
  return jsonb_build_object('result', 'done', 'restored', restored);
end
$$;

create function public.set_payout_account(bank text, name text, number text, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := public.approved_distributor_id();
  d public.distributors;
  pa public.payout_accounts;
  b text := private.require_text(bank, 'bank', 80);
  n text := private.require_text(name, 'name', 120);
  num text := regexp_replace(coalesce(number, ''), '\s', '', 'g');
  now_at timestamptz := private.clock_now();
begin
  if me is null then raise exception 'not_allowed' using errcode = '42501'; end if;
  if num !~ '^[0-9]{10}$' then perform private.refuse('number', 'invalid'); end if;
  if not private.fresh_sign_in() then raise exception 'not_allowed' using errcode = '42501', detail = 'sign_in_again'; end if;
  select * into d from public.distributors x where x.id = me for share;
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

create function public.trust_distributor_phone(distributor_id uuid, phone text, check_method text, reason text, expected_version int) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  d public.distributors;
  p text := private.normal_phone(coalesce(phone, ''));
  why text := private.sm_reason(reason, 'reason');
  now_at timestamptz := private.clock_now();
begin
  select * into d from public.distributors x where x.id = trust_distributor_phone.distributor_id for update;
  if d.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  if d.version is distinct from expected_version then return jsonb_build_object('result', 'stale', 'version', d.version); end if;
  if p !~ '^0[789][01][0-9]{8}$' then perform private.refuse('phone', 'invalid'); end if;
  if check_method is null or check_method not in ('called_trusted', 'in_person', 'video') then perform private.refuse('check_method', 'invalid'); end if;
  update public.distributors x set trusted_phone = p, trusted_phone_set_at = now_at, trusted_phone_reason = why, version = x.version + 1, updated_at = now_at
  where x.id = d.id returning * into d;
  insert into public.distributor_events (distributor_id, type, actor_id, at, data)
  values (d.id, 'phone_trusted', me.user_id, now_at, jsonb_build_object('phone', p, 'check_method', check_method, 'reason', why));
  perform private.distributor_email(d, 'phone_trusted', 'phone_trusted', null, 'Charis will now call a new number',
    'Charis will now call you on the number ending ' || right(p, 2) || ' before paying you.' || E'\n\nIf this wasn''t you, contact Charis now.', '/profile', now_at);
  return jsonb_build_object('result', 'done', 'version', d.version);
end
$$;

create function private.payout_email(d public.distributors, p public.distributor_payouts, template text, now_at timestamptz) returns void
language sql security definer set search_path = ''
as $$
  select private.distributor_email(d, template, 'payout', p.id,
    case template when 'payout_voided' then 'A Charis payout was withdrawn' when 'payout_corrected' then 'A Charis payout was corrected' else 'Charis has paid you' end,
    case template
      when 'payout_voided' then 'Charis withdrew the payout of ' || private.naira(p.total_kobo) || ' dated ' || to_char(p.paid_on, 'FMDD FMMonth YYYY')
        || ' to the account ending ' || right(p.account_snapshot ->> 'account_number', 4) || '. It was recorded by mistake.'
      when 'payout_corrected' then 'Charis corrected a payout. The payout is now ' || private.naira(p.total_kobo) || ' dated ' || to_char(p.paid_on, 'FMDD FMMonth YYYY')
        || ', to the account ending ' || right(p.account_snapshot ->> 'account_number', 4) || '.'
      else 'Charis has paid you ' || private.naira(p.total_kobo) || ' on ' || to_char(p.paid_on, 'FMDD FMMonth YYYY')
        || ' into the account ending ' || right(p.account_snapshot ->> 'account_number', 4) || '.' end
    || E'\n\nSee the details in the portal under Payouts.', '/supermarkets/payouts', now_at)
$$;

create function private.read_payout_lines(lines jsonb) returns table (order_id uuid, amount bigint)
language plpgsql volatile set search_path = ''
as $$
declare
  x jsonb;
  n int := 0;
  seen uuid[] := '{}';
  id uuid;
begin
  if jsonb_typeof(lines) is distinct from 'array' or jsonb_array_length(lines) not between 1 and 500 then perform private.refuse('lines', 'required'); end if;
  for x in select value from jsonb_array_elements(lines) loop
    id := private.optional_uuid(x, 'order_id');
    if id is null or id = any (seen) then perform private.refuse('lines.' || n || '.order_id', 'invalid'); end if;
    seen := seen || id;
    order_id := id;
    if jsonb_typeof(x -> 'amount') is distinct from 'number' or (x ->> 'amount') !~ '^-?[0-9]{1,12}$' or (x ->> 'amount')::bigint = 0 then
      perform private.refuse('lines.' || n || '.amount', 'invalid');
    end if;
    amount := (x ->> 'amount')::bigint;
    n := n + 1;
    return next;
  end loop;
end
$$;

create function private.save_payout(d public.distributors, key uuid, hash text, lines jsonb, phone_called text, phone_confirmed boolean,
  account jsonb, changed boolean, paid_on date, method text, reference text, corrects uuid, correct_reason text, me uuid, now_at timestamptz, allowed jsonb default null) returns public.distributor_payouts
language plpgsql security definer set search_path = ''
as $$
declare
  p public.distributor_payouts;
  r record;
  o public.sm_orders;
  total bigint := 0;
begin
  if paid_on is null or paid_on > private.lagos_day(now_at) then perform private.refuse('paid_on', 'invalid'); end if;
  if method is null or method not in ('transfer', 'cash', 'cheque') then perform private.refuse('method', 'invalid'); end if;
  perform 1 from public.sm_orders x where x.id in (select (y ->> 'order_id')::uuid from jsonb_array_elements(lines) y
    where (y ->> 'order_id') ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$') order by x.id for update;
  for r in select * from private.read_payout_lines(lines) loop
    select * into o from public.sm_orders x where x.id = r.order_id;
    if o.id is null or o.distributor_id is distinct from d.id then perform private.refuse('lines', 'not_theirs'); end if;
    if r.amount > 0 and o.written_off_at is not null and r.amount > coalesce((allowed ->> o.id::text)::bigint, 0) then perform private.refuse('lines', 'written_off'); end if;
    if r.amount > 0 and r.amount > greatest(private.sm_share(o) - private.sm_paid_out(o.id), coalesce((allowed ->> o.id::text)::bigint, 0)) then perform private.refuse('lines', 'above_share'); end if;
    if r.amount < 0 and -r.amount > -least(private.sm_owed(o), 0) then perform private.refuse('lines', 'above_adjustment'); end if;
    total := total + r.amount;
  end loop;
  if total <= 0 then perform private.refuse('lines', 'total_not_positive'); end if;
  insert into public.distributor_payouts (distributor_id, idempotency_key, request_hash, paid_on, method, reference, account_snapshot, phone_number_called,
    trusted_phone_at_record, account_changed_after_call, phone_confirmed, total_kobo, corrects, correct_reason, recorded_by, recorded_at)
  values (d.id, key, hash, paid_on, method, nullif(btrim(coalesce(reference, '')), ''), account, nullif(btrim(coalesce(phone_called, '')), ''),
    d.trusted_phone, changed, coalesce(phone_confirmed, false), total, corrects, correct_reason, me, now_at)
  returning * into p;
  insert into public.payout_lines (payout_id, order_id, amount_kobo) select p.id, x.order_id, x.amount from private.read_payout_lines(lines) x;
  update public.sm_orders x set version = x.version + 1, updated_at = now_at where x.id in (select l.order_id from public.payout_lines l where l.payout_id = p.id);
  return p;
end
$$;

create function private.payout_account(d public.distributors, account_version_paid int, account_typed jsonb, out account jsonb, out changed boolean)
language plpgsql security definer set search_path = ''
as $$
declare
  h public.payout_account_history;
  pa public.payout_accounts;
begin
  select * into pa from public.payout_accounts x where x.distributor_id = d.id for share;
  if account_version_paid is not null then
    select * into h from public.payout_account_history x where x.distributor_id = d.id and x.version = account_version_paid;
    if h.id is null then perform private.refuse('account_version_paid', 'invalid'); end if;
    account := jsonb_build_object('bank_name', h.bank_name, 'account_name', h.account_name, 'account_number', h.account_number, 'version', h.version);
    changed := pa.version is distinct from h.version;
  elsif account_typed is not null then
    if jsonb_typeof(account_typed) <> 'object' then perform private.refuse('account_typed', 'invalid'); end if;
    account := jsonb_build_object('bank_name', private.require_text(account_typed ->> 'bank_name', 'account_typed.bank_name', 80),
      'account_name', private.require_text(account_typed ->> 'account_name', 'account_typed.account_name', 120),
      'account_number', account_typed ->> 'account_number', 'typed', true);
    if coalesce(account_typed ->> 'account_number', '') !~ '^[0-9]{10}$' then perform private.refuse('account_typed.account_number', 'invalid'); end if;
    changed := exists (select 1 from public.payout_accounts x where x.distributor_id = d.id);
  else
    perform private.refuse('account', 'required');
  end if;
end
$$;

create function public.record_payout(idem_key uuid, distributor_id uuid, lines jsonb, phone_called text, phone_confirmed boolean, account_version_paid int,
  account_typed jsonb, paid_on date, method text, reference text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  hash text := md5(jsonb_build_object('d', distributor_id, 'lines', lines, 'phone', phone_called, 'ok', phone_confirmed, 'v', account_version_paid,
    'typed', account_typed, 'on', paid_on, 'method', method, 'ref', reference)::text);
  found public.distributor_payouts;
  d public.distributors;
  acc record;
  p public.distributor_payouts;
  now_at timestamptz := private.clock_now();
begin
  if idem_key is null then perform private.refuse('idem_key', 'required'); end if;
  d := private.sm_lock_distributor(record_payout.distributor_id, false);
  if d.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  perform pg_advisory_xact_lock(hashtextextended('payout:' || idem_key::text, 0));
  select * into found from public.distributor_payouts x where x.idempotency_key = idem_key;
  if found.id is not null then
    if found.request_hash <> hash then return jsonb_build_object('result', 'key_reused'); end if;
    return jsonb_build_object('result', 'done', 'id', found.id, 'total_kobo', found.total_kobo);
  end if;
  select * into acc from private.payout_account(d, account_version_paid, account_typed);
  p := private.save_payout(d, idem_key, hash, lines, phone_called, phone_confirmed, acc.account, acc.changed, paid_on, method, reference, null, null, me.user_id, now_at);
  perform private.sm_event(null, null, null, d.id, p.id, 'payout_recorded', 'distributor', jsonb_build_object('total_kobo', p.total_kobo,
    'not_approved', nullif(d.approval_status <> 'approved', false), 'no_trusted_phone', nullif(d.trusted_phone is null, false),
    'other_number', nullif(d.trusted_phone is not null and private.normal_phone(coalesce(phone_called, '')) is distinct from d.trusted_phone, false)), now_at);
  perform private.payout_email(d, p, 'payout_recorded', now_at);
  return jsonb_build_object('result', 'done', 'id', p.id, 'total_kobo', p.total_kobo);
end
$$;

create function public.correct_payout(id uuid, expected_version int, lines jsonb, paid_on date, method text, reference text, reason text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  old public.distributor_payouts;
  d public.distributors;
  why text := private.sm_reason(reason, 'reason');
  p public.distributor_payouts;
  now_at timestamptz := private.clock_now();
begin
  select * into old from public.distributor_payouts x where x.id = correct_payout.id;
  if old.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  d := private.sm_lock_distributor(old.distributor_id, false);
  select * into old from public.distributor_payouts x where x.id = correct_payout.id for update;
  if old.version is distinct from expected_version or old.voided_at is not null then return jsonb_build_object('result', 'stale', 'version', old.version); end if;
  update public.distributor_payouts x set voided_at = now_at, voided_by = me.user_id, void_reason = 'Corrected: ' || why, version = x.version + 1 where x.id = old.id;
  p := private.save_payout(d, gen_random_uuid(), 'correction:' || old.id, lines, old.phone_number_called, old.phone_confirmed, old.account_snapshot,
    old.account_changed_after_call, paid_on, method, reference, old.id, why, me.user_id, now_at,
    (select jsonb_object_agg(l.order_id::text, l.amount_kobo) from public.payout_lines l where l.payout_id = old.id and l.amount_kobo > 0));
  perform private.sm_event(null, null, null, d.id, p.id, 'payout_corrected', 'internal', jsonb_build_object('corrects', old.id, 'reason', why,
    'before_kobo', old.total_kobo, 'after_kobo', p.total_kobo), now_at);
  perform private.payout_email(d, p, 'payout_corrected', now_at);
  return jsonb_build_object('result', 'done', 'id', p.id, 'total_kobo', p.total_kobo);
end
$$;

create function public.void_payout(id uuid, expected_version int, reason text, money_not_sent boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  p public.distributor_payouts;
  d public.distributors;
  why text := private.sm_reason(reason, 'reason');
  now_at timestamptz := private.clock_now();
begin
  select * into p from public.distributor_payouts x where x.id = void_payout.id;
  if p.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  d := private.sm_lock_distributor(p.distributor_id, false);
  perform 1 from public.sm_orders x where x.id in (select l.order_id from public.payout_lines l where l.payout_id = p.id) order by x.id for update;
  select * into p from public.distributor_payouts x where x.id = void_payout.id for update;
  if p.version is distinct from expected_version or p.voided_at is not null then return jsonb_build_object('result', 'stale', 'version', p.version); end if;
  if money_not_sent is not true then perform private.refuse('money_not_sent', 'required'); end if;
  update public.distributor_payouts x set voided_at = now_at, voided_by = me.user_id, void_reason = why, version = x.version + 1 where x.id = p.id returning * into p;
  update public.sm_orders x set version = x.version + 1, updated_at = now_at where x.id in (select l.order_id from public.payout_lines l where l.payout_id = p.id);
  perform private.sm_event(null, null, null, d.id, p.id, 'payout_voided', 'internal', jsonb_build_object('reason', why), now_at);
  perform private.payout_email(d, p, 'payout_voided', now_at);
  return jsonb_build_object('result', 'done', 'id', p.id);
end
$$;

create function public.record_payout_check(period_from date, period_to date, matched int, note text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me public.admins := private.require_admin();
  c public.payout_checks;
  now_at timestamptz := private.clock_now();
begin
  if period_from is null or period_to is null or period_from > period_to or period_to > private.lagos_day(now_at) then perform private.refuse('period', 'invalid'); end if;
  if matched is null or matched < 0 then perform private.refuse('matched', 'invalid'); end if;
  insert into public.payout_checks (period_from, period_to, matched, note, done_by, done_at)
  values (period_from, period_to, matched, private.optional_text(note, 'note', 2000), me.user_id, now_at) returning * into c;
  return jsonb_build_object('result', 'done', 'id', c.id);
end
$$;

create function public.can_read_sm_invoice(id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_admin() and exists (
    select 1 from public.sm_invoices i join public.sm_orders o on o.id = i.order_id
    where i.id = can_read_sm_invoice.id and i.superseded_at is null and i.pdf_status = 'ready'
      and (private.sm_balance(o) >= 0 or (i.bank_snapshot is not null and private.account_allowed(i.bank_snapshot))))
$$;

create function public.can_make_sm_invoice_pdf(id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select public.is_admin() and exists (select 1 from public.sm_invoices i where i.id = can_make_sm_invoice_pdf.id and i.pdf_status = 'pending') $$;

create function public.sm_invoice_for_pdf(id uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('id', i.id, 'kind', 'supermarket', 'order_number', o.order_number, 'invoice_number', o.invoice_number, 'version_no', i.version_no,
    'issued_at', i.issued_at, 'cancelled', i.cancelled, 'account', o.account_snapshot, 'branch', o.branch_snapshot, 'seller', o.seller_snapshot,
    'lines', i.lines, 'total_kobo', i.total_kobo, 'received_kobo', i.received_at_issue_kobo, 'due_kobo', greatest(i.total_kobo - i.received_at_issue_kobo - coalesce(o.written_off_kobo, 0), 0),
    'bank', i.bank_snapshot, 'delivered_on', o.delivered_on, 'pdf_status', i.pdf_status)
  from public.sm_invoices i join public.sm_orders o on o.id = i.order_id where i.id = sm_invoice_for_pdf.id
$$;

create function public.finish_sm_invoice_pdf(id uuid, sha256 text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  i public.sm_invoices;
begin
  select * into i from public.sm_invoices x where x.id = finish_sm_invoice_pdf.id for update;
  if i.id is null or i.pdf_status = 'ready' then return false; end if;
  update public.sm_invoices x set pdf_status = 'ready', pdf_sha256 = finish_sm_invoice_pdf.sha256, pdf_ready_at = coalesce(x.pdf_ready_at, private.clock_now()) where x.id = i.id;
  return true;
end
$$;
revoke all on function public.sm_invoice_for_pdf(uuid), public.finish_sm_invoice_pdf(uuid, text) from public, anon, authenticated;
grant execute on function public.sm_invoice_for_pdf(uuid), public.finish_sm_invoice_pdf(uuid, text) to service_role;

create function public.sm_money(id uuid, out total bigint, out margin bigint, out received bigint, out balance bigint, out payment_status text,
  out share bigint, out paid_out bigint, out owed bigint, out share_status text, out cause text, out complete boolean, out money_recorded boolean,
  out days_since int, out distributor_reason text, out bank_ok boolean, out paid_on date)
language plpgsql stable security definer set search_path = ''
as $$
declare
  o public.sm_orders;
  i public.sm_invoices;
begin
  select * into o from public.sm_orders x where x.id = sm_money.id;
  if o.id is null or not public.is_admin() then return; end if;
  select * into i from public.sm_invoices x where x.order_id = o.id and x.superseded_at is null;
  total := private.sm_total(o.id);
  margin := private.sm_margin(o.id);
  received := private.sm_received(o.id);
  balance := private.sm_balance(o);
  payment_status := private.sm_payment_status(o);
  share := private.sm_share(o);
  paid_out := private.sm_paid_out(o.id);
  owed := private.sm_owed(o);
  share_status := private.sm_share_status(o);
  cause := private.sm_cause(o);
  complete := private.sm_complete(o);
  money_recorded := exists (select 1 from public.sm_payments p where p.order_id = o.id and p.voided_at is null)
    or exists (select 1 from public.sm_credit_moves m where m.to_order_id = o.id and m.voided_at is null);
  days_since := case when o.delivered_on is not null then private.lagos_day(private.clock_now()) - o.delivered_on end;
  distributor_reason := (select x.distributor_reason from public.sm_invoices x where x.order_id = o.id and x.distributor_reason is not null order by x.version_no desc limit 1);
  bank_ok := case when i.bank_snapshot is null then balance >= 0 else private.account_allowed(i.bank_snapshot) or balance >= 0 end;
  paid_on := (select max(p.paid_on) from public.payout_lines l join public.distributor_payouts p on p.id = l.payout_id where l.order_id = o.id and p.voided_at is null);
end
$$;

create function public.my_sm_share(id uuid, out total bigint, out margin bigint, out payment_status text, out share bigint, out paid_out bigint, out owed bigint,
  out share_status text, out cause text, out distributor_reason text, out paid_on date)
language plpgsql stable security definer set search_path = ''
as $$
declare
  o public.sm_orders;
begin
  select * into o from public.sm_orders x where x.id = my_sm_share.id;
  if o.id is null or o.distributor_id is null or o.distributor_id is distinct from public.approved_distributor_id() then return; end if;
  total := private.sm_total(o.id);
  margin := private.sm_margin(o.id);
  payment_status := case private.sm_payment_status(o) when 'overpaid' then 'paid' else private.sm_payment_status(o) end;
  share := private.sm_share(o);
  paid_out := private.sm_paid_out(o.id);
  owed := private.sm_owed(o);
  share_status := private.sm_share_status(o);
  cause := private.sm_cause(o);
  distributor_reason := (select x.distributor_reason from public.sm_invoices x where x.order_id = o.id and x.distributor_reason is not null order by x.version_no desc limit 1);
  paid_on := (select max(p.paid_on) from public.payout_lines l join public.distributor_payouts p on p.id = l.payout_id where l.order_id = o.id and p.voided_at is null);
end
$$;

create function public.sm_today() returns date
language sql stable security definer set search_path = ''
as $$ select private.lagos_day(private.clock_now()) $$;

create function public.sm_clock() returns timestamptz
language sql stable security definer set search_path = ''
as $$ select private.clock_now() $$;

create view public.admin_sm_orders with (security_invoker = true) as
  select o.id, o.order_number, o.invoice_number, o.account_id, a.name as account_name, a.account_ref, a.state as account_state, o.outlet_id,
    o.branch_snapshot ->> 'name' as branch_name, o.branch_snapshot ->> 'branch_label' as branch_label, o.branch_snapshot ->> 'town' as branch_town,
    o.branch_snapshot ->> 'address' as branch_address, o.branch_snapshot ->> 'phone' as branch_phone,
    o.distributor_id, d.business_name as distributor_name, d.dealer_ref, d.approval_status as distributor_status,
    o.status, o.delivery_date, o.delivered_on, o.received_by, o.delivery_charge_kobo, o.distributor_part_kobo,
    o.written_off_at, o.written_off_kobo, o.write_off_reason, o.forfeited_closed_at, o.forfeited_unlinked_at,
    m.total as invoice_total_kobo, m.margin as margin_kobo, m.received as received_kobo, m.balance as balance_kobo, m.payment_status,
    m.share as share_kobo, m.paid_out as paid_out_kobo, m.owed as share_owed_kobo, m.share_status, m.cause as forfeit_cause, m.complete,
    m.money_recorded, m.days_since as days_since_delivery, m.bank_ok, m.distributor_reason,
    (select i.pdf_status = 'pending' from public.sm_invoices i where i.order_id = o.id and i.superseded_at is null) as pdf_pending,
    (o.status <> 'cancelled' and m.balance < 0 and not m.bank_ok) as needs_new_version,
    (select a2.display_name from public.admins a2 where a2.user_id = o.entered_by) as entered_by_name,
    o.delivery_date < public.sm_today() and o.status = 'scheduled' as late,
    o.entered_by, o.created_at, o.updated_at, o.version
  from public.sm_orders o join public.sm_accounts a on a.id = o.account_id left join public.distributors d on d.id = o.distributor_id
    cross join lateral public.sm_money(o.id) m
  where (select public.is_admin());

create view public.admin_sm_accounts with (security_invoker = true) as
  select a.*, (select count(*) from public.sm_branches b where b.account_id = a.id) as branch_count,
    coalesce((select sum(greatest(0, -m.balance)) from public.sm_orders o cross join lateral public.sm_money(o.id) m where o.account_id = a.id and o.status = 'delivered' and o.written_off_at is null), 0)::bigint as owed_kobo,
    coalesce((select sum(greatest(0, m.balance)) from public.sm_orders o cross join lateral public.sm_money(o.id) m where o.account_id = a.id), 0)::bigint as credit_kobo,
    coalesce((select sum(m.balance) from public.sm_orders o cross join lateral public.sm_money(o.id) m where o.account_id = a.id), 0)::bigint as balance_kobo,
    (select max(o.created_at) from public.sm_orders o where o.account_id = a.id) as last_order_at,
    (select count(*) from public.sm_orders o cross join lateral public.sm_money(o.id) m where o.account_id = a.id and not m.complete) as open_orders
  from public.sm_accounts a where (select public.is_admin());

create view public.admin_sm_branches with (security_invoker = true) as
  select b.outlet_id, b.account_id, b.distributor_id, b.linked_since, b.version, o.name, o.branch_label, o.address, o.phone_e164, o.status as outlet_status,
    t.name as town, t.state, d.business_name as distributor_name, d.approval_status as distributor_status,
    (select count(*) from public.sm_orders x where x.outlet_id = b.outlet_id) as order_count,
    (select count(*) from public.sm_orders x cross join lateral public.sm_money(x.id) m where x.outlet_id = b.outlet_id and not m.complete) as open_orders,
    (select count(*) from public.sm_orders x cross join lateral public.sm_money(x.id) m where x.outlet_id = b.outlet_id and m.share_status in ('pending', 'due', 'adjusted')) as unpaid_shares,
    coalesce((select sum(greatest(0, -m.balance)) from public.sm_orders x cross join lateral public.sm_money(x.id) m where x.outlet_id = b.outlet_id and x.status = 'delivered' and x.written_off_at is null), 0)::bigint as owed_kobo,
    (o.name is null or o.town_id is null or o.address is null or o.phone_e164 is null) as incomplete
  from public.sm_branches b join public.outlets o on o.id = b.outlet_id left join public.outlet_towns t on t.id = o.town_id
    left join public.distributors d on d.id = b.distributor_id
  where (select public.is_admin());

create view public.admin_sm_unlinks with (security_invoker = true) as
  select e.id as event_id, e.outlet_id, e.account_id, e.distributor_id, d.business_name as distributor_name, e.at, e.data ->> 'reason' as reason,
    (select count(*) from public.sm_orders o where o.forfeited_unlink_event = e.id) as forfeited_count,
    coalesce((select sum(m.share - m.paid_out) from public.sm_orders o cross join lateral public.sm_money(o.id) m where o.forfeited_unlink_event = e.id), 0)::bigint as forfeited_kobo
  from public.sm_events e join public.distributors d on d.id = e.distributor_id
  where (select public.is_admin()) and e.type = 'branch_link_changed';

create view public.admin_sm_closes with (security_invoker = true) as
  select e.id as event_id, e.distributor_id, e.at,
    (select min(r.at) from public.distributor_events r where r.distributor_id = e.distributor_id and r.type = 'reopened' and r.at >= e.at) as reopened_at,
    (select count(*) from public.sm_orders o where o.forfeited_close_event = e.id) as forfeited_count,
    coalesce((select sum(m.share - m.paid_out) from public.sm_orders o cross join lateral public.sm_money(o.id) m where o.forfeited_close_event = e.id), 0)::bigint as forfeited_kobo,
    (select count(*) from public.sm_orders o join public.sm_branches b on b.outlet_id = o.outlet_id and b.distributor_id = e.distributor_id
      where o.distributor_id is null and o.status <> 'cancelled' and o.created_at >= e.at
        and o.created_at <= coalesce((select min(r.at) from public.distributor_events r where r.distributor_id = e.distributor_id and r.type = 'reopened' and r.at >= e.at), 'infinity') and not exists (select 1 from public.payout_lines l where l.order_id = o.id)) as orders_meanwhile
  from public.sm_events e
  where (select public.is_admin()) and e.type = 'shares_forfeited';

create view public.admin_sm_owed with (security_invoker = true) as
  select a.id as account_id, a.name, a.account_ref, a.state, a.phone_e164,
    sum(-m.balance)::bigint as owed_kobo, count(*) as unpaid_count, min(o.delivered_on) as oldest_delivered_on,
    public.sm_today() - min(o.delivered_on) as days_since,
    (select array_agg(distinct b.distributor_id) filter (where b.distributor_id is not null) from public.sm_branches b where b.account_id = a.id) as distributor_ids
  from public.sm_accounts a join public.sm_orders o on o.account_id = a.id cross join lateral public.sm_money(o.id) m
  where (select public.is_admin()) and o.status = 'delivered' and o.written_off_at is null and m.balance < 0
  group by a.id;

create view public.admin_sm_payouts with (security_invoker = true) as
  select d.id as distributor_id, d.business_name, d.dealer_ref, d.approval_status, d.phone, d.trusted_phone, d.trusted_phone_set_at, d.version as distributor_version,
    coalesce(sum(greatest(m.owed, 0)) filter (where m.share_status = 'due'), 0)::bigint as due_kobo,
    count(*) filter (where m.share_status = 'due') as due_count,
    coalesce(sum(m.share) filter (where m.share_status = 'pending'), 0)::bigint as pending_kobo,
    coalesce(sum(m.owed) filter (where m.owed < 0), 0)::bigint as adjustments_kobo,
    greatest(coalesce(sum(m.owed) filter (where m.share_status = 'due' or m.owed < 0), 0), 0)::bigint as payable_kobo,
    (select max(p.paid_on) from public.distributor_payouts p where p.distributor_id = d.id and p.voided_at is null) as last_paid_on,
    (select p.total_kobo from public.distributor_payouts p where p.distributor_id = d.id and p.voided_at is null order by p.recorded_at desc limit 1) as last_total_kobo,
    (select pa.changed_at from public.payout_accounts pa where pa.distributor_id = d.id) as account_changed_at,
    (select max(e.at) from public.distributor_events e where e.distributor_id = d.id and e.type = 'phone_changed') as phone_changed_at,
    (select max(p.recorded_at) from public.distributor_payouts p where p.distributor_id = d.id and p.voided_at is null) as last_recorded_at
  from public.distributors d join public.sm_orders o on o.distributor_id = d.id cross join lateral public.sm_money(o.id) m
  where (select public.is_admin())
  group by d.id;

create view public.admin_sm_payout_history with (security_invoker = true) as
  select p.*, (select coalesce(jsonb_agg(jsonb_build_object('order_id', l.order_id, 'invoice_number', o.invoice_number, 'amount_kobo', l.amount_kobo)), '[]')
    from public.payout_lines l join public.sm_orders o on o.id = l.order_id where l.payout_id = p.id) as lines
  from public.distributor_payouts p where (select public.is_admin());

create view public.admin_sm_totals with (security_invoker = true) as
  select
    coalesce((select sum(-m.balance) from public.sm_orders o cross join lateral public.sm_money(o.id) m where o.status = 'delivered' and o.written_off_at is null and m.balance < 0), 0)::bigint as owed_by_supermarkets_kobo,
    coalesce((select sum(m.owed) from public.sm_orders o cross join lateral public.sm_money(o.id) m where m.share_status = 'due'), 0)::bigint as owed_to_distributors_kobo,
    (select count(*) from public.sm_orders o where o.status in ('invoiced', 'scheduled') and o.delivery_date between public.sm_today() and public.sm_today() + 6) as to_deliver_this_week
  where (select public.is_admin());

create view public.admin_sm_queue_counts with (security_invoker = true) as
  select q.queue, q.n, q.oldest from (
    select 'sm_pdf' as queue, count(*) as n, min(i.issued_at) as oldest from public.sm_invoices i
      where i.pdf_status = 'pending' and i.superseded_at is null and i.issued_at <= public.sm_clock() - interval '5 minutes'
    union all
    select 'sm_new_version', count(*), min(i.issued_at) from public.sm_invoices i join public.sm_orders o on o.id = i.order_id cross join lateral public.sm_money(o.id) m
      where i.superseded_at is null and o.status <> 'cancelled' and m.balance < 0 and not m.bank_ok
    union all
    select 'sm_late_delivery', count(*), min(o.delivery_date::timestamptz) from public.sm_orders o
      where o.status = 'scheduled' and o.delivery_date < public.sm_today()
    union all
    select 'sm_credit', count(*), min(o.updated_at) from public.sm_orders o cross join lateral public.sm_money(o.id) m where o.status <> 'cancelled' and m.balance > 0
    union all
    select 'payout_changed', count(*), min(x.at) from (
      select d.id, greatest(pa.changed_at, (select max(e.at) from public.distributor_events e where e.distributor_id = d.id and e.type = 'phone_changed')) as at
      from public.distributors d left join public.payout_accounts pa on pa.distributor_id = d.id
      where exists (select 1 from public.sm_orders o cross join lateral public.sm_money(o.id) m where o.distributor_id = d.id and m.share_status = 'due')) x
      where x.at > coalesce((select max(p.recorded_at) from public.distributor_payouts p where p.distributor_id = x.id and p.voided_at is null), '-infinity')
    union all
    select 'trusted_phone_missing', count(*), min(d.updated_at) from public.distributors d
      where d.trusted_phone is null and d.approval_status = 'approved'
        and exists (select 1 from public.sm_orders o cross join lateral public.sm_money(o.id) m where o.distributor_id = d.id and m.share_status = 'due')
    union all
    select 'payout_check_overdue', case when exists (select 1 from public.distributor_payouts) and coalesce((select max(c.done_at) from public.payout_checks c), '-infinity') < public.sm_clock() - interval '7 days' then 1 else 0 end,
      (select max(c.done_at) from public.payout_checks c)
  ) q where (select public.is_admin());

create function public.admin_sm_statement(account uuid, date_from date default null, date_to date default null) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  rows jsonb;
  opening bigint;
begin
  if not public.is_admin() then raise exception 'not_allowed' using errcode = '42501'; end if;
  with ev as (
    select i.issued_at as at, o.invoice_number, o.branch_snapshot ->> 'name' as branch,
      case when i.cancelled then 'Cancelled (₦0 version)' when i.version_no = 1 then 'Invoice ' || o.invoice_number || ' v1' else 'Invoice ' || o.invoice_number || ' v' || i.version_no || coalesce(' · ' || i.reason, '') end as what,
      i.total_kobo - coalesce(lag(i.total_kobo) over (partition by i.order_id order by i.version_no), 0) as charge, 0::bigint as paid
    from public.sm_invoices i join public.sm_orders o on o.id = i.order_id where o.account_id = account
    union all
    select p.at, o.invoice_number, o.branch_snapshot ->> 'name', case when p.corrects is not null then 'Payment (corrected)' else 'Payment' end, 0, p.amount_kobo
    from public.sm_payments p join public.sm_orders o on o.id = p.order_id where o.account_id = account
    union all
    select p.voided_at, o.invoice_number, o.branch_snapshot ->> 'name', 'Payment removed', 0, -p.amount_kobo
    from public.sm_payments p join public.sm_orders o on o.id = p.order_id where o.account_id = account and p.voided_at is not null
    union all
    select r.at, o.invoice_number, o.branch_snapshot ->> 'name', 'Refund', 0, -r.amount_kobo
    from public.sm_refunds r join public.sm_orders o on o.id = r.order_id where o.account_id = account
    union all
    select r.voided_at, o.invoice_number, o.branch_snapshot ->> 'name', 'Refund removed', 0, r.amount_kobo
    from public.sm_refunds r join public.sm_orders o on o.id = r.order_id where o.account_id = account and r.voided_at is not null
    union all
    select m.at, o.invoice_number, o.branch_snapshot ->> 'name', 'Credit applied', 0, m.amount_kobo
    from public.sm_credit_moves m join public.sm_orders o on o.id = m.to_order_id where o.account_id = account
    union all
    select m.at, o.invoice_number, o.branch_snapshot ->> 'name', 'Credit moved out', 0, -m.amount_kobo
    from public.sm_credit_moves m join public.sm_orders o on o.id = m.from_order_id where o.account_id = account
    union all
    select m.voided_at, o.invoice_number, o.branch_snapshot ->> 'name', 'Credit move undone', 0, -m.amount_kobo
    from public.sm_credit_moves m join public.sm_orders o on o.id = m.to_order_id where o.account_id = account and m.voided_at is not null
    union all
    select m.voided_at, o.invoice_number, o.branch_snapshot ->> 'name', 'Credit move undone', 0, m.amount_kobo
    from public.sm_credit_moves m join public.sm_orders o on o.id = m.from_order_id where o.account_id = account and m.voided_at is not null
    union all
    select e.at, o.invoice_number, o.branch_snapshot ->> 'name', case when e.type = 'written_off' then 'Written off' else 'Write-off undone' end, 0,
      case when e.type = 'written_off' then (e.data ->> 'amount_kobo')::bigint else -(e.data ->> 'amount_kobo')::bigint end
    from public.sm_events e join public.sm_orders o on o.id = e.order_id where o.account_id = account and e.type in ('written_off', 'write_off_undone')
  ), ordered as (
    select ev.*, sum(paid - charge) over (order by at, what, invoice_number, charge, paid rows unbounded preceding)::bigint as running from ev
  )
  select coalesce(jsonb_agg(jsonb_build_object('at', at, 'invoice_number', invoice_number, 'branch', branch, 'what', what, 'charge_kobo', charge, 'payment_kobo', paid,
    'balance_kobo', running) order by at, what, invoice_number, charge, paid), '[]'),
    coalesce((select x.running from ordered x where date_from is not null and private.lagos_day(x.at) < date_from order by x.at desc, x.what desc, x.invoice_number desc, x.charge desc, x.paid desc limit 1), 0)
  into rows, opening
  from ordered where (date_from is null or private.lagos_day(at) >= date_from) and (date_to is null or private.lagos_day(at) <= date_to);
  return jsonb_build_object('opening_kobo', case when date_from is not null then opening end, 'rows', rows,
    'closing_kobo', coalesce((select sum(private.sm_balance(o)) from public.sm_orders o where o.account_id = account), 0)::bigint);
end
$$;

create view public.my_sm_shares with (security_barrier = true) as
  select o.id as order_id, o.invoice_number, a.name as account_name, o.branch_snapshot ->> 'name' as branch_name, o.branch_snapshot ->> 'branch_label' as branch_label,
    o.branch_snapshot ->> 'town' as town, o.branch_snapshot ->> 'state' as state, o.status as delivery_status, o.delivery_date, o.delivered_on,
    m.payment_status, m.total as invoice_total_kobo, m.margin as margin_kobo, least(o.distributor_part_kobo, m.margin) as delivery_part_kobo, o.distributor_part_kobo > m.margin as part_limited,
    m.share as share_kobo, m.owed as owed_kobo, m.paid_out as paid_out_kobo, m.share_status, m.cause as forfeit_cause, m.distributor_reason, m.paid_on, o.outlet_id
  from public.sm_orders o join public.sm_accounts a on a.id = o.account_id cross join lateral public.my_sm_share(o.id) m
  where o.distributor_id = public.approved_distributor_id();

create view public.my_sm_branches with (security_barrier = true) as
  select b.outlet_id, a.name as account_name, o.name as branch_name, o.branch_label, t.name as town, t.state,
    (select count(*) from public.sm_orders x where x.outlet_id = b.outlet_id and x.distributor_id = b.distributor_id) as order_count
  from public.sm_branches b join public.sm_accounts a on a.id = b.account_id join public.outlets o on o.id = b.outlet_id
    left join public.outlet_towns t on t.id = o.town_id
  where b.distributor_id = public.approved_distributor_id();

create view public.my_payouts with (security_barrier = true) as
  select p.id, p.paid_on, p.total_kobo, p.reference, p.account_snapshot ->> 'bank_name' as bank_name, right(p.account_snapshot ->> 'account_number', 4) as account_last4,
    p.recorded_at
  from public.distributor_payouts p
  where p.distributor_id = public.approved_distributor_id() and p.voided_at is null;

create view public.my_payout_lines with (security_barrier = true) as
  select l.payout_id, l.order_id, o.invoice_number, o.branch_snapshot ->> 'name' as branch_name, l.amount_kobo,
    case when l.amount_kobo < 0 then (select i.distributor_reason from public.sm_invoices i where i.order_id = o.id and i.distributor_reason is not null order by i.version_no desc limit 1) end as reason
  from public.payout_lines l join public.distributor_payouts p on p.id = l.payout_id join public.sm_orders o on o.id = l.order_id
  where p.distributor_id = public.approved_distributor_id() and p.voided_at is null;

create view public.my_payout_account with (security_barrier = true) as
  select pa.bank_name, pa.account_name, pa.account_number, pa.changed_at, pa.version,
    d.trusted_phone is not null and d.trusted_phone <> d.phone as phone_unconfirmed
  from public.payout_accounts pa join public.distributors d on d.id = pa.distributor_id
  where pa.distributor_id = public.approved_distributor_id();

create function public.my_phone_unconfirmed() returns boolean
language sql stable security definer set search_path = ''
as $$ select d.trusted_phone is not null and d.trusted_phone <> d.phone from public.distributors d where d.id = public.approved_distributor_id() $$;

do $$
declare t text;
begin
  foreach t in array array['sm_accounts', 'sm_branches', 'variant_sm_prices', 'sm_orders', 'sm_order_lines', 'sm_invoices', 'sm_returns', 'sm_payments',
    'sm_refunds', 'sm_credit_moves', 'sm_events', 'payout_accounts', 'payout_account_history', 'distributor_payouts', 'payout_lines', 'payout_checks'] loop
    execute format('create policy admin_read on public.%I for select to authenticated using ((select public.is_admin()))', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
end
$$;

grant select on public.admin_sm_orders, public.admin_sm_accounts, public.admin_sm_branches, public.admin_sm_unlinks, public.admin_sm_closes,
  public.admin_sm_owed, public.admin_sm_payouts, public.admin_sm_payout_history, public.admin_sm_totals, public.admin_sm_queue_counts,
  public.my_sm_shares, public.my_sm_branches, public.my_payouts, public.my_payout_lines, public.my_payout_account to authenticated;

grant execute on function
  public.admin_sm_forfeit_preview(uuid), public.admin_sm_statement(uuid, date, date), public.restore_forfeited_shares(uuid, bigint, jsonb, text),
  public.restore_unlinked_shares(uuid, bigint, text), public.set_payout_account(text, text, text, int),
  public.trust_distributor_phone(uuid, text, text, text, int),
  public.record_payout(uuid, uuid, jsonb, text, boolean, int, jsonb, date, text, text), public.correct_payout(uuid, int, jsonb, date, text, text, text),
  public.void_payout(uuid, int, text, boolean), public.record_payout_check(date, date, int, text),
  public.can_read_sm_invoice(uuid), public.can_make_sm_invoice_pdf(uuid), public.my_phone_unconfirmed(), public.sm_money(uuid), public.my_sm_share(uuid), public.sm_today(), public.sm_clock()
to authenticated;
