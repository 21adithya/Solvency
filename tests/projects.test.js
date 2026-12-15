import { randomUUID } from 'node:crypto'
import { before, after, test } from 'node:test'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { fixture, emit } from './fixture.js'
import { fulfill } from '../server/shop.js'

let service, api, alice, bob, admin
before(async () => {
  service = await fixture({
    postgresUrl: process.env.TEST_POSTGRES_URL,
    mysqlUrl: process.env.TEST_MYSQL_URL,
    mongoUrl: process.env.TEST_MONGO_URL,
    redisUrl: process.env.TEST_REDIS_URL,
    jobInterval: 60000
  })
  api = service.api
  ;[alice, bob] = await Promise.all([service.register(), service.register()])
  admin = (await api('/login', null, 'POST', service.admin)).data.token
  assert.ok(admin)
})
after(async () => service?.close())

test('student registration cannot set roles; only admin can see the paginated roster', async () => {
  assert.equal((await api('/register', null, 'POST', { ...service.admin, name: 'Admin', role: 'admin' })).status, 400)
  assert.equal((await api('/students')).status, 401)
  assert.equal((await api('/students', alice.token)).status, 403)
  assert.equal((await api('/students?size=-1', admin)).status, 400)
  const first = await api('/students?size=1', admin)
  const second = await api('/students?size=1&page=2', admin)
  assert.equal(first.data.items.length, 1)
  assert.notEqual(first.data.items[0].id, second.data.items[0].id)
  assert.ok(!('password_hash' in first.data.items[0]))
})

test('course enrollment respects ownership, uniqueness and cascading deletion', async () => {
  const body = { title: `Data structures ${randomUUID()}` }
  assert.equal((await api('/courses', alice.token, 'POST', body)).status, 403)
  const course = (await api('/courses', admin, 'POST', body)).data
  const path = `/enrollments/${course.id}/${alice.user.id}`
  assert.equal((await api(path, bob.token, 'PUT')).status, 403)
  assert.equal((await api(path, alice.token, 'PUT')).status, 204)
  assert.equal((await api(path, alice.token, 'PUT')).status, 409)
  const enrollment = (await api('/enrollments', alice.token)).data.items[0]
  assert.equal(enrollment.title, body.title)
  assert.equal(enrollment.studentId, alice.user.id)
  assert.equal(enrollment.courseId, course.id)
  assert.equal((await api('/enrollments', bob.token)).data.total, 0)
  assert.equal((await api(path, bob.token, 'DELETE')).status, 403)
  assert.equal((await api(`/courses/${course.id}`, admin, 'DELETE')).status, 204)
  assert.equal((await api('/enrollments', alice.token)).data.total, 0)
})

async function product(stock) {
  const item = { title: `Notebook ${randomUUID()}`, price: 425, stock }
  assert.equal((await api('/products', alice.token, 'POST', item)).status, 403)
  return (await api('/products', admin, 'POST', item)).data
}
const stockOf = async id => (await api('/products', alice.token)).data.items.find(p => p.id === id).stock
const checkout = (item, payment = 'approved') => ({ id: randomUUID(), payment, items: [{ id: item.id, quantity: 1 }] })

test('a cached price changes on the very next catalogue read', async () => {
  const item = await product(7)
  const price = async () => (await api('/products', alice.token)).data.items.find(p => p.id === item.id).price
  assert.equal(await price(), 425)
  const changed = await api(`/products/${item.id}`, admin, 'PATCH', {
    title: item.title, stock: 7, previousStock: 7, price: 620
  })
  assert.equal(changed.status, 200)
  assert.equal(await price(), 620)
})

