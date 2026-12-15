import { randomUUID } from 'node:crypto'
import { io } from 'socket.io-client'
import { application } from '../server/app.js'

function cookieJar(res) {
  return res.headers.getSetCookie().map(c => c.split(';')[0]).join('; ')
}
function csrfOf(jar) {
  return jar?.match(/(?:^|;\s*)pz_csrf=([^;]+)/)?.[1]
}

export async function fixture(options = {}) {
  const password = randomUUID()
  const admin = { email: `admin-${randomUUID()}@example.test`, password }
  const service = await application({
    secret: randomUUID(), adminEmail: admin.email, adminPassword: password,
    ...options
  })
  await new Promise(resolve => service.server.listen(0, '127.0.0.1', resolve))
  const url = `http://127.0.0.1:${service.server.address().port}`
  async function api(path, token, method = 'GET', body) {
    const headers = { 'content-type': 'application/json' }
    const jar = token?.startsWith('pz_') ? token : null
    if (jar) headers.cookie = jar
    else if (token) headers.authorization = `Bearer ${token}`
    if (method !== 'GET' && csrfOf(jar)) headers['x-csrf-token'] = csrfOf(jar)
    const response = await fetch(`${url}/api${path}`, {
      method, headers,
      body: body && JSON.stringify(body)
    })
    const data = response.status === 204 ? null : await response.json()
    const setCookies = response.headers.getSetCookie()
    if (data && setCookies.length) data.token = setCookies.map(c => c.split(';')[0]).join('; ')
    return { status: response.status, data }
  }
  async function register() {
    const identity = { name: 'Student', email: `student-${randomUUID()}@example.test`, password }
    const { data, status } = await api('/register', null, 'POST', identity)
    if (status !== 201) throw new Error(`Registration failed: ${data.error}`)
    return data
  }
  function socket(token) {
    const cookie = token?.startsWith('pz_') ? token : null
    return io(url, {
      transports: ['websocket'], forceNew: true, reconnection: false,
      auth: cookie ? {} : { token },
      extraHeaders: cookie ? { cookie } : undefined
    })
  }
  return { ...service, url, admin, api, register, socket }
}
export const emit = (socket, event, data) => socket.timeout(10000).emitWithAck(event, data)
