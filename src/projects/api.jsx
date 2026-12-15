import { createContext, useContext, useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export const Account = createContext(null)
export const useAccount = () => useContext(Account)

const csrf = () => {
  const value = document.cookie.match(/(?:^|;\s*)pz_csrf=([^;]+)/)?.[1]
  return value ? decodeURIComponent(value) : null
}
const AUTH_PATHS = ['/login', '/register', '/auth/refresh', '/logout', '/me']

async function call(path, method, body, token) {
  const headers = { 'Content-Type': 'application/json' }
  if (token && !token.startsWith('pz_')) headers.Authorization = `Bearer ${token}`
  const token2 = csrf()
  if (method !== 'GET' && token2) headers['x-csrf-token'] = token2
  return fetch(`/api${path}`, {
    method, credentials: 'include', headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  })
}

export async function request(path, method = 'GET', body, token, opts = {}) {
  let res = await call(path, method, body, token)
  if (res.status === 401 && !opts.noRetry && !AUTH_PATHS.includes(path)) {
    const refreshed = await call('/auth/refresh', 'POST', undefined, token).catch(() => null)
    if (refreshed?.ok) res = await call(path, method, body, token)
    else if (!opts.noRedirect) {
      localStorage.removeItem('project-z.cloud-owner')
      location.reload()
    }
  }
  if (res.status === 204) return null
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(json.error || 'Request failed.'), { status: res.status })
  return json
}

export function useData(path) {
  const { api, version } = useAccount()
  const [result, setResult] = useState(null)
  useEffect(() => {
    let alive = true
    if (path) api(path).then(data => { if (alive) setResult({ path, data }) }).catch(() => {})
    return () => { alive = false }
  }, [path, version, api])
  return result?.path === path ? result.data : null
}

export function Pager({ data, select }) {
  if (!data || (data.total <= data.size && data.page === 1)) return null
  return <div className="row between pager">
    <button disabled={data.page === 1} aria-label="Previous page" onClick={() => select(data.page - 1)}><ChevronLeft size={16} /></button>
    <small>Page {data.page} of {Math.max(data.page, Math.ceil(data.total / data.size))} • {data.total} records</small>
    <button disabled={data.page * data.size >= data.total} aria-label="Next page" onClick={() => select(data.page + 1)}><ChevronRight size={16} /></button>
  </div>
}

export function submit(action) {
  return async event => {
    event.preventDefault()
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form))
    const button = form.querySelector('button[type="submit"]')
    if (button?.disabled) return
    if (button) button.disabled = true
    try {
      await action(values)
    } catch {
      // Child handlers surface their own errors.
    } finally {
      if (button.isConnected) button.disabled = false
    }
  }
}
