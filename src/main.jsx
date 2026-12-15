import React, { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  LayoutDashboard, Map, ListChecks, FolderKanban, CodeXml, Repeat2, BookOpen,
  ChartNoAxesColumn, ClipboardCheck, Settings2, CalendarDays, ChevronLeft, ChevronRight,
  Plus, Menu, X, NotebookPen, ArrowLeft, CircleUserRound, Flame, Undo2
} from 'lucide-react'
import '@fontsource-variable/plus-jakarta-sans'
import source from '../PLAN.md?raw'
import upgradeSource from '../docs/PLANNER.md?raw'
import { fullDate, parsePlan, pretty, shift } from './plan.js'
import { download, storageKey, legacyKey } from './store.js'
import { makeCatalog } from './catalog.js'
import { useWorkspace } from './workspace.js'
import { account, connected, ensureSession, flush, openCloud, signOut, snapshot, status, workspaceStorage } from './cloud.js'
import { LoginPage, safeNext } from './Auth.jsx'
import { LandingPage } from './Landing.jsx'
import { Calendar, Profile } from './Planner.jsx'
import { FocusMode, TimerDock, StudyMode, TaskEditor } from './Tasks.jsx'
import { Study, useStudy } from './ui.jsx'
import { Overview, DailyLog } from './Overview.jsx'
import { Roadmap, Topics, Projects, Revision, Resources, Progress, Settings, History } from './Syllabus.jsx'
import './style.css'
import './planner.css'

const Labs = lazy(() => import('./projects/Labs.jsx'))
const Practice = lazy(() => import('./Practice.jsx').then(m => ({ default: m.Practice })))
const Assessment = lazy(() => import('./Practice.jsx').then(m => ({ default: m.Assessment })))
const plan = parsePlan(source)
const catalog = makeCatalog(plan, upgradeSource)
const pages = {
  overview: [LayoutDashboard, 'Overview', Overview],
  calendar: [CalendarDays, 'Calendar', Calendar],
  profile: [CircleUserRound, 'Profile', Profile],
  roadmap: [Map, 'Roadmap', Roadmap],
  topics: [ListChecks, 'Topic checklist', Topics],
  projects: [FolderKanban, 'Projects', Projects],
  practice: [CodeXml, 'Practice', Practice],
  revision: [Repeat2, 'Revision queue', Revision],
  assessment: [ClipboardCheck, 'Weekly review', Assessment],
  log: [NotebookPen, 'Daily log', History],
  progress: [ChartNoAxesColumn, 'Progress', Progress],
  resources: [BookOpen, 'Resources', Resources],
  settings: [Settings2, 'Settings', Settings]
}
export const projectPaths = ['taskflow', 'campus', 'store', 'rooms']
const getPage = () => location.hash.slice(1).split('/')[0] || 'overview'

function Sidebar({ open, hide }) {
  const { page, due, state } = useStudy()
  const completed = Object.values(state.weeks).filter(w => w.checks?.length === 5 && w.mastery?.length === 4).length
  const item = key => {
    const [Icon, title] = pages[key]
    return <a key={key} href={`#${key}`} aria-current={page === key ? 'page' : undefined} onClick={hide}>
      <Icon size={20} />{title}
      {key === 'revision' && due.length > 0 && <b className="count">{due.length}</b>}
    </a>
  }
  return <>
    {open && <button aria-label="Close navigation" className="scrim" onClick={hide} />}
    <aside className={open ? 'open' : ''}>
      <div className="row between brand-row">
        <a className="brand" href="#overview" onClick={hide}><img src="/mark.svg" alt="" width="36" />Project Z</a>
        <button className="icon mobile" onClick={hide} aria-label="Close menu"><X /></button>
      </div>
      <nav aria-label="Study workspace">
        <div className="nav-group">{['overview','calendar','roadmap','topics','projects'].map(item)}</div>
        <div className="nav-group">{['practice','revision','assessment','log'].map(item)}</div>
        <div className="nav-group">{['progress','resources'].map(item)}</div>
        <div className="nav-end">
          <a href="#progress" className="plan-progress" onClick={hide}>
            <div className="row between"><strong>Plan progress</strong><b>{Math.round(completed / 24 * 100)}%</b></div>
            <div className="segments">{plan.weeks.map(({ number }) => {
              const w = state.weeks[number]
              return <i key={number} className={w?.checks?.length === 5 && w.mastery?.length === 4 ? 'fill' : ''} />
            })}</div>
            {completed} of 24 weeks complete
          </a>
          {item('profile')}{item('settings')}
          {account() && <div className="stack nav-account">
            <span>{account().user.email}</span>
            <button className="icon" onClick={signOut}><X size={16} />Sign out</button>
          </div>}
        </div>
      </nav>
    </aside>
  </>
}

