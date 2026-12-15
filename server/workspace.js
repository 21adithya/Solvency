import express from 'express'
import { z } from 'zod'
import { check } from './auth.js'
import { duplicate } from './db.js'

const snapshot = z.object({
  revision: z.number().int().nonnegative(),
  study: z.string().min(1),
  tasks: z.string().min(2),
  previous: z.string().nullable(),
  placement: z.string().nullable()
}).strict()

export async function workspaceRoutes(api, db) {
  await db.run(`CREATE TABLE IF NOT EXISTS workspaces (
    user_id VARCHAR(36) PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    revision INTEGER NOT NULL, payload TEXT NOT NULL
  )`)
  api.get('/workspace', async (req, res) => {
    const row = await db.one('SELECT revision,payload FROM workspaces WHERE user_id=?', [req.user.id])
    res.set('Cache-Control', 'no-store').json(row ? { revision: row.revision, ...JSON.parse(row.payload) } : null)
  })
  api.put('/workspace', express.json({ limit: '16mb' }), async (req, res) => {
    const { revision, ...data } = snapshot.parse(req.body)
    const payload = JSON.stringify(data)
    const id = req.user.id
    let saved
    try {
      saved = revision === 0
        ? await db.run('INSERT INTO workspaces (user_id,revision,payload) VALUES (?,1,?)', [id, payload])
        : await db.run('UPDATE workspaces SET payload=?,revision=revision+1 WHERE user_id=? AND revision=?', [payload, id, revision])
    } catch (error) {
      if (!duplicate(error)) throw error
    }
    if (!saved) {
      // A response can be lost after commit. Identical retries are safe.
      const current = await db.one('SELECT revision,payload FROM workspaces WHERE user_id=?', [id])
      check(current?.revision === revision + 1 && current.payload === payload, 409,
        'Another session saved changes. Export your edits before reloading.')
    }
    res.json({ revision: revision + 1 })
  })
}
