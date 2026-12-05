do $$
declare
  o public.outlets;
  c public.outlets;
  before jsonb;
begin
  for o in select * from public.outlets x where concat_ws(' ', x.name, x.branch_label, x.description, x.area, x.address) ~ ('[' || chr(8211) || chr(8212) || ']') loop
    before := private.outlet_view(o);
    update public.outlets x set
      name = translate(x.name, chr(8211) || chr(8212), '--'),
      branch_label = translate(x.branch_label, chr(8211) || chr(8212), '--'),
      description = translate(x.description, chr(8211) || chr(8212), '--'),
      area = translate(x.area, chr(8211) || chr(8212), '--'),
      address = translate(x.address, chr(8211) || chr(8212), '--'),
      version = x.version + 1,
      updated_at = now()
    where x.id = o.id
    returning * into c;
    insert into public.outlet_events (outlet_id, type, actor_id, at, changes, reason)
    values (c.id, 'edited', null, now(), private.outlet_diff(before, private.outlet_view(c)), 'Long dashes replaced (owner, 5 December 2026)');
  end loop;
end
$$;

update public.outlet_towns t set
  name = translate(t.name, chr(8211) || chr(8212), '--'),
  updated_at = now()
where t.name ~ ('[' || chr(8211) || chr(8212) || ']');
