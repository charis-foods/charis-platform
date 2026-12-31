import { randomUUID } from 'node:crypto'
import { sql } from '../../auth/local'
import { afterTest } from './cleanup'
import { variants } from './catalogue'

const quoted = (text: string): string => `'${text.replaceAll("'", "''")}'`

const forget = (account: string): void => {
  afterTest(() => {
    sql(`begin;
      set local session_replication_role = replica;
      create temp table gone on commit drop as select o.id from public.sm_orders o join public.sm_accounts a on a.id = o.account_id where a.name = ${quoted(account)};
      delete from public.payout_lines where order_id in (select id from gone);
      delete from public.sm_adjustment_settlements where order_id in (select id from gone);
      delete from public.sm_events where order_id in (select id from gone) or account_id in (select id from public.sm_accounts where name = ${quoted(account)});
      delete from public.sm_payments where order_id in (select id from gone);
      delete from public.sm_refunds where order_id in (select id from gone);
      delete from public.sm_returns where order_id in (select id from gone);
      delete from public.sm_credit_moves where from_order_id in (select id from gone) or to_order_id in (select id from gone);
      delete from public.sm_invoices where order_id in (select id from gone);
      delete from public.sm_order_lines where order_id in (select id from gone);
      delete from public.sm_orders where id in (select id from gone);
      delete from public.own_prices where sm_account_id in (select id from public.sm_accounts where name = ${quoted(account)}) or outlet_id in (select b.outlet_id from public.sm_branches b join public.sm_accounts a on a.id = b.account_id where a.name = ${quoted(account)});
      delete from public.sm_branches where account_id in (select id from public.sm_accounts where name = ${quoted(account)});
      delete from public.sm_accounts where name = ${quoted(account)};
      commit;`)
  })
}

