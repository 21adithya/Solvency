import { useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { Send } from 'lucide-react'
import { Panel } from '../ui.jsx'
import { request, submit, useAccount, useData } from './api.jsx'

function merge(current, incoming) {
  const unique = new Map(current.map(m => [m.id, m]))
  for (const msg of incoming) unique.set(msg.id, msg)
  return [...unique.values()].sort((a, b) => a.created_at - b.created_at || a.id.localeCompare(b.id))
}

function Conversation({ room }) {
  const { user, report } = useAccount()
  const [status, setStatus] = useState('Connecting')
  const [messages, setMessages] = useState([])
  const [body, setBody] = useState('')
  const storageKey = `project-z.outbox.${user.id}.${room.id}`
  const [pending, setPending] = useState(() => JSON.parse(sessionStorage.getItem(storageKey) || '[]'))
  const socket = useRef(null)
  const log = useRef(null)
  useEffect(() => {
    let disposed = false
    const client = io({ transports: ['websocket'], withCredentials: true, forceNew: true })
    socket.current = client
    request('/me', 'GET', undefined, undefined, { noRedirect: true }).catch(() => {
      if (!disposed) setStatus('Sign in again')
    })
    client.on('connect', () => {
      client.timeout(10000).emit('subscribe', { room: room.id }, (error, result) => {
        if (error) {
          if (client.connected) client.disconnect().connect()
        } else if (result.error) report(result.error)
        else {
          setMessages(prev => merge(prev, result.data))
          setStatus('Connected')
        }
      })
    })
    client.on('message', m => { if (m.room_id === room.id) setMessages(prev => merge(prev, [m])) })
    client.on('disconnect', reason => setStatus(reason === 'io server disconnect' ? 'Sign in again' : 'Reconnecting'))
    client.on('connect_error', error => setStatus(client.active ? 'Reconnecting' : error.message))
    return () => { disposed = true; client.removeAllListeners(); client.disconnect() }
  }, [room.id, report])

  useEffect(() => {
    sessionStorage.setItem(storageKey, JSON.stringify(pending))
    if (status !== 'Connected' || !pending.length) return
    const first = pending[0]
    let disposed = false
    let retry
    function deliver() {
      socket.current.timeout(5000).emit('send', first, (error, result) => {
        if (disposed) return
        if (error) { retry = setTimeout(deliver, 1500); return }
        if (result.error) report(result.error)
        else setMessages(prev => merge(prev, [result.data]))
        setPending(prev => prev.filter(m => m.clientId !== first.clientId))
      })
    }
    deliver()
    return () => { disposed = true; clearTimeout(retry) }
  }, [pending, status, storageKey, report])
  useEffect(() => { log.current.scrollTop = log.current.scrollHeight }, [messages])

  return <Panel title={room.title} action={<b className="pill">{status}</b>}>
    {room.invite && <details><summary>Invitation code</summary><code>{room.invite}</code></details>}
    <div className="messages" role="log" ref={log}>
      {!messages.length && <p>No messages yet.</p>}
      {messages.map(m => <div key={m.id} className={m.user_id === user.id ? 'mine' : ''}>
        <small>{m.author} • {new Date(m.created_at).toLocaleString()}</small>
        <p>{m.body}</p>
      </div>)}
    </div>
    <form className="row entry" onSubmit={e => {
      e.preventDefault()
      if (!body.trim()) return
      setPending(prev => [...prev, { clientId: crypto.randomUUID(), room: room.id, body: body.trim() }])
      setBody('')
    }}>
      <label>Message<input required maxLength="2000" value={body} onChange={e => setBody(e.target.value)} /></label>
      <button className="primary" disabled={!body.trim()}><Send size={16} />Send</button>
    </form>
    {pending.length > 0 && <small>{pending.length} waiting for delivery</small>}
  </Panel>
}

export default function Rooms() {
  const { api } = useAccount()
  const rooms = useData('/rooms')
  const [selected, select] = useState(null)
  const room = rooms?.find(r => r.id === selected) ?? rooms?.[0]
  return <div className="room-layout">
    <Panel title="My rooms">
      <div className="stack">
        {rooms?.map(r => <button key={r.id} aria-pressed={room?.id === r.id} onClick={() => select(r.id)}>{r.title}</button>)}
        <form className="stack" onSubmit={submit(async fields => select((await api('/rooms', 'POST', fields)).id))}>
          <label>Room name<input name="title" required maxLength="100" /></label>
          <button type="submit">Create room</button>
        </form>
        <form className="stack" onSubmit={submit(async fields => select((await api('/rooms/join', 'POST', fields)).id))}>
          <label>Invitation code<input name="invite" required minLength="48" maxLength="48" /></label>
          <button type="submit">Join room</button>
        </form>
      </div>
    </Panel>
    {room ? <Conversation key={room.id} room={room} /> : <Panel title="Start a conversation">
      <p>Create a private room or ask its owner for an invitation code.</p>
    </Panel>}
  </div>
}
