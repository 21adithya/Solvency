import { useEffect, useState } from 'react'
import {
  ArrowUpRight, ArrowRight, BookOpen, CheckCircle2, CodeXml, Download, FolderKanban, GitBranch,
  GraduationCap, Layers3, ListChecks, MessagesSquare, Repeat2, Timer, Check
} from 'lucide-react'
import { labs } from './curriculum.js'
import { workshops } from './workshops.js'
import { fullDate, hours, pretty, rounded, stats, toggle } from './plan.js'
import { decode, download, placementBackupKey, previousKey, upgrade } from './store.js'
import { logValues } from './time.js'
import { blindLink, outcomes, resultOf } from './recall.js'
import { previewMode } from './schedule.js'
import { ScheduleForm, TrackList } from './Planner.jsx'
import { TopicGuide, LinkAudit } from './Tasks.jsx'
import { Goal } from './Overview.jsx'
import { StoryBank, StoryEditor } from './Stories.jsx'
import { account, connected, signOut, workspaceStorage } from './cloud.js'
import { Box, Meter, Modal, Panel, useStudy } from './ui.jsx'

export function Roadmap() {
  const { plan, state, week, setDate, today, schedule, studyTask, learningWeek, catalog } = useStudy()
  const [open, setOpen] = useState(week >= 1 && week <= 24 ? week : 1)
  return <div className="stack">
    <TrackList />
    {state.rules.tracks.includes('unified') && plan.weeks.map(({ number, dsa, dev, cs }) => {
      const [title, build, interview, ...tasks] = labs[number - 1]
      const dates = schedule.weeks[number - 1].filter(Boolean).sort()
      const entry = state.weeks[number]
      const complete = entry?.checks?.length === 5 && entry?.mastery?.length === 4
      return <section className={`panel roadmap ${open === number ? 'selected' : ''}`} key={number}>
        <button className="road-head" aria-expanded={open === number} onClick={() => setOpen(open === number ? null : number)}>
          <span className="pill">Week {number}</span>
          <strong>{title}</strong>
          {complete && <CheckCircle2 aria-label="Completed" className="success" />}
          {dates.length > 0 && number === learningWeek(today) && <span className="tag">Current</span>}
          <small>{dates.length ? `${pretty(dates[0])} – ${pretty(dates.at(-1))}` : 'Not scheduled'}</small>
        </button>
        {open === number && <div className="stack roadmap-body">
          <dl>
            <dt>DSA in Java</dt><dd>{dsa}</dd>
            <dt>Development</dt><dd>{dev}</dd>
            <dt>CS & design</dt><dd>{cs}</dd>
            <dt>Project demo</dt><dd>{build}</dd>
            <dt>Interview</dt><dd>{interview}</dd>
          </dl>
          <h3>Daily practice</h3>
          {tasks.map((task, i) => {
            const date = schedule.weeks[number - 1][i]
            return <div key={i}>
            <a className="day-link" href={date ? '#overview' : '#calendar'} onClick={() => date && setDate(date)}>
              <strong>{date ? pretty(date) : `Day ${i + 1}`}</strong>
              <span>{task.replace('|', ' • ')}
                {i < 6 && <small>{workshops[number - 1].build[i] ?? build}</small>}
              </span><ArrowRight size={16} />
            </a>
            <div className="row wrap">{catalog.unified.filter(t => t.week === number && t.index === i)
              .map(t => schedule.byId.get(t.id)).filter(Boolean).map(t =>
              <button key={t.id} className="road-task" onClick={() => studyTask(t.id)}>{t.completed && '✓ '}{t.title}{t.date && t.date !== date ? ` · ${pretty(t.date)}` : ''}</button>)}</div>
            </div>
          })}
          {dates.length > 0 && <a className="text-link" href="#assessment" onClick={() => setDate(dates.at(-1))}>Review week {number}<ArrowRight size={16} /></a>}
        </div>}
      </section>
    })}
  </div>
}

function TopicDetails({ name, selected, children }) {
  const [open, setOpen] = useState(selected)
  return <details open={open} onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>{name}</summary>
    {open && children}
  </details>
}