function Header({ title }) {
  const { page, date, setDate, today, log, edit, streak } = useStudy()
  const planner = ['overview','calendar'].includes(page)
  const showDate = planner || ['practice', 'assessment', 'log', 'revision', 'topics'].includes(page)
  return <header className="top row between">
    <div><h1>{title}</h1>
      {showDate && <div className="row wrap date-row"><label className="date-label"><CalendarDays size={17} />{fullDate(date)}
        <input type="date" aria-label="Select day" value={date} min="1900-01-01" max="9998-12-31"
          onClick={e => e.currentTarget.showPicker?.()}
          onChange={e => { if (e.target.value && e.target.validity.valid) setDate(e.target.value) }} />
      </label>
      {planner && <><a className="streak" href="#progress"><Flame size={16} />{streak.current} day streak</a>
        <a href="#profile" className="profile-link"><CircleUserRound size={17} />Adithya</a></>}
      </div>}
    </div>
    <div className="row tools">
      {showDate && <div className="row day-controls">
        <button aria-label="Previous day" disabled={date <= '1900-01-01'} onClick={() => setDate(shift(date, -1))}><ChevronLeft /></button>
        <button onClick={() => setDate(today)} title="Go to today">
          {date === today ? 'Today' : date === shift(today, -1) ? 'Yesterday' :
            date === shift(today, 1) ? 'Tomorrow' : pretty(date, { weekday: 'long' })}
        </button>
        <button aria-label="Next day" disabled={date >= '9998-12-31'} onClick={() => setDate(shift(date, 1))}><ChevronRight /></button>
      </div>}
      <button className={planner ? 'log-button' : 'primary'} onClick={log}><NotebookPen size={17} />Log progress</button>
      {planner && <button className="primary" onClick={() => edit({ date })}><Plus size={18} />Add task</button>}
    </div>
  </header>
}

function CloudStatus() {
  const [message, setMessage] = useState(status)
  useEffect(() => {
    const update = () => setMessage(status)
    window.addEventListener('cloud-status', update)
    return () => window.removeEventListener('cloud-status', update)
  }, [])
  if (!message.startsWith('Unsaved')) return <small role="status">{message}</small>
  return <div className="warning" role="alert">{message}
    <button onClick={flush}>Retry cloud save</button>
    <button onClick={() => download(JSON.stringify(snapshot()), 'workspace-recovery.json')}>Export unsaved workspace</button>
  </div>
}

