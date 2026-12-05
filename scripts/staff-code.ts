import { execFileSync } from 'node:child_process'
import { createHmac } from 'node:crypto'
import { z } from 'zod'

const email = z.email().parse(process.argv[2] ?? 'staff@example.test')
const container = z.string().regex(/^supabase_db_[a-z0-9]+$/).default('supabase_db_charis').parse(process.env['CHARIS_DB_CONTAINER'])

const secret = z.string().regex(/^[A-Z2-7]{16,}$/, `No second code is set up for ${email}`).parse(execFileSync('docker', ['exec', container, 'psql', '-U', 'postgres', '-tAc',
  `select f.secret from auth.mfa_factors f join auth.users u on u.id = f.user_id where u.email = '${email}' and f.status = 'verified' order by f.created_at desc limit 1`], { encoding: 'utf8' }).trim())

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
let bits = ''
for (const char of secret) bits += alphabet.indexOf(char).toString(2).padStart(5, '0')
const key = Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => parseInt(byte, 2)))

const counter = Buffer.alloc(8)
counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)))
const hash = createHmac('sha1', key).update(counter).digest()
const offset = (hash[hash.length - 1] ?? 0) & 15
const code = String((hash.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0')
const left = 30 - Math.floor(Date.now() / 1000) % 30
process.stdout.write(`${email}: ${code} (good for ${String(left)} more seconds)\n`)
