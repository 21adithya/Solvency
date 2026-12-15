import { randomBytes, randomUUID } from 'node:crypto'
import { z } from 'zod'
import { Server } from 'socket.io'
import { check, id, text } from './auth.js'
import { duplicate } from './db.js'

async function messageStore(db, mongoUrl) {
  if (!mongoUrl) return {
    history: room => db.all('SELECT * FROM messages WHERE room_id=? ORDER BY created_at,id', [room]),
    find: key => db.one('SELECT * FROM messages WHERE room_id=? AND user_id=? AND client_id=?',
      [key.room_id, key.user_id, key.client_id]),
    insert: m => db.run('INSERT INTO messages (id,room_id,user_id,client_id,author,body,created_at) VALUES (?,?,?,?,?,?,?)',
      [m.id, m.room_id, m.user_id, m.client_id, m.author, m.body, m.created_at]),
    close() {}
  }
  const { default: mongoose } = await import('mongoose')
  const conn = await mongoose.createConnection(mongoUrl).asPromise()
  const schema = new mongoose.Schema({
    id: String, room_id: String, user_id: String, client_id: String, author: String, body: String, created_at: Number
  }, { versionKey: false, id: false })
  schema.index({ room_id: 1, user_id: 1, client_id: 1 }, { unique: true })
  schema.index({ room_id: 1, created_at: 1, id: 1 })
  const Message = conn.model('Message', schema)
  await Message.init()
  return {
    history: room => Message.find({ room_id: room }, '-_id').sort({ created_at: 1, id: 1 }).lean(),
    find: key => Message.findOne(key, '-_id').lean(),
    insert: m => Message.create(m),
    close: () => conn.close()
  }
}

export async function roomRoutes(api, db, server, identify, mongoUrl) {
  const messages = await messageStore(db, mongoUrl)
  const io = new Server(server, { transports: ['websocket'], maxHttpBufferSize: 16384 })
  const authorize = async (room, user) => {
    check(await db.one('SELECT user_id FROM members WHERE room_id=? AND user_id=?', [id.parse(room), user.id]),
      403, 'Join this room with an invitation first.')
  }
  api.get('/rooms', async (req, res) => {
    res.json(await db.all(`SELECT r.id,r.title,CASE WHEN r.owner_id=? THEN r.invite ELSE NULL END AS invite
      FROM rooms r JOIN members m ON r.id=m.room_id WHERE m.user_id=? ORDER BY r.title`, [req.user.id, req.user.id]))
  })
  api.post('/rooms', async (req, res) => {
    const room = { id: randomUUID(), title: text(100).parse(req.body?.title), invite: randomBytes(24).toString('hex') }
    await db.transaction(async tx => {
      await tx.run('INSERT INTO rooms (id,title,invite,owner_id) VALUES (?,?,?,?)', [room.id, room.title, room.invite, req.user.id])
      await tx.run('INSERT INTO members (room_id,user_id) VALUES (?,?)', [room.id, req.user.id])
    })
    res.status(201).json(room)
  })
  api.post('/rooms/join', async (req, res) => {
    const invite = z.string().regex(/^[0-9a-f]{48}$/).parse(req.body?.invite)
    const room = await db.one('SELECT id,title FROM rooms WHERE invite=?', [invite])
    check(room, 404, 'Invitation not found.')
    try { await db.run('INSERT INTO members (room_id,user_id) VALUES (?,?)', [room.id, req.user.id]) }
    catch (e) { if (!duplicate(e)) throw e }
    res.json(room)
  })
  api.get('/rooms/:id/messages', async (req, res) => {
    await authorize(req.params.id, req.user)
    res.json(await messages.history(req.params.id))
  })

  io.use(async (socket, next) => {
    try {
      socket.data = await identify(socket)
      next()
    } catch { next(new Error('Sign in again.')) }
  })
  io.on('connection', socket => {
    const { user, expires } = socket.data
    const timer = setTimeout(() => socket.disconnect(), Math.max(0, expires - Date.now()))
    socket.on('disconnect', () => clearTimeout(timer))
    function handle(event, fn) {
      socket.on(event, async (input, ack) => {
        if (typeof ack !== 'function') return
        try {
          check(expires > Date.now(), 401, 'Sign in again.')
          await authorize(input?.room, user)
          ack({ data: await fn(input) })
        } catch (e) { ack({ error: e.publicMessage ?? 'Message request failed.' }) }
      })
    }
    handle('subscribe', async ({ room }) => {
      // Subscribe first; client merges overlapping replay and live delivery by ID.
      await socket.join(room)
      return messages.history(room)
    })
    handle('send', async ({ room, clientId, body }) => {
      const key = { room_id: room, user_id: user.id, client_id: id.parse(clientId) }
      const msg = { ...key, id: randomUUID(), author: user.name, body: text(2000).parse(body), created_at: Date.now() }
      try { await messages.insert(msg) } catch (e) {
        if (!duplicate(e)) throw e
        return messages.find(key)
      }
      io.to(room).emit('message', msg)
      return msg
    })
  })
  return async () => {
    await io.close()
    await messages.close()
  }
}
