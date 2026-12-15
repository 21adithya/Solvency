import { ArrowRight, CalendarRange, CircleCheck, CodeXml, Layers3, Target, ChevronRight, Repeat2, ListTodo, Timer } from 'lucide-react'
import { fullDate, pretty, shift, toggle, weekday, rounded } from './plan.js'
import { logValues, workByDate } from './time.js'
import { connected } from './cloud.js'
import { labs } from './curriculum.js'
import { Box, Fields, Meter, Modal, Panel, useStudy } from './ui.jsx'
import { TaskList } from './Tasks.jsx'
import { eligible, presets } from './schedule.js'
import { blindLink, newest, resultOf } from './recall.js'

export function DailyLog({ close }) {
  const { plan, date, day, updateDay, state, schedule, error, locked, retry } = useStudy()
  const defaults = logValues(state, schedule, date)
  const actual = workByDate(state)[date] ?? 0
  const checked = day.checked ?? defaults.flatMap((value, i) => value ? [i] : [])
  return <Modal title="Log progress" close={close}>
    <div className="row between wrap"><p>{fullDate(date)}</p>
      {error || locked ? <button onClick={retry}>Retry saving</button> : <small role="status">{connected() ? 'Cloud autosave enabled' : 'Saved locally'}</small>}
    </div>
    <form className="stack" onSubmit={e => { e.preventDefault(); close() }}>
      {plan.fields.map((field, i) => <div key={field} className="log-field">
        <Box checked={checked.includes(i)} label={`Completed: ${field}`} change={() => updateDay({ checked: toggle(checked, i) })} />
        <label>{field}
          <input value={day.edited?.includes(i) ? day.notes[i] : day.notes?.[i] || defaults[i]} onChange={e => updateDay({
            edited: [...new Set([...(day.edited ?? []), i])],
            notes: plan.fields.map((_, j) => i === j ? e.target.value : day.notes?.[j] ?? '')
          })} />
        </label>
      </div>)}
      <small>{actual} min measured. Use <a href="#practice">Practice</a> to record individual problems.</small>
      <label>Focused hours
        <input type="number" min="0" max="24" step="0.01" placeholder={`${rounded(actual / 60)} measured`}
          value={day.hours ?? ''} onChange={e => { if (e.target.validity.valid) updateDay({ hours: e.target.value === '' ? undefined : +e.target.value }) }} />
      </label>
      <Fields object={day} update={updateDay} fields={{ blockers: 'Mistakes and blockers', priorities: 'Tomorrow’s priorities' }} />
      <button className="primary">Save progress</button>
    </form>
  </Modal>
}

function WeekBanner() {
  const { date, week, schedule, state } = useStudy()
  const task = schedule.days[date]?.find(t => !['personal','review','unified'].includes(t.track))
  const sequence = task ? schedule.tasks.filter(t => t.track === task.track).map(t => t.date).filter(Boolean).sort() :
    schedule.weeks[week - 1]?.filter(Boolean) ?? []
  const unified = state.rules.tracks.includes('unified') && labs[week - 1]
  const label = task ? presets[task.track] : unified ? `Week ${week} of 24` : pretty(date, { weekday: 'long' })
  return <section className="summit">
    <div className="row week-line wrap"><b>{label}</b>
      {sequence.length > 0 && <span>{pretty(sequence[0])} – {pretty(sequence.at(-1))}</span>}
    </div>
    <h2>{task?.title ?? (unified ? unified[0] : 'Your study plan')}</h2>
    <a href="#roadmap" className="week-link">View roadmap <ArrowRight size={17} /></a>
  </section>
}

export function OffPlan() {
  const { week, state, setDate, schedule } = useStudy()
  return <Panel title={week < 1 ? 'Your plan starts soon' : 'Outside the unified roadmap'}>
    <p>Study starts {fullDate(state.start)}. Practice and revision remain available.</p>
    <button onClick={() => setDate(week < 1 || !schedule.finish ? state.start : schedule.finish)}>Go to schedule</button>
  </Panel>
}

export function Goal({ icon: Icon, title, value, max, unit, color }) {
  return <div className={`goal ${color}`}>
    <div className="row between">
      <span className="row"><Icon size={18} />{title}</span>
      <span><strong>{value}</strong> / {max}{unit}</span>
    </div>
    <Meter value={value} max={max} label={title} />
  </div>
}

