import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from './fixture.js'

let service, student
before(async () => {
  service = await fixture({ jobInterval: 60000, testWorkspace: true })
  student = await service.register()
})
after(async () => service?.close())

const jar = res => res.headers.getSetCookie().map(c => c.split(';')[0]).join('; ')
const csrfOf = value => value.match(/(?:^|;\s*)pz_csrf=([^;]+)/)?.[1]
const raw = (path, { method = 'GET', cookie, csrf, body } = {}) => fetch(`${service.url}/api${path}`, {
  method,
  headers: {
    ...(cookie && { cookie }),
    ...(csrf && { 'x-csrf-token': csrf }),
    ...(body !== undefined && { 'content-type': 'application/json' })
  },
  body: body === undefined ? undefined : JSON.stringify(body)
})

test('JWT cookies authenticate /me and reject anonymous or CSRF-less writes', async () => {
  assert.match(student.token, /pz_access=/)
  assert.match(student.token, /pz_refresh=/)
  assert.equal((await raw('/me', { cookie: student.token })).status, 200)
  assert.equal((await raw('/me')).status, 401)
  assert.equal((await raw('/rooms', { method: 'POST', cookie: student.token, body: { title: 'No CSRF' } })).status, 403)
  const created = await raw('/rooms', {
    method: 'POST', cookie: student.token, csrf: csrfOf(student.token), body: { title: 'Guarded' }
  })
  assert.equal(created.status, 201)
})

test('workspace saves are revision-checked; stale writes are rejected', async () => {
  const jars = student.token
  const put = (cookie, revision, study) => fetch(`${service.url}/api/workspace`, {
    method: 'PUT',
    headers: { cookie, 'content-type': 'application/json', 'x-csrf-token': csrfOf(cookie) },
    body: JSON.stringify({ revision, study, tasks: '[]', previous: null, placement: null })
  })
  const study = { version: 2, marker: 'x' }
  const first = await put(jars, 0, JSON.stringify(study))
  assert.equal(first.status, 200)
  assert.deepEqual(await first.json(), { revision: 1 })
  const stale = await put(jars, 0, JSON.stringify({ ...study, marker: 'y' }))
  assert.equal(stale.status, 409)
  const current = await put(jars, 1, JSON.stringify({ ...study, marker: 'y' }))
  assert.equal(current.status, 200)
  const retry = await put(jars, 1, JSON.stringify({ ...study, marker: 'y' }))
  assert.equal(retry.status, 200)
})

test('refresh rotates the session; replayed refresh tokens and logout are rejected', async () => {
  const refreshed = await raw('/auth/refresh', { method: 'POST', cookie: student.token })
  assert.equal(refreshed.status, 200)
  const rotated = jar(refreshed)
  assert.notEqual(csrfOf(rotated), csrfOf(student.token))
  assert.equal((await raw('/me', { cookie: rotated })).status, 200)
  assert.equal((await raw('/auth/refresh', { method: 'POST', cookie: student.token })).status, 401)
  assert.equal((await raw('/logout', {
    method: 'POST', cookie: rotated, csrf: csrfOf(rotated)
  })).status, 204)
  assert.equal((await raw('/me', { cookie: rotated })).status, 401)
  assert.equal((await raw('/auth/refresh', { method: 'POST', cookie: rotated })).status, 401)
})