function App() {
  const workspace = useWorkspace(plan, catalog)
  const { error, locked, logging, closeLog, undo, editor, study, focus } = workspace
  const [page, setPage] = useState(getPage)
  const [route, setRoute] = useState(location.hash)
  const [menu, setMenu] = useState(false)
  const project = projectPaths.indexOf(page)
  const [, title, Screen] = Object.hasOwn(pages, page) ? pages[page] : pages.overview

  useEffect(() => {
    const change = () => {
      setPage(getPage())
      setRoute(location.hash)
      closeLog()
      workspace.studyTask(null)
      workspace.edit(null)
      workspace.focusTask(false)
      setMenu(false)
      window.scrollTo(0, 0)
    }
    const close = e => { if (e.key === 'Escape') setMenu(false) }
    const wide = matchMedia('(min-width: 1021px)')
    const resize = () => { if (wide.matches) setMenu(false) }
    wide.addEventListener('change', resize)
    window.addEventListener('hashchange', change)
    window.addEventListener('keydown', close)
    return () => {
      window.removeEventListener('hashchange', change)
      window.removeEventListener('keydown', close)
      wide.removeEventListener('change', resize)
    }
  }, [])
  useEffect(() => {
    document.title = `${plan.projects[project]?.name ?? title} · Project Z`
  }, [project, title])
  return <Study.Provider value={{ ...workspace, page, route, projectPaths }}>
    {project >= 0 ? <div className="lab-shell">
      {connected() && <CloudStatus />}
      <a href="#projects" className="text-link"><ArrowLeft size={17} />All projects</a>
      <Suspense fallback={<p role="status">Opening project…</p>}><Labs key={page} project={page} /></Suspense>
    </div> : <>
    <a className="skip" href="#content" onClick={e => { e.preventDefault(); document.querySelector('main').focus() }}>Skip to content</a>
    <Sidebar open={menu} hide={() => setMenu(false)} />
    <main id="content" tabIndex="-1" inert={menu}>
      <div className="mobile mobile-bar row between"><a className="brand" href="#overview">
        <img src="/mark.svg" width="30" alt="" />Project Z</a>
        <button className="icon" aria-label="Open menu" onClick={() => setMenu(true)}><Menu /></button>
      </div>
      {(locked || error) && <div className="warning" role="alert">Local saving unavailable. Export your work from <a href="#settings">Settings</a>.
        {locked ? <button onClick={() => download(workspaceStorage.getItem(storageKey) ?? workspaceStorage.getItem(legacyKey), 'recovery.json')}>Download stored copy</button> :
          <button onClick={workspace.retry}>Retry saving</button>}
      </div>}
      <Header title={title} />
      {connected() && <CloudStatus />}
      {undo && <div className="row notice wrap">{undo.title}<button onClick={workspace.undoLast}><Undo2 size={16} />Undo</button>
        <button className="icon" onClick={workspace.dismissUndo} aria-label="Dismiss"><X /></button></div>}
      <Suspense fallback={<p role="status">Opening {title}…</p>}><Screen key={route} /></Suspense>
      {logging && <DailyLog close={closeLog} />}
    </main>
    </>}
    {study && <StudyMode />}
    {editor && <TaskEditor />}
    <TimerDock />
    {focus && <FocusMode />}
  </Study.Provider>
}

const root = createRoot(document.getElementById('root'))
async function boot() {
  let required = false
  try {
    const flags = await (await fetch('/api/workspace-enabled')).json()
    required = flags.required === true
  } catch { /* Local development server without the API. */ }
  if (!required) { root.render(<App />); return }
  const path = location.pathname
  let user = null
  try { user = await ensureSession() } catch { user = null }
  if (path === '/login') {
    if (user) { location.replace(safeNext()); return }
    root.render(<LoginPage />); return
  }
  if (!user) {
    if (path === '/') { root.render(<LandingPage />); return }
    location.replace(`/login?next=${encodeURIComponent(path + location.hash)}`)
    return
  }
  try {
    await openCloud(catalog)
  } catch (error) {
    if (error.status === 401) { location.replace('/login'); return }
    root.render(<main><h1>Cloud workspace unavailable</h1><p>{error.message}</p>
      <button onClick={() => location.reload()}>Retry</button>
      <button onClick={signOut}>Sign out</button>
    </main>)
    return
  }
  if (path === '/') history.replaceState({}, '', `/overview${location.hash}`)
  root.render(<App />)
}
boot()
