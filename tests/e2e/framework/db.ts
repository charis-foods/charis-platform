import { expect } from '@playwright/test'
import { restoreVault, setVault, sql, type VaultName } from '../../auth/local'
import { afterTest } from './cleanup'

const one = (query: string): string => sql(query)

const lock = (number: string): void => { sql(`select private.set_bank_account_lock('TEST BANK (not real)', 'TEST Charis account', '${number}', 'Charis', 'test')`) }

export const db = {
  orderState: (id: string): string => one(`select status || coalesce(':' || attention_category, '') from public.orders where id = '${id}'`),
  status: (id: string): string => one(`select status from public.orders where id = '${id}'`),
  orderNumber: (id: string): string => one(`select order_number from public.orders where id = '${id}'`),
  orderedQuantity: (id: string): string => one(`select sum(qty) from public.order_items where order_id = '${id}'`),
  invoiceNumber: (id: string): string => one(`select invoice_number from public.orders where id = '${id}'`),
  orderByNumber: (number: string): string => one(`select id from public.orders where order_number = '${number}'`),
  dealerRef: (email: string): string => one(`select dealer_ref from public.distributors where email = '${email}'`),
  distributorEmail: (distributorId: string): string => one(`select email from public.distributors where id = '${distributorId}'`),
  approval: (distributorId: string): string => one(`select approval_status from public.distributors where id = '${distributorId}'`),
  ordersOf: (distributorId: string): string => one(`select count(*) from public.orders where distributor_id = '${distributorId}'`),
  leadTime: (id: string, earliest: string): string => one(`select lead_time_days_applied || ' ' || (earliest_delivery_date = '${earliest}') from public.orders where id = '${id}'`),
  invoice: (id: string): string => one(`select row(total_kobo, version_no, pdf_status)::text from public.invoices where order_id = '${id}'`),
  invoices: (id: string): string => one(`select count(*) from public.invoices where order_id = '${id}'`),
  pdfStatus: (id: string): string => one(`select pdf_status from public.invoices where order_id = '${id}'`),
  credits: (id: string): string => one(`select count(*) from public.payment_credits where order_id = '${id}'`),
  submissions: (id: string): string => one(`select count(*) from public.payment_submissions where order_id = '${id}'`),
  submittedFiles: (id: string): string => one(`select count(*) from public.submission_files f join public.payment_submissions s on s.id = f.submission_id where s.order_id = '${id}'`),
  staffNotes: (id: string): string => one(`select count(*) from public.staff_notes where order_id = '${id}'`),
  liveSchedules: (id: string): string => one(`select count(*) from public.delivery_schedules where order_id = '${id}' and voided_at is null`),
  emailsFor: (id: string): string => one(`select string_agg(template || ':' || status, ' ' order by template) from (select distinct template, status from public.notification_jobs where order_id = '${id}' and audience = 'distributor' and replaced_by is null) x`),
  unsentEmails: (id: string): string => one(`select count(*) from public.notification_jobs where order_id = '${id}' and status <> 'sent'`),
  emailsOfTemplate: (id: string, template: string): string => one(`select count(*) from public.notification_jobs where order_id = '${id}' and template = '${template}'`),
  waitForPdf: (id: string): Promise<void> => expect.poll(() => one(`select pdf_status from public.invoices where order_id = '${id}'`), { timeout: 30_000 }).toBe('ready'),
  waitForEmailsSent: (id: string): Promise<void> => expect.poll(() => one(`select count(*) from public.notification_jobs where order_id = '${id}' and status not in ('sent', 'skipped') and replaced_by is null`), { timeout: 40_000 }).toBe('0'),
  backdateDelivery: (id: string, date: string): void => { sql(`begin; set local session_replication_role = replica; update public.orders set delivery_date = '${date}' where id = '${id}'; commit`) },
  needsAttention: (id: string, category: string, message = 'Please check'): void => { sql(`update public.orders set status = 'payment_needs_attention', attention_category = '${category}', attention_message = '${message}' where id = '${id}'`) },
  lockBank: (number: string): void => {
    afterTest(() => {
      lock('0000000000')
      sql(`update public.settings set bank_name = 'TEST BANK (not real)', bank_account_name = 'TEST Charis account', bank_account_number = '0000000000', version = version + 1 where id = 1`)
    })
    lock(number)
  },
  breakFunction: (name: VaultName): void => {
    afterTest(() => { restoreVault(name) })
    setVault(name, 'http://supabase_kong_charis:9/none')
  },
  keepSettings: (): void => {
    const was = one(`select row_to_json(s) from public.settings s`)
    afterTest(() => { sql(`update public.settings s set lead_time_days = x.lead_time_days, seller_rc_number = x.seller_rc_number, notification_recipients = x.notification_recipients, charis_tin = x.charis_tin, version = s.version + 1 from json_populate_record(null::public.settings, '${was.replaceAll("'", "''")}') x where s.id = 1`) })
  },
  removeZoneAfter: (state: string): void => { afterTest(() => { sql(`delete from public.delivery_zones where state = '${state}'`) }) },
  removePlaceAfter: (city: string): void => { afterTest(() => { sql(`delete from public.locations where city_lga = '${city}'`) }) },
  failEmail: (id: string, template: string): void => { sql(`update public.notification_jobs set status = 'failed', last_error = 'The email provider answered 500' where order_id = '${id}' and template = '${template}' and audience = 'distributor'`) },
  emailRecipient: (id: string, template: string): string => one(`select recipient from public.notification_jobs where order_id = '${id}' and template = '${template}' and audience = 'distributor' limit 1`),
  emailStatus: (id: string, template: string): string => one(`select status from public.notification_jobs where order_id = '${id}' and template = '${template}'`),
  allEmails: (id: string): string => one(`select string_agg(distinct template || ':' || status, ' ' order by template || ':' || status) from public.notification_jobs where order_id = '${id}'`),
  zone: (state: string): string => one(`select enabled || ' ' || charge_kobo from public.delivery_zones where state = '${state}'`),
  places: (city: string): string => one(`select count(*) from public.locations where city_lga = '${city}'`),
  ageConfirmed: (id: string): void => { sql(`begin; set local session_replication_role = replica; update public.orders set status = 'payment_confirmed', payment_confirmed_at = now(), earliest_delivery_date = current_date + 7, lead_time_days_applied = 7, status_changed_at = now() - interval '24 hours 1 minute' where id = '${id}'; commit`) },
  searchKeys: (id: string): readonly string[] => one(`select o.order_number || ',' || o.invoice_number || ',' || d.dealer_ref from public.orders o join public.distributors d on d.id = o.distributor_id where o.id = '${id}'`).split(','),
  addSubmission: (id: string, payer: string): void => { sql(`insert into public.payment_submissions (order_id, idempotency_key, request_hash, reported_amount_kobo, payment_date, payer_name, submitted_at) values ('${id}', gen_random_uuid(), 'x', 1, current_date, '${payer}', now())`) },
  latestTestEmail: (): string => one(`select status from public.notification_jobs where template = 'test' order by created_at desc limit 1`),
  addFailedOwnerEmail: (recipient: string): void => {
    afterTest(() => { sql(`update public.notification_jobs set replaced_by = null where recipient = '${recipient}'; delete from public.notification_jobs where recipient = '${recipient}'`) })
    sql(`insert into public.notification_jobs (audience, recipient, template, payload, status, created_at, last_error) values ('owner', '${recipient}', 'owner_notice', '{"app": "admin", "subject": "Test", "text": "Test"}', 'failed', now(), 'The email provider answered 422')`)
  },
  emailsTo: (recipient: string): string => one(`select string_agg(status, ',' order by created_at) from public.notification_jobs where recipient = '${recipient}'`),
  countEmailsTo: (recipient: string): string => one(`select count(*) from public.notification_jobs where recipient = '${recipient}'`),
  addAlert: (title: string): void => {
    afterTest(() => { sql(`delete from public.admin_notifications where title = '${title}'`) })
    sql(`insert into public.admin_notifications (type, title, created_at) values ('bank_change_refused', '${title}', now())`)
  },
  distributors: (email: string): string => one(`select count(*) from public.distributors where email = '${email}'`),
  users: (email: string): string => one(`select count(*) from auth.users where email = '${email}'`),
  signUpData: (email: string): string => one(`select raw_user_meta_data::text from auth.users where email = '${email}'`),
  registration: (email: string): string => one(`select phone || '|' || l.city_lga || '|' || delivery_address from public.distributors d join public.locations l on l.id = d.location_id where email = '${email}'`),
  accountAndEvents: (email: string): string => one(`select count(*) || '/' || (select count(*) from public.distributor_events e join public.distributors d on d.id = e.distributor_id where d.email = '${email}') from public.distributors where email = '${email}'`),
  sessions: (userId: string): string => one(`select count(*) from auth.sessions where user_id = '${userId}'`),
  ban: (userId: string): void => { sql(`update auth.users set banned_until = now() + interval '1 day' where id = '${userId}'`) },
  openEnrolment: (email: string, name: string): void => {
    afterTest(() => { sql(`delete from public.notification_jobs where audience = 'owner' and payload ->> 'text' like '%${email}%'; delete from private.owner_history where detail like '%${email}%'`) })
    sql(`select private.open_admin_enrolment('${email}', '${name}', 'Joining Charis')`)
  },
  activateAdmin: (email: string): void => { sql(`select private.activate_admin('${email}', 'Spoke to them')`) },
  newCodeSecret: (email: string): string => one(`select f.secret from auth.mfa_factors f join auth.users u on u.id = f.user_id where u.email = '${email}' and f.status = 'unverified' order by f.created_at desc limit 1`),
  ownerNotice: (email: string): string => one(`select coalesce(string_agg(payload ->> 'subject', ' | ' order by created_at), '') from public.notification_jobs where audience = 'owner' and payload ->> 'text' like '%${email}%'`),
  forgetOwnerNotices: (email: string): void => { afterTest(() => { sql(`delete from public.notification_jobs where audience = 'owner' and payload ->> 'text' like '%${email}%'; delete from private.owner_history where detail like '%${email}%'`) }) },
  adminStatus: (email: string): string => one(`select status from public.admins where email = '${email}'`),
  setStatus: (id: string, status: string): void => { sql(`update public.orders set status = '${status}' where id = '${id}'`) },
  pdfPending: (id: string): void => { sql(`update public.invoices set pdf_status = 'pending' where order_id = '${id}'`) },
} as const