function Goals() {
  const { totals, measured, learningWeek, week } = useStudy()
  const minutes = Object.entries(measured).reduce((n, [day, value]) => n + (learningWeek(day) === week ? value : 0), 0)
  return <Panel title="Weekly goals" icon={Target}
    action={<a className="icon" href="#progress" aria-label="View all progress"><ChevronRight /></a>}>
    <Goal icon={Timer} title="Focus time" value={totals.hours} max={42} unit=" h" color="blue" />
    <small>Block estimates or manual hours. Timer: {rounded(minutes)} min.</small>
    <Goal icon={CodeXml} title="DSA attempts" value={totals.attempts} max={19} color="violet" />
    <Goal icon={Repeat2} title="Problems revised" value={totals.revisions} max={5} color="teal" />
  </Panel>
}

function CurrentProject() {
  const { plan, state, week, projectPaths } = useStudy()
  const p = plan.projects.find(p => week >= p.start && week <= p.end)
  if (!p) return null
  const count = p.items.filter(s => state.features.includes(s)).length
  return <Panel title="Current project" icon={ListTodo}
    action={<a className="icon" href="#projects" aria-label="View project milestones"><ChevronRight /></a>}>
    <a className="project-name" href={`#${projectPaths[plan.projects.indexOf(p)]}`}>
      <span className="tile violet"><Layers3 /></span>
      <span><strong>{p.name}</strong><small>Weeks {p.start}–{p.end}</small></span>
    </a>
    <div className="row between subtle"><span>Milestones</span>{count} / {p.items.length}</div>
    <Meter label="Project milestones" value={count} max={p.items.length} />
  </Panel>
}

function PracticeAction() {
  const { state, schedule, catalog, date, due } = useStudy()
  const company = state.companies?.find(c => c.id === state.companyId)
  const past = state.attempts.filter(a => a.date <= date).sort(newest)
  const scheduled = due.filter(t => t.original && !schedule.blocked(t)).sort((a, b) => a.due.localeCompare(b.due))[0]
  const tasks = (schedule.days[date] ?? []).filter(t => !t.completed && !t.review && !schedule.blocked(t))
  const choices = [...(company?.problems ?? []), ...tasks.flatMap(t => t.problems)]
  const problem = scheduled?.problems[0] ?? (!scheduled && choices.find(id => {
    const last = past.find(a => a.problem === id)
    return !last || (last.date < date && (!resultOf(last) || (resultOf(last) === 'forgot' && state.reviewMode === 'fixed')))
  }))
  const exercise = catalog.problems[problem]
  if ((!scheduled && !exercise) || (!eligible(state.rules, date) && !tasks.length)) return null
  const previous = past.find(a => scheduled ? a.id === scheduled.original : a.problem === problem)
  const title = exercise?.resource?.label.replace(/^\d+\s*·\s*/, '') || exercise?.title || scheduled.title
  const detail = scheduled ? `Review due ${pretty(scheduled.due)}` : 'Explain your approach before coding'
  const selected = company?.problems.includes(problem)
  return <div className="row between wrap practice-action">
    <div>
      <strong>{title}</strong>
      <small>{detail}{selected && <> · <a href="#practice/placement">{company.name}
        {company.deadline && ` assessment ${pretty(company.deadline)}`}</a></>}</small>
    </div>
    <a className="btn primary" href={blindLink({ problem, id: scheduled?.original })}>
      {scheduled || previous ? 'Blind retry' : 'Blind attempt'}<ArrowRight size={16} /></a>
  </div>
}

export function Overview() {
  const { active, due, day, date, state, schedule } = useStudy()
  const prior = state.days[shift(date, -1)]?.priorities
  const unscheduled = schedule.tasks.filter(t => !t.parts.length || t.parts.some(p => p.overflow))
  return <div className="stack large">
    {active || schedule.days[date]?.length ? <WeekBanner /> : <OffPlan />}
    <PracticeAction />
    {prior && <div className="notice"><CalendarRange />{prior}</div>}
    {unscheduled.length > 0 && <div className="warning">{unscheduled.length} tasks need more capacity. <a href="#calendar">Review schedule</a></div>}
    {weekday(date) === 5 && <a className="notice" href="#assessment">Saturday review: coding assessment, five retries, explanations and project demo <ArrowRight size={16} /></a>}
    <div className="overview-grid">
      <TaskList />
      <div className="stack large"><Goals /><CurrentProject />
        <Panel title="Revision queue" icon={Repeat2} action={<a href="#revision">View queue</a>}>
          {due.length ? <p>{due.length} reviews due, starting with {due[0].title}.</p> :
            <div className="row subtle"><CircleCheck size={18} />No reviews due.</div>}
        </Panel>
      </div>
    </div>
    {day.blockers && <Panel title="Mistakes and blockers"><p>{day.blockers}</p></Panel>}
  </div>
}
