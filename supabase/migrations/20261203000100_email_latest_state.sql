alter table public.notification_jobs
  add column seq bigint generated always as identity,
  add column order_version int;

update public.notification_jobs j set order_version = o.version from public.orders o where o.id = j.order_id and j.audience = 'distributor' and j.status = 'sent';

create function private.stamp_email() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.audience = 'distributor' and new.order_id is not null then
    new.order_version := (select o.version from public.orders o where o.id = new.order_id);
  end if;
  return new;
end
$$;
create trigger stamp_email before insert on public.notification_jobs for each row execute function private.stamp_email();

create function private.replace_older_emails() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.notification_jobs j set
    replaced_by = new.id,
    status = case when j.status = 'pending' then 'skipped' else j.status end,
    last_error = case when j.status = 'pending' then 'A newer email replaced it' else j.last_error end
  where j.audience = 'distributor' and j.id <> new.id and j.replaced_by is null and j.status in ('pending', 'failed', 'unknown')
    and j.distributor_id = new.distributor_id and j.order_id is not distinct from new.order_id;
  return null;
end
$$;
create trigger replace_older_emails after insert on public.notification_jobs
for each row when (new.audience = 'distributor') execute function private.replace_older_emails();

create or replace function private.job_still_true(j public.notification_jobs) returns boolean
language plpgsql stable security definer set search_path = ''
as $$
declare
  o public.orders;
begin
  if j.audience = 'distributor' then
    if exists (select 1 from public.notification_jobs k where k.audience = 'distributor' and k.distributor_id = j.distributor_id
        and k.order_id is not distinct from j.order_id and k.seq > j.seq) then
      return false;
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
  now_at := private.clock_now();
  if j.status in ('pending', 'sending') and not private.job_is_stuck(j, now_at) then
    return jsonb_build_object('result', 'in_progress');
  end if;
  if j.audience = 'distributor' and not private.job_still_true(j) then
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
    insert into public.notification_jobs (distributor_id, order_id, audience, recipient, template, payload, source_id, original_at, created_at)
    values (j.distributor_id, j.order_id, j.audience, r, j.template, j.payload, j.source_id, coalesce(j.original_at, j.created_at), now_at)
    returning id into new_id;
    first_id := coalesce(first_id, new_id);
  end loop;
  update public.notification_jobs set replaced_by = first_id where id = j.id;
  return jsonb_build_object('result', 'done', 'id', first_id);
end
$$;

create or replace function public.finish_invoice_pdf(id uuid, sha256 text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  i public.invoices;
  o public.orders;
  m record;
  first_time boolean;
  now_at timestamptz;
begin
  select * into o from public.orders x where x.id = (select y.order_id from public.invoices y where y.id = finish_invoice_pdf.id) for update;
  select * into i from public.invoices x where x.id = finish_invoice_pdf.id for update;
  if i.id is null or i.pdf_status = 'ready' then return false; end if;
  first_time := i.pdf_ready_at is null;
  now_at := private.clock_now();
  update public.invoices x set pdf_status = 'ready', pdf_sha256 = finish_invoice_pdf.sha256, pdf_ready_at = coalesce(x.pdf_ready_at, now_at) where x.id = i.id;
  if first_time then
    perform private.add_event(o.id, 'invoice_ready', 'system', 'customer', jsonb_build_object('version_no', i.version_no), now_at);
    if i.superseded_at is null then
      select * into m from private.money(o.id);
      if private.payable(o) then
        perform private.order_email(o, 'invoice_ready', i.id::text, 'Invoice ' || o.invoice_number || ' is ready',
          'Your invoice ' || o.invoice_number || ' for order ' || o.order_number || ' is ready. Sign in to the portal to download it and see how to pay. Always check the portal before paying. Charis never sends account details by email.',
          '/orders/' || o.id || '/invoice', now_at);
      elsif o.payment_confirmed_at is not null and i.version_no > 1 and m.received - m.refunded >= m.total then
        perform private.order_email(o, 'invoice_settled', i.id::text, 'New invoice ' || o.invoice_number,
          'A new version of invoice ' || o.invoice_number || ' for order ' || o.order_number || ' replaces the earlier one. You have nothing more to pay.',
          '/orders/' || o.id || '/invoice', now_at);
      end if;
    end if;
  end if;
  return true;
end
$$;

revoke all on function private.stamp_email(), private.replace_older_emails() from public, anon, authenticated, service_role;
