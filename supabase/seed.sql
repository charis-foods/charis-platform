do $$
begin
  if coalesce(current_setting('app.settings.jwt_secret', true), '') not like 'super-secret%' then
    raise exception 'The seed runs only on the local database';
  end if;
end
$$;

select vault.create_secret('http://supabase_kong_charis:8000/functions/v1/send-notifications', 'send_notifications_url');
select private.set_owner_contact('owner@example.test', 'local setup');
update public.settings set contact_phone = '08000000000', contact_email = 'contact@example.test', notification_recipients = '{staff1@example.test,staff2@example.test}', version = version + 1 where id = 1;

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, confirmation_token, recovery_token, email_change_token_new, email_change,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-0000000000ad', 'authenticated', 'authenticated', 'staff@example.test',
  null, now(), '', '', '', '', '{"provider": "email", "providers": ["email"]}', '{}', now(), now());
insert into auth.identities (provider_id, user_id, provider, identity_data, created_at, updated_at)
values ('00000000-0000-4000-8000-0000000000ad', '00000000-0000-4000-8000-0000000000ad', 'email',
  '{"sub": "00000000-0000-4000-8000-0000000000ad", "email": "staff@example.test", "email_verified": true}', now(), now());
insert into public.admins (user_id, display_name, email, status) values ('00000000-0000-4000-8000-0000000000ad', 'Test Staff', 'staff@example.test', 'active');
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, confirmation_token, recovery_token, email_change_token_new, email_change,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', email, null, now(), '', '', '', '',
  '{"provider": "email", "providers": ["email"]}', '{}', now(), now()
from (values
  ('00000000-0000-4000-8000-0000000000ae'::uuid, 'staff-two@example.test'),
  ('00000000-0000-4000-8000-0000000000d1'::uuid, 'approved@example.test'),
  ('00000000-0000-4000-8000-0000000000d2'::uuid, 'pending@example.test'),
  ('00000000-0000-4000-8000-0000000000d3'::uuid, 'declined@example.test'),
  ('00000000-0000-4000-8000-0000000000d4'::uuid, 'closed@example.test')) u(id, email);
insert into auth.identities (provider_id, user_id, provider, identity_data, created_at, updated_at)
select u.id::text, u.id, 'email', jsonb_build_object('sub', u.id, 'email', u.email, 'email_verified', true), now(), now()
from auth.users u where u.email in ('staff-two@example.test', 'approved@example.test', 'pending@example.test', 'declined@example.test', 'closed@example.test');
insert into public.admins (user_id, display_name, email, status) values ('00000000-0000-4000-8000-0000000000ae', 'Test Staff Two', 'staff-two@example.test', 'active');
insert into public.distributors (user_id, contact_name, business_name, email, phone, location_id, delivery_address, approval_status, status_message, terms_accepted_at, terms_version, created_at, updated_at)
select id, 'Test ' || status, 'TEST ' || status || ' shop', status || '@example.test', phone, (select l.id from public.locations l where l.state = 'Lagos' and l.city_lga = 'Ikeja'), '1 Test Street', status,
  case status when 'declined' then 'TEST: we do not deliver there yet.' when 'closed' then 'TEST: closed.' end, now(), '2026-11-30-draft', now(), now()
from (values ('00000000-0000-4000-8000-0000000000d1'::uuid, 'approved', '08030000001'), ('00000000-0000-4000-8000-0000000000d2'::uuid, 'pending', '08030000002'),
  ('00000000-0000-4000-8000-0000000000d3'::uuid, 'declined', '08030000003'), ('00000000-0000-4000-8000-0000000000d4'::uuid, 'closed', '08030000004')) v(id, status, phone);
update auth.users set banned_until = now() + interval '100 years' where email = 'closed@example.test';

select vault.create_secret('http://supabase_kong_charis:8000/functions/v1/invoice-pdf', 'invoice_pdf_url');
update public.settings set seller_legal_name = 'TEST SELLER (not real)', seller_rc_number = 'TEST-RC', seller_address = 'TEST address', version = version + 1 where id = 1;
select private.set_bank_account_lock('TEST BANK (not real)', 'TEST Charis account', '0000000000', 'Charis', 'local setup');
update public.settings set bank_name = 'TEST BANK (not real)', bank_account_name = 'TEST Charis account', bank_account_number = '0000000000', version = version + 1 where id = 1;

insert into public.products (id, name, category, description, active) values
  ('00000000-0000-4000-8000-00000000a001', 'Premium Date Fruit Syrup', 'Syrups', 'TEST description', true),
  ('00000000-0000-4000-8000-00000000a002', 'Oats Cereal Mix', 'Cereals & meals', 'TEST description', true),
  ('00000000-0000-4000-8000-00000000a003', 'Dates Seed Tea', 'Teas', 'TEST description', true);
insert into public.product_variants (id, product_id, label, ordering_unit, units_per_ordering_unit, available, min_qty, qty_increment) values
  ('00000000-0000-4000-8000-00000000b001', '00000000-0000-4000-8000-00000000a001', 'TEST 500 ml', 'carton', 12, true, 10, 5),
  ('00000000-0000-4000-8000-00000000b002', '00000000-0000-4000-8000-00000000a002', 'TEST 500 g', 'carton', 12, true, 5, 1),
  ('00000000-0000-4000-8000-00000000b003', '00000000-0000-4000-8000-00000000a003', 'TEST 50 g', 'pack', 6, false, 1, 1);
insert into public.variant_prices (variant_id, price_kobo) values
  ('00000000-0000-4000-8000-00000000b001', 1000000), ('00000000-0000-4000-8000-00000000b002', 750050), ('00000000-0000-4000-8000-00000000b003', 100000);
insert into public.variant_mm_prices (variant_id, price_kobo) select variant_id, price_kobo from public.variant_prices on conflict (variant_id) do nothing;
insert into public.delivery_zones (state, charge_kobo, enabled) values ('Lagos', 250000, true), ('FCT', 500000, true);
