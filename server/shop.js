import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { adminOnly, check, id, text } from './auth.js'
import { paged } from './campus.js'
import { duplicate } from './db.js'

const product = z.object({
  title: text(100), price: z.number().int().min(1).max(9999999), stock: z.number().int().min(0).max(100000)
})
const checkout = z.object({
  id, payment: z.enum(['approved', 'declined']),
  items: z.array(z.object({ id, quantity: z.number().int().min(1).max(99) }).strict()).min(1).max(50)
}).strict()

async function catalogCache(url) {
  if (!url) return { read: load => load(), invalidate() {}, close() {} }
  const { createClient } = await import('redis')
  const redis = createClient({ url, disableOfflineQueue: true })
  redis.on('error', error => console.error('Catalog cache:', error.message))
  await redis.connect()
  const version = 'project-z:catalog:version'
  return {
    async read(load) {
      if (!redis.isReady) return load()
      const generation = await redis.get(version).catch(() => null)
      const key = `project-z:catalog:${generation ?? 'initial'}`
      const hit = await redis.get(key).catch(() => null)
      if (hit) return JSON.parse(hit)
      const result = await load()
      await redis.set(key, JSON.stringify(result), { EX: 30 }).catch(() => {})
      return result
    },
    async invalidate() {
      // An in-flight cache miss can only write to the old generation.
      await redis.set(version, randomUUID()).catch(() => {})
    },
    close() { redis.destroy() }
  }
}

async function charge(order, key) {
  if (!key) return order.payment === 'approved'
  const params = new URLSearchParams({
    amount: String(order.total), currency: 'usd', confirm: 'true',
    'payment_method_types[]': 'card',
    payment_method: order.payment === 'approved' ? 'pm_card_visa' : 'pm_card_chargeDeclined',
    'metadata[order]': order.id
  })
  const response = await fetch('https://api.stripe.com/v1/payment_intents', {
    method: 'POST', body: params, signal: AbortSignal.timeout(10000),
    headers: { Authorization: `Bearer ${key}`, 'Idempotency-Key': order.id }
  })
  const data = await response.json()
  if (response.status === 402 && data.error?.type === 'card_error') return false
  check(response.ok && data.livemode === false && data.status === 'succeeded', 503,
    'Payment not confirmed. Retry this order with the same ID.')
  return true
}

const expand = order => ({ ...order, items: JSON.parse(order.items) })

async function reserve(db, input, userId) {
  const sorted = [...input.items].sort((a, b) => a.id.localeCompare(b.id))
  check(new Set(sorted.map(i => i.id)).size === sorted.length, 400, 'Merge duplicate cart items.')
  try {
    return await db.transaction(async tx => {
      const order = { id: input.id, user_id: userId, total: 0, items: [], status: 'pending', payment: input.payment, created_at: Date.now() }
      // Claim the idempotency key before touching inventory.
      await tx.run('INSERT INTO orders (id,user_id,total,items,status,payment,created_at) VALUES (?,?,?,?,?,?,?)',
        [order.id, userId, 0, '[]', order.status, order.payment, order.created_at])
      for (const { id, quantity } of sorted) {
        const item = await tx.one('SELECT id,title,price,stock FROM products WHERE id=?' + tx.lock, [id])
        check(item && item.stock >= quantity, 409, 'Item unavailable or insufficient stock.')
        await tx.run('UPDATE products SET stock=stock-? WHERE id=?', [quantity, id])
        order.items.push({ id, title: item.title, price: item.price, quantity })
        order.total += item.price * quantity
      }
      check(order.total <= 99999999, 400, 'Cart total exceeds the sandbox limit.')
      await tx.run('UPDATE orders SET items=?,total=? WHERE id=?', [JSON.stringify(order.items), order.total, order.id])
      return order
    })
  } catch (error) {
    if (!duplicate(error)) throw error
    const stored = await db.one('SELECT * FROM orders WHERE id=? AND user_id=?', [input.id, userId])
    check(stored, 409, 'Order ID already taken.')
    const order = expand(stored)
    check(order.payment === input.payment && sorted.length === order.items.length &&
      sorted.every((item, i) => item.id === order.items[i].id && item.quantity === order.items[i].quantity),
    409, 'Order ID already used for a different checkout.')
    return order
  }
}

