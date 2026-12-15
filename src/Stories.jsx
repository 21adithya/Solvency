import { useState } from 'react'
import { Box, Fields, Modal, Panel, useStudy } from './ui.jsx'
import { toggle } from './plan.js'
import { Countdown } from './Tasks.jsx'
import { registrationURL } from './campus.js'

const tags = ['Teamwork','Debugging','Performance','Ownership']
const points = ['Problem','Personal contribution','Design choice','Result']
const questions = [
  'Which alternative did you consider, and why did you choose this design?',
  'What could fail and who would be affected?',
  'Which test or measurement would verify the decision?',
  'What would you change under higher load?'
]
const outline = { situation:'Situation', task:'Task', action:'Action', result:'Result', contribution:'Personal contribution',
  decision:'Design decision and trade-off', proof:'Evidence of the outcome' }
function linkFor(story,paths) {
  return story.evidence === `#${paths[story.project]}` ? story.evidence : registrationURL(story.evidence)
}

export function InterviewMeasure() {
  const { state, projectPaths, learningWeek, week } = useStudy()
  const entries = Object.values(state.stories ?? {}).map(story => ({
    story, rows:story.rehearsals.filter(r => r.assessed && learningWeek(r.date) === week)
  })).filter(e => e.rows.length)
  const count = entries.filter(e => linkFor(e.story,projectPaths)).length
  const misses = points.map((_,i) => entries.flatMap(e => e.rows).filter(r => !r.covered.includes(i)).length)
  const most = Math.max(...misses)
  return <p>Interview practice · {entries.length ? `${count} distinct rehearsed stories with evidence` : 'No data yet'}.
    {!!entries.length && ` Most missed: ${most ? points.filter((_,i) => misses[i] === most).join(', ') + ` (${most})` : 'None'}`}</p>
}

export function StoryBank() {
  const { state, plan, projectPaths } = useStudy()
  const [filter,set] = useState('')
  const stories = Object.entries(state.stories ?? {}).filter(([,s]) => !filter || s.tags.includes(filter))
  return <Panel title="Interview journal">
    <label>Filter stories<select value={filter} onChange={e => set(e.target.value)}>
      <option value="">All prompts</option>{tags.map(t => <option key={t}>{t}</option>)}
    </select></label>
    {!stories.length && <p>Prepare a story from a milestone below. Drafts and rehearsals are private to your workspace.</p>}
    {['Implemented','Proposed','Draft'].map(status => {
      const group = stories.filter(([,s]) => (s.status || 'Draft') === status)
      return !!group.length && <div key={status} className="detail"><h3>{status}</h3>
        {group.map(([id,s]) => <div key={id} className="list-row">
          <a href={`#projects/${id}`}>{plan.projects[s.project].name} · {s.milestone}</a>
          <small>{s.tags.join(', ')} · {linkFor(s,projectPaths) ? 'Evidence linked' : 'Needs evidence'} · {s.rehearsals.length} rehearsals</small>
        </div>)}
      </div>
    })}
  </Panel>
}

function Rehearse({id,story,update}) {
  const {state,timer} = useStudy()
  const [seconds,set] = useState(90)
  const [compare,choose] = useState('')
  const clock = state.clock
  const active = clock?.taskId === `story:${id}`
  const [latest,...older] = story.rehearsals
  const prior = older.find(a => a.id === compare) ?? older[0]
  function score(attempt, changes) {
    update({rehearsals:story.rehearsals.map(a => a.id !== attempt.id ? a : {...a,...changes})})
  }
  return <section className="stack">
    <h3>Rehearse your explanation</h3>
    <p>Speak aloud or type. No microphone is needed. Cover the problem, your contribution, the design choice and the result.</p>
    {active ? <>
      <Countdown clock={clock} />
      <label>Text rehearsal<textarea rows="5" value={story.answers?.[clock.id] ?? ''} onChange={e =>
        update({answers:{...story.answers,[clock.id]:e.target.value}})} /></label>
      <button onClick={() => timer('finish')}>Finish and score</button>
    </> : <>
      <label>Speaking time<select value={seconds} onChange={e => set(+e.target.value)}>
        {[60,90,180].map(n => <option key={n} value={n}>{n} seconds</option>)}
      </select></label>
      <button className="primary" disabled={!!clock} onClick={() => {
        update({})
        timer('start',`story:${id}`,'rehearsal',undefined,seconds)
      }}>Start rehearsal</button>
      {clock && <small>End your current session before starting a rehearsal.</small>}
    </>}
    {prior && <label>Compare latest with<select value={prior.id} onChange={e => choose(e.target.value)}>
      {older.map((r,i) => <option key={r.id} value={r.id}>Attempt {older.length-i} · {r.date}</option>)}
    </select></label>}
    {latest && <div className="grid compact">{[latest,prior].filter(Boolean).map((r,i) => <div className="stack preview" key={r.id}>
      <strong>{i ? 'Earlier' : 'Latest'} · {r.date}</strong>
      <small>{Math.round(r.elapsed/1000)} / {r.duration/1000} sec · {r.assessed ? `${r.covered.length}/4 covered` : 'Awaiting score'}</small>
      <p className="quote">{r.text}</p>
      {points.map((point,j) => <Box key={point} checked={r.covered.includes(j)}
        change={() => score(r,{covered:toggle(r.covered,j),assessed:false})}>{point}: {r.covered.includes(j) ? 'covered' : 'missed'}</Box>)}
      <label>Next improvement<textarea value={r.improvement} onChange={e => score(r,{improvement:e.target.value})} /></label>
      <button onClick={() => score(r,{assessed:true})} disabled={r.assessed || !r.improvement.trim()}>Save score</button>
    </div>)}</div>}
  </section>
}

