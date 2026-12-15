import { useCallback, useEffect, useState } from 'react'
import { LogOut, RefreshCw } from 'lucide-react'
import { Panel, Tabs } from '../ui.jsx'
import { Account, request, submit } from './api.jsx'
import { account, connected, signOut } from '../cloud.js'
import TaskFlow from './TaskFlow.jsx'
import Campus from './Campus.jsx'
import Shop from './Shop.jsx'
import Rooms from './Rooms.jsx'
import './labs.css'

const apps = {
  campus: ['Student management', Campus], store: ['Supply shop', Shop], rooms: ['Private rooms', Rooms]
}
function Login({ signedIn, report }) {
  const [tab, select] = useState('Sign in')
  const create = tab === 'Create account'
  return <Panel className="auth">
    <Tabs tabs={['Sign in', 'Create account']} current={tab} select={select} />
    <p>One account for student management, the shop and private rooms.</p>
    <form className="stack" onSubmit={submit(async fields => {
      try { signedIn((await request(create ? '/register' : '/login', 'POST', fields,
        undefined, { noRedirect: true, noRetry: true })).user) }
      catch (error) { report(error.message); throw error }
    })}>
      {create && <label>Name<input name="name" required maxLength="80" autoComplete="name" /></label>}
      <label>Email<input type="email" name="email" required autoComplete="email" /></label>
      <label>Password<input name="password" type="password" minLength="8" maxLength="128"
        required autoComplete={create ? 'new-password' : 'current-password'} /></label>
      {create && <small>Use 8–128 characters. New accounts have student access.</small>}
      <button className="primary" type="submit">{tab}</button>
    </form>
  </Panel>
}

export default function Labs({ project }) {
  const [user, setUser] = useState(() => account()?.user ?? null)
  const [error, report] = useState('')
  const [version, setVersion] = useState(0)
  const refresh = () => setVersion(v => v + 1)
  useEffect(() => {
    if (user) return
    let alive = true
    request('/me', 'GET', undefined, undefined, { noRedirect: true, noRetry: true })
      .then(me => { if (alive) setUser(me) }).catch(() => {})
    return () => { alive = false }
  }, [user])
  const api = useCallback(async (path, method, body) => {
    try {
      const data = await request(path, method, body, undefined, { noRedirect: true })
      if (method && method !== 'GET') { report(''); setVersion(v => v + 1) }
      return data
    } catch (e) {
      if (e.status === 401) setUser(null)
      report(e.message)
      throw e
    }
  }, [])
  if (project === 'taskflow') return <TaskFlow />
  const [title, App] = apps[project]
  return <div className="stack large">
    <div className="row between wrap">
      <h1>{title}</h1>
      {user && <div className="row wrap">
        <span>{user.name} <b className="pill">{user.role}</b></span>
        <button className="icon" aria-label="Refresh data" onClick={() => { report(''); refresh() }}><RefreshCw /></button>
        <button onClick={signOut}><LogOut size={16} />Sign out</button>
      </div>}
    </div>
    {error && <p role="alert" className="warning">{error}</p>}
    {!user ? <Login signedIn={setUser} report={report} /> :
      <Account.Provider value={{ user, admin: user.role === 'admin', api, report, version, refresh }}>
        <App />
      </Account.Provider>}
  </div>
}
