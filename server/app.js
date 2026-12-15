import express from 'express'
import { createServer } from 'node:http'
import { ZodError } from 'zod'
import { openDb, duplicate } from './db.js'
import { authRoutes } from './auth.js'
import { campusRoutes } from './campus.js'
import { shopRoutes, fulfill } from './shop.js'
import { roomRoutes } from './rooms.js'
import { workspaceRoutes } from './workspace.js'

export async function application(config) {
  const db = await openDb(config)
  const app = express()
  const server = createServer(app)
  const api = express.Router()
  app.disable('x-powered-by')
  app.use('/api', api)
  const json = express.json({ limit: '64kb' })
  api.use((req, res, next) => req.path === '/workspace' ? next() : json(req, res, next))
  const cloud = Boolean(config.postgresUrl || config.testWorkspace || config.requireAuth)
  api.get('/workspace-enabled', (req, res) => res.json({ cloud, required: Boolean(config.requireAuth) }))
  api.get('/health', async (req, res) => {
    await db.one('SELECT 1 AS ok')
    res.json({ ok: true })
  })
  const identify = await authRoutes(api, db, config)
  if (cloud) await workspaceRoutes(api, db)
  campusRoutes(api, db)
  const cache = await shopRoutes(api, db, config)
  const closeRooms = await roomRoutes(api, db, server, identify, config.mongoUrl)
  api.use((req, res) => res.status(404).json({ error: 'Route not found.' }))
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api') || /\.[a-z0-9]+$/i.test(req.path)) return next()
    res.sendFile('dist/index.html', { root: process.cwd() })
  })
  api.use((err, req, res, next) => {
    if (err instanceof ZodError) {
      const issue = err.issues[0]
      return res.status(400).json({ error: `${issue.path.join('.') || 'Input'}: ${issue.message}` })
    }
    if (duplicate(err)) return res.status(409).json({ error: 'This entry already exists.' })
    if (err.status && err.status < 500) return res.status(err.status).json({ error: err.publicMessage || 'Invalid request.' })
    console.error(req.method, req.path, err.message)
    res.status(err.status || 500).json({ error: err.publicMessage || 'Service error. Try again.' })
  })
  let running
  const worker = setInterval(() => {
    if (!running) running = fulfill(db).catch(e => console.error('Fulfillment:', e.message)).finally(() => { running = null })
  }, config.jobInterval ?? 3000)
  worker.unref()
  return {
    app, server, db,
    async close() {
      clearInterval(worker)
      await closeRooms()
      await running
      await cache.close()
      await db.close()
    }
  }
}
