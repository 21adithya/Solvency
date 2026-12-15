import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, EyeOff, Trash2 } from 'lucide-react'
import { pretty, toggle } from './plan.js'
import { categories, draftKey, newest, nextReview, outcomes, problemKey, resultOf, strongest } from './recall.js'
import { comparisons, promptFor } from './prompts.js'
import { Box, Fields, Modal, Panel, useStudy } from './ui.jsx'
import { Failure, FollowThrough } from './Transfer.jsx'
import { variation } from './transfer.js'

export function validEvidence(raw) {
  if (!raw) return true
  try {
    const url = new URL(raw)
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return false
    return (url.hostname === 'github.com' && /^\/[^/]+\/[^/]+\/commit\/[a-f0-9]{7,64}\/?$/i.test(url.pathname)) ||
      (['leetcode.com','www.leetcode.com'].includes(url.hostname) && /^\/(?:problems\/[^/]+\/)?submissions\/(?:detail\/)?\d+\/?$/.test(url.pathname))
  } catch { return false }
}

function Pattern({ item, update, required }) {
  return <label>Pattern
    <input list="patterns" required={required} value={item.pattern ?? ''} onChange={e => update({ pattern: e.target.value })}
      placeholder="Choose or describe your own" />
    <datalist id="patterns">
      {['Backtracking', 'Binary search', 'Brute force', 'Counting', 'Divide and conquer', 'Dynamic programming',
        'Graph traversal', 'Greedy', 'Hashing', 'Heap', 'Monotonic stack', 'Prefix sums', 'Recursion', 'Simulation',
        'Sliding window', 'Sorting', 'Tree traversal', 'Two pointers'].map(name => <option key={name} value={name} />)}
    </datalist>
    <small>Combine patterns or write an alternative. Explain why it fits the input.</small>
  </label>
}

function Confidence({item,update}) {
  return <label>Confidence before solving (optional)<select value={item.confidence ?? ''} disabled={!!item.revealed || !!item.outcome}
    onChange={e => update({confidence:e.target.value || undefined})}>
    <option value="">Skip prediction</option>{['Low','Medium','High'].map(level => <option key={level}>{level}</option>)}
  </select></label>
}

function Grade({ item, update }) {
  const assisted = item.revealed && item.revealed !== 'none'
  const labels = { ...outcomes, independent: 'Solved independently · schedule recall', hint: 'Used a hint' }
  if (!item.blind && !assisted) labels.ungraded = 'Not graded'
  return <fieldset className="results">
    <legend>Outcome · self-reported</legend>
    {assisted && <p className="assisted" role="status">Assisted · {item.revealed === 'hint' ? 'hint' : 'solution help'} revealed</p>}
    {Object.entries(labels).map(([id, label]) => <label key={id}>
      <input type="radio" name="outcome" required value={id}
        disabled={(id === 'independent' && assisted) || (id === 'hint' && item.revealed === 'solution')}
        checked={(item.outcome ?? 'ungraded') === id}
        onChange={() => update({ outcome: id === 'ungraded' ? undefined : id })} />{label}
    </label>)}
  </fieldset>
}

function Evidence({ item, update }) {
  return <>
    <label>Minutes spent<input type="number" min="0" max="1440" value={item.time ?? ''}
      onChange={e => { if (e.target.validity.valid) update({ time: e.target.value ? +e.target.value : undefined }) }} /></label>
    <Fields object={item} update={update} fields={{ cost: 'Time and space complexity', edge: 'Edge cases' }} />
    <fieldset><legend>Mistake categories</legend>
      <div className="tag-options">
        {categories.map(tag => <Box key={tag} checked={item.tags?.includes(tag)}
          change={() => update({ tags: toggle(item.tags, tag) })}>{tag}</Box>)}
      </div>
    </fieldset>
    <Fields object={item} update={update} fields={{ mistakes: 'Mistakes and next steps' }} />
    <Failure item={item} update={update} />
    <label>Commit or submission URL<input type="url" value={item.evidence ?? ''} onChange={e => update({ evidence: e.target.value })} /></label>
    {!validEvidence(item.evidence) && <small role="alert">Use an HTTPS GitHub commit or LeetCode submission URL.</small>}
  </>
}

