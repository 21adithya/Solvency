import { decode, upgrade, storageKey, previousKey, placementBackupKey } from './store.js'
import { taskKey, readTasks, statuses } from './projects/tasks.js'
import { request } from './projects/api.jsx'

const ownerKey = 'project-z.cloud-owner'
const fields = { [storageKey]: 'study', [taskKey]: 'tasks', [previousKey]: 'previous', [placementBackupKey]: 'placement' }
let session, data, saving, timer, listeners = false, dirty = false, channel = null
export let currentUser = null
export const account = () => currentUser ? { user: currentUser } : null
export const connected = () => !!session
export const pending = () => dirty || !!saving
export const snapshot = () => data
export let status = ''
function notify(message) {
  status = message
  window.dispatchEvent(new Event('cloud-status'))
}

function validate(row, catalog) {
  upgrade(decode(row.study), catalog)
  const tasks = JSON.parse(row.tasks)
  if (!Array.isArray(tasks) || tasks.some(t => typeof t.title !== 'string' || !statuses.includes(t.status)))
    throw new Error('Invalid TaskFlow backup.')
}

export async function ensureSession() {
  currentUser = await request('/me', 'GET', undefined, undefined, { noRedirect: true })
  return currentUser
}

export async function openCloud(catalog) {
  if (!currentUser) await ensureSession()
  let row = await request('/workspace', 'GET', undefined, undefined, { noRedirect: true })
  if (!row) {
    const created = {
      revision: 0,
      study: localStorage.getItem(storageKey) ?? JSON.stringify(upgrade(null, catalog)),
      tasks: JSON.stringify(readTasks(localStorage)),
      previous: localStorage.getItem(previousKey),
      placement: localStorage.getItem(placementBackupKey)
    }
    validate(created, catalog)
    await request('/workspace', 'PUT', created, undefined, { noRedirect: true })
    row = await request('/workspace', 'GET', undefined, undefined, { noRedirect: true })
    if (!row || Object.values(fields).some(k => row[k] !== created[k])) throw new Error('Transfer verification failed.')
  }
  localStorage.setItem(ownerKey, currentUser.id)
  validate(row, catalog)
  session = { user: currentUser }
  data = row
  for (const [key, field] of Object.entries(fields))
    if (data[field] != null) try { localStorage.setItem(key, data[field]) } catch { /* The cloud copy is authoritative. */ }
  status = 'Saved to cloud'
  if (!listeners) {
    listeners = true
    window.addEventListener('beforeunload', event => {
      if (!pending()) return
      event.preventDefault()
      event.returnValue = true
    })
    document.addEventListener('visibilitychange', () => { if (document.hidden && dirty) flush() })
    if ('BroadcastChannel' in window) {
      channel = new BroadcastChannel('project-z-workspace')
      channel.onmessage = async () => {
        if (dirty || saving) return
        const row = await request('/workspace', 'GET', undefined, undefined,
          { noRedirect: true, noRetry: true }).catch(() => null)
        if (!row || row.revision === data.revision) return
        data = row
        for (const [key, field] of Object.entries(fields))
          if (data[field] != null) try { localStorage.setItem(key, data[field]) } catch { /* authoritative copy is cloud */ }
        window.dispatchEvent(new CustomEvent('cloud-sync', { detail: row.study }))
      }
    }
  }
}

export async function signOut() {
  try { if (session) await flush() } catch { /* reload below still clears the session */ }
  await request('/logout', 'POST', undefined, undefined, { noRedirect: true, noRetry: true }).catch(() => {})
  localStorage.removeItem(ownerKey)
  location.reload()
}

export async function flush() {
  clearTimeout(timer)
  if (saving || !dirty) return saving
  saving = (async () => {
    try {
      while (dirty) {
        dirty = false
        const result = await request('/workspace', 'PUT', data)
        data.revision = result.revision
      }
      notify('Saved to cloud')
      channel?.postMessage('saved')
    } catch (error) {
      dirty = true
      notify(`Unsaved: ${error.message}`)
    } finally { saving = null }
  })()
  return saving
}

// A connected tab reads only its owner's in-memory snapshot, never guest storage.
export const workspaceStorage = {
  getItem(key) {
    return session ? data[fields[key]] ?? null : localStorage.getItem(key)
  },
  setItem(key, value) {
    if (!session) return localStorage.setItem(key, value)
    data[fields[key]] = value
    try { localStorage.setItem(key, value) } catch { /* The cloud copy is authoritative. */ }
    dirty = true
    notify('Saving to cloud…')
    clearTimeout(timer)
    timer = setTimeout(flush, 250)
  }
}