export const smDb = {
  forget,
  setPrices: (): string => {
    const product = randomUUID()
    const variant = randomUUID()
    const dist = sql(`select price_kobo from public.variant_prices where variant_id = '${variants.syrup}'`)
    afterTest(() => {
      sql(`begin;
        delete from public.variant_sm_prices where variant_id = '${variant}';
        delete from public.variant_mm_prices where variant_id = '${variant}';
        delete from public.variant_prices where variant_id = '${variant}';
        delete from public.product_variants where id = '${variant}' and not exists (select 1 from public.sm_order_lines l where l.variant_id = '${variant}');
        delete from public.products where id = '${product}' and not exists (select 1 from public.product_variants v where v.product_id = '${product}');
        commit;`)
    })
    sql(`begin;
      insert into public.products (id, name, category, description, active) values ('${product}', 'Premium Date Fruit Syrup (test ${product.slice(0, 8)})', 'TEST supermarket', 'TEST', false);
      insert into public.product_variants (id, product_id, label, ordering_unit, units_per_ordering_unit, available, min_qty, qty_increment) values ('${variant}', '${product}', 'TEST 500 ml', 'carton', 12, true, 1, 1);
      insert into public.variant_prices (variant_id, price_kobo) values ('${variant}', ${dist});
      insert into public.variant_mm_prices (variant_id, price_kobo) values ('${variant}', ${dist});
      insert into public.variant_sm_prices (variant_id, price_kobo) values ('${variant}', ${dist} + 400000);
      commit;`)
    return variant
  },
  noUnit: (): string => {
    const product = randomUUID()
    const variant = randomUUID()
    afterTest(() => { sql(`begin; delete from public.variant_sm_prices where variant_id = '${variant}'; delete from public.product_variants where id = '${variant}'; delete from public.products where id = '${product}'; commit;`) })
    sql(`begin;
      insert into public.products (id, name, category, description, active) values ('${product}', 'Test No Unit ${product.slice(0, 8)}', 'TEST supermarket', 'TEST', false);
      insert into public.product_variants (id, product_id, label, ordering_unit, units_per_ordering_unit, available, min_qty, qty_increment) values ('${variant}', '${product}', 'TEST 2 kg', null, null, false, null, null);
      insert into public.variant_sm_prices (variant_id, price_kobo) values ('${variant}', 100000);
      commit;`)
    return variant
  },
  shop: (town: string, name: string): string => {
    const id = randomUUID()
    sql(`insert into public.outlets (id, name, type_id, town_id, address, phone_e164, status, created_at, updated_at)
      values ('${id}', ${quoted(name)}, (select id from public.outlet_types where slug = 'supermarket'), '${town}', '9 Market Road', '+23480${String(Math.floor(10000000 + Math.random() * 89999999))}', 'draft', now(), now())`)
    return id
  },
  trust: (distributorId: string): void => { sql(`update public.distributors set trusted_phone = phone where id = '${distributorId}'`) },
  order: (account: string): string => sql(`select o.id from public.sm_orders o join public.sm_accounts a on a.id = o.account_id where a.name = ${quoted(account)} order by o.created_at desc limit 1`),
  figures: (orderId: string): string => sql(`select row(private.sm_total(o.id), private.sm_share(o), private.sm_payment_status(o), private.sm_share_status(o), private.sm_owed(o))::text from public.sm_orders o where o.id = '${orderId}'`),
  payouts: (distributorId: string): string => sql(`select coalesce(string_agg(total_kobo::text, ',' order by recorded_at), '') from public.distributor_payouts where distributor_id = '${distributorId}' and voided_at is null`),
  jobs: (distributorId: string, template: string): string => sql(`select count(*) from public.notification_jobs where distributor_id = '${distributorId}' and template = ${quoted(template)}`),
  seedOrder: (account: string, outlet: string, options: Readonly<{ distributor?: string; delivered?: boolean; paid?: boolean; existing?: boolean; branch?: string; label?: string }> = {}): string => {
    const id = randomUUID()
    const distributor = options.distributor === undefined ? 'null' : `'${options.distributor}'`
    sql(`begin;
      ${options.existing === true ? '' : `insert into public.sm_accounts (name, billing_mode, contact_name, phone_e164, billing_address, state, created_at, updated_at) values (${quoted(account)}, 'branch', 'Test', '+2348019990000', '1 Road', 'Rivers', now(), now());
      insert into public.sm_branches (outlet_id, account_id, distributor_id, linked_since, created_at, updated_at) select '${outlet}', id, ${distributor}, case when ${distributor} is not null then now() end, now(), now() from public.sm_accounts where name = ${quoted(account)};`}
      insert into public.sm_orders (id, account_id, outlet_id, distributor_id, idempotency_key, request_hash, delivery_charge_kobo, distributor_part_kobo, account_snapshot, branch_snapshot, seller_snapshot, entered_by, status, delivered_on, received_by, created_at, updated_at)
        select '${id}', a.id, '${outlet}', ${distributor}, gen_random_uuid(), 'seed', 0, 0, '{}', jsonb_build_object('name', ${quoted(options.branch ?? 'Branch')}, 'branch_label', ${options.label === undefined ? 'null' : quoted(options.label)}), '{}', (select user_id from public.admins limit 1),
          ${options.delivered === true ? `'delivered', (now() at time zone 'Africa/Lagos')::date, 'Store keeper'` : `'invoiced', null, null`}, now(), now() from public.sm_accounts a where a.name = ${quoted(account)};
      insert into public.sm_order_lines (order_id, line_no, variant_id, product_name, variant_label, ordering_unit, units_per_ordering_unit, sm_unit_price_kobo, dist_unit_price_kobo, qty_ordered, qty_delivered)
        values ('${id}', 1, '${variants.syrup}', 'Premium Date Fruit Syrup', 'TEST 500 ml', 'carton', 12, 1400000, 1000000, 2, ${options.delivered === true ? '2' : 'null'});
      insert into public.sm_invoices (order_id, version_no, issued_at, lines, total_kobo, margin_kobo, received_at_issue_kobo) values ('${id}', 1, now(), '[]', 2800000, 800000, 0);
      ${options.paid === true ? `insert into public.sm_payments (order_id, method, received_on, amount_kobo, bank_checked, by, at) values ('${id}', 'cash', (now() at time zone 'Africa/Lagos')::date, 2800000, true, (select user_id from public.admins limit 1), now());` : ''}
      commit;`)
    return id
  },
  payOut: (distributorId: string, orderId: string, amount: number, method: 'transfer' | 'cash' | 'cheque'): string => sql(`begin;
    insert into public.distributor_payouts (distributor_id, idempotency_key, request_hash, paid_on, method, reference, account_snapshot, phone_number_called, phone_confirmed, total_kobo, recorded_by, recorded_at)
      values ('${distributorId}', gen_random_uuid(), 'seed', (now() at time zone 'Africa/Lagos')::date, '${method}', 'SEED-REF', '{"bank_name": "GTBank", "account_name": "Ada Foods", "account_number": "0123456789"}', '08031234567', true, ${String(amount)}, (select user_id from public.admins limit 1), now());
    insert into public.payout_lines (payout_id, order_id, amount_kobo) select id, '${orderId}', ${String(amount)} from public.distributor_payouts where distributor_id = '${distributorId}' and request_hash = 'seed' order by recorded_at desc limit 1;
    commit;
    select id from public.distributor_payouts where distributor_id = '${distributorId}' and request_hash = 'seed' order by recorded_at desc limit 1;`).split('\n').at(-1) ?? '',
  shareStatus: (orderId: string): string => sql(`select private.sm_share_status(o) from public.sm_orders o where o.id = '${orderId}'`),
  syrupDistKobo: (): number => Number(sql(`select price_kobo from public.variant_prices where variant_id = '${variants.syrup}'`)),
}
