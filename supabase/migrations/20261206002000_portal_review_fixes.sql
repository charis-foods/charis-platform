do $$
declare
  def text;
begin
  select pg_get_constraintdef(c.oid) into def from pg_constraint c where c.conrelid = 'public.notification_jobs'::regclass and c.conname = 'notification_jobs_template_check';
  execute 'alter table public.notification_jobs drop constraint notification_jobs_template_check';
  execute 'alter table public.notification_jobs add constraint notification_jobs_template_check check ((' || substr(def, 7) || ') or template in (''branch_linked'', ''share_due''))';
  select pg_get_constraintdef(c.oid) into def from pg_constraint c where c.conrelid = 'public.notification_jobs'::regclass and c.conname = 'notification_jobs_about_check';
  execute 'alter table public.notification_jobs drop constraint notification_jobs_about_check';
  execute 'alter table public.notification_jobs add constraint notification_jobs_about_check check ((' || substr(def, 7) || ') or about in (''branch'', ''share_due''))';
end
$$;

create function private.contact_words() returns text
language sql stable security definer set search_path = ''
as $$
  select case
    when s.contact_phone is not null and s.contact_email is not null then ' on ' || s.contact_phone || ' or ' || s.contact_email
    when s.contact_phone is not null then ' on ' || s.contact_phone
    when s.contact_email is not null then ' at ' || s.contact_email
    else ' through foodsfromcharis.com/contact' end
  from public.settings s
$$;

create or replace function private.distributor_email(d public.distributors, template text, about text, payout uuid, subject text, body text, path text, now_at timestamptz) returns void
language sql security definer set search_path = ''
as $$
  insert into public.notification_jobs (distributor_id, payout_id, about, audience, recipient, template, payload, source_id, created_at)
  values (d.id, payout, about, 'distributor', d.email, template, jsonb_build_object('app', 'portal', 'path', path, 'subject', subject,
    'text', 'Dear ' || d.contact_name || E',\n\n' || replace(body, 'If this wasn''t you, contact Charis now.', 'If this wasn''t you, contact Charis now' || coalesce(private.contact_words(), ' through foodsfromcharis.com/contact') || '.')),
    coalesce(payout::text, template || ':' || now_at::text), now_at)
$$;

create function private.sm_place(account text, branch text, label text) returns text
language sql immutable set search_path = ''
as $$
  select concat_ws(', ', account,
    case when coalesce(btrim(branch), '') = '' or lower(btrim(branch)) = lower(btrim(account)) then null else branch end,
    case when coalesce(btrim(label), '') = '' or lower(btrim(label)) = lower(btrim(account)) then null else label end)
$$;

create function private.sm_due_total(distributor uuid) returns bigint
language sql stable security definer set search_path = ''
as $$
  select greatest(coalesce(sum(private.sm_owed(o)), 0), 0)::bigint from public.sm_orders o
  where o.distributor_id = distributor and private.sm_share_status(o) in ('due', 'adjusted')
$$;

create function private.sm_due_since(distributor uuid) returns timestamptz
language sql stable security definer set search_path = ''
as $$
  select greatest(
    (select max(p.recorded_at) from public.distributor_payouts p where p.distributor_id = distributor and p.voided_at is null),
    (select max(s.at) from public.sm_adjustment_settlements s join public.sm_orders o on o.id = s.order_id where o.distributor_id = distributor and s.payout_id is null and s.undone_at is null))
$$;

