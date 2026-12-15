import { useEffect, useState } from 'react'
import { Archive, ArrowUpRight, BookOpen, Brain, Clock3, CodeXml, Laptop, Layers3, MessagesSquare,
  Pencil, Play, Repeat2, Timer } from 'lucide-react'
import { Box, Modal, Panel, useStudy } from './ui.jsx'
import { toggle, pretty } from './plan.js'
import { capacity, compare, eligible, windows } from './schedule.js'
import { left } from './time.js'
import { blocks, normalized } from './catalog.js'
import { blindLink, resultOf } from './recall.js'
import audit from './link-status.json'

const icons = [CodeXml, Laptop, Layers3, MessagesSquare, Brain]
const colors = ['blue','violet','teal','orange','pink']
const timeLabel = m => `${Math.floor(m / 60) - 12}:${String(m % 60).padStart(2, '0')} PM`
const phaseName = { work: 'Focus', short: 'Short break', long: 'Long break', assessment: 'Assessment' }
function needsReview(state, id) {
  const result = audit.results[id]
  return state.flagged.includes(id) || (!state.verified?.[id] && (state.resources[id] ||
    (result?.manualStatus ?? result?.browserStatus ?? result?.status) !== 200))
}

function LinkRow({ link, label }) {
  const { catalog, state, patch } = useStudy()
  const [editing, setEditing] = useState(false)
  const id = state.resourceAliases?.[link.id] ?? link.id
  const url = state.resources[id] || catalog.resources[id]
  const [draft, setDraft] = useState(url)
  const [error, setError] = useState('')
  const flagged = state.flagged.includes(id)
  const review = needsReview(state, id)
  const save = e => {
    e.preventDefault()
    try {
      const clean = normalized(draft)
      const resources = { ...state.resources }, aliases = { ...state.resourceAliases }
      const match = Object.keys(catalog.resources).find(k => k !== id && !aliases[k] &&
        normalized(resources[k] || catalog.resources[k]) === clean)
      if (match) {
        for (const key of Object.keys(aliases)) if (aliases[key] === id) aliases[key] = match
        aliases[id] = match
        delete resources[id]
      } else if (clean === normalized(catalog.resources[id])) delete resources[id]
      else resources[id] = clean
      patch({ resources, resourceAliases: aliases, flagged: state.flagged.filter(k => k !== id),
        verified: { ...state.verified, [id]: undefined } })
      setEditing(false)
      setError('')
    } catch { setError('Enter a valid HTTP or HTTPS address.') }
  }
  return <div className="resource">
    <div className="row between wrap">
      <a href={url} rel="noreferrer" target="_blank">{label} <ArrowUpRight size={14} /></a>
      <button className="icon" aria-label={`Edit or report ${label}`} onClick={() => { setDraft(url); setEditing(!editing) }}><Pencil size={15} /></button>
    </div>
    {review ? <small>{flagged ? 'Reported broken' : 'Needs manual verification'}</small> :
      state.verified?.[id] && <small>Checked manually · {new Date(state.verified[id]).toLocaleDateString()}</small>}
    {editing && <form className="stack" onSubmit={save}>
      <label>Shared resource URL<input type="url" value={draft} onChange={e => setDraft(e.target.value)} required /></label>
      {error && <small role="alert">{error}</small>}
      <div className="row wrap">
        <button>Save link</button>
        <button type="button" onClick={() => patch({ flagged: toggle(state.flagged, id),
          verified: { ...state.verified, [id]: undefined } })}>{flagged ? 'Clear report' : 'Report broken'}</button>
        {review && draft === url && <button type="button" onClick={() => {
          patch({ verified: { ...state.verified, [id]: Date.now() }, flagged: state.flagged.filter(k => k !== id) })
          setEditing(false)
        }}>I verified this link</button>}
      </div>
    </form>}
  </div>
}

