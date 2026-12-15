import { randomUUID } from 'node:crypto'

export const schema = [
  `CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY, email VARCHAR(200) NOT NULL UNIQUE, name VARCHAR(80) NOT NULL,
    password_hash VARCHAR(200) NOT NULL, role VARCHAR(12) NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS courses (
    id VARCHAR(36) PRIMARY KEY, title VARCHAR(100) NOT NULL UNIQUE
  )`,
  `CREATE TABLE IF NOT EXISTS enrollments (
    course_id VARCHAR(36) NOT NULL, student_id VARCHAR(36) NOT NULL,
    PRIMARY KEY (course_id, student_id),
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id VARCHAR(36) PRIMARY KEY, title VARCHAR(100) NOT NULL UNIQUE,
    price INTEGER NOT NULL, stock INTEGER NOT NULL, CHECK (stock >= 0)
  )`,
  `CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(36) PRIMARY KEY, user_id VARCHAR(36) NOT NULL, total INTEGER NOT NULL,
    items TEXT NOT NULL, status VARCHAR(20) NOT NULL, payment VARCHAR(20) NOT NULL,
    created_at BIGINT NOT NULL, FOREIGN KEY (user_id) REFERENCES users(id)
  )`,
  `CREATE TABLE IF NOT EXISTS jobs (
    order_id VARCHAR(36) PRIMARY KEY, FOREIGN KEY (order_id) REFERENCES orders(id)
  )`,
  `CREATE TABLE IF NOT EXISTS rooms (
    id VARCHAR(36) PRIMARY KEY, title VARCHAR(100) NOT NULL, invite VARCHAR(64) NOT NULL UNIQUE,
    owner_id VARCHAR(36) NOT NULL, FOREIGN KEY (owner_id) REFERENCES users(id)
  )`,
  `CREATE TABLE IF NOT EXISTS members (
    room_id VARCHAR(36) NOT NULL, user_id VARCHAR(36) NOT NULL, PRIMARY KEY (room_id, user_id),
    FOREIGN KEY (room_id) REFERENCES rooms(id), FOREIGN KEY (user_id) REFERENCES users(id)
  )`,
  `CREATE TABLE IF NOT EXISTS messages (
    id VARCHAR(36) PRIMARY KEY, room_id VARCHAR(36) NOT NULL, user_id VARCHAR(36) NOT NULL,
    client_id VARCHAR(36) NOT NULL, author VARCHAR(80) NOT NULL, body TEXT NOT NULL, created_at BIGINT NOT NULL,
    UNIQUE(room_id, user_id, client_id), FOREIGN KEY (room_id) REFERENCES rooms(id)
  )`,
  `CREATE TABLE IF NOT EXISTS user_sessions (
    id VARCHAR(36) PRIMARY KEY, user_id VARCHAR(36) NOT NULL, refresh_hash VARCHAR(64) NOT NULL,
    expires_at BIGINT NOT NULL, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`
]

function mysqlClient(conn) {
  return {
    lock: ' FOR UPDATE',
    async all(sql, params = []) { return (await conn.execute(sql, params))[0] },
    async one(sql, params) { return (await this.all(sql, params))[0] },
    async run(sql, params) { return (await this.all(sql, params)).affectedRows }
  }
}

async function mysqlDatabase(url) {
  const { createPool } = await import('mysql2/promise')
  const pool = createPool(url)
  return {
    ...mysqlClient(pool),
    async transaction(fn) {
      const conn = await pool.getConnection()
      try {
        await conn.beginTransaction()
        const result = await fn(mysqlClient(conn))
        await conn.commit()
        return result
      } catch (e) {
        await conn.rollback()
        throw e
      } finally { conn.release() }
    },
    close: () => pool.end()
  }
}

async function sqliteDatabase(file) {
  const { DatabaseSync } = await import('node:sqlite')
  const db = new DatabaseSync(file)
  db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL')
  const client = {
    lock: '',
    all: (sql, params = []) => db.prepare(sql).all(...params),
    one: (sql, params = []) => db.prepare(sql).get(...params),
    run: (sql, params = []) => db.prepare(sql).run(...params).changes
  }
  // Keep requests off this connection while an async transaction owns it.
  let tail = Promise.resolve()
  function queue(fn) {
    const result = tail.then(fn)
    tail = result.catch(() => {})
    return result
  }
  return {
    lock: '',
    all: (...args) => queue(() => client.all(...args)),
    one: (...args) => queue(() => client.one(...args)),
    run: (...args) => queue(() => client.run(...args)),
    transaction: fn => queue(async () => {
      db.exec('BEGIN IMMEDIATE')
      try {
        const result = await fn(client)
        db.exec('COMMIT')
        return result
      } catch (e) {
        db.exec('ROLLBACK')
        throw e
      }
    }),
    close: () => queue(() => db.close())
  }
}

export function duplicate(error) {
  return error.code === '23505' || error.code === 'ER_DUP_ENTRY' || [1555, 2067].includes(error.errcode) || error.code === 11000
}

export async function openDb({ postgresUrl, postgresCA, mysqlUrl, file = ':memory:' }) {
  if (postgresUrl) {
    if (mysqlUrl) throw new Error('Choose one SQL database.')
    const { postgresDatabase } = await import('./postgres.js')
    const db = postgresDatabase(postgresUrl, postgresCA)
    try {
      await db.one('SELECT id FROM users LIMIT 1')
      return db
    } catch (error) {
      await db.close()
      throw error
    }
  }
  const db = await (mysqlUrl ? mysqlDatabase(mysqlUrl) : sqliteDatabase(file))
  for (const sql of schema) await db.run(sql)
  if (!await db.one('SELECT id FROM products LIMIT 1')) {
    await db.transaction(async tx => {
      for (const item of [
        ['Dot grid journal', 1200, 20], ['Mechanical keyboard', 7900, 8],
        ['Laptop stand', 3400, 12], ['Focus timer', 1900, 15]
      ]) await tx.run('INSERT INTO products (id,title,price,stock) VALUES (?,?,?,?)', [randomUUID(), ...item])
    })
  }
  return db
}
