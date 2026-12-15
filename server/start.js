import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import express from 'express'
import { application } from './app.js'

const env = process.env
if (env.USE_AIVEN === 'true' && !env.AIVEN_DATABASE_URL) throw new Error('Missing AIVEN_DATABASE_URL')
const dir = resolve(env.DATA_DIR || '.data')
mkdirSync(dir, { recursive: true })
function generated(name) {
  const path = resolve(dir, name)
  if (!existsSync(path)) writeFileSync(path, randomBytes(32).toString('base64url'), { mode: 0o600, flag: 'wx' })
  return readFileSync(path, 'utf8').trim()
}
const secret = env.JWT_SECRET || generated('jwt.key')
if (secret.length < 32) throw new Error('JWT_SECRET must contain at least 32 characters.')
const service = await application({
  file: resolve(dir, 'projects.sqlite'), secret,
  requireAuth: env.USE_AIVEN === 'true', secureCookies: env.SECURE_COOKIES === 'true',
  postgresUrl: env.USE_AIVEN === 'true' ? env.AIVEN_DATABASE_URL : undefined, postgresCA: env.AIVEN_CA_FILE,
  adminEmail: env.ADMIN_EMAIL || 'admin@example.test',
  adminPassword: env.ADMIN_PASSWORD || generated('admin.key'),
  mysqlUrl: env.MYSQL_URL, mongoUrl: env.MONGO_URL, redisUrl: env.REDIS_URL, stripeKey: env.STRIPE_TEST_KEY
})
let vite
if (process.argv.includes('--dev')) {
  const { createServer } = await import('vite')
  vite = await createServer({ server: {
    middlewareMode: true,
    hmr: { server: service.server, path: '/vite-hmr' },
    fs: { deny: ['.env', '.env.*', '*.{crt,pem,key,sqlite,sqlite-*}', '**/.git/**', '**/.data/**', '**/server/**'] }
  } })
  service.app.use(vite.middlewares)
} else {
  if (!existsSync('dist/index.html')) throw new Error('Run npm run build before npm start.')
  service.app.use(express.static('dist'))
}
const port = Number(env.PORT || 5173)
service.server.listen(port, env.HOST || '127.0.0.1', () => {
  console.log(`Project Z running at http://localhost:${port}`)
  if (!env.ADMIN_PASSWORD) console.log(`Local admin: ${env.ADMIN_EMAIL || 'admin@example.test'} · password file: ${resolve(dir, 'admin.key')}`)
})
async function shutdown() {
  await vite?.close()
  await service.close()
}
process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