export function TopicGuide({ topic, assigned = [] }) {
  const { catalog, state, patch, recordHelp, studyTask } = useStudy()
  const t = catalog.topics[topic]
  const [expanded, setExpanded] = useState(false)
  const [videoFor, setVideoFor] = useState(null)
  const solved = new Set(state.attempts.filter(a => resultOf(a) === 'independent').map(a => a.problem))
  const done = id => solved.has(id) || state.problemChecks?.[id]
  const items = assigned.length ? [...t.exercises].sort((a, b) =>
    Number(assigned.includes(b.id)) - Number(assigned.includes(a.id))) : t.exercises
  const problem = assigned.find(id => catalog.problems[id].topic === topic)
  const resourceUrl = link => {
    const id = state.resourceAliases?.[link.id] ?? link.id
    return state.resources[id] || catalog.resources[id]
  }
  const visible = expanded ? items : items.slice(0, 6)
  return <section className="topic-guide">
    <p>{t.description}</p>
    <LearningLinks topic={topic} problem={problem} guide />
    {items.length > 0 && <>
      <div className="row between wrap">
        <h4>Practice problems</h4>
        <small>{items.filter(p => done(p.id)).length} of {items.length} completed</small>
      </div>
      <small>Checks track progress only. Independent solves are checked automatically.
        {items.some(p => p.href) && ' Revealing a video marks the next log for that problem as assisted.'}</small>
      {visible.map(p => <div className="problem-line" key={p.id}>
        <Box checked={done(p.id)} disabled={solved.has(p.id)} change={e => {
          const checked = e.target.checked
          patch(current => ({ problemChecks: { ...current.problemChecks, [p.id]: checked } }))
        }}>{p.title}</Box>
        <div className="problem-actions">
          <a href={p.href ?? resourceUrl(p.link)}
            target={p.href ? undefined : '_blank'} rel="noreferrer"
            onClick={() => { if (p.href) studyTask(null) }} aria-label={`Solve: ${p.title}`}>Solve</a>
          <button className="text-link" title="Related YouTube video" aria-expanded={videoFor === p.id} aria-label={`Related video: ${p.title}`}
            onClick={() => {
              setVideoFor(videoFor === p.id ? null : p.id)
              if (videoFor !== p.id && p.href) recordHelp(p.id, 'solution')
            }}>
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="0" y="3.5" width="24" height="17" rx="5" fill="#ff0033" />
              <path d="M9.5 8.3 16 12l-6.5 3.7Z" fill="white" />
            </svg>
          </button>
        </div>
        {videoFor === p.id && <div className="problem-video">
          <a href={p.video ? `https://www.youtube.com/watch?v=${p.video}` : resourceUrl(t.watch)}
            target="_blank" rel="noreferrer">{p.video ? 'Related lesson on YouTube' : `Topic video: ${t.name}`} <ArrowUpRight size={14} /></a>
          {p.href && <small>Video revealed. Your next log for this problem will be assisted.</small>}
        </div>}
      </div>)}
      {items.length > 6 && <button className="text-link" aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}>{expanded ? 'Show fewer problems' : `Show all ${items.length} problems`}</button>}
    </>}
  </section>
}

export function LearningLinks({ topic, problem, retry = true, guide = false }) {
  const { catalog, edit, date, state, route, recordHelp } = useStudy()
  const t = catalog.topics[topic]
  if (!t) return null
  const p = catalog.problems[problem]
  const watch = state.resourceAliases?.[t.watch.id] ?? t.watch.id
  const video = !state.resources[watch] && audit.results[watch]?.title || t.name
  const exercise = p && !guide ? p.resource : t.practice
  const help = level => event => {
    if (event.currentTarget.open && p) recordHelp(p.id, level)
  }
  return <div className="learning-links">
    <LinkRow link={t.read} label={`Read: ${t.read.label === 'Read' ? t.name : t.read.label}`} />
    <details onToggle={help('solution')}><summary>Reveal video / solution · {t.name}</summary>
      <small>Try independently for 20–30 minutes first.</small>
      <LinkRow link={t.watch} label={`Watch: ${video}`} />
    </details>
    {exercise ? <LinkRow link={exercise} label={`Practice: ${exercise.label}`} /> :
      guide && t.exercises.length ? null :
      p && route !== p.practice ? <a className="text-link" href={p.practice}>Practice: {p.title}</a> :
        <p>Practice: {p?.title ?? t.exercise}</p>}
    <details onToggle={help('hint')}><summary>First hint</summary><p>{p?.hint ?? t.hint}</p></details>
    {p && <small>{state.pendingHelp?.[p.id] ? 'Help revealed. The next log for this problem will be assisted.' :
      'Opening a hint or solution marks the next log for this problem as assisted.'}</small>}
    {topic === 'cache' && <p>Implement <a href="#practice/cache">Java LRU</a>, connect Redis, explain cache-aside and change a product price in the <a href="#store">shop demo</a>. Verify the next read and record the trade-off here.</p>}
    {retry && <button onClick={() => edit({ date, topic, problem: problem ?? catalog.problems[topic]?.id,
      title: `Retry: ${p?.title || t.name}` })}><Repeat2 size={15} />Try again</button>}
  </div>
}

