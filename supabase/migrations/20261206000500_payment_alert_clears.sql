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

update public.admin_notifications n set read_at = private.clock_now()
where n.type = 'payment_submitted' and n.read_at is null
  and exists (select 1 from public.orders o where o.id = n.order_id and o.status <> 'payment_under_review');