test('competing checkouts cannot oversell; retries charge once, jobs fulfill once and orders stay private', async () => {
  const item = await product(1)
  assert.equal((await api('/shop/summary', bob.token)).status, 403)
  const baseline = (await api('/shop/summary', admin)).data
  assert.equal(await stockOf(item.id), 1)
  const orders = [checkout(item), checkout(item)]
  const responses = await Promise.all(orders.map(order => api('/orders', alice.token, 'POST', order)))
  assert.deepEqual(responses.map(r => r.status).sort(), [200, 409])
  const order = orders[responses.findIndex(r => r.status === 200)]
  assert.equal((await api('/orders', alice.token, 'POST', order)).data.total, 425)
  assert.equal((await api('/orders', bob.token, 'POST', order)).status, 409)
  assert.equal(await stockOf(item.id), 0)
  await fulfill(service.db)
  await fulfill(service.db)
  const results = await api('/orders', alice.token)
  assert.equal(results.data.total, 1)
  assert.equal(results.data.items[0].status, 'fulfilled')
  assert.equal((await api('/orders', bob.token)).data.total, 0)
  const summary = (await api('/shop/summary', admin)).data
  assert.equal(Number(summary.revenue) - Number(baseline.revenue), 425)
  assert.equal(Number(summary.available) - Number(baseline.available), -1)
})

test('Stripe test adapter keeps a pending reservation on uncertain response and retries with the same key', async t => {
  const isolated = await fixture({ stripeKey: 'sk_test_fixture_only' })
  t.after(() => isolated.close())
  const { token } = await isolated.register()
  const item = (await isolated.api('/products', token)).data.items[0]
  const order = checkout(item)
  const original = globalThis.fetch
  const calls = []
  t.mock.method(globalThis, 'fetch', (url, options) => {
    if (url !== 'https://api.stripe.com/v1/payment_intents') return original(url, options)
    calls.push(options)
    if (calls.length === 1) return Response.json({ error: {} }, { status: 503 })
    return Response.json({ status: 'succeeded', livemode: false })
  })
  assert.equal((await isolated.api('/orders', token, 'POST', order)).status, 503)
  assert.equal((await isolated.api('/orders', token)).data.items[0].status, 'pending')
  assert.equal((await isolated.api('/orders', token, 'POST', order)).data.status, 'paid')
  assert.deepEqual(calls.map(c => c.headers['Idempotency-Key']), [order.id, order.id])
  assert.equal(calls[1].body.get('amount'), String(item.price))
  assert.equal((await isolated.api('/products', token)).data.items[0].stock, item.stock - 1)
})

test('declines, bad input and partial carts never consume stock', async () => {
  const item = await product(2)
  const declined = checkout(item, 'declined')
  const both = await Promise.all([1, 2].map(() => api('/orders', alice.token, 'POST', declined)))
  assert.ok(both.every(r => r.data.status === 'declined'))
  assert.equal((await api('/orders', alice.token, 'POST', { ...checkout(item), total: 1 })).status, 400)
  const order = checkout(item)
  order.items.push({ id: 'ffffffff-ffff-4fff-8fff-ffffffffffff', quantity: 1 })
  assert.equal((await api('/orders', alice.token, 'POST', order)).status, 409)
  assert.equal(await stockOf(item.id), 2)
})

test('private room membership, live fan-out, replay after reconnect and duplicate suppression', { timeout: 15000 }, async t => {
  const { id: room, invite } = (await api('/rooms', alice.token, 'POST', { title: 'Test room' })).data
  const sender = service.socket(alice.token)
  const listener = service.socket(bob.token)
  t.after(() => { sender.disconnect(); listener.disconnect() })
  assert.equal((await api(`/rooms/${room}/messages`, bob.token)).status, 403)
  assert.ok((await emit(listener, 'subscribe', { room })).error)
  const input = { room, clientId: randomUUID(), body: 'Hello' }
  assert.ok((await emit(listener, 'send', input)).error)
  await api('/rooms/join', bob.token, 'POST', { invite })
  assert.equal((await api('/rooms', bob.token)).data[0].invite, null)
  assert.deepEqual((await emit(listener, 'subscribe', { room })).data, [])
  const live = once(listener, 'message')
  const sent = (await emit(sender, 'send', input)).data
  assert.deepEqual((await live)[0], sent)
  listener.disconnect()
  assert.equal((await emit(sender, 'send', input)).data.id, sent.id)
  await emit(sender, 'send', { ...input, clientId: randomUUID(), body: 'While offline' })
  listener.connect()
  const history = (await emit(listener, 'subscribe', { room })).data
  assert.deepEqual(history.map(m => m.body), ['Hello', 'While offline'])
})