export function Topics() {
  const { plan, state, patch, date, catalog, route, schedule, studyTask } = useStudy()
  const selected = catalog.topics[route.split('/')[1]]?.master
  const [query, search] = useState(selected ?? '')
  const filtered = plan.topics.map(g => ({ ...g, items: g.items.filter(t => `${g.title} ${t}`.toLowerCase().includes(query.toLowerCase())) }))
  return <div className="stack large">
    <label>Search topics<input type="search" value={query} onChange={e => search(e.target.value)} placeholder="Try graphs or caching" /></label>
    <p>Expand a topic for guidance, videos and practice. Mark it learned to schedule reviews 1, 3, 7, 14 and 30 days after {pretty(date)}.</p>
    {filtered.every(g => !g.items.length) && <p>No matching topics. Try another keyword.</p>}
    {filtered.filter(g => g.items.length).map(g => <Panel key={g.title} title={g.title} action={<span className="pill">
      {g.items.filter(t => state.topics[t]?.learned).length} / {g.items.length}
    </span>}>
      {g.items.map(name => {
        const topic = state.topics[name] ?? { steps: [], reviews: [] }
        const scheduled = schedule.days[date]?.filter(t => catalog.masters[name].includes(t.topic)) ?? []
        const update = changes => {
          const learned = 'learned' in changes
          const tasks = { ...state.tasks }
          if (learned && !(catalog.masters[name].includes('cache') && state.attempts.some(a => a.problem === 'cache' && resultOf(a)))) {
            for (const id of Object.keys(tasks)) if (id.startsWith(`topic:${catalog.masters[name][0]}:review:`)) delete tasks[id]
          }
          patch({ ...(learned && { tasks }), topics: { ...state.topics, [name]: { ...topic, ...changes } } }, learned)
        }
        return <div className="topic" key={name}>
          <Box label={`Learned: ${name}`} checked={topic.learned}
            change={() => update({ learned: topic.learned ? undefined : date, reviews: [] })} />
          <TopicDetails name={name} selected={selected === name}>
            <div className="stack detail">
              {scheduled.map(t => <button key={t.id} className="text-task" onClick={() => studyTask(t.id)}>
                {t.completed ? 'Completed' : 'Study'} · {pretty(date)} · {t.title}</button>)}
              {catalog.masters[name].map(id => <TopicGuide key={id} topic={id} />)}
              <label>Explanation, exercises and mistakes<textarea value={topic.note ?? ''} onChange={e => update({ note: e.target.value })} /></label>
              {topic.learned && <small>Learned {fullDate(topic.learned)}. {topic.reviews.length} of 5 revisions complete.</small>}
            </div>
          </TopicDetails>
        </div>
      })}
    </Panel>)}
  </div>
}

function ReviewMode() {
  const { state, catalog, today, switchReviews } = useStudy()
  const [open, setOpen] = useState(false)
  const adaptive = state.reviewMode === 'adaptive'
  const target = adaptive ? 'fixed' : 'adaptive'
  const preview = open && previewMode(state, catalog, today, target)
  const close = () => setOpen(false)
  return <Panel title={adaptive ? 'Adaptive reviews' : 'Fixed reviews'}
    action={<button onClick={() => setOpen(true)}>Preview {target} reviews</button>}>
    <p>{adaptive ? 'Your latest result sets one next review per problem. Topic checklists keep their fixed dates.' :
      'Review a solution after 1, 3, 7, 14 and 30 days. Use adaptive reviews to space retries by result.'}</p>
    {open && <Modal title="Review schedule preview" close={close}>
      <p>{adaptive ? 'Fixed reviews follow the first solution at +1, +3, +7, +14 and +30 days.' :
        'Adaptive reviews use your last graded result. No recall: 1 day. Complete solution: 2 days. Hint: 3 days. Independent: 7 days. Two consecutive independent reviews: 14 days. Three or more: 30 days.'}</p>
      <strong>{preview.before.length} pending problem reviews → {preview.after.length}</strong>
      <p>Completed work, personal tasks and topic reviews stay in place. Finish any due, pinned or started reviews before the new mode takes over for that problem.</p>
      <div className="preview-list">
        {preview.before.filter(t => !preview.after.some(a => a.id === t.id)).map(t =>
          <p key={t.id}>Remove {t.date || 'unscheduled'} · {t.title}</p>)}
        {preview.after.map(t => <p key={t.id}>
          {preview.changes.keptReviews.includes(t.id) ? 'Keep' : 'Schedule'} {t.date || 'when space is available'} · {t.title}
          {' '}({t.mode}, due {t.due})</p>)}
        {preview.problems.map(p => <p key={p.id} className="danger">{p.title}: {p.reason} · {p.minutes} min</p>)}
      </div>
      <div className="row wrap">
        <button className="primary" onClick={() => { switchReviews(preview.changes); close() }}>Apply {target} reviews</button>
        <button onClick={close}>Cancel</button>
      </div>
    </Modal>}
  </Panel>
}

