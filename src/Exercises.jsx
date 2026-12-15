import { useState } from 'react'
import { Box, Panel, useStudy } from './ui.jsx'
import { bugs, fixtures, rowDiff } from './exercises.js'
import { toggle } from './plan.js'

function Diff({ original, patch }) {
  const before = original.split('\n'), after = patch.split('\n')
  return <pre>{Array.from({length:Math.max(before.length,after.length)},(_,i) =>
    before[i] === after[i] ? `  ${before[i]}` :
      [before[i] != null && `− ${before[i]}`,after[i] != null && `+ ${after[i]}`].filter(Boolean).join('\n')).join('\n')}</pre>
}

function Result({ row, debug }) {
  const { patch, state } = useStudy()
  const bug = bugs.find(b => b.id === row.version)
  const fixture = fixtures.find(f => f.id === row.version)
  if (debug && bug) return <div className="stack">
    <p>Diagnosis: {row.diagnosis} · Regression: {row.regression}</p>
    <Diff original={bug.code} patch={row.answer} />
    <strong>Self-assessed · {row.checks.length}/3 checks · Code not executed</strong>
    <p>{bug.boundary}</p>
    {['Rechecked the sample','Checked all boundary cases','Checked my regression example'].map((text,i) =>
      <Box key={text} checked={row.checks.includes(i)} change={() => patch({ exercises:state.exercises.map(r =>
        r.id === row.id ? { ...r, checks:toggle(r.checks,i) } : r) })}>{text}</Box>)}
  </div>
  if (!fixture) return <p>Exercise version unavailable.</p>
  const {missing,extra} = rowDiff(fixture.expected,row.answer)
  return <div className="stack">
    <strong>{missing.length || extra.length ? 'Prediction differs' : 'Prediction matches'} · Query not executed</strong>
    <pre>{row.query}</pre><p className="quote">Your rows: {row.answer}</p>
    <p>Expected: {fixture.expected.join(' · ')}<br />Missing: {missing.join(' · ') || 'None'}<br />Extra: {extra.join(' · ') || 'None'}</p>
    <p>A LEFT JOIN keeps students without matches. COUNT(e.id) ignores the empty joined row. Repeated courses and null course names still count when an enrollment ID exists. Equal counts share a rank.</p>
    <pre>{`SELECT s.id, COUNT(e.id)\nFROM students s LEFT JOIN enrollments e\nON e.student_id = s.id\nGROUP BY s.id;`}</pre>
  </div>
}

export function Exercises({debug}) {
  const { state, patch, date } = useStudy()
  const set = debug ? bugs : fixtures
  const [index, select] = useState(0)
  const current = set[index]
  const [query, write] = useState(state.sqlQuery || '')
  const [result, show] = useState('')
  const history = (state.exercises ?? []).filter(r => r.type === (debug ? 'debug' : 'sql'))
  const save = e => {
    e.preventDefault()
    const values = Object.fromEntries(new FormData(e.target))
    const row = { ...values, id:crypto.randomUUID(), version:current.id, type:debug ? 'debug' : 'sql', date, checks:[] }
    if (Object.values(values).some(v => !v.trim()) || (debug && row.answer.trim() === current.code)) {
      e.target.elements.answer.setCustomValidity('Complete each field and submit a changed answer.')
      e.target.reportValidity()
      return
    }
    patch({exercises:[row,...(state.exercises ?? [])]})
    show(row.id)
  }
  return <Panel title={debug ? 'Debug Java' : 'SQL row prediction'} className="exercise">
    <div className="stack">
      {debug ? <>
        <label>Debug exercise<select value={index} onChange={e => {select(+e.target.value); show('')}}>
          {bugs.map((b,i) => <option key={b.id} value={i}>{b.title}</option>)}
        </select></label>
        <p>{current.goal} {current.sample}</p>
        <small>Self-assessment only. The planner does not execute your code.</small>
      </> : <>
        <details open><summary>Schema explorer</summary>
          <pre>{`students(id PK, name)\n1 Ana\n2 Bo\n3 Cam\n\nenrollments(id PK, student_id FK nullable, course nullable)\n${current.rows.map(r => r.map(v => v ?? 'NULL').join('  ')).join('\n')}`}</pre>
        </details>
        <div className="row wrap between"><strong>{current.label}</strong>
          <button onClick={() => {select((index+1)%fixtures.length); show('')}}>Change dataset</button></div>
        <p>List every student ID and its enrollment count. Predict one row per line as id,count. Order is ignored; duplicate rows count. Each run uses a fresh copy of the displayed data.</p>
      </>}
      <form className="stack" key={current.id} onSubmit={save} onInput={e => e.currentTarget.elements.answer.setCustomValidity('')}>
        {debug ? <>
          <label>Diagnosis<textarea name="diagnosis" required /></label>
          <label>Minimal patch · edit the program<textarea className="code" name="answer" rows="12" required defaultValue={current.code} /></label>
          <label>Regression example<textarea name="regression" required /></label>
        </> : <>
          <label>SQL query<textarea name="query" className="code" required value={query}
            onChange={e => {write(e.target.value); patch({sqlQuery:e.target.value})}} /></label>
          <label>Predicted rows<textarea name="answer" required /></label>
        </>}
        <button className="primary">{debug ? 'Compare patch' : 'Check prediction'}</button>
      </form>
      {history.map(row => <details key={row.id} open={result === row.id}>
        <summary>{row.date} · {row.version}</summary><Result row={row} debug={debug} />
      </details>)}
    </div>
  </Panel>
}
