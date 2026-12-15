import { useEffect, useState } from 'react'
import { AlarmClock, CheckCircle2, CodeXml, Pencil, Plus } from 'lucide-react'
import { labs, challenges } from './curriculum.js'
import { designNotes } from './designNotes.js'
import { pretty, toggle } from './plan.js'
import { Box, Fields, Panel, Tabs, useStudy } from './ui.jsx'
import { OffPlan } from './Overview.jsx'
import { CacheNote, Countdown, LearningLinks } from './Tasks.jsx'
import { Attempt, BlindAttempt, Feedback, validEvidence } from './Attempt.jsx'
import { Placement } from './Placement.jsx'
import { WeeklyEvidence } from './Transfer.jsx'
import { Mock } from './Mock.jsx'
import { Exercises } from './Exercises.jsx'
import { InterviewMeasure } from './Stories.jsx'
import { blindLink, mistakeTrends, newest, nextReview, outcomes, practiceRates, resultOf } from './recall.js'

function Dsa() {
  const { state, date, active, plan, totals, schedule, catalog, route, patch } = useStudy()
  const [draft, setDraft] = useState(null)
  const [recent, setRecent] = useState(null)
  const [query, setQuery] = useState('')
  const add = (title = '', revision = false, problem, topic) => setDraft({
    title, revision, date, id: crypto.randomUUID(), approach: '', cost: '', mistakes: '', problem, topic
  })
  const key = route.split('/')[1]
  const selected = Object.hasOwn(catalog.problems, key) && catalog.problems[key]
  useEffect(() => {
    if (selected && !state.seen?.[key]) patch({ seen:{ ...state.seen,[key]:Date.now() } })
  },[key])
  const tasks = selected ? [selected] : [...new Set((schedule.days[date] ?? []).flatMap(t => t.problems ?? []))]
    .map(id => catalog.problems[id]).filter(Boolean)
  const original = key === 'attempt' && state.attempts.find(a => encodeURIComponent(a.id) === route.split('/')[2])
  const history = state.attempts.filter(a => original ? original.id === a.id : a.title.toLowerCase().includes(query.toLowerCase()))
    .sort(newest)
  const saved = state.attempts.find(a => a.id === recent)
  return <div className="stack large">
    {saved && <Feedback attempt={saved} />}
    <Panel title={selected ? catalog.topics[selected.topic].name : active?.dsa ?? 'Java practice'} icon={CodeXml}
      action={<button className="primary" onClick={() => add()}><Plus size={16} />Log attempt</button>}>
      <p>{totals.attempts} attempts this week. Aim for 15–20, including revision.</p>
      {tasks.map(task => <div className="list-row" key={task.id}>
        <details open={Boolean(selected)} onToggle={e => {
          if (e.currentTarget.open && !state.seen?.[task.id]) patch(current => current.seen?.[task.id] == null
            ? { seen:{ ...current.seen,[task.id]:Date.now() } } : undefined)
        }}><summary>{task.title}</summary>
          <p>Implement in Java. Test the smallest input and one boundary case, then explain time and space complexity.</p>
          <LearningLinks topic={task.topic} problem={task.id} />
          {task.topic === 'cache' && <CacheNote />}
        </details>
        <div className="row wrap">
        <a className="btn" href={`#practice/blind/${task.id}`}>{state.attempts.some(a => a.problem === task.id && a.date <= date)
          ? 'Blind retry' : 'Blind attempt'}</a>
        <button onClick={() => {
          const checked = state.attempts.find(a => a.problem === task.id && a.fromCheck && a.date === date)
          if (checked) setDraft(checked)
          else add(task.title, state.attempts.some(a => a.problem === task.id && a.date <= date), task.id, task.topic)
        }}>Log</button>
        </div>
      </div>)}
      {active && <p>{!tasks.length ? 'Optional catch-up. Give yourself time to rest.' :
        'Try both prompts in Java. Repeat one earlier problem each day and one extra on Saturday for 19 attempts a week.'}</p>}
      <details><summary>Practice rules</summary><ul>{plan.rules.map(t => <li key={t}>{t}</li>)}</ul></details>
    </Panel>
    <Panel title="Attempt history">
      {original ? <a href="#practice">All attempts</a> :
        <label>Find a problem<input type="search" value={query} onChange={e => setQuery(e.target.value)} /></label>}
      {!history.length && <p>{query ? 'No matching attempts.' : 'Log your first attempt to start a revision history.'}</p>}
      {history.map(a => {
        const next = nextReview(schedule.tasks, a)
        return <div className="list-row" key={a.id}>
        <details open={!!original}><summary>{a.title}</summary>
          <p>{outcomes[resultOf(a)] || 'Not graded'} · {a.fromCheck ? 'Checklist' : 'Self-reported'}
            {a.blind && ' · Blind'}{a.mode && ` · ${a.mode}`} · {a.time ?? 0} min</p>
          {a.help && a.help !== 'none' && <p className="assisted">Assisted · {a.help}</p>}
          {a.confidence && <p>Confidence: {a.confidence} {a.assumption}</p>}
          {a.failure && <p className="quote">Input: {a.failure.input} · Expected: {a.failure.expected} · Actual: {a.failure.actual}<br />
            {a.failure.explanation} · Correction: {a.failure.correction}</p>}
          {a.trace && <p>Self-checked: {a.trace}</p>}
          {a.variationOf && <p>Variation of {catalog.problems[a.variationOf]?.title}: {a.changed}</p>}
          {a.revision && resultOf(a) === 'independent' && <a href={`#practice/result/${encodeURIComponent(a.id)}`}>Review result and variations</a>}
          {[a.pattern,a.brute,a.improved,a.approach,a.reasoning,a.cost,a.edge,a.tags?.join(', '),a.mistakes].filter(Boolean)
            .map((text, i) => <p key={i}>{text}</p>)}
          {a.evidence && validEvidence(a.evidence) && <a href={a.evidence} target="_blank" rel="noreferrer">Manual evidence</a>}
          {next && <p>Next review: {next.date || 'Needs more capacity'} · Due {next.due}</p>}
        </details>
        <div className="row wrap">
          <small>{pretty(a.date, { dateStyle: 'medium' })} • {a.revision ? 'Revision' : 'New'}</small>
          {a.date <= date && <a href={blindLink(a)} className="btn">Blind retry</a>}
          <button onClick={() => add(a.title, true, a.problem, a.topic)} disabled={a.date > date}>Re-solve</button>
          <button className="icon" aria-label={`Edit ${a.title}`} onClick={() => setDraft(a)}><Pencil size={16} /></button>
        </div>
      </div>})}
    </Panel>
    {draft && <Attempt draft={draft} close={id => {
      setDraft(null)
      setRecent(id)
      if (id) window.scrollTo(0, 0)
    }} />}
  </div>
}

