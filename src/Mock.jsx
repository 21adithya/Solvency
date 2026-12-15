import { useEffect } from 'react'
import { report } from './exam.js'
import { Meter, useStudy } from './ui.jsx'

const duration = ms => `${Math.floor(ms/60000)}:${String(Math.floor(ms/1000)%60).padStart(2,'0')}`
function Report({exam, questions}) {
  const { rows, gap, elapsed } = report(exam)
  return <details open className="history">
    <summary>Mock report · {new Date(exam.started).toLocaleString()} · {duration(elapsed)}
      {exam.events.at(-1).type === 'timeout' && ' · Timed out'}</summary>
    {rows.map((row,i) => <div key={i} className="detail blue">
      <strong>Q{i+1} · {duration(row.ms)}</strong> · {questions[i]}
      <Meter label={`Question ${i+1} time`} value={row.ms} max={elapsed || 1} />
      <small>{Math.max(0,row.visits-1)} {row.visits === 2 ? 'revisit' : 'revisits'} · {row.answered ? 'Submitted' : 'Unanswered'}
        {row.flagged && ' · Flagged'}{row.left != null && ` · ${duration(row.left)} left at first correct submission (self-graded)`}</small>
    </div>)}
    <p>Unobserved: {duration(gap)}. Next time, flag a question if you have no workable plan after five minutes. Try the other one, then return with ten minutes reserved.</p>
    <details><summary>Event history</summary>{exam.events.map(e =>
      <p key={e.id}>{duration(e.at)} {e.question != null && `Q${e.question+1}`} {e.type}</p>)}</details>
  </details>
}

export function Mock({ questions }) {
  const { state, week, examAction, timer } = useStudy()
  const id = state.clock?.id
  const group = `assessment:${week}`
  const exam = state.exams?.[id]
  const live = exam?.taskId === group && !exam.finished && state.clock.paused == null
  const past = Object.values(state.exams ?? {}).filter(e => e.taskId === group && e.finished).sort((a,b)=>b.started-a.started)
  useEffect(() => {
    if (!live) return
    const leave = () => examAction(id,'exit')
    const enter = () => {
      if (document.hidden) return leave()
      examAction(id,'resume')
    }
    enter()
    window.addEventListener('pagehide',leave)
    document.addEventListener('visibilitychange',enter)
    return () => {
      window.removeEventListener('pagehide',leave)
      document.removeEventListener('visibilitychange',enter)
      leave()
    }
  },[live,id])
  const row = live && report(exam).rows[exam.active]
  return <>
    {live ? <div className="stack">
      <div className="row tabs">{questions.map((q,i) => <button key={q} aria-pressed={exam.active === i}
        onClick={() => examAction(id,'enter',i)}>Question {i+1}</button>)}</div>
      {row && <>
        <strong>{questions[exam.active]}</strong>
        <p>Self-grade your answer. Only navigation and submission times are recorded.</p>
        <div className="row wrap">
          <button onClick={() => examAction(id,'flag')}>{row.flagged ? 'Unflag' : 'Flag'}</button>
          <button onClick={() => examAction(id,'submit',exam.active,true)}>Submit correct</button>
          <button onClick={() => examAction(id,'submit',exam.active,false)}>Submit incorrect</button>
        </div>
        {row.answered && <small role="status">Answer recorded</small>}
      </>}
      <button className="primary" onClick={() => timer('stop')}>Submit mock</button>
    </div> : <ol>{questions.map(q => <li key={q}>{q}</li>)}</ol>}
    {past.map(e => <Report key={e.id} exam={e} questions={questions} />)}
  </>
}
