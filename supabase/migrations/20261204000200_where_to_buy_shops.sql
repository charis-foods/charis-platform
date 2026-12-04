insert into public.outlet_types (name, slug, sort_order) values
  ('Supermarket', 'supermarket', 10),
  ('Grocery store', 'grocery-store', 20),
  ('Charis distributor', 'charis-distributor', 30),
  ('Pharmacy', 'pharmacy', 40),
  ('Open market', 'open-market', 50),
  ('Other', 'other', 60);

insert into public.outlet_towns (state, name, slug, aliases, created_at, updated_at)
values ('Rivers', 'Port Harcourt', 'port-harcourt', '{PH,PHC,Port-Harcourt}', now(), now());

with shops (name, type_slug, branch_label, description, area, address, phone, note) as (values
  ('Next Cash and Carry Supermarket', 'supermarket', null, 'Nigeria''s finest hypermart', 'Trans Amadi', 'Behind Pabod Brewery, Oginigba', '+2347057848364', null),
  ('Nextime Supermarket', 'supermarket', null, 'General stores', 'Rumueme', 'Lenu Plaza, Sani Abacha Road, GRA Phase 111', '+2347025002009', null),
  ('Livinchun Supermarket', 'supermarket', null, 'General store', 'Trans Amadi', 'Opposite Oando, 181 Peter Odili Road', null, null),
  ('Chanrais Supermarket', 'supermarket', null, null, 'New GRA', '13 Port Harcourt–Aba Expressway', '+2348167717359', 'The old page had placeholder text as the description and Charis''s own email; both left out.'),
  ('Kitchen World', 'grocery-store', null, 'Grocery Store', 'Abuloma', '1 Damiete Drive', '+2349026000840', null),
  ('Afor Market PHC', 'other', null, 'Food products supplier', 'Peter Odili Road', '1 Lydia Abam Close', '+2348188524117', null),
  ('Wide Choice Supermarket', 'supermarket', 'Ada-George Road', 'General store', 'Rumuochita', 'Plot 170, Ada-George Road', '+2348069175834', null),
  ('Wide Choice Supermarket', 'supermarket', 'Rumuepirikom', 'General store', 'Rumuepirikom', 'RXF5+FVR, Rumuepirikom', '+2348069175834', 'The old page gave only a map code for the address. Find the full street address before publishing.'),
  ('Nengi Bio Super Market & Services Ltd', 'grocery-store', null, 'Grocery store', 'Elekahia', '7 Rumukalagbor Road, off Elekahia Waterlines, Link Road', '+2348067936230', null),
  ('Wincare Supermarket', 'supermarket', null, 'General store', 'Elekahia', 'Plot 2B, 4th Street, Elekahia Housing Estate', '+2348036687187', null),
  ('Maryland Supermarket', 'grocery-store', null, 'Grocery store', 'Eneka', 'V2R6+2PJ, Eneka Link Road', null, 'The old page gave only a map code for the address and no phone. Find the full street address before publishing.')
), added as (
  insert into public.outlets (id, name, branch_label, type_id, description, town_id, area, address, phone_e164, internal_note, status, created_at, updated_at)
  select gen_random_uuid(), s.name, s.branch_label, (select y.id from public.outlet_types y where y.slug = s.type_slug), s.description,
    (select t.id from public.outlet_towns t where t.state = 'Rivers' and t.slug = 'port-harcourt'), s.area, s.address, s.phone,
    concat_ws(' ', 'Imported from the old Where To Buy page.', s.note), 'draft', now(), now()
  from shops s
  returning *
)
insert into public.outlet_events (outlet_id, type, actor_id, at, changes)
select a.id, 'created', null, now(), private.outlet_view(a) from added a;
