import { useState } from 'react'
import { ArrowLeft, CheckCircle2, Eye, EyeOff, LockKeyhole } from 'lucide-react'
import { Box, Panel, Tabs } from './ui.jsx'
import { request, submit } from './projects/api.jsx'

export function safeNext() {
  const next = new URLSearchParams(location.search).get('next')
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/overview'
}

export function LoginPage() {
  const params = new URLSearchParams(location.search)
  const [tab, selectTab] = useState(params.get('mode') === 'register' ? 'Create account' : 'Sign in')
  const [error, report] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const create = tab === 'Create account'
  const select = name => {
    selectTab(name)
    report('')
    history.replaceState({}, '', `${location.pathname}?mode=${name === 'Create account' ? 'register' : 'login'}` +
      (params.get('next') ? `&next=${encodeURIComponent(params.get('next'))}` : ''))
  }
  return <main className="login-page">
    <aside className="login-aside">
      <a className="brand" href="/"><img src="/mark.svg" alt="" width="40" />Project Z</a>
      <h1>Practice that survives placement week.</h1>
      <p>Blind attempts, spaced recall and project stories — measured weekly, saved to your account.</p>
      <ul className="landing-checks">
        {['288 Java problems with company shortlists', 'Adaptive reviews from 1 to 30 days',
          'Mistake trends and confidence calibration', 'Cross-device sync after sign-in'].map(t =>
          <li key={t}><CheckCircle2 size={18} />{t}</li>)}
      </ul>
    </aside>
    <section className="login-main">
      <div className="row between login-top">
        <a className="brand login-brand" href="/"><img src="/mark.svg" alt="" width="30" />Project Z</a>
        <a href="/"><ArrowLeft size={16} /> Home</a>
      </div>
      <div className="auth-card stack">
        <div>
          <h2>{create ? 'Create your workspace' : 'Welcome back'}</h2>
          <p>{create ? 'Start your 24-week plan in under a minute.' : 'Sign in to continue your plan.'}</p>
        </div>
        <Panel className="auth">
          <Tabs tabs={['Sign in', 'Create account']} current={tab} select={select} />
          <form className="stack" onSubmit={submit(async fields => {
            setBusy(true)
            try {
              await request(create ? '/register' : '/login', 'POST',
                { ...fields, remember }, undefined, { noRedirect: true, noRetry: true })
              location.href = safeNext()
            } catch (e) { report(e.message); throw e }
            finally { setBusy(false) }
          })}>
            {create && <label>Name<input name="name" required maxLength="80" autoComplete="name" /></label>}
            <label>Email<input name="email" type="email" required maxLength="200" autoComplete="email"
              placeholder="you@example.com" /></label>
            <label>Password
              <span className="password-field">
                <input name="password" type={showPassword ? 'text' : 'password'} required minLength="8" maxLength="128"
                  autoComplete={create ? 'new-password' : 'current-password'}
                  placeholder={create ? '8–128 characters' : 'Your password'} />
                <button type="button" className="icon" aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword} onClick={() => setShowPassword(v => !v)}>
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>
            <Box checked={remember} change={() => setRemember(v => !v)}>Keep me signed in on this device</Box>
            <small><LockKeyhole size={14} /> Protected by JWT session tokens with automatic refresh.</small>
            {error && <p className="danger" role="alert">{error}</p>}
            <button className="primary" type="submit" disabled={busy}>
              {busy ? (create ? 'Creating account…' : 'Signing in…') : tab}
            </button>
          </form>
        </Panel>
      </div>
    </section>
  </main>
}
