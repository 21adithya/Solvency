import { backup, DatabaseSync } from 'node:sqlite'
import { resolve } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { schema } from '../server/db.js'
import { postgresDatabase } from '../server/postgres.js'

const env = process.env
const tables = ['users', 'courses', 'enrollments', 'products', 'orders', 'jobs', 'rooms', 'members', 'messages']

async function snapshot() {
  const dir = resolve(env.DATA_DIR || '.data')
  const source = new DatabaseSync(resolve(dir, 'projects.sqlite'), { readOnly: true })
  const file = resolve(dir, `pre-aiven-${Date.now()}.sqlite`)
  try { await backup(source, file) } finally { source.close() }
  const copy = new DatabaseSync(file, { readOnly: true })
  try {
    if (copy.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok' ||
        copy.prepare('PRAGMA foreign_key_check').get()) throw new Error('SQLite integrity check failed.')
    const names = copy.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%'").all()
    if (names.length !== tables.length || names.some(t => !tables.includes(t.name)))
      throw new Error('Unexpected SQLite tables. Review the schema before migrating.')
    console.log('Verified backup:', file)
    return tables.map(name => {
      const columns = copy.prepare(`PRAGMA table_info(${name})`).all().map(c => c.name)
      if (columns.some(c => !/^[a-z_]+$/.test(c))) throw new Error(`Unexpected column in ${name}`)
      const rows = copy.prepare(`SELECT * FROM ${name}`).all().map(row => ({ ...row }))
      return { name, columns, rows }
    })
  } finally { copy.close() }
}

async function migrate() {
  if (env.MYSQL_URL || env.MONGO_URL || env.USE_AIVEN === 'true')
    throw new Error('Migration requires SQLite as the only source and USE_AIVEN=false.')
  const db = postgresDatabase(env.AIVEN_DATABASE_URL, env.AIVEN_CA_FILE)
  try {
    const source = await snapshot()
    await db.transaction(async tx => {
      await tx.run("SET LOCAL lock_timeout = '10s'")
      await tx.run('CREATE SCHEMA IF NOT EXISTS project_z')
      for (const sql of schema) await tx.run(sql)
      await tx.run(`LOCK TABLE ${tables.join(',')} IN ACCESS EXCLUSIVE MODE`)
      const occupied = await tx.one(`SELECT EXISTS(${tables.map(t => `SELECT 1 FROM ${t}`).join(' UNION ALL ')}) AS occupied`)
      for (const { name, columns, rows } of source) {
        if (!occupied.occupied && rows.length) {
          const marks = columns.map(() => '?').join(',')
          for (let i = 0; i < rows.length; i += 500) {
            const batch = rows.slice(i, i + 500)
            await tx.run(`INSERT INTO ${name} (${columns.join(',')}) VALUES ${batch.map(() => `(${marks})`).join(',')}`,
              batch.flatMap(row => columns.map(c => row[c])))
          }
        }
        const target = await tx.all(`SELECT * FROM ${name}`)
        const key = row => JSON.stringify(columns.map(c => row[c]))
        if (!isDeepStrictEqual(rows.map(key).sort(), target.map(key).sort()))
          throw new Error(`Data mismatch in ${name}. Refusing to merge or replace existing data.`)
        console.log(`Verified ${name}: ${rows.length}`)
      }
    })
    console.log('Migration committed. Set USE_AIVEN=true and restart before allowing writes.')
  } finally { await db.close() }
}

migrate().catch(error => {
  console.error('Migration failed:', error.code || error.message)
  process.exitCode = 1
})