export function Attempt({ draft, close }) {
  const { state, catalog, saveAttempt } = useStudy()
  const edit = state.attempts.some(a => a.id === draft.id)
  const [item, setItem] = useState(() => {
    const revealed = edit ? draft.revealed : draft.problem && state.pendingHelp?.[draft.problem]
    return { ...draft, revealed, outcome: resultOf(draft) || (revealed !== 'none' ? revealed : undefined) }
  })
  const [saving, setSaving] = useState(false)
  const update = changes => setItem(prev => ({ ...prev, ...changes }))
  const save = async e => {
    e.preventDefault()
    if (saving || !item.title.trim() || !validEvidence(item.evidence)) return
    setSaving(true)
    await saveAttempt(item, edit ? 'edit' : 'add')
    close(item.id)
  }
  return <Modal title={edit ? 'Edit attempt' : 'Log attempt'} close={() => close()}>
    <form onSubmit={save} className="stack">
      <label>Problem<input list="problems" required readOnly={!!draft.problem} value={item.title} onChange={e => update({ title: e.target.value })} /></label>
      <datalist id="problems">{[...new Set(state.attempts.filter(a => a.date <= item.date && a.id !== item.id).map(a => a.title))]
        .map(t => <option value={t} key={t} />)}</datalist>
      <label>Date<input type="date" required min="1900-01-01" max="9998-12-31" value={item.date} onChange={e => update({ date: e.target.value })} /></label>
      <Box disabled={item.blind || !!draft.reviewId} checked={item.revision} change={() => update({ revision: !item.revision })}>Re-solved a previous problem</Box>
      {!edit && <Confidence item={item} update={update} />}
      <Grade item={item} update={update} />
      <label>Topic<select value={item.topic ?? ''} onChange={e => update({ topic: e.target.value })}>
        <option value="">Other</option>{Object.values(catalog.topics).map(t => <option value={t.id} key={t.id}>{t.name}</option>)}
      </select></label>
      <Pattern item={item} update={update} />
      <Fields object={item} update={update} fields={{
        brute: 'Brute force', improved: 'Improved approach', approach: 'Optimal approach', reasoning: 'Reasoning'
      }} />
      <Evidence item={item} update={update} />
      <div className="row between">
        <button className="primary" disabled={saving || !item.title.trim() || !validEvidence(item.evidence)}>Save attempt</button>
        {edit && <button className="danger" type="button" disabled={saving} onClick={async () => {
          if (confirm('Delete this attempt?')) {
            setSaving(true)
            await saveAttempt(draft, 'delete')
            close()
          }
        }}><Trash2 size={16} />Delete</button>}
      </div>
    </form>
  </Modal>
}

export function Feedback({ attempt }) {
  const { state, schedule, catalog, error, locked, retry } = useStudy()
  const problem = catalog.problems[attempt.problem]
  const previous = state.attempts.filter(a => problemKey(a) === problemKey(attempt)).sort(newest)
  const last = previous.slice(previous.indexOf(attempt) + 1).find(a =>
    a.mistakes || a.tags?.length || ['forgot', 'hint', 'solution'].includes(resultOf(a)))
  const next = nextReview(schedule.tasks, attempt)
  const result = resultOf(attempt)
  return <Panel title={error || locked ? 'Attempt in memory' : 'Attempt saved'} icon={CheckCircle2}
    action={<a href="#revision">Review schedule</a>} className="feedback">
    {error && <button onClick={retry}>Retry saving</button>}
    <h3>{attempt.title}</h3>
    <p>{outcomes[result] || 'Not graded'} · Self-reported{attempt.help && attempt.help !== 'none' && ' · Assisted'}</p>
    <div className="preview stack">
      <strong>{next ? `Next review: ${next.date || 'Needs more capacity'}` : 'No review scheduled'}</strong>
      {next ? <span>{next.mode === 'adaptive' ? 'Adaptive' : 'Fixed'} · +{next.offset} days · Due {next.due}</span> :
        <span>Grade an attempt in adaptive mode or finish a solution to start fixed reviews.</span>}
    </div>
    {last && <p><strong>Previous mistake · {pretty(last.date)}</strong><br />
      {[last.tags?.join(', '), last.mistakes].filter(Boolean).join(' — ') || outcomes[resultOf(last)] || 'No mistake recorded.'}</p>}
    {attempt.pattern && <p><strong>Your approach: {attempt.pattern}</strong><br />{attempt.approach} {attempt.reasoning}</p>}
    <FollowThrough attempt={attempt} />
    {problem && <p><strong>Compare with {catalog.topics[problem.topic].name}</strong><br />
      {comparisons[problem.id] || problem.hint} Other approaches can work. Compare their running time, space and boundary cases.</p>}
    <div className="row wrap">
      <a href={`#practice/attempt/${encodeURIComponent(attempt.id)}`}>View attempt</a>
      <a href="#practice/placement">Practice queue</a>
      <a href="#overview">Back to Overview</a>
    </div>
  </Panel>
}

