create function private.clear_payment_alerts() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.admin_notifications n set read_at = private.clock_now()
  where n.order_id = new.id and n.type = 'payment_submitted' and n.read_at is null;
  return null;
end
$$;

create trigger clear_payment_alerts after update of status on public.orders
for each row when (old.status = 'payment_under_review' and new.status <> 'payment_under_review')
execute function private.clear_payment_alerts();

create function private.raise_payment_alert() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.payment_submissions s where s.order_id = new.id) then
    insert into public.admin_notifications (type, order_id, title, created_at)
    values ('payment_submitted', new.id, 'Payment submitted: ' || new.invoice_number, private.clock_now());
  end if;
  return null;
end
$$;

create trigger raise_payment_alert after update of status on public.orders
for each row when (new.status = 'payment_under_review' and old.status <> 'payment_under_review')
execute function private.raise_payment_alert();

create function private.one_open_payment_alert() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.admin_notifications n where n.order_id = new.order_id and n.type = 'payment_submitted' and n.read_at is null) then
    return null;
  end if;
  return new;
end
$$;

create trigger one_open_payment_alert before insert on public.admin_notifications
for each row when (new.type = 'payment_submitted' and new.read_at is null)
execute function private.one_open_payment_alert();

update public.admin_notifications n set read_at = private.clock_now()
where n.type = 'payment_submitted' and n.read_at is null
  and exists (select 1 from public.orders o where o.id = n.order_id and o.status <> 'payment_under_review');
