alter table public.notification_jobs drop constraint notification_jobs_template_check;
alter table public.notification_jobs add constraint notification_jobs_template_check check (template in (
  'new_application', 'owner_notice', 'application_approved', 'application_declined', 'account_closed', 'account_reopened', 'test',
  'invoice_ready', 'invoice_settled', 'do_not_pay', 'payment_submitted', 'cancelled_receipt', 'receipt_requested', 'money_requested', 'balance_pending',
  'payment_confirmed', 'confirmation_withdrawn', 'refund_recorded', 'delivery_date', 'delivered', 'delivery_corrected',
  'order_cancelled', 'order_refunded', 'order_reopened', 'payment_corrected'));

drop function public.correct_payment(uuid, int, jsonb, uuid[], text, uuid[], text, text, text, boolean);

create function public.correct_payment(credit_id uuid, expected_version int, details jsonb, shared_with uuid[], shared_reason text, similar_to uuid[], similar_reason text,
  manual_reason text, reason text, bank_checked boolean, customer_message text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a public.admins := private.require_admin();
  o public.orders;
  old public.payment_credits;
  list private.credit[];
  refusal jsonb;
  why text;
  message text;
  waiting boolean;
  review bigint;
  now_at timestamptz;
begin
  o := private.order_for_update((select c.order_id from public.payment_credits c where c.id = correct_payment.credit_id));
  select * into old from public.payment_credits c where c.id = correct_payment.credit_id for update;
  if o.version is distinct from expected_version or old.voided_at is not null or o.status = 'cancelled' then return private.stale_order(o); end if;
  if bank_checked is not true then perform private.refuse('bank_checked', 'required'); end if;
  why := private.require_text(reason, 'reason', 500);
  waiting := o.status = 'payment_needs_attention';
  if waiting then message := private.require_text(customer_message, 'customer_message', 1000); end if;
  now_at := private.clock_now();
  list := private.read_credits(jsonb_build_array(details), manual_reason, private.lagos_day(now_at));
  perform private.lock_credits(private.credit_keys(list[1]) || private.credit_keys(row(old.bank_txn_ref, old.ref_key, old.manual, old.credit_date, old.bank_amount_kobo, old.amount_kobo, old.payer, old.statement_line)::private.credit));
  refusal := private.check_credits(o.id, list, old.id, shared_with, shared_reason, similar_to, similar_reason);
  if refusal is not null then return refusal || jsonb_build_object('version', o.version); end if;
  if (select m.received - old.amount_kobo + list[1].amount_kobo < m.refunded from private.money(o.id) m) then perform private.refuse('credits.0.amount_kobo', 'invalid'); end if;
  update public.payment_credits c set voided_at = now_at, correction_reason = why where c.id = old.id;
  perform private.save_credits(o.id, list, manual_reason, shared_with, shared_reason, similar_to, similar_reason, a.user_id, old.id, now_at);
  insert into public.payment_reviews (order_id, outcome, reason, customer_message, by, at) values (o.id, 'corrected', why, message, a.user_id, now_at) returning id into review;
  if waiting then o.attention_message := message; end if;
  o := private.move_order(o, o.status, now_at);
  perform private.add_event(o.id, 'payment_corrected', 'admin', 'internal', jsonb_build_object('reason', why, 'from_kobo', old.amount_kobo, 'to_kobo', list[1].amount_kobo), now_at);
  if waiting then
    perform private.add_event(o.id, 'correction_message', 'admin', 'customer', jsonb_build_object('message', message), now_at);
    perform private.order_email(o, 'payment_corrected', review::text, 'Payment corrected for ' || o.invoice_number,
      'Charis has corrected the payment recorded for order ' || o.order_number || E'. Check the portal for what is pending before you pay.\n\nFrom Charis: ' || message,
      '/orders/' || o.id, now_at);
  end if;
  return private.order_done(o.id);
end
$$;

revoke all on function public.correct_payment(uuid, int, jsonb, uuid[], text, uuid[], text, text, text, boolean, text) from public, anon, service_role;
grant execute on function public.correct_payment(uuid, int, jsonb, uuid[], text, uuid[], text, text, text, boolean, text) to authenticated;
