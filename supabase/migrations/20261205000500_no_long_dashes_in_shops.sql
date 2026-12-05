with changed as (
  update public.outlets o set
    name = translate(o.name, chr(8211) || chr(8212), '--'),
    branch_label = translate(o.branch_label, chr(8211) || chr(8212), '--'),
    description = translate(o.description, chr(8211) || chr(8212), '--'),
    area = translate(o.area, chr(8211) || chr(8212), '--'),
    address = translate(o.address, chr(8211) || chr(8212), '--'),
    version = o.version + 1,
    updated_at = now()
  where concat_ws(' ', o.name, o.branch_label, o.description, o.area, o.address) ~ ('[' || chr(8211) || chr(8212) || ']')
  returning o.id, o.address
)
insert into public.outlet_events (outlet_id, type, actor_id, at, changes, reason)
select c.id, 'edited', null, now(), jsonb_build_object('address', c.address), 'Long dashes replaced (owner, 5 December 2026)' from changed c;

update public.outlet_towns t set
  name = translate(t.name, chr(8211) || chr(8212), '--'),
  updated_at = now()
where t.name ~ ('[' || chr(8211) || chr(8212) || ']');
