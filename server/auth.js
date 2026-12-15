import { createHash, createHmac, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import jwt from 'jsonwebtoken'
import { z } from 'zod'

export function check(condition, status, message) {
  if (!condition) throw Object.assign(new Error(message), { status, publicMessage: message })
}

export const text = max => z.string().trim().min(1).max(max)
export const id = z.uuid()
const credentials = z.object({ email: z.email().max(200).toLowerCase(), password: z.string().min(8).max(128),
  remember: z.boolean().optional() })
const registration = credentials.extend({ name: text(80) }).strict()
const derive = promisify(scrypt)
const publicFields = 'id,name,email,role'
const REFRESH_MS = 30 * 24 * 60 * 60 * 1000

async function hash(password) {
  const salt = randomBytes(16).toString('hex')
  return `${salt}:${(await derive(password, salt, 64)).toString('hex')}`
}
const tokenHash = token => createHash('sha256').update(token).digest('hex')

export function parseCookies(req) {
  const out = {}
  for (const part of (req.headers?.cookie || '').split(';')) {
    const i = part.indexOf('=')
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim())
  }
  return out
}

export async function authRoutes(api, db, { secret, adminEmail, adminPassword, secureCookies }) {
  await db.run(`CREATE TABLE IF NOT EXISTS user_sessions (
    id VARCHAR(36) PRIMARY KEY, user_id VARCHAR(36) NOT NULL, refresh_hash VARCHAR(64) NOT NULL,
    expires_at BIGINT NOT NULL, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`)
  async function create(body, role = 'student') {
    const { name, email, password } = registration.parse(body)
    const user = { id: randomUUID(), name, email, role }
    await db.run('INSERT INTO users (id,name,email,role,password_hash) VALUES (?,?,?,?,?)',
      [user.id, name, email, role, await hash(password)])
    return user
  }
  if (adminEmail && adminPassword) {
    const email = adminEmail.toLowerCase()
    const admin = await db.one('SELECT role FROM users WHERE email=?', [email])
    if (!admin) await create({ name: 'Admin', email, password: adminPassword }, 'admin')
    else check(admin.role === 'admin', 409, 'Admin email belongs to an existing student.')
  }
  const csrfFor = token => createHmac('sha256', secret).update(token).digest('base64url')
  const secure = req => secureCookies === true || req.secure ||
    req.headers?.['x-forwarded-proto'] === 'https'
  function setAuthCookies(res, req, userId, sid, refresh, remember = true) {
    const access = jwt.sign({ sub: userId, sid, jti: randomUUID() }, secret, { expiresIn: '15m', audience: 'project-z' })
    const base = { path: '/', sameSite: 'lax', secure: secure(req) }
    res.cookie('pz_access', access, { ...base, httpOnly: true, maxAge: 15 * 60 * 1000 })
    res.cookie('pz_refresh', refresh, { ...base, httpOnly: true, maxAge: remember ? REFRESH_MS : undefined })
    res.cookie('pz_csrf', csrfFor(refresh), { ...base, httpOnly: false, maxAge: remember ? REFRESH_MS : undefined })
  }
  function clearAuthCookies(res, req) {
    const base = { path: '/', sameSite: 'lax', secure: secure(req) }
    for (const name of ['pz_access', 'pz_refresh', 'pz_csrf']) res.clearCookie(name, base)
  }
  const csrfOk = req => {
    const cookies = parseCookies(req), header = req.headers?.['x-csrf-token']
    return !!header && !!cookies.pz_refresh && header === cookies.pz_csrf && header === csrfFor(cookies.pz_refresh)
  }
  async function startSession(res, req, user, status = 200, remember = true) {
    const sid = randomUUID()
    const refresh = jwt.sign({ sid, jti: randomUUID(), remember }, secret, { expiresIn: '30d', audience: 'project-z-refresh' })
    await db.run('INSERT INTO user_sessions (id,user_id,refresh_hash,expires_at) VALUES (?,?,?,?)',
      [sid, user.id, tokenHash(refresh), Date.now() + REFRESH_MS])
    setAuthCookies(res, req, user.id, sid, refresh, remember)
    res.status(status).json({ user })
  }
  async function userFor(token, audience = 'project-z') {
    let claims
    try { claims = jwt.verify(token, secret, { algorithms: ['HS256'], audience, ignoreNotBefore: true }) }
    catch { check(false, 401, 'Sign in again.') }
    const user = await db.one(`SELECT ${publicFields} FROM users WHERE id=?`, [claims.sub || claims.user_id])
    check(user, 401, 'Sign in again.')
    if (claims.sid) check(await db.one('SELECT id FROM user_sessions WHERE id=?', [claims.sid]), 401, 'Sign in again.')
    return { user, sid: claims.sid, expires: claims.exp * 1000 }
  }
  async function identify(token) {
    if (!token) check(false, 401, 'Sign in again.')
    return userFor(token)
  }
  function tokenFromReq(req) {
    return req.headers?.authorization?.match(/^Bearer (.+)$/)?.[1] || parseCookies(req).pz_access
  }
  async function identifySocket(socket) {
    return identify(socket.handshake.auth?.token || parseCookies(socket.handshake).pz_access)
  }
  function verifyRefresh(req) {
    const token = parseCookies(req).pz_refresh
    if (!token) return null
    try {
      return { token, claims: jwt.verify(token, secret, { algorithms: ['HS256'], audience: 'project-z-refresh', ignoreNotBefore: true }) }
    }
    catch { return null }
  }

  api.post('/register', async (req, res) => startSession(res, req, await create(req.body), 201))
  api.post('/login', async (req, res) => {
    const { email, password, remember } = credentials.parse(req.body)
    const user = await db.one(`SELECT ${publicFields}, password_hash FROM users WHERE email=?`, [email])
    const [salt, digest] = (user?.password_hash ?? 'missing:').split(':')
    const expected = digest ? Buffer.from(digest, 'hex') : Buffer.alloc(0)
    const actual = await derive(password, salt || 'missing', 64)
    check(user && expected.length === actual.length && timingSafeEqual(actual, expected),
      401, 'Incorrect email or password.')
    delete user.password_hash
    await startSession(res, req, user, 200, remember !== false)
  })
  api.post('/auth/refresh', async (req, res) => {
    const presented = verifyRefresh(req)
    if (!presented) { clearAuthCookies(res, req); return res.status(401).json({ error: 'Sign in again.' }) }
    const session = await db.one('SELECT user_id,refresh_hash,expires_at FROM user_sessions WHERE id=?',
      [presented.claims.sid])
    if (!session || session.expires_at <= Date.now()) {
      clearAuthCookies(res, req)
      return res.status(401).json({ error: 'Sign in again.' })
    }
    const user = await db.one(`SELECT ${publicFields} FROM users WHERE id=?`, [session.user_id])
    if (!user) { clearAuthCookies(res, req); return res.status(401).json({ error: 'Sign in again.' }) }
    const refresh = jwt.sign({ sid: presented.claims.sid, jti: randomUUID(), remember: presented.claims.remember !== false }, secret,
      { expiresIn: '30d', audience: 'project-z-refresh' })
    const rotated = await db.transaction(async tx => await tx.run(
      'UPDATE user_sessions SET refresh_hash=?,expires_at=? WHERE id=? AND refresh_hash=?',
      [tokenHash(refresh), Date.now() + REFRESH_MS, presented.claims.sid, tokenHash(presented.token)]) === 1)
    if (!rotated) { clearAuthCookies(res, req); return res.status(401).json({ error: 'Sign in again.' }) }
    setAuthCookies(res, req, user.id, presented.claims.sid, refresh, presented.claims.remember !== false)
    res.json({ user })
  })
  api.post('/logout', async (req, res) => {
    if (!req.headers?.authorization && !csrfOk(req) && parseCookies(req).pz_refresh) {
      clearAuthCookies(res, req)
      return res.status(403).json({ error: 'Security check failed. Reload and try again.' })
    }
    const presented = verifyRefresh(req)
    const sid = presented?.claims.sid || jwt.decode(tokenFromReq(req) || '')?.sid
    if (sid) await db.run('DELETE FROM user_sessions WHERE id=?', [sid])
    clearAuthCookies(res, req)
    res.status(204).end()
  })
  api.use(async (req, res, next) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
      !req.headers?.authorization && !csrfOk(req))
      return res.status(403).json({ error: 'Security check failed. Reload and try again.' })
    try {
      req.user = (await identify(tokenFromReq(req))).user
      next()
    } catch { res.status(401).json({ error: 'Sign in again.' }) }
  })
  api.get('/me', (req, res) => res.json(req.user))
  api.post('/students', adminOnly, async (req, res) => res.status(201).json({ user: await create(req.body) }))
  return identifySocket
}

export function adminOnly(req, res, next) {
  check(req.user.role === 'admin', 403, 'Admin access required.')
  next()
}