export function Revision() {
  const { schedule, complete, date, studyTask } = useStudy()
  const all = schedule.tasks.filter(t => t.review)
    .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'))
  const groups = { 'Due now': all.filter(t => !t.completed && t.date <= date), Upcoming: all.filter(t => t.date > date && !t.completed),
    Completed: all.filter(t => t.completed) }
  if (all.some(t => !t.date && !t.completed)) groups['Needs capacity'] = all.filter(t => !t.date && !t.completed)
  return <div className="stack large">
    <ReviewMode />
    <p>Explain the approach from memory, then check your notes. <a href="#topics">Manage topics</a></p>
    {Object.entries(groups).map(([title, items]) => <Panel key={title} title={title} icon={Repeat2} action={<b className="pill">{items.length}</b>}>
      {!items.length && <p>{title === 'Due now' ? 'You’re caught up for this date.' : 'No reviews here yet.'}</p>}
      {items.map(task => {
        return <div key={task.id} className="list-row">
          <div><button className="text-task" onClick={() => studyTask(task.id)}>{task.title}</button>
            <small>Recall {task.review} · {task.mode} · +{task.offset} days
              {task.date && ` • ${pretty(task.date, { dateStyle: 'medium' })}`}</small>
            {(task.due !== task.date || (!task.completed && task.due < date)) && <small>
              {task.due < date && !task.completed ? 'Overdue since' : 'Due'} {task.due}</small>}
            {task.completed && <small>Completed {task.completed}</small>}
            {!task.completed && schedule.blocked(task) && <small>First complete {schedule.blocked(task)}</small>}
          </div>
          <div className="row wrap">
            {task.original && !task.completed && task.date <= date && !schedule.blocked(task) &&
              <a className="btn primary" href={blindLink({ problem: task.problems[0], id: task.original })}>Blind retry</a>}
            {(task.completed || (task.mode === 'fixed' && task.date <= date)) && <button disabled={!task.completed && !!schedule.blocked(task)}
              onClick={() => complete(task)}>{task.completed ? 'Undo' : 'Reviewed'}</button>}
            {!task.date && <a href="#calendar">Adjust availability</a>}
          </div>
        </div>
      })}
    </Panel>)}
  </div>
}

export function Projects() {
  const { plan, state, patch, projectPaths, today, route } = useStudy()
  const id = route.split('/')[1]
  const [project,item] = /^\d+-\d+$/.test(id) ? id.split('-').map(Number) : []
  const milestone = plan.projects[project]?.items[item]
  return <div className="stack large">
    <StoryBank />
    <div className="grid">
    {plan.projects.map(({ name, items, start, end }, i) => <Panel key={name} className="project-panel">
      <div className="row between"><span className="pill">Weeks {start}–{end}</span>
        <small>{items.filter(t => state.features.includes(t)).length} / {items.length} milestones</small>
      </div>
      <h2>{name}</h2>
      {items.map((t,j) => <div key={t}><Box checked={state.features.includes(t)}
        change={() => patch({ features: toggle(state.features, t), featureDates: {
          ...state.featureDates, [t]: state.features.includes(t) ? undefined : today
        } })}>{t}{state.featureDates[t] ? ` · ${pretty(state.featureDates[t])}` : ''}</Box>
        <a className="text-link" href={`#projects/${i}-${j}`}>Prepare interview story</a></div>)}
      <a className="btn primary" href={`#${projectPaths[i]}`}>Open project<ArrowUpRight size={17} /></a>
    </Panel>)}
    </div>
    {milestone && <StoryEditor id={id} project={project} milestone={milestone} />}
  </div>
}