export function StoryEditor({ id, project, milestone }) {
  const { state, patch, projectPaths, plan, today } = useStudy()
  const story = state.stories?.[id] ?? { project,milestone,tags:[],rehearsals:[] }
  const update = changes => patch(current => ({ stories:{ ...current.stories,[id]:{ ...(current.stories?.[id] ?? story),...changes } } }))
  const link = linkFor(story,projectPaths)
  const close = () => { location.hash = '#projects' }
  function queue(i) {
    const key = `interview:${id}:${i}`
    const prompt = story.prompts?.[i] ?? questions[i]
    patch(current => current.tasks[key] ? undefined : {tasks:{...current.tasks,[key]:{
      title:`Rehearse ${plan.projects[project].name}: ${prompt}`, date:today, priority:'Medium', minutes:25,
      order:Date.now(), pinned:true, custom:true, notes:`${milestone}\n${story.answers?.[i] ?? ''}\n#projects/${id}`
    }}},true)
  }
  return <Modal title="Prepare interview story" close={close} full>
    <div className="stack blind-work">
      <h3>{plan.projects[project].name} · {milestone}</h3>
      <small>Autosaved in your workspace. All performance figures are unverified.</small>
      <label>Decision status<select value={story.status ?? ''} onChange={e => update({status:e.target.value || undefined})}>
        <option value="">Draft</option><option>Implemented</option><option>Proposed</option>
      </select></label>
      <label>Commit, issue, test or demo URL<input type="url" value={story.evidence ?? ''} onChange={e => update({evidence:e.target.value})} /></label>
      <div className="row wrap"><button onClick={() => update({evidence:`#${projectPaths[project]}`})}>Link project demo</button>
        {link ? <a href={link} target="_blank" rel="noreferrer">Open evidence</a> : <small>Add a valid evidence link. Your draft is retained.</small>}
      </div>
      <fieldset><legend>Interview prompts</legend><div className="tag-options">
        {tags.map(tag => <Box key={tag} checked={story.tags.includes(tag)} change={() => update({tags:toggle(story.tags,tag)})}>{tag}</Box>)}
      </div></fieldset>
      <Fields fields={outline} object={story} update={update} />
      <Rehearse id={id} story={story} update={update} />
      <h3>Defend your decision</h3>
      <p>{story.decision || 'Describe the trade-off above.'} {link && <a href={link} target="_blank" rel="noreferrer">Inspect evidence</a>}</p>
      {questions.map((q,i) => <fieldset className="stack" key={q}>
        <legend>Follow-up {i+1}</legend>
        <label>Question<textarea value={story.prompts?.[i] ?? q} onChange={e => update({prompts:{...story.prompts,[i]:e.target.value}})} /></label>
        <label>Answer<textarea value={story.answers?.[i] ?? ''} onChange={e => update({answers:{...story.answers,[i]:e.target.value}})} /></label>
        <button disabled={!!state.tasks[`interview:${id}:${i}`]} onClick={() => queue(i)}>
          {state.tasks[`interview:${id}:${i}`] ? 'Follow-up queued' : 'Queue follow-up'}</button>
      </fieldset>)}
      <button onClick={close}>Return to projects</button>
    </div>
  </Modal>
}
