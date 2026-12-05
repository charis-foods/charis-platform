import { execFileSync } from 'node:child_process'
import { z } from 'zod'
import { totp } from './totp.ts'

const email = z.email().regex(/^[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+$/).safeParse(process.argv[2] ?? 'staff@example.test')
const container = z.string().regex(/^supabase_db_[a-z0-9]+$/).default('supabase_db_charis').parse(process.env['CHARIS_DB_CONTAINER'])

if (!email.success) {
  process.stderr.write('Give a staff email, for example: npm run staff:code -- staff-two@example.test\n')
  process.exit(1)
}

const secret = execFileSync('docker', ['exec', container, 'psql', '-U', 'postgres', '-tAc',
  `select f.secret from auth.mfa_factors f join auth.users u on u.id = f.user_id where u.email = '${email.data}' and f.status = 'verified' order by f.created_at desc limit 1`], { encoding: 'utf8' }).trim()

if (!/^[A-Z2-7]{16,}$/.test(secret)) {
  process.stderr.write(`No second code is set up for ${email.data}. Run npm run db:secrets, or check the email.\n`)
  process.exit(1)
}

const now = Date.now()
process.stdout.write(`${email.data}: ${totp(secret, now)} (good for ${String(30 - Math.floor(now / 1000) % 30)} more seconds)\n`)
