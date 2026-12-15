import { useState } from 'react'
import { Fields, Panel, useStudy } from './ui.jsx'
import { newest, problemKey, resultOf } from './recall.js'
import { coverage, measures, unseen, variation } from './transfer.js'

export function Failure({ item, update }) {
  const { state } = useStudy()
  const failure = item.failure ?? { input:'',expected:'',actual:'',explanation:'',correction:'' }
  const locked = state.attempts.some(a => a.id === item.id && a.failure)
  return <details><summary>Smallest failing example</summary>
    <div className="stack">
      {Object.entries({input:'Failing input',expected:'Expected result',actual:'Actual result',explanation:'What went wrong?',correction:'Correction'})
        .map(([k,label]) => <label key={k}>{label}<textarea readOnly={locked && k !== 'correction' && !!failure[k]} value={failure[k]}
          onChange={e => update({ failure:{ ...failure,[k]:e.target.value } })} /></label>)}
    </div>
  </details>
}

export function FollowThrough({ attempt }) {
  const { state, catalog, patch } = useStudy()
  const [other, choose] = useState('')
  const [trace, write] = useState(attempt.trace ?? '')
  const history = state.attempts.filter(a => problemKey(a) === problemKey(attempt)).sort(newest)
  const source = history.slice(history.indexOf(attempt)+1).find(a => a.failure)
  const id = attempt.problem
  const next = id && variation(state,id)
  return <>
    {attempt.variationOf && <p>Variation of {catalog.problems[attempt.variationOf]?.title}. What changed: {attempt.changed}</p>}
    {source && <fieldset><legend>Trace the previous failure</legend>
      <p className="quote">Input: {source.failure.input} · Expected: {source.failure.expected} · Actual: {source.failure.actual}</p>
      <p>{source.failure.explanation} · Correction: {source.failure.correction}</p>
      <label>Trace the corrected algorithm<textarea value={trace} onChange={e => write(e.target.value)} /></label>
      <button disabled={!trace.trim()} onClick={() => patch(current => ({ attempts:current.attempts.map(a =>
        a.id === attempt.id ? { ...a,trace,traceFor:source.id } : a) }))}>Save manual trace</button>
      {attempt.trace && <strong> Self-checked</strong>}
    </fieldset>}
    {id && attempt.revision && resultOf(attempt) === 'independent' && (next ?
      <a className="btn primary" href={`#practice/blind/${next}/${encodeURIComponent(attempt.id)}`}>Try a new variation</a> :
      <div className="stack"><p>No unseen variation linked. Choose an exercise with a different input or output.</p>
        <label>Link another problem<select value={other} onChange={e => choose(e.target.value)}>
          <option value="">Choose a related exercise</option>
          {Object.values(catalog.problems).filter(p => unseen(state,p.id)).map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select></label>
        <button disabled={!other} onClick={() => patch({related:{ ...state.related,[id]:[...(state.related?.[id] ?? []),other] }})}>Link variation</button>
      </div>)}
  </>
}

const fraction = (n,total) => total ? `${n}/${total} (${Math.round(100*n/total)}%)` : 'No data yet'
export function WeeklyEvidence({ children }) {
  const { state, patch, learningWeek, week, schedule, catalog, date } = useStudy()
  const rows = state.attempts.filter(a => learningWeek(a.date) === week)
  const {transfer,successes,high,mistakes,assisted} = measures(rows)
  const {company,topics,unknown,complete} = coverage(state,schedule,catalog,date)
  return <Panel title="Weekly evidence">
    <p>Unseen problem success · Self-graded: {fraction(successes.length,transfer.length)}</p>
    <p>High-confidence errors · Unassisted: {fraction(mistakes.length,high.length)} · Assisted attempts: {assisted.length}</p>
    {mistakes.map(a => <div className="stack" key={a.id}>
      <a href={`#practice/attempt/${encodeURIComponent(a.id)}`}>{a.title}</a>
      <label>Which assumption failed?<textarea value={a.assumption || ''} onChange={e => patch({
        attempts:state.attempts.map(row => row.id === a.id ? { ...a,assumption:e.target.value } : row)
      })} /></label>
    </div>)}
    <p>Assessment coverage{company && ` · ${company.name}`}: {fraction(complete.length,topics.length)} · Unknown requirements: {topics.length ? unknown.join(', ') || 'None' : 'Not specified'}</p>
    {children}
  </Panel>
}
