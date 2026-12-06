import { execFileSync } from 'node:child_process'
import { z } from 'zod'
import { ownGateway, stackProject } from './gateway.ts'

const password = z.string().regex(/^[A-Za-z0-9_-]{12,72}$/)
const env = z.object({
  VITE_SUPABASE_URL: z.url({ protocol: /^http$/, hostname: /^(127\.0\.0\.1|localhost)$/, error: 'local Supabase only' }),
  APP_ENV: z.literal('local'),
  WEBHOOK_SECRET: z.string().regex(/^[A-Za-z0-9_-]{24,200}$/),
  TEST_STAFF_PASSWORD: password,
  TEST_DISTRIBUTOR_PASSWORD: password,
}).parse(process.env)
const project = stackProject(process.env)

const set = (emails: string, value: string): string => `update auth.users set encrypted_password = extensions.crypt('${value}', extensions.gen_salt('bf'))
  where email in (${emails}) and (coalesce(encrypted_password, '') = '' or encrypted_password <> extensions.crypt('${value}', encrypted_password));`

const statement = `begin;
do $$ begin
  if not exists (select 1 from auth.users where id = '00000000-0000-4000-8000-0000000000ad' and email = 'staff@example.test') then
    raise exception 'The seeded local database was not found';
  end if;
end $$;
do $$ begin
  if exists (select 1 from vault.secrets where name = 'webhook_secret') then
    perform vault.update_secret((select id from vault.secrets where name = 'webhook_secret'), '${env.WEBHOOK_SECRET}');
  else
    perform vault.create_secret('${env.WEBHOOK_SECRET}', 'webhook_secret');
  end if;
end $$;
${set(`'staff@example.test', 'staff-two@example.test'`, env.TEST_STAFF_PASSWORD)}
${set(`'approved@example.test', 'pending@example.test', 'declined@example.test', 'closed@example.test'`, env.TEST_DISTRIBUTOR_PASSWORD)}
insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, secret, created_at, updated_at)
select gen_random_uuid(), u.id, 'Charis', 'totp', 'verified',
  (select string_agg(substr('ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', (floor(random() * 32) + 1)::int, 1), '') from generate_series(1, 32) where u.id is not null), now(), now()
from auth.users u where u.email in ('staff@example.test', 'staff-two@example.test')
  and not exists (select 1 from auth.mfa_factors f where f.user_id = u.id and f.status = 'verified');
update public.admins a set factor_id = f.id from auth.mfa_factors f
where f.user_id = a.user_id and f.status = 'verified' and a.status = 'active' and a.factor_id is distinct from f.id
  and a.email in ('staff@example.test', 'staff-two@example.test');
${ownGateway(project)}
commit;`

execFileSync('docker', ['exec', '-i', `supabase_db_${project}`, 'psql', '-U', 'postgres', '-d', 'postgres', '-Atq', '-v', 'ON_ERROR_STOP=1'], { input: statement, stdio: ['pipe', 'ignore', 'inherit'] })
console.log(`Local passwords and the webhook secret are set from .env.local, the seeded staff have a second code, and functions are called through supabase_kong_${project}`)