export function Resources() {
  const { plan } = useStudy()
  return <div className="stack large">
    <Panel title="Learning resources" icon={BookOpen}>
      {plan.resources.map(r => <a key={r.name} className="list-row" href={r.url} target="_blank" rel="noreferrer">
        <span><strong>{r.name}</strong><small>{r.purpose}</small></span><ArrowUpRight size={18} />
      </a>)}
      <a className="list-row" href="/taskflow-v1.html">
        <span><strong>TaskFlow DOM exercise</strong><small>Build and save tasks before the React migration.</small></span><ArrowRight size={18} />
      </a>
    </Panel>
    <LinkAudit />
    <div className="grid">
      <Panel title="Learning method"><ol>{plan.method.map(t => <li key={t}>{t}</li>)}</ol></Panel>
      <Panel title="Worked plan: caching"><ul>{plan.example.map(t => <li key={t}>{t}</li>)}</ul></Panel>
    </div>
    <Panel title="Java practice rules"><ul>{plan.rules.map(t => <li key={t}>{t}</li>)}</ul></Panel>
    <Panel title="Java 21 reference lab">
      <p>Try the exercise first. Download all three files into one folder. Compile with <code>javac *.java</code> and run <code>java -ea PracticeTest</code>.</p>
      <div className="row wrap">{['Algorithms', 'Designs', 'PracticeTest'].map(name =>
        <a className="btn" key={name} download href={`/java/${name}.java`}><Download size={16} />{name}.java</a>)}</div>
    </Panel>
    <Panel title="Daily schedule">
      {plan.schedule.map(([time, task]) => <div className="list-row" key={time}><strong>{time}</strong><span>{task}</span></div>)}
      <p>Study Monday through Saturday. Keep Sunday light for rest, revision and unfinished work.</p>
    </Panel>
  </div>
}

export function Progress() {
  const { state, plan, setDate, schedule, streak, measured, learningWeek } = useStudy()
  const all = stats(state, null, plan.projects)
  const icons = [CodeXml, FolderKanban, GitBranch, Layers3, MessagesSquare, Timer]
  const values = [all.attempts, all.projects, all.lld, all.hld, all.mocks, all.hours]
  return <div className="stack large">
    <Panel title="Study history">
      <div className="row between wrap">
        <strong>Current streak: {streak.current} days</strong><strong>Longest: {streak.longest} days</strong>
        <strong>{all.unique} unique solves</strong><strong>{rounded(Object.values(measured).reduce((n, v) => n + v, 0))} min measured</strong>
      </div>
      <p>Aim for 19 attempts each week (450 ÷ 24 = 18.75). Reviews count as attempts, not new solves. The 42 weekly hours and 1,008 total hours are scheduled capacity before Pomodoro breaks. Block estimates and manual hours are separate from measured time.</p>
      <a href="#practice/mistakes">Independent solves, delayed recall and mistake trends</a>
    </Panel>
    <div className="grid">
      <Panel title="Final targets" icon={GraduationCap}>
        {plan.targets.map(([name, target], i) => <Goal key={name} title={name} icon={icons[i]} value={values[i]}
          max={[450, 4, 15, 20, 15, 1008][i]} unit={i === 5 ? ' h' : i === 1 ? ' (aim 3–4)' : target.includes('+') ? '+' : ''}
          color={['blue','violet','teal'][i % 3]} />)}
      </Panel>
      <Panel title="Topics learned" icon={ListChecks}>
        {plan.topics.map((g, i) => <Goal key={g.title} title={g.title} icon={Check}
          value={g.items.filter(t => state.topics[t]?.learned).length} max={g.items.length} color={['teal','blue','violet'][i % 3]} />)}
      </Panel>
    </div>
    <Panel title="Week by week">
      {plan.weeks.map(({ number }) => {
        const totals = stats(state, number, plan.projects, learningWeek)
        const target = schedule.weeks[number - 1].filter(Boolean).at(-1)
        return <a className="list-row" key={number} href={target ? '#assessment' : '#roadmap'} onClick={() => target && setDate(target)}>
          <span>Week {number}<small>{labs[number - 1][0]}</small></span>
          <span>{totals.hours} h • {totals.attempts} attempts<small>{state.weeks[number]?.checks?.length ?? 0} / 5 review tasks</small></span>
        </a>
      })}
    </Panel>
  </div>
}