function Rate({ title, rate, empty }) {
  return <div>
    <h3>{title}</h3>
    {rate.total ? <>
      <strong>{Math.round(100 * rate.independent / rate.total)}% ({rate.independent}/{rate.total})</strong>
      <small>{rate.from} – {rate.to}</small>
    </> : <p>{empty}</p>}
  </div>
}

function Mistakes() {
  const { state, date } = useStudy()
  const [selected, setSelected] = useState('')
  const trends = mistakeTrends(state.attempts, date)
  const rates = practiceRates(state.attempts.filter(a => a.date <= date))
  const group = trends.find(t => t.tag === selected)
  return <>
    <Panel title="Practice results">
      <div className="grid compact">
        <Rate title="Independent solve rate" rate={rates.solves} empty="No graded attempts yet" />
        <Rate title="Delayed recall" rate={rates.recall} empty="No reviews yet" />
      </div>
      <p>Self-reported results through {pretty(date)}. Independent solves include all graded attempts. Delayed recall uses only graded blind retries. Both count successes without help.</p>
    </Panel>
    <Panel title="Mistake trends">
      {!trends.length ? <p>Tag a mistake when you log an attempt to see where to practise next.</p> :
        <p>Each problem counts once per category. Compare the last 7 days with the previous 7.</p>}
      {trends.map(({ tag, rows, count, recent, previous }) => <div className="list-row" key={tag}>
        <button className="text-task" aria-pressed={selected === tag} onClick={() => setSelected(tag)}>{tag}</button>
        <span>{count} distinct {count === 1 ? 'problem' : 'problems'} · {rows.length} {rows.length === 1 ? 'attempt' : 'attempts'}
          <small>{recent} this week · {previous} previous week</small></span>
      </div>)}
    </Panel>
    {group && <Panel title={`${group.tag} attempts`}>
      {group.rows.map(a => <div className="list-row" key={a.id}>
        <div><a href={`#practice/attempt/${encodeURIComponent(a.id)}`}>{a.title}</a>
          <small>{a.date} · {outcomes[resultOf(a)] || 'Not graded'}</small><p>{a.mistakes}</p></div>
        <a className="btn" href={blindLink(a)}>Blind retry</a>
      </div>)}
    </Panel>}
  </>
}

