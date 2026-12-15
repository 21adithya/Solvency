import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { fixture, emit } from '../tests/fixture.js'

const count = Number(process.argv[2] ?? 20)
assert.ok(Number.isInteger(count) && count > 0 && count <= 100, 'Choose 1–100 clients.')
const service = await fixture()
const clients = []
try {
  const { token } = await service.register()
  const room = (await service.api('/rooms', token, 'POST', { title: 'Local load check' })).data.id
  const seen = []
  for (let i = 0; i < count; i++) {
    const client = service.socket(token)
    const ids = []
    seen.push(ids)
    client.on('message', message => ids.push(message.id))
    clients.push(client)
  }
  await Promise.all(clients.map(async client => assert.deepEqual((await emit(client, 'subscribe', { room })).data, [])))
  const start = performance.now()
  const sends = clients.flatMap((client, index) => Array.from({ length: 5 }, async (_, n) => {
    const input = { room, clientId: randomUUID(), body: `${index}:${n}` }
    const { data } = await emit(client, 'send', input)
    assert.ok(data.id)
    if (n === 0) assert.equal((await emit(client, 'send', input)).data.id, data.id)
  }))
  await Promise.all(sends)
  // Each subscribe acknowledgement follows all prior broadcasts on that socket.
  await Promise.all(clients.map(async (client, i) => {
    const { data } = await emit(client, 'subscribe', { room })
    assert.equal(data.length, sends.length)
    assert.deepEqual(seen[i].sort(), data.map(m => m.id).sort())
  }))
  console.log(`${count} clients, ${sends.length} messages, ${count * sends.length} unique deliveries, ${Math.round(performance.now() - start)} ms`)
} finally {
  clients.forEach(client => client.disconnect())
  await service.close()
}