function Help({ problem, item, update }) {
  const { catalog, state } = useStudy()
  if (!problem) return null
  const topic = catalog.topics[problem.topic]
  const link = resource => {
    const id = state.resourceAliases?.[resource.id] ?? resource.id
    return state.resources[id] || catalog.resources[id]
  }
  const reveal = level => update({ revealed: level, outcome: item.outcome === 'forgot' ? 'forgot' : level })
  return <div className="stack preview">
    <div className="row wrap">
      {!item.revealed && <button type="button" onClick={() => reveal('hint')}>Reveal hint</button>}
      {item.revealed !== 'solution' && <button type="button" onClick={() => reveal('solution')}>Reveal solution help</button>}
    </div>
    {item.revealed ? <p>{problem.hint}</p> : <small>Revealing help marks this attempt as assisted.</small>}
    {item.revealed === 'solution' && <>
      {comparisons[problem.id] && <p>{comparisons[problem.id]}</p>}
      <a href={link(topic.watch)} target="_blank" rel="noreferrer">Watch the {topic.name} walkthrough</a>
    </>}
  </div>
}

const steps = { explain: 'Explain your approach', pattern: 'Choose a pattern', solve: 'Solve and check' }

export function BlindAttempt({ problem, original, source }) {
  const { state, date, schedule, patch, saveAttempt, catalog, error, retry } = useStudy()
  const key = problem?.id ?? draftKey(original)
  const [initial] = useState(() => {
    if (state.drafts?.[key]) return state.drafts[key]
    const item = {
      id: crypto.randomUUID(), date, title: problem?.title || original.title, problem: problem?.id,
      topic: problem?.topic || original?.topic, blind: true, step: 'explain', approach: '', reasoning: '',
      revision: state.attempts.some(a => draftKey(a) === key && a.date <= date), cost: '', mistakes: ''
    }
    const review = nextReview(schedule.tasks, item)
    if (problem && source?.revision && resultOf(source) === 'independent' && variation(state,source.problem) === problem.id) {
      item.variationOf = source.problem
      item.firstSeen = Date.now()
    }
    if (review?.date <= date) item.reviewId = review.id
    return item
  })
  const item = state.drafts?.[key] ?? initial
  useEffect(() => {
    if (!problem || state.seen?.[key] != null) return
    patch(current => {
      if (current.seen?.[key] != null || current.attempts.some(a => a.id === initial.id)) return
      return { seen:{ ...current.seen,[key]:initial.firstSeen ?? Date.now() },
        drafts:{ ...current.drafts,[key]:current.drafts?.[key] ?? initial } }
    })
  },[])
  const [saving, setSaving] = useState(false)
  const heading = useRef(null)
  useEffect(() => { heading.current?.focus() }, [item.step])
  const update = values => patch(current => {
    const saved = current.drafts?.[key] ?? item
    if (current.attempts.some(a => a.id === saved.id)) return
    const next = { ...saved, ...values }
    if (values.revealed) next.revealed = strongest(saved.revealed, values.revealed)
    return { drafts: { ...current.drafts, [key]: next } }
  })
  const leave = () => { location.hash = '#practice' }
  const submit = async e => {
    e.preventDefault()
    if (item.step === 'explain') return update({ step: 'pattern' })
    if (item.step === 'pattern') return update({ step: 'solve' })
    if (saving || !item.outcome || !validEvidence(item.evidence)) return
    setSaving(true)
    const { step, ...attempt } = item
    const next = await saveAttempt(attempt)
    if (next || state.attempts.some(a => a.id === item.id)) location.replace(`#practice/result/${item.id}`)
    else setSaving(false)
  }
  const exercise = problem?.resource
  const linkId = exercise && (state.resourceAliases?.[exercise.id] ?? exercise.id)
  const saved = state.attempts.find(a => a.id === initial.id)
  if (saved) return <Feedback attempt={saved} />
  return <Modal title={item.revision ? 'Blind retry' : 'Blind attempt'} close={leave} full>
    <form className="stack blind-work" onSubmit={submit}>
      <div className="row wrap between subtle"><span className="row"><EyeOff size={18} />{pretty(item.date, { dateStyle: 'medium' })}</span>
        <span>Step {Object.keys(steps).indexOf(item.step) + 1} of 3</span>
      </div>
      <div className="blind-prompt">{problem ? promptFor(problem) : item.title}</div>
      <h3 tabIndex="-1" ref={heading}>{steps[item.step]}</h3>
      {item.step === 'explain' && <>
        <Confidence item={item} update={update} />
        <label>How would you solve it?<textarea required rows="4" value={item.approach}
          onChange={e => update({ approach: e.target.value })} placeholder="Describe the steps before writing code." /></label>
        <label>Why does it work?<textarea required rows="3" value={item.reasoning}
          onChange={e => update({ reasoning: e.target.value })} placeholder="What stays true at every step?" /></label>
        <div className="row wrap">
          <button className="primary" disabled={!item.approach.trim() || !item.reasoning.trim()}>Choose pattern</button>
          <button type="button" onClick={() => update({ step: 'solve', outcome: 'forgot' })}>I can’t recall</button>
        </div>
      </>}
      {item.step === 'pattern' && <>
        <p>{item.approach}<br />{item.reasoning}</p>
        <Pattern item={item} update={update} required />
        {item.variationOf && <label>What changed and why does your approach still work?<textarea required value={item.changed ?? ''}
          onChange={e => update({changed:e.target.value})} /></label>}
        <div className="row wrap">
          <button type="button" onClick={() => update({ step: 'explain' })}>Back</button>
          <button className="primary" disabled={!item.pattern?.trim() || (item.variationOf && !item.changed?.trim())}>Start solving</button>
        </div>
      </>}
      {item.step === 'solve' && <>
        <p>Work independently for 20–30 minutes in your editor. Test a boundary case, then report the result.</p>
        {linkId && <a href={state.resources[linkId] || catalog.resources[linkId]} target="_blank" rel="noreferrer">Open exercise</a>}
        <Help problem={problem} item={item} update={update} />
        <Grade item={item} update={update} />
        {item.outcome === 'independent' && !item.pattern?.trim() &&
          <small role="alert">Go back and explain the approach and pattern before recording an independent solution.</small>}
        <Evidence item={item} update={update} />
        <div className="row wrap">
          <button type="button" onClick={() => update({ step: item.pattern ? 'pattern' : 'explain' })}>Back</button>
          <button className="primary" disabled={saving || !item.outcome || !validEvidence(item.evidence) ||
            (item.outcome === 'independent' && (!item.approach.trim() || !item.reasoning.trim() || !item.pattern?.trim()))}>Save attempt</button>
        </div>
      </>}
      {error && <button type="button" onClick={retry}>Retry saving</button>}
      {state.drafts?.[key] && <div className="row wrap between">
        <small>Close to resume later. Drafts do not count as attempts.</small>
        <button type="button" onClick={() => {
          const drafts = { ...state.drafts }
          delete drafts[key]
          patch({ drafts })
          leave()
        }}>Discard draft</button>
      </div>}
    </form>
  </Modal>
}