const directions = {
  LLD: 'Sketch responsibilities and interfaces. Implement in Java, test one normal flow and one invalid transition, then explain the trade-offs.',
  HLD: 'State requirements, estimate traffic and storage, define APIs and data ownership, then diagram scaling and failure recovery.',
  Mock: 'Practice under time pressure. Record the feedback, one improvement and your follow-up date.'
}

function Cases({ type }) {
  const { state, patch, date } = useStudy()
  return <Panel title={type === 'Mock' ? 'Mock interviews' : `${type} practice`}>
    <p>{directions[type]}</p>
    {challenges[type].map((name, i) => {
      const id = `${type}-${i}`
      const item = state.cases[id] ?? { type, notes: '', done: false, date }
      const update = values => patch({ cases: { ...state.cases, [id]: { ...item, ...values } } })
      return <div key={id} className="topic">
        <Box label={`Completed: ${name}`} checked={item.done} change={() => update({ done: !item.done, date })} />
        <details><summary>{name}</summary><div className="detail">
          <Fields object={item} update={update} fields={{ notes: 'Solution, evidence and feedback' }} />
          {((type === 'LLD' && i === 6) || (type === 'HLD' && [6,9].includes(i))) && <>
            <LearningLinks topic="cache" problem="cache" /><CacheNote />
          </>}
          {type === 'HLD' && <details><summary>Compare a reference design</summary><p>{designNotes[i]}</p></details>}
          {type === 'LLD' && <a className="text-link" href="/java/Designs.java" download>Download Java reference designs</a>}
          {item.done && <small>Completed {pretty(item.date, { dateStyle: 'medium' })}</small>}
        </div></details>
      </div>
    })}
  </Panel>
}

export function Practice() {
  const { route, catalog, state } = useStudy()
  const [, section, id, source] = route.split('/')
  const options = { placement: 'Placement', mistakes: 'Mistakes', debug:'Debug', sql:'SQL', lld: 'LLD designs', hld: 'HLD cases', mock: 'Mock interviews' }
  const tab = Object.hasOwn(options, section) ? options[section] : 'DSA'
  const select = name => { location.hash = name === 'DSA' ? '#practice' : `#practice/${name.split(' ')[0].toLowerCase()}` }
  const type = tab.split(' ')[0]
  const original = state.attempts.find(a => encodeURIComponent(a.id) === id)
  if (section === 'blind' && Object.hasOwn(catalog.problems, id)) return <BlindAttempt problem={catalog.problems[id]}
    source={state.attempts.find(a => encodeURIComponent(a.id) === source)} />
  if (section === 'retry' && original) return <BlindAttempt problem={catalog.problems[original.problem]} original={original} />
  if (section === 'result' && original) return <Feedback attempt={original} />
  return <div className="stack large">
    <Tabs tabs={['DSA', ...Object.values(options)]} select={select} current={tab} />
    {['Debug','SQL'].includes(tab) ? <Exercises debug={tab === 'Debug'} /> : tab === 'Placement' ? <Placement /> : tab === 'Mistakes' ? <Mistakes /> :
      type === 'DSA' ? <Dsa /> : <Cases type={type} key={type} />}
  </div>
}

