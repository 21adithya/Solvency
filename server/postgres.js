import { readFileSync } from 'node:fs'
import { Pool, types } from 'pg'

function client(connection) {
  function query(sql, params = []) {
    let position = 0
    return connection.query(sql.replace(/\?/g, () => `$${++position}`), params)
  }
  return {
    lock: ' FOR UPDATE',
    async all(sql, params) { return (await query(sql, params)).rows },
    async one(sql, params) { return (await query(sql, params)).rows[0] },
    async run(sql, params) { return (await query(sql, params)).rowCount }
  }
}

export function postgresDatabase(uri, caFile) {
  if (!URL.canParse(uri)) throw new Error('Set AIVEN_DATABASE_URL to a valid PostgreSQL URI.')
  const url = new URL(uri)
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || url.pathname.length < 2)
    throw new Error('PostgreSQL host and database required.')
  const local = ['localhost', '127.0.0.1'].includes(url.hostname)
  const ssl = local && url.searchParams.get('sslmode') === 'disable' ? false : {
    rejectUnauthorized: true, ca: caFile ? readFileSync(caFile, 'utf8') : undefined
  }
  // Pass TLS settings separately: pg URI options can override the trusted CA.
  const pool = new Pool({
    host: url.hostname, port: Number(url.port || 5432), database: decodeURIComponent(url.pathname.slice(1)),
    user: decodeURIComponent(url.username), password: decodeURIComponent(url.password), ssl,
    options: '-c search_path=project_z', max: 5, connectionTimeoutMillis: 12000,
    types: {
      getTypeParser(oid, format) {
        // SQLite exposes millisecond timestamps and aggregate counts as numbers.
        if (oid === types.builtins.INT8 && format !== 'binary') return value => {
          const n = Number(value)
          if (!Number.isSafeInteger(n)) throw new RangeError('Unsafe database integer')
          return n
        }
        return types.getTypeParser(oid, format)
      }
    }
  })
  pool.on('error', error => console.error('PostgreSQL connection lost:', error.code))
  return {
    ...client(pool),
    async transaction(fn) {
      const conn = await pool.connect()
      try {
        await conn.query('BEGIN')
        const result = await fn(client(conn))
        await conn.query('COMMIT')
        return result
      } catch (error) {
        await conn.query('ROLLBACK')
        throw error
      } finally { conn.release() }
    },
    close: () => pool.end()
  }
}
