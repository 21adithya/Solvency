import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, CalendarDays, ChevronLeft, ChevronRight, SlidersHorizontal, X } from 'lucide-react'
import { capacity, eligible, presets, schedule } from './schedule.js'
import { fullDate, monday, pretty, shift, toggle } from './plan.js'
import { Box, Modal, Panel, Tabs, useStudy } from './ui.jsx'
import { TaskList } from './Tasks.jsx'
import { localDate } from './time.js'
import { AcademicProfile, CampusDates, Comparison } from './Campus.jsx'

const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
const finishes = {
  unified: 'Demonstrate four projects and complete the final interview simulation.',
  sprint: 'Complete timed Java, SQL and web mocks, then retry mistakes.',
  java: 'Solve all four problems independently and explain invariants and complexity.',
  mysql: 'Write a report using a join, grouping and a threshold.',
  mern: 'Show persistence across reload and a failed save in a sandbox.',
  custom: 'Finish the chosen topics and your pinned work by the target date.'
}

export function ScheduleForm({ close }) {
  const { state, catalog, today, apply, schedule: current } = useStudy()
  const [rules, setRules] = useState(state.rules)
  const [start, setStart] = useState(state.start)
  const [missed, setMissed] = useState(false)
  const [rest, setRest] = useState('')
  const [message, setMessage] = useState('')
  const [compare, setCompare] = useState(false)
  const savedRules = JSON.stringify(state.rules)
  useEffect(() => {
    setRules(state.rules)
    setStart(state.start)
    if (start !== state.start || JSON.stringify(rules) !== savedRules) setMessage('')
  }, [state.start, savedRules])
  const set = (key, value) => { setRules(prev => ({ ...prev, [key]: value })); setMessage('') }
  const valid = start && start >= '1900-01-01' && start <= '9980-12-31' && (!rules.target || start <= rules.target) &&
    rules.weekdays.length && rules.tracks.length && (!rules.tracks.includes('custom') || rules.custom.length > 0) &&
    [rules.minutes, rules.work, rules.short, rules.long].every(n => Number.isInteger(n) && n >= 1 && n <= 420)
  const planningDay = state.rules.zone === rules.zone ? today : localDate(Date.now(), rules.zone)
  const preview = useMemo(() => valid ? schedule({ ...state, start, rules }, catalog, planningDay, { missed }) : null,
    [state, start, rules, planningDay, missed, valid, catalog])
  const move = (i, direction) => {
    const items = rules.custom.slice()
    items.splice(i + direction, 0, items.splice(i, 1)[0])
    set('custom', items)
  }
  const cancel = () => {
    if (close) close()
    else { setStart(state.start); setRules(state.rules); setMissed(false); setRest(''); setMessage('') }
  }
  const changed = state.start !== start || JSON.stringify(rules) !== JSON.stringify(state.rules) || missed
  if (compare) return <Comparison close={() => { setCompare(false); close?.() }} />
  return <form className="stack plan-form" onSubmit={e => {
    e.preventDefault()
    if (!preview) return
    apply(start, rules, preview)
    setMessage('Study dates saved.')
    setMissed(false)
    close?.()
  }}>
    <div className="grid compact">
      <label>Start date<input type="date" aria-label="Start Monday or another study date" required value={start}
        min="1900-01-01" max="9980-12-31" onChange={e => { setStart(e.target.value); setMessage('') }} /></label>
      <label>Target date (optional)<input type="date" min={start} max="9998-12-31" value={rules.target} onChange={e => set('target', e.target.value)} /></label>
      <label>Minutes per day<input type="number" min="1" max="420" value={rules.minutes || ''} required onChange={e => set('minutes', +e.target.value)} /></label>
      <label>Time zone<select value={rules.zone} onChange={e => set('zone', e.target.value)}>
        {[...new Set(['Asia/Kolkata','UTC',rules.zone,...Intl.supportedValuesOf('timeZone')])].map(z => <option key={z}>{z}</option>)}
      </select></label>
    </div>
    <fieldset><legend>Study weekdays</legend><div className="row wrap">
      {days.map((d, i) => <button key={d} type="button" aria-pressed={rules.weekdays.includes(i)}
        onClick={() => set('weekdays', toggle(rules.weekdays, i))}>{d}</button>)}
    </div></fieldset>
    <div className="row wrap rest-date">
      <label>Rest date<input type="date" min="1900-01-01" max="9998-12-31" value={rest} onChange={e => setRest(e.target.value)} /></label>
      <button type="button" disabled={!rest || rest < '1900-01-01' || rest > '9998-12-31' || rules.rest.includes(rest)} onClick={() => { set('rest', [...rules.rest, rest]); setRest('') }}>Add rest date</button>
      {rules.rest.map(d => <button type="button" key={d} onClick={() => set('rest', toggle(rules.rest, d))}>{d}<X size={14} /></button>)}
    </div>
    <fieldset><legend>Roadmaps</legend>
      <p>Select more than one to share attempts. The placement sprint runs first, then unfinished work resumes.</p>
      {Object.entries(presets).map(([key, name]) => <Box key={key} checked={rules.tracks.includes(key)}
        change={() => set('tracks', toggle(rules.tracks, key))}>{name}</Box>)}
    </fieldset>
    {rules.tracks.includes('custom') && <>
      <label>Add a topic<select value="" onChange={e => set('custom', [...rules.custom, e.target.value])}>
        <option value="" disabled>Choose a topic</option>
        {Object.values(catalog.topics).filter(t => !rules.custom.includes(t.id)).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select></label>
      {rules.custom.map((id, i) => <div className="row wrap" key={id}>
        <span>{i + 1}. {catalog.topics[id].name}</span>
        <button className="icon" type="button" disabled={!i} aria-label="Move up" onClick={() => move(i, -1)}><ArrowUp /></button>
        <button className="icon" type="button" disabled={i === rules.custom.length - 1} aria-label="Move down" onClick={() => move(i, 1)}><ArrowDown /></button>
        <button className="icon" type="button" aria-label="Remove topic" onClick={() => set('custom', toggle(rules.custom, id))}><X /></button>
      </div>)}
    </>}
    <fieldset><legend>Pomodoro minutes</legend><div className="row">
      {Object.entries({ work: 'Work', short: 'Short break', long: 'Long break' }).map(([k, text]) => <label key={k}>{text}
        <input type="number" min="1" max="420" required value={rules[k] || ''} onChange={e => set(k, +e.target.value)} /></label>)}
    </div></fieldset>
    <Box checked={missed} change={() => setMissed(!missed)}>Reschedule missed tasks</Box>
    {preview ? <div className="preview stack">
      <strong>Schedule preview</strong>
      <button type="button" disabled={!!changed} onClick={() => setCompare(true)}>Compare plans</button>
      {changed && <small>Save or cancel date changes before comparing plans.</small>}
      <p>{capacity(rules).minutes} focused minutes per study day after breaks. Finish: {current.finish || '—'} → {preview.finish || 'unscheduled'}.</p>
      <details><summary>{preview.moved.length} changed tasks</summary>
        <div className="preview-list">{preview.moved.map(m => <p key={m.id}>{m.title}: {m.from || 'new'} → {m.to || 'off schedule'}</p>)}</div>
      </details>
      {preview.problems.length > 0 && <details open><summary>{preview.problems.length} capacity issues</summary>
        <p>Increase daily minutes, shorten a task or allow splitting.</p>
        <div className="preview-list">{preview.problems.map((p, i) => <p key={i}>{p.title}: {p.reason} · {p.minutes} min</p>)}</div>
      </details>}
    </div> : <p role="alert">Choose valid dates, minutes, a weekday and a roadmap with topics.</p>}
    <div className="row wrap">
      <button className="primary" disabled={!preview || (!changed && !preview?.moved.length)}>{close ? 'Apply' : 'Save dates'}</button>
      <button type="button" onClick={cancel}>Cancel</button>
    </div>
    {message && <p role="status">{message}</p>}
  </form>
}

export function PlannerButton() {
  const [open, setOpen] = useState(false)
  return <>
    <button onClick={() => setOpen(true)}><SlidersHorizontal size={17} />Plan schedule</button>
    {open && <Modal title="Plan schedule" close={() => setOpen(false)}><ScheduleForm close={() => setOpen(false)} /></Modal>}
  </>
}

export function TrackList() {
  const { state, schedule, setDate, studyTask } = useStudy()
  return <Panel title="Your roadmaps" action={<PlannerButton />}>
    {state.rules.tracks.map(k => <details className="history" key={k} open={k !== 'unified'}>
      <summary>{presets[k]}</summary>
      <p>{finishes[k]}</p>
      {k === 'sprint' && <a className="text-link" href="#practice/placement">Company deadlines and practice queue</a>}
      {k !== 'unified' && schedule.tasks.filter(t => t.tracks?.includes(k)).sort((a, b) =>
        (a.date || '9999').localeCompare(b.date || '9999')).map(t => <div className="list-row" key={t.id}>
        <button className="text-task" onClick={() => studyTask(t.id)}>{t.completed ? '✓ ' : ''}{t.title}</button>
        {t.date && <a href="#overview" onClick={() => setDate(t.date)}>{pretty(t.date)}</a>}
      </div>)}
    </details>)}
    <small>Projected finish: {schedule.finish ? fullDate(schedule.finish) : 'Choose a schedule'}</small>
  </Panel>
}

export function Calendar() {
  const { date, today, setDate, schedule, state, edit } = useStudy()
  const overflow = schedule.tasks.filter(t => !t.parts.length || t.parts.some(p => p.overflow))
  const [view, select] = useState('Month')
  const month = `${date.slice(0, 7)}-01`
  const start = monday(view === 'Month' ? month : date)
  const step = by => {
    if (view === 'Week') setDate(shift(date, by * 7))
    else setDate(`${shift(month, by < 0 ? -1 : 32).slice(0, 7)}-01`)
  }
  return <div className="stack large">
    <Panel title={pretty(date, { month: 'long', year: 'numeric' })} icon={CalendarDays} action={<PlannerButton />}>
      <div className="row between wrap">
        <Tabs tabs={['Month','Week']} current={view} select={select} />
        <div className="row">
          <button aria-label={`Previous ${view}`} onClick={() => step(-1)}><ChevronLeft size={18} /></button>
          <button aria-label={`Next ${view}`} onClick={() => step(1)}><ChevronRight size={18} /></button>
        </div>
      </div>
      <div className="calendar">
        {days.map(d => <strong key={d}>{d}</strong>)}
        {Array.from({ length: view === 'Month' ? 42 : 7 }, (_, i) => {
          const day = shift(start, i)
          const list = schedule.days[day] ?? []
          const done = list.filter(t => t.completed).length
          const rest = !eligible(state.rules, day)
          return <button key={day} className={rest ? 'rest' : ''} onClick={() => setDate(day)}
            aria-label={`${fullDate(day)}, ${done} of ${list.length} done${rest ? ', rest' : ''}`}
            aria-pressed={day === date} aria-current={day === today ? 'date' : undefined}>
            <span>{Number(day.slice(-2))}</span>
            <small>{list.length ? `${done}/${list.length}` : rest ? 'Rest' : '—'}</small>
          </button>
        })}
      </div>
      <small>Completed / scheduled · {capacity(state.rules).minutes} min per available day</small>
    </Panel>
    {overflow.length > 0 && <Panel title={`${overflow.length} tasks need more time`}>
      <p>Increase daily minutes in Plan schedule, shorten an estimate, or allow splitting.</p>
      <div className="preview-list">{overflow.map(t => <div className="list-row" key={t.id}>
        <span>{t.title} · {t.minutes} min{t.week && ` · Week ${t.week}, day ${t.index + 1}`}</span>
        <button onClick={() => edit(t)}>Edit task</button>
      </div>)}</div>
    </Panel>}
    <CampusDates />
    <TaskList compact />
  </div>
}

function profileURL(key, handle) {
  if (!handle) return ''
  const github = key === 'github'
  const valid = github ? /^(?!.*--)[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i : /^[a-z\d_-]{1,50}$/i
  if (!valid.test(handle)) return null
  return github ? `https://github.com/${handle}` : `https://leetcode.com/u/${handle}/`
}
function Provider({ provider, label }) {
  const { state, patch } = useStudy()
  const current = state.profile[provider]
  const [value, set] = useState(current)
  const url = profileURL(provider, value.trim())
  const saved = profileURL(provider, current)
  function save(name) { patch({ profile: { ...state.profile, [provider]: name } }); set(name) }
  return <Panel title={label}>
    <label>{label} handle<input value={value} onChange={e => set(e.target.value)} placeholder={provider === 'github' ? '21adithya' : ''} /></label>
    {provider === 'github' && !current && <button onClick={() => set('21adithya')}>Use GitHub · 21adithya</button>}
    {url === null ? <p role="alert">Enter a valid handle without a domain or path.</p> : url && <p>Preview: {url}</p>}
    <div className="row wrap">
      <button disabled={!url || current === value.trim()} onClick={() => save(value.trim())}>Save {label}</button>
      {saved && <><a className="btn" target="_blank" href={saved} rel="noreferrer">Open {label}</a>
        <button onClick={() => save('')}>Disconnect {label}</button></>}
    </div>
  </Panel>
}

export function Profile() {
  return <div className="stack large">
    <h2>Adithya</h2><p>Personal links only. Activity is recorded manually in Practice. A profile visit never counts as a solve.</p>
    <Panel title="Placement eligibility"><AcademicProfile /></Panel>
    <div className="grid"><Provider provider="github" label="GitHub" /><Provider provider="leetcode" label="LeetCode" /></div>
  </div>
}