function Timer() {
  const { state, week, timer, focusTask } = useStudy()
  const c = state.clock
  if (c?.phase === 'rehearsal') return <a href={`#projects/${c.taskId.slice(6)}`}>Return to rehearsal</a>
  if (c) return <div className="row wrap">
    {c.phase === 'assessment' && !c.waiting && <Countdown clock={c} />}
    <button onClick={() => focusTask(true)}>Open focus</button>
    <button onClick={() => timer('stop')}>End timer</button>
  </div>
  return <button className="primary" onClick={() => timer('start', `assessment:${week}`, 'assessment')}><AlarmClock size={18} />Start 45 minutes</button>
}

export function Assessment() {
  const { state, active, week, totals, patch, plan, date, edit, projectPaths } = useStudy()
  const [draft, setDraft] = useState(null)
  if (!active) return <OffPlan />
  const w = state.weeks[week] ?? {}
  const update = changes => patch({ weeks: { ...state.weeks, [week]: { ...w, ...changes } } })
  const ready = w.mastery?.length === 4 && w.checks?.length === 5
  const [, demo, question, ...tasks] = labs[week - 1]
  return <div className="stack large">
    <Panel title={`Week ${week} coding assessment`} action={<Timer />}>
      <p>Work without notes. Test boundary inputs and explain your complexity.</p>
      <Mock questions={[tasks[2].split('|')[1],tasks[5].split('|')[1]]} />
      <Fields fields={{ result: 'Result, test cases and corrections' }} object={w} update={update} />
    </Panel>
    <WeeklyEvidence><InterviewMeasure /></WeeklyEvidence>
    <Panel title="Five retries and three explanations">
      {[...new Map(state.attempts.filter(a => a.date <= date && !a.revision).map(a => [a.problem || a.title, a])).values()].slice(0,5)
        .map(a => <div className="list-row" key={a.id}><span>{a.title}</span>
          <button onClick={() => setDraft({ id: crypto.randomUUID(), title: a.title, problem: a.problem, topic: a.topic,
            date, revision: true, approach: '', cost: '', mistakes: '' })}>Retry</button></div>)}
      <p>Pick any remaining problems from your <a href="#practice">attempts</a>. Explain without notes:</p>
      <ol><li>{active.dsa}</li><li>{active.dev}</li><li>{active.cs}</li></ol>
      <a href={`#${projectPaths[plan.projects.findIndex(p => week >= p.start && week <= p.end)]}`}>Open this week’s demo</a>
      {draft && <Attempt draft={draft} close={() => setDraft(null)} />}
    </Panel>
    <div className="grid">
      <Panel title="Weekly checklist" action={<b className="pill">{w.checks?.length ?? 0} / 5</b>}>
        <div className="stack">
          {plan.assessment.map((task, i) => <Box key={task} checked={w.checks?.includes(i)}
            change={() => update({ checks: toggle(w.checks, i) })}>{task}</Box>)}
          <p>{totals.revisions} distinct problems revised. <a href="#practice">Practice log</a></p>
          <p>Demo: {demo}</p><p>Interview: {question}</p>
        </div>
      </Panel>
      <Panel title="Ready to move on?">
        <div className="stack">
          {['Explain the concept', 'Solve representative problems independently', 'Handle edge cases', 'Justify time and space complexity']
            .map((task, i) => <Box key={task} checked={w.mastery?.includes(i)}
              change={() => update({ mastery: toggle(w.mastery, i) })}>{task}</Box>)}
          <Fields fields={{ reflection: 'Mistakes and targeted revision', next: 'Next week’s priorities' }} object={w} update={update} />
          <button onClick={() => edit({ date, title: `Week ${week} targeted revision`, notes: w.reflection, priority: 'High' })}>Queue targeted revision</button>
          {ready ? <strong className="success row"><CheckCircle2 />Week complete</strong> : <p>Schedule a focused retry for any gaps. Finish both checklists to complete the week.</p>}
        </div>
      </Panel>
    </div>
  </div>
}