export function LinkAudit() {
  const { state, catalog } = useStudy()
  const issues = Object.keys(catalog.resources).filter(id => !state.resourceAliases?.[id] && needsReview(state, id))
  const uncovered = Object.values(catalog.topics).filter(t => !t.read || !t.watch || !t.exercise)
  return <Panel title="Resource coverage">
    <p>{Object.keys(catalog.resources).length} shared links checked {audit.checked.slice(0, 10)}. {uncovered.length} incomplete topics.</p>
    <details><summary>{issues.length} links for manual review</summary>
      <p>Some sites challenge automated checks. Open each link to verify, edit or report it.</p>
      {issues.map(id => <LinkRow key={id} link={{ id }} label={state.resources[id] || catalog.resources[id]} />)}
    </details>
  </Panel>
}

export function TaskEditor() {
  const { editor, edit, updateTask, archive, catalog, schedule, state } = useStudy()
  const task = editor.id && schedule.byId.get(editor.id)
  const [data, setData] = useState({ title: '', priority: 'Medium', minutes: 25, ...editor })
  const [error, setError] = useState('')
  const set = (key, value) => setData(prev => ({ ...prev, [key]: value }))
  const attrs = key => ({ value: data[key] ?? '', onChange: e => set(key, e.target.value) })
  const fixed = task && (task.completed || state.clock?.taskId === task.id)
  function save(e) {
    e.preventDefault()
    if (!data.title.trim()) return setError('Enter a title.')
    if (data.url) {
      try { normalized(data.url) } catch { return setError('Use an HTTP or HTTPS URL.') }
    }
    const id = task?.id ?? crypto.randomUUID()
    const seen = new Set([id])
    let parent = data.requires
    while (parent) {
      if (seen.has(parent)) return setError('Choose a prerequisite that does not depend on this task.')
      seen.add(parent)
      parent = schedule.byId.get(parent)?.requires
    }
    const values = { title: data.title.trim(), priority: data.priority, minutes: +data.minutes, topic: data.topic,
      deadline: data.deadline, url: data.url, notes: data.notes, split: !!data.split, requires: data.requires }
    // Inherit template defaults on future track switches unless explicitly edited.
    const changes = Object.fromEntries(Object.entries(values).filter(([key, value]) => !task || value !== task[key]))
    const moving = !task || (data.date && task.date !== data.date)
    if (!task) Object.assign(changes, { custom: true, order: Date.now(), problem: data.problem })
    if (moving || task?.pinned) Object.assign(changes, { pinned: true, date: data.date })
    updateTask(id, changes, { moving: moving ? id : undefined })
    edit(null)
  }
  return <Modal title={task ? 'Edit task' : 'Add task'} close={() => edit(null)}>
    <form className="stack" onSubmit={save}>
      <label>Title<input {...attrs('title')} required maxLength="200" /></label>
      <div className="grid compact">
        <label>Study date<input {...attrs('date')} type="date" min="1900-01-01" max="9997-12-31" disabled={fixed} required={!!task?.date || !task} /></label>
        <label>Priority<select {...attrs('priority')}>{['High','Medium','Low'].map(p => <option key={p}>{p}</option>)}</select></label>
        <label>Estimated minutes<input {...attrs('minutes')} required type="number" min="1" max="1440" disabled={fixed} /></label>
        <label>Deadline (optional)<input {...attrs('deadline')} type="date" min="1900-01-01" max="9998-12-31" /></label>
      </div>
      <label>Topic<select {...attrs('topic')}><option value="">Personal</option>
        {Object.values(catalog.topics).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select></label>
      <label>Prerequisite<select {...attrs('requires')}><option value="">None</option>
        {schedule.tasks.filter(t => t.id !== task?.id && (t.id === data.requires || t.date === data.date || t.custom)).map(t =>
          <option key={t.id} value={t.id}>{t.title} · {t.date}</option>)}
      </select></label>
      <label>Notes<textarea {...attrs('notes')} /></label>
      <label>Resource URL<input {...attrs('url')} type="url" /></label>
      <Box checked={data.split} change={() => set('split', !data.split)}>Allow splitting across study blocks</Box>
      <small>Personal and explicitly moved tasks stay pinned to their date.</small>
      {error && <p role="alert">{error}</p>}
      <div className="row between">
        <button className="primary">Save task</button>
        {task && <button type="button" disabled={state.clock?.taskId === task.id} onClick={() => archive(task.id)}><Archive size={16} />Archive</button>}
      </div>
    </form>
  </Modal>
}

function Start({ task }) {
  const { state, timer, focusTask } = useStudy()
  const running = state.clock
  function start() {
    if (!running) timer('start', task.id)
    focusTask(true)
  }
  return <button className="primary start" type="button" onClick={start}>
    <Play size={15} />{running ? 'Open focus' : 'Start focus'}
  </button>
}

function TaskRow({ task, first, overdue, hidden }) {
  const { schedule, edit, studyTask, complete, date } = useStudy()
  const b = blocks.indexOf(task.block)
  const Icon = task.review ? Repeat2 : icons[b] || BookOpen
  const blocked = schedule.blocked(task)
  const parts = task.parts.filter(p => p.date === date)
  const part = parts[0] ?? task.parts[0]
  const minutes = parts.reduce((n, p) => n + p.minutes, 0)
  const details = task.review ? `${task.mode === 'adaptive' ? 'Adaptive recall' : `Recall ${task.review}`} · Due ${pretty(task.due)}` :
    task.summary || task.objective || task.notes
  const blind = task.mode === 'adaptive' && !task.completed
  return <div className={`task-row ${first ? 'next-task' : ''}`} data-task={task.id} hidden={hidden}>
    <div className="row task-top">
      <button className="task-open" onClick={() => blind && !blocked ? complete(task) : studyTask(task.id)}>
        <span className={`tile ${colors[b] ?? 'violet'}`}><Icon /></span>
        <span><strong>{task.title}</strong>
          {details && <small>{details}</small>}
        </span>
      </button>
      <button className="icon" aria-label={`Edit ${task.title}`} onClick={() => edit(task)}><Pencil size={16} /></button>
      {!blind && <Box checked={task.completed} disabled={!!blocked && !task.completed}
        label={`Mark ${task.title} complete`} change={() => complete(task)} />}
    </div>
    <div className="task-meta row wrap">
      <span className={`priority ${task.priority}`}>{task.priority}</span>
      <span>{minutes && minutes !== task.minutes ? `${minutes} of ` : ''}{task.minutes} min</span>
      {part && !part.overflow && !task.custom && <span>{timeLabel(windows[part.block][0])} block</span>}
      {task.parts.some(p => p.overflow) && <span className="danger">Over capacity · shorten or split</span>}
      {overdue && <span>{task.date ? `Scheduled ${pretty(task.date)}` : 'Needs a study date'}</span>}
      {task.deadline && <span>Due {pretty(task.deadline)}</span>}
      {task.pinned && <span>Pinned</span>}
      {task.completed && <button onClick={() => complete(task)}>Reopen · done {pretty(task.completed)}</button>}
      {first && <Start task={task} />}
    </div>
    {blocked && !task.completed && <small>Blocked until you finish: {blocked}</small>}
  </div>
}

export function TaskList({ compact = false }) {
  const { state, schedule, date, today, edit } = useStudy()
  const [expanded, setExpanded] = useState(false)
  const day = schedule.days[date] ?? []
  const overdue = date === today ? schedule.tasks.filter(t => !t.completed &&
    (t.parts.at(-1)?.date < today || (t.deadline && t.deadline < today))).sort(compare) : []
  const pending = day.filter(t => !t.completed && !overdue.includes(t))
  const done = day.filter(t => t.completed)
  const first = [...pending, ...overdue].sort(compare).find(t => !schedule.blocked(t))
  const lateFirst = overdue.includes(first)
  const available = eligible(state.rules, date) ? capacity(state.rules).minutes : 0
  const scheduled = day.flatMap(t => t.parts).filter(p => p.date === date).reduce((n, p) => n + p.minutes, 0)
  const row = t => <TaskRow key={t.id} task={t} first={first === t} overdue={overdue.includes(t)} hidden={!!t.completed && !expanded} />
  const rows = pending.map(row)
  if (done.length) {
    rows.push(<button key="toggle" className="text-task" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      Completed ({done.length})</button>, ...done.map(row))
  }
  const lateRows = overdue.length > 0 && <details open className="overdue"><summary>Overdue ({overdue.length})</summary>{overdue.map(row)}</details>
  return <Panel title={date === today ? 'Today’s schedule' : `${pretty(date)} schedule`} icon={Clock3}
    className="task-list" action={<span className="pill">{done.length} of {day.length} done</span>}>
    <div className="budget row between wrap"><span>{scheduled} / {available} min available</span>
      <span className={scheduled > available ? 'danger' : ''}>{Math.abs(available - scheduled)} min {scheduled > available ? 'over' : 'free'}</span>
    </div>
    {lateFirst && lateRows}
    {rows}
    {!lateFirst && lateRows}
    {!day.length && <p>{available ? 'No tasks scheduled.' : 'Rest day. Catch up only if you choose.'} <button onClick={() => edit({ date })}>Plan a task</button></p>}
    {!compact && <small className="protected">Protected break 5:30–5:45 PM · Dinner 7:45–8:30 PM</small>}
  </Panel>
}

function Notes({ id }) {
  const { state, updateTask } = useStudy()
  return <label>Study notes<textarea value={state.tasks[id]?.notes ?? ''} onChange={e => updateTask(id, { notes: e.target.value })} /></label>
}

export function CacheNote() {
  const { state, patch, catalog } = useStudy()
  const name = catalog.topics.cache.master
  const topic = state.topics[name] ?? { steps: [], reviews: [] }
  return <label>Shared caching trade-off<textarea value={topic.note ?? ''} onChange={e =>
    patch({ topics: { ...state.topics, [name]: { ...topic, note: e.target.value } } })} /></label>
}

export function StudyMode() {
  const { study, studyTask, schedule, catalog, plan, edit, complete, projectPaths, setDate } = useStudy()
  const task = schedule.byId.get(study)
  if (!task) return null
  const master = catalog.topics[task.topic]?.master
  const blocked = schedule.blocked(task)
  const project = plan.projects.findIndex(p => p.start <= task.week && p.end >= task.week)
  return <Modal title="Study mode" close={() => studyTask(null)}>
    <h3>{task.title}</h3>
    <p>{task.objective ?? task.summary ?? catalog.topics[task.topic]?.exercise}</p>
    {task.related && <p>Unified exercise: {task.related}</p>}
    <div className="row wrap">
      {!blocked && !task.completed && <Start task={task} />}
      <button onClick={() => edit(task)}>Edit task</button>
      <button disabled={!!blocked && !task.completed} onClick={() => { complete(task); studyTask(null) }}>
        {task.completed ? 'Reopen' : task.mode === 'adaptive' ? 'Blind retry' : 'Complete task'}</button>
      {task.original && !blocked && !task.completed && task.mode !== 'adaptive' &&
        <a className="btn" href={blindLink({ problem: task.problems[0], id: task.original })}>Blind retry</a>}
    </div>
    {blocked && <p>First complete {blocked}.</p>}
    {task.url && <a target="_blank" rel="noreferrer" href={task.url}>Open resource</a>}
    {task.original && <a href={`#practice/attempt/${encodeURIComponent(task.original)}`}>Original attempt and notes</a>}
    {master && <TopicGuide key={task.id} topic={task.topic} assigned={task.problems} />}
    {['S1','S2','sql'].includes(task.topic) && <a href="#practice/sql">Practise SQL with changing data</a>}
    {task.problems.filter(id => catalog.problems[id].topic !== task.topic).map(id =>
      <a href={catalog.problems[id].practice} key={id} onClick={() => studyTask(null)}>
      Practice in Java: {catalog.problems[id].title}</a>)}
    {task.parts.length > 1 && <div>{task.parts.map((p, i) => <small key={i}>
      {pretty(p.date)} · {p.overflow ? 'Over capacity' : timeLabel(windows[p.block][0])} · {p.minutes} min
    </small>)}</div>}
    {project >= 0 && <div className="row wrap">
      <a href={`#${projectPaths[project]}`}>{plan.projects[project].name} demo</a>
      <a href="#assessment" onClick={() => task.date && setDate(task.date)}>Week {task.week} assessment</a>
    </div>}
    <Notes id={study} />
    {task.topic === 'cache' && <CacheNote />}
    {master && <a href={`#topics/${task.topic}`} onClick={() => studyTask(null)}>Topic progress and recall</a>}
  </Modal>
}

export function Countdown({ clock }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (clock.paused != null) return
    const interval = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(interval)
  }, [clock.deadline, clock.paused])
  const seconds = Math.ceil(left(clock, now) / 1000)
  return <strong role="timer">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</strong>
}

