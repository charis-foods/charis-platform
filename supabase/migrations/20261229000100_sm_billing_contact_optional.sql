-- Owner, 29 December 2026: a supermarket's billing contact and billing phone are optional.
-- Charis does not need them on its invoices; when they are blank the invoice's Bill to box leaves them out.
-- Compatible with the live admin: it still sends both, and filled values are checked exactly as before.

alter table public.sm_accounts alter column contact_name drop not null;
alter table public.sm_accounts alter column phone_e164 drop not null;

create or replace function private.read_sm_account(fields jsonb) returns public.sm_accounts
language plpgsql volatile security definer set search_path = ''
as $$
declare
  a public.sm_accounts;
begin
  if jsonb_typeof(fields) is distinct from 'object' then perform private.refuse('fields', 'invalid'); end if;
  a.name := private.require_text(fields ->> 'name', 'name', 160);
  a.billing_mode := fields ->> 'billing_mode';
  if a.billing_mode is null or a.billing_mode not in ('branch', 'head_office') then perform private.refuse('billing_mode', 'invalid'); end if;
  a.contact_name := private.optional_text(fields ->> 'contact_name', 'contact_name', 120);
  a.phone_e164 := private.ng_phone(fields ->> 'phone', 'phone');
  a.email := nullif(btrim(coalesce(fields ->> 'email', '')), '');
  if a.email is not null and (a.email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' or length(a.email) > 254) then perform private.refuse('email', 'invalid'); end if;
  a.billing_address := private.require_text(fields ->> 'billing_address', 'billing_address', 300);
  a.state := fields ->> 'state';
  if not exists (select 1 from public.locations l where l.state = a.state) then perform private.refuse('state', 'invalid'); end if;
  a.internal_note := private.optional_text(fields ->> 'internal_note', 'internal_note', 2000);
  return a;
end
$$;