create function private.sm_tell_due(distributor uuid, target uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  o public.sm_orders;
  d public.distributors;
  total bigint;
  since timestamptz;
  baseline bigint;
  now_at timestamptz;
begin
  if distributor is null then return; end if;
  select * into d from public.distributors x where x.id = distributor;
  if d.approval_status is distinct from 'approved' then return; end if;
  total := private.sm_due_total(d.id);
  if total <= 0 then return; end if;
  since := private.sm_due_since(d.id);
  baseline := (select (j.payload ->> 'due_kobo')::bigint from public.notification_jobs j
      where j.template = 'share_due' and j.distributor_id = d.id and j.status <> 'skipped' and (since is null or j.created_at > since)
      order by j.seq desc limit 1);
  if baseline is not distinct from total then return; end if;
  select * into o from public.sm_orders x where x.id = target and x.distributor_id = d.id;
  now_at := private.clock_now();
  insert into public.notification_jobs (distributor_id, about, audience, recipient, template, payload, source_id, created_at)
  values (d.id, 'share_due', 'distributor', d.email, 'share_due', jsonb_build_object('app', 'portal', 'path', '/supermarkets', 'subject', 'Money is due to you from a supermarket',
    'due_kobo', total,
    'text', 'Dear ' || d.contact_name || E',\n\n'
      || case when o.id is not null and private.sm_share_status(o) = 'due' and (baseline is null or total > baseline) then 'A supermarket has paid its invoice ' || o.invoice_number || ' in full. ' else '' end
      || 'Charis now has ' || private.naira(total) || ' due to you from supermarket orders.'
      || E'\n\nCharis pays it into your payout account and will phone you to confirm this account before paying.'
      || case when exists (select 1 from public.payout_accounts a where a.distributor_id = d.id) then '' else ' Add your payout account under Profile in the portal so Charis can pay you.' end
      || E'\n\nSee the details in the portal under My supermarkets.'),
    coalesce(o.id, d.id)::text, now_at);
end
$$;

create function private.sm_due_changed() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  case tg_table_name
    when 'sm_orders' then perform private.sm_tell_due(new.distributor_id, new.id);
    when 'sm_credit_moves' then
      perform private.sm_tell_due((select o.distributor_id from public.sm_orders o where o.id = new.from_order_id), new.from_order_id);
      perform private.sm_tell_due((select o.distributor_id from public.sm_orders o where o.id = new.to_order_id), new.to_order_id);
    when 'distributor_payouts' then perform private.sm_tell_due(new.distributor_id, null);
    else perform private.sm_tell_due((select o.distributor_id from public.sm_orders o where o.id = new.order_id), new.order_id);
  end case;
  return null;
end
$$;

create constraint trigger tell_due after insert or update on public.sm_payments deferrable initially deferred for each row execute function private.sm_due_changed();
create constraint trigger tell_due after insert or update on public.sm_returns deferrable initially deferred for each row execute function private.sm_due_changed();
create constraint trigger tell_due after insert or update on public.sm_credit_moves deferrable initially deferred for each row execute function private.sm_due_changed();
create constraint trigger tell_due after update on public.sm_order_lines deferrable initially deferred for each row execute function private.sm_due_changed();
create constraint trigger tell_due after update on public.sm_orders deferrable initially deferred for each row execute function private.sm_due_changed();
create constraint trigger tell_due after insert or update on public.distributor_payouts deferrable initially deferred for each row execute function private.sm_due_changed();
create constraint trigger tell_due after insert or update on public.sm_adjustment_settlements deferrable initially deferred for each row execute function private.sm_due_changed();

create function private.sm_tell_linked(target uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  b public.sm_branches;
  d public.distributors;
  place text;
  others text;
  now_at timestamptz;
begin
  select * into b from public.sm_branches x where x.outlet_id = target;
  if b.distributor_id is null then return; end if;
  select * into d from public.distributors x where x.id = b.distributor_id;
  if d.approval_status is distinct from 'approved' then return; end if;
  if exists (select 1 from public.notification_jobs j where j.template = 'branch_linked' and j.distributor_id = d.id and j.source_id = b.outlet_id::text
      and j.created_at >= b.linked_since) then return; end if;
  select private.sm_place(a.name, ol.name, ol.branch_label) into place from public.sm_accounts a, public.outlets ol where a.id = b.account_id and ol.id = b.outlet_id;
  select string_agg(private.sm_place(a.name, ol.name, ol.branch_label), '; ' order by a.name, ol.name) into others
  from public.sm_branches x join public.sm_accounts a on a.id = x.account_id join public.outlets ol on ol.id = x.outlet_id
  where x.distributor_id = d.id;
  now_at := private.clock_now();
  insert into public.notification_jobs (distributor_id, about, audience, recipient, template, payload, source_id, created_at)
  values (d.id, 'branch', 'distributor', d.email, 'branch_linked', jsonb_build_object('app', 'portal', 'path', '/supermarkets', 'subject', 'A supermarket branch is linked to you',
    'text', 'Dear ' || d.contact_name || E',\n\n'
      || 'Charis has linked ' || place || ' to you. Its orders, and your share of each, will show in the portal under My supermarkets.'
      || case when (select count(*) from public.sm_branches x where x.distributor_id = d.id) > 1 then E'\n\nBranches linked to you now: ' || others || '.' else '' end),
    b.outlet_id::text, now_at);
end
$$;

create function private.sm_link_changed() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.sm_tell_linked(new.outlet_id);
  return null;
end
$$;

create constraint trigger tell_linked after insert or update of distributor_id on public.sm_branches deferrable initially deferred for each row execute function private.sm_link_changed();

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
    if j.about = 'branch' then
      return exists (select 1 from public.sm_branches b join public.distributors d on d.id = b.distributor_id
        where b.outlet_id::text = j.source_id and b.distributor_id = j.distributor_id and d.approval_status = 'approved');
    end if;
    if j.about = 'share_due' then
      return exists (select 1 from public.distributors d where d.id = j.distributor_id and d.approval_status = 'approved')
        and private.sm_due_total(j.distributor_id) = (j.payload ->> 'due_kobo')::bigint;
    end if;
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

create or replace view public.my_voided_payouts with (security_barrier = true) as
  select p.id, p.paid_on, p.total_kobo, p.method, p.reference,
    case when p.method = 'transfer' then p.account_snapshot ->> 'bank_name' end as bank_name,
    case when p.method = 'transfer' then right(p.account_snapshot ->> 'account_number', 4) end as account_last4,
    p.voided_at, p.void_reason,
    exists (select 1 from public.sm_adjustment_settlements s where s.payout_id = p.id and s.undone_at is null) as part_settled,
    least(greatest(coalesce((select sum(s.amount_kobo) from public.sm_adjustment_settlements s where s.payout_id = p.id and s.kind = 'share' and s.undone_at is null), 0), 0), p.total_kobo)::bigint as settled_kobo
  from public.distributor_payouts p
  where p.distributor_id = public.approved_distributor_id() and p.voided_at is not null
    and not exists (select 1 from public.distributor_payouts c where c.corrects = p.id)
    and (not exists (select 1 from public.sm_adjustment_settlements s where s.payout_id = p.id and s.undone_at is null)
      or exists (select 1 from public.sm_adjustment_settlements s where s.payout_id = p.id and s.undone_at is not null));
