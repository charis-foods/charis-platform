import { randomInt } from 'node:crypto'
import { sql } from '../../auth/local'

export const pastYear = (): string => String(randomInt(2001, 2020))

export const recordsDb = {
  clean: (year: string, names: readonly string[] = []): void => {
    const quoted = names.map((n) => `'${n.replace(/'/g, "''")}'`).join(', ')
    const people = names.length === 0 ? 'false' : `p.name in (${quoted})`
    sql(`begin; set local session_replication_role = replica;
      create temporary table gone on commit drop as select e.id, e.request_key, e.loan_id from public.br_entries e left join public.br_payees p on p.id = e.payee_id
        where extract(year from e.paid_on) = ${year} or (e.salary_month is not null and extract(year from e.salary_month) = ${year}) or ${people};
      create temporary table gone_loans on commit drop as select l.id from public.br_loans l left join public.br_payees p on p.id = l.lender_payee_id where extract(year from l.received_on) = ${year} or ${people};
      delete from public.br_change_history where row_id in (select id from gone_loans) or coalesce(after, before) ->> 'entry_id' in (select id::text from gone) or coalesce(after, before) ->> 'loan_id' in (select id::text from gone_loans);
      delete from public.br_files where entry_id in (select id from gone) or loan_id in (select id from gone_loans);
      delete from public.br_entry_versions where entry_id in (select id from gone);
      delete from public.br_entries where id in (select id from gone) or loan_id in (select id from gone_loans);
      delete from public.br_loans where id in (select id from gone_loans);
      delete from public.br_requests where key in (select request_key from gone);
      delete from public.br_month_events where extract(year from month) = ${year};
      delete from public.br_months where extract(year from month) = ${year};
      delete from public.br_change_history where table_name in ('br_payees', 'br_staff') and row_id in (select p.id from public.br_payees p where ${people} union select s.id from public.br_staff s join public.br_payees p on p.id = s.payee_id where ${people});
      delete from public.br_staff where payee_id in (select p.id from public.br_payees p where ${people});
      delete from public.br_payees p where ${people};
      commit;`)
  },
  entryAmount: (note: string): string => sql(`select amount_kobo || ' ' || (voided_at is not null) from public.br_entries where note = '${note.replace(/'/g, "''")}' order by created_at desc limit 1`),
  monthLocked: (month: string): string => sql(`select coalesce((select locked::text from public.br_months where month = '${month}-01'), 'none')`),
}