export function History() {
  const { state, date, setDate, log, plan, measured, schedule } = useStudy()
  const entries = [...new Set([...Object.keys(state.days), ...Object.keys(measured), ...Object.values(state.featureDates),
    ...state.attempts.map(a => a.date), ...schedule.history.map(t => t.completed),
    ...Object.values(state.cases).filter(c => c.done).map(c => c.date)].filter(Boolean))].sort().reverse()
  return <div className="stack">
    <Panel title="Daily entries" icon={BookOpen} action={<button onClick={log}>Edit selected day</button>}>
      {!entries.length && <p>Complete a session or log progress to begin your journal.</p>}
      {entries.map(key => {
        const day = state.days[key] ?? {}
        const auto = logValues(state, schedule, key)
        const completed = schedule.history.filter(t => t.completed === key)
        return <details className="history" key={key} open={date === key}>
          <summary>{fullDate(key)} • {hours(day)} h logged • {measured[key] ?? 0} min measured</summary>
          {completed.map(t => <p key={t.id}>✓ {t.title}{t.date && ` · planned ${pretty(t.date)}`}{t.archived && ' · archived'}</p>)}
          {state.attempts.filter(a => a.date === key).map(a => <p key={a.id}>
            <a href={`#practice/attempt/${encodeURIComponent(a.id)}`}>{a.title}</a>
            {a.blind && ' · Blind'} · {outcomes[resultOf(a)] || 'Not graded'}{a.tags?.length ? ` · ${a.tags.join(', ')}` : ''}
          </p>)}
          <dl>{plan.fields.map((field, i) => <div key={field}>
            <dt>{(day.checked ? day.checked.includes(i) : auto[i]) ? '✓ ' : ''}{field}</dt>
            <dd>{(day.edited?.includes(i) ? day.notes[i] : day.notes?.[i] || auto[i]) || '—'}</dd>
          </div>)}</dl>
          <p>Blockers: {day.blockers || '—'}</p><p>Next: {day.priorities || '—'}</p>
          <button onClick={() => { setDate(key); log() }}>Edit entry</button>
        </details>
      })}
    </Panel>
  </div>
}

function CloudSettings() {
  const [enabled, enable] = useState(connected())
  useEffect(() => {
    if (!connected()) fetch('/api/workspace-enabled').then(r => r.json()).then(r => enable(r.cloud)).catch(() => {})
  }, [])
  if (!enabled) return null
  const current = account()
  return <Panel title="Cloud workspace">
    {!current ? <p><a href="#campus">Sign in or create an account</a> to sync this planner with Aiven PostgreSQL.</p> : <>
      <p>{current.user.email} · {connected() ? 'Saving to Aiven PostgreSQL. Reload to see changes from another device.' :
        'Signed in for projects. Your planner syncs automatically when cloud mode is enabled.'}</p>
      <button onClick={signOut}>Sign out</button>
    </>}
  </Panel>
}

export function Settings() {
  const { state, patch, restore, catalog } = useStudy()
  const [hasBackup] = useState(() => {
    try { return !!workspaceStorage.getItem(placementBackupKey) } catch { return false }
  })
  const [status, setStatus] = useState('')
  const [revision, reset] = useState(0)
  async function importData(file, previous) {
    if (!file && !previous) return
    try {
      const raw = previous ? workspaceStorage.getItem(previous) : await file.text()
      const parsed = decode(raw)
      const next = upgrade(parsed, catalog)
      const preview = `Version ${parsed.version} · Start ${next.start}\n${next.attempts.length} attempts · ${Object.keys(next.days).length} logs · ${Object.keys(next.sessions).length} sessions · ${Object.keys(next.slots).length} tasks\n${next.reviewMode} reviews · ${next.companies?.length ?? 0} companies · ${Object.keys(next.drafts ?? {}).length} drafts`
      if (!confirm(`${preview}\nReplace ${connected() ? 'cloud' : 'this browser’s'} study data? The current version will be available for rollback.`)) return
      if (!restore(next)) return setStatus('Storage unavailable. Export a backup before retrying.')
      reset(v => v + 1)
      setStatus('Study data restored.')
    } catch { setStatus('Invalid Project Z backup. Choose a valid exported JSON file.') }
  }
  return <div className="stack large">
    <Panel title="Appearance">
      <label>Theme<select value={state.theme} onChange={e => patch({ theme: e.target.value })}>
        <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
      </select></label>
      <div className="amoled-option">
        <Box checked={!!state.amoled} change={() => patch({ amoled: !state.amoled })}>AMOLED black</Box>
      </div>
      <a href="#profile">Manage external profiles</a>
    </Panel>
    <ReviewMode />
    <Panel title="Study dates">
      <ScheduleForm key={revision} />
    </Panel>
    <CloudSettings />
    <Panel title="Study data">
      <p>{connected() ? 'This export includes planner data only.' : 'Progress saves in this browser. Export a backup before switching devices.'}</p>
      <button onClick={() => download(JSON.stringify(state, null, 2))}><Download size={18} />Export backup</button>
      <label>Restore from JSON<input type="file" accept="application/json,.json" onChange={e => { importData(e.target.files[0]); e.target.value = '' }} /></label>
      <button onClick={() => importData(null, previousKey)}>Roll back last restore</button>
      {hasBackup && <button onClick={() => importData(null, placementBackupKey)}>Restore pre-placement backup</button>}
    </Panel>
    {status && <p role="status">{status}</p>}
  </div>
}