async function complete(db, order, paid) {
  return db.transaction(async tx => {
    const row = await tx.one('SELECT status FROM orders WHERE id=?' + tx.lock, [order.id])
    if (row.status !== 'pending') return row.status
    const status = paid ? 'paid' : 'declined'
    await tx.run('UPDATE orders SET status=? WHERE id=?', [status, order.id])
    if (paid) await tx.run('INSERT INTO jobs (order_id) VALUES (?)', [order.id])
    else for (const item of order.items) {
      await tx.run('UPDATE products SET stock=stock+? WHERE id=?', [item.quantity, item.id])
    }
    return status
  })
}

export async function fulfill(db) {
  const jobs = await db.all('SELECT order_id FROM jobs LIMIT 25')
  for (const job of jobs) await db.transaction(async tx => {
    await tx.run("UPDATE orders SET status='fulfilled' WHERE id=? AND status='paid'", [job.order_id])
    await tx.run('DELETE FROM jobs WHERE order_id=?', [job.order_id])
  })
}

export async function shopRoutes(api, db, { redisUrl, stripeKey }) {
  check(!stripeKey || stripeKey.startsWith('sk_test_'), 500, 'Only Stripe test keys are accepted.')
  const cache = await catalogCache(redisUrl)
  api.get('/products', async (req, res) => {
    const items = await cache.read(() => db.all('SELECT * FROM products ORDER BY title'))
    res.json({ items, sandbox: stripeKey ? 'Stripe test mode' : 'Local simulator' })
  })
  api.post('/products', adminOnly, async (req, res) => {
    const item = { ...product.parse(req.body), id: randomUUID() }
    await db.run('INSERT INTO products (id,title,price,stock) VALUES (?,?,?,?)', [item.id, item.title, item.price, item.stock])
    await cache.invalidate()
    res.status(201).json(item)
  })
  api.patch('/products/:id', adminOnly, async (req, res) => {
    const item = product.parse(req.body)
    const expected = z.number().int().nonnegative().parse(req.body.previousStock)
    check(await db.run('UPDATE products SET title=?,price=?,stock=? WHERE id=? AND stock=?',
      [item.title, item.price, item.stock, id.parse(req.params.id), expected]), 409, 'Stock changed. Refresh the catalog.')
    await cache.invalidate()
    res.json(item)
  })
  api.get('/orders', async (req, res) => {
    const own = req.user.role !== 'admin'
    const page = await paged(db, req, '*', `FROM orders${own ? ' WHERE user_id=?' : ''}`, 'created_at DESC,id',
      own ? [req.user.id] : [])
    res.json({ ...page, items: page.items.map(expand) })
  })
  api.get('/shop/summary', adminOnly, async (req, res) => {
    const sales = await db.one(`SELECT COUNT(*) AS "ordersPaid", COALESCE(SUM(total),0) AS revenue
      FROM orders WHERE status IN ('paid','fulfilled')`)
    const inventory = await db.one(`SELECT COALESCE(SUM(stock),0) AS available,
      COUNT(CASE WHEN stock < 5 THEN 1 END) AS "lowStock" FROM products`)
    res.json({ ...sales, ...inventory })
  })
  api.post('/orders', async (req, res) => {
    const order = await reserve(db, checkout.parse(req.body), req.user.id)
    if (order.status === 'pending') {
      await cache.invalidate()
      const approved = await charge(order, stripeKey)
      order.status = await complete(db, order, approved)
      if (!approved) await cache.invalidate()
    }
    res.json(order)
  })
  return cache
}
