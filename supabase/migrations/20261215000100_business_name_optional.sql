create or replace function private.read_profile(input jsonb, out profile jsonb, out errors jsonb)
language plpgsql stable set search_path = ''
as $$
declare
  field text;
  max_length int;
  value text;
begin
  if jsonb_typeof(input) is distinct from 'object' then
    raise exception 'invalid_profile' using errcode = 'P0001';
  end if;
  profile := '{}';
  errors := '{}';
  for field, max_length in values ('contact_name', 120), ('business_name', 160), ('phone', 40), ('delivery_address', 300) loop
    value := btrim(input ->> field, E' \t\r\n');
    if field = 'business_name' and (input -> field is null or jsonb_typeof(input -> field) = 'null' or (jsonb_typeof(input -> field) = 'string' and value !~ '[[:alnum:]]')) then
      if profile ? 'contact_name' then
        profile := profile || jsonb_build_object(field, profile -> 'contact_name');
      end if;
    elsif jsonb_typeof(input -> field) is distinct from 'string' or value !~ '[[:alnum:]]' then
      errors := errors || jsonb_build_object(field, 'required');
    elsif length(value) > max_length then
      errors := errors || jsonb_build_object(field, 'too_long');
    elsif field = 'phone' and private.normal_phone(value) !~ '^0[789][01][0-9]{8}$' then
      errors := errors || jsonb_build_object(field, 'invalid');
    else
      profile := profile || jsonb_build_object(field, case when field = 'phone' then private.normal_phone(value) else value end);
    end if;
  end loop;
  value := input ->> 'location_id';
  if jsonb_typeof(input -> 'location_id') is distinct from 'number' then
    errors := errors || jsonb_build_object('location_id', 'required');
  elsif value !~ '^[0-9]{1,15}$' or not exists (select 1 from public.locations l where l.id = value::bigint) then
    errors := errors || jsonb_build_object('location_id', 'invalid');
  else
    profile := profile || jsonb_build_object('location_id', value::bigint);
  end if;
end
$$;