function Controls({ clock }) {
  const { timer, focusTask } = useStudy()
  const action = name => timer(name, clock.taskId, clock.phase, clock.id)
  return <div className="row wrap controls">
    {clock.waiting ? <button className="primary" onClick={() => action('next')}>Start {phaseName[clock.next].toLowerCase()}</button> : <>
      <button onClick={() => action(clock.paused == null ? 'pause' : 'resume')}>{clock.paused == null ? 'Pause' : 'Resume'}</button>
      <button onClick={() => action('reset')}>Reset</button>
      <button onClick={() => action('finish')}>{['short','long'].includes(clock.phase) ? 'Skip break' : 'Finish early'}</button>
    </>}
    <button onClick={() => { action('stop'); focusTask(false) }}>End session</button>
  </div>
}

export function FocusMode() {
  const { state, schedule, focusTask } = useStudy()
  const c = state.clock
  if (!c) return null
  const task = schedule.byId.get(c.taskId)
  return <Modal title="Focus mode" close={() => focusTask(false)} full>
    <div className="focus-inner stack">
      <h2>{task?.title ?? 'Timed assessment'}</h2>
      <p>{task?.objective || task?.summary}</p>
      <div className="focus-time">{phaseName[c.phase]}{c.waiting ? ' ended' : c.paused != null ? ' paused' : ''}
        <Countdown clock={c} />
      </div>
      <Controls clock={c} />
      <Notes id={c.taskId} />
      <button onClick={() => focusTask(false)}>Exit focus</button>
    </div>
  </Modal>
}

export function TimerDock() {
  const { state, timer, focus, focusTask, page, schedule } = useStudy()
  const c = state.clock
  useEffect(() => {
    if (!c || c.paused != null) return
    const id = setTimeout(() => timer('elapsed', c.taskId, c.phase, c.id), Math.max(0, c.deadline - Date.now()))
    return () => clearTimeout(id)
  }, [c?.id, c?.deadline, c?.paused])
  if (!c || focus || (page === 'assessment' && c.phase === 'assessment' && !c.waiting)) return null
  if (c.phase === 'rehearsal') return <div className="timer-dock row wrap">
    <a className="btn" href={`#projects/${c.taskId.slice(6)}`}>Rehearsal <Countdown clock={c} /></a>
    <button onClick={() => timer('finish')}>Finish rehearsal</button>
  </div>
  return <div className="timer-dock row wrap">
    <button onClick={() => focusTask(true)}><Timer size={16} />{schedule.byId.get(c.taskId)?.title ?? phaseName[c.phase]}
      {c.waiting ? ' · Interval ended' : <Countdown clock={c} />}</button>
    {c.waiting && <Controls clock={c} />}
  </div>
}
