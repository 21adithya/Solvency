import { useState } from 'react'
import { BriefcaseBusiness, Plus, X } from 'lucide-react'
import { pretty } from './plan.js'
import { newest, resultOf } from './recall.js'
import { Modal, Panel, useStudy } from './ui.jsx'
import { NoticeDetails, NoticeEditor } from './Campus.jsx'

const sources = {
  personal: 'Personal practice plan', notice: 'Company notice', report: 'Candidate report · unverified'
}
const sprint = ['J1', 'J2', 'J3', 'J4']
const nameOf = p => p.resource?.label.replace(/^\d+\s*·\s*/, '') || p.title

function CompanyForm({ company, close }) {
  const { catalog, state, patch, today } = useStudy()
  const [item, set] = useState(() => company ?? {
    id: crypto.randomUUID(), name: '', role: '', round: '', deadline: '', nextAction: '',
    sourceType: 'personal', source: '', verifiedOn: '', problems: sprint
  })
  const [search, setSearch] = useState('')
  const field = key => ({ value: item[key], disabled:!!company?.notices && key !== 'round' && key !== 'nextAction',
    onChange: e => set({ ...item, [key]: e.target.value }) })
  const choices = Object.values(catalog.problems).filter(p => !item.problems.includes(p.id) &&
    `${p.title} ${nameOf(p)} ${p.id}`.toLowerCase().includes(search.trim().toLowerCase()))
  const save = e => {
    e.preventDefault()
    const profile = { ...item, name: item.name.trim(), source: item.source.trim(),
      verifiedOn: item.sourceType === 'notice' ? item.verifiedOn : '' }
    patch(current => ({ companies: [...(current.companies ?? []).filter(c => c.id !== profile.id), profile],
      companyId: profile.id }))
    close()
  }
  return <Modal title={company ? 'Edit company' : 'Add company'} close={close}>
    <form className="stack" onSubmit={save}>
      {company?.notices && <small>Use Correct notice to change confirmed fields.</small>}
      <label>Company name<input required maxLength="120" {...field('name')} /></label>
      <div className="grid compact">
        <label>Role<input {...field('role')} /></label>
        <label>Assessment round<input {...field('round')} placeholder="Coding round" /></label>
      </div>
      <label>Assessment deadline (optional)<input type="date" min="1900-01-01" max="9998-12-31" {...field('deadline')} /></label>
      <label>Source type<select {...field('sourceType')}>
        {Object.entries(sources).map(([id, text]) => <option key={id} value={id}>{text}</option>)}
      </select></label>
      <label>Source or reference<input {...field('source')} required={item.sourceType !== 'personal'}
        placeholder="Notice title, URL or report reference" /></label>
      {item.sourceType === 'notice' && <label>Notice checked on<input type="date" min="1900-01-01" max={today} {...field('verifiedOn')} /></label>}
      <label>Next action<input {...field('nextAction')} placeholder="Finish the timed round" /></label>
      <fieldset>
        <legend>Practice list ({item.problems.length})</legend>
        <small>Choose relevant exercises. New lists start with the four Java problems from the placement sprint.</small>
        {item.problems.map(id => <div className="row between" key={id}>
          <span>{nameOf(catalog.problems[id])}</span>
          <button type="button" className="icon" aria-label={`Remove ${nameOf(catalog.problems[id])}`}
            onClick={() => set({ ...item, problems: item.problems.filter(k => k !== id) })}><X /></button>
        </div>)}
        <label>Search exercises<input type="search" placeholder="Title or ID" value={search} onChange={e => setSearch(e.target.value)} /></label>
        <label>Add exercise<select value="" onChange={e => {
          set({ ...item, problems: [...item.problems, e.target.value] })
          setSearch('')
        }}>
          <option disabled value="">{choices.length ? 'Choose an exercise' : 'No more matches'}</option>
          {choices.map(p => <option value={p.id} key={p.id}>{nameOf(p)}</option>)}
        </select></label>
      </fieldset>
      <div className="row wrap between">
        <button className="primary" disabled={!item.name.trim() || (!company?.notices && (!item.problems.length ||
          (item.sourceType !== 'personal' && !item.source.trim())))}>Save company</button>
        {company && <button className="danger" type="button" onClick={() => {
          if (!confirm('Remove this company profile? Your exercises and history will stay in Practice.')) return
          patch({ companies: state.companies.filter(c => c.id !== company.id), companyId: '' })
          close()
        }}>Remove company</button>}
      </div>
    </form>
  </Modal>
}

export function Placement() {
  const { state, patch, catalog, date, due } = useStudy()
  const [editing, setEditing] = useState(null)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [topic, setTopic] = useState('')
  const [limit, setLimit] = useState(12)
  const company = state.companies?.find(c => c.id === state.companyId)
  const attempts = new Map()
  for (const a of state.attempts.filter(a => a.date <= date).sort(newest)) {
    if (a.problem && !attempts.has(a.problem)) attempts.set(a.problem, a)
  }
  const reviews = new Set(due.flatMap(t => t.problems))
  const progress = id => reviews.has(id) ? 'Review due' : !attempts.has(id) ? 'New' :
    resultOf(attempts.get(id)) === 'independent' ? 'Independent' : 'Needs practice'
  const problems = company ? company.problems.map(id => catalog.problems[id]) : Object.values(catalog.problems)
  const filtered = problems.filter(p => (!status || status === progress(p.id)) && (!topic || p.topic === topic) &&
    `${nameOf(p)} ${p.title} ${p.id}`.toLowerCase().includes(query.trim().toLowerCase()))
  const reset = () => { setQuery(''); setTopic(''); setStatus(''); setLimit(12) }
  return <Panel title="Placement practice" icon={BriefcaseBusiness} action={
    <div className="row wrap"><button className="primary" onClick={() => setEditing('paste')}>Paste notice</button>
    <button onClick={() => setEditing('new')}><Plus size={16} />Add company</button></div>}>
    <div className="stack">
      <div className="row wrap company-picker">
        <label>Company<select value={state.companyId ?? ''} onChange={e => { reset(); patch({ companyId: e.target.value }) }}>
          <option value="">All exercises</option>
          {state.companies?.map(c => <option key={c.id} value={c.id}>{[c.name, c.role, c.round].filter(Boolean).join(' · ')}</option>)}
        </select></label>
        {company && <button onClick={() => setEditing('edit')}>Edit company</button>}
      </div>
      {company ? <div className="preview stack">
        <div className="row between wrap">
          <strong>{[company.name, company.role, company.round].filter(Boolean).join(' · ')}</strong>
          {company.deadline && <strong className={company.deadline < date ? 'assisted' : ''}>
            Assessment: {pretty(company.deadline, { dateStyle: 'medium' })}</strong>}
        </div>
        <span className={company.sourceType === 'report' ? 'assisted' : ''}>{sources[company.sourceType]}
          {company.source && `: ${company.source}`}
          {company.sourceType === 'notice' && (company.verifiedOn ? ` · Checked by you ${company.verifiedOn}` : ' · Not checked yet')}
        </span>
        {company.nextAction && <p>Next: {company.nextAction}</p>}
      </div> : <p>Add a company to build a shortlist for an assessment. <a href="#roadmap">View the placement sprint</a></p>}
      {company?.notices && <NoticeDetails company={company} correct={() => setEditing('correct')} />}
      {company && !problems.length && <p>Use Edit company to add exercises to this shortlist.</p>}
      <div className="queue-filters">
        <label>Search problems<input type="search" value={query} placeholder="Title or ID" onChange={e => setQuery(e.target.value)} /></label>
        <label>Topic<select value={topic} onChange={e => setTopic(e.target.value)}>
          <option value="">All topics</option>
          {[...new Set(problems.map(p => p.topic))].map(id => <option key={id} value={id}>{catalog.topics[id].name}</option>)}
        </select></label>
        <label>Progress<select value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All results</option>
          {['New','Needs practice','Review due','Independent'].map(s => <option key={s}>{s}</option>)}
        </select></label>
      </div>
      <div className="row between"><strong aria-live="polite">{filtered.length} matching {filtered.length === 1 ? 'problem' : 'problems'}</strong>
        <button className="text-task" onClick={reset}>Clear filters</button></div>
    </div>
    {filtered.slice(0, limit).map(p => <div key={p.id} className="list-row">
      <div><a href={p.practice}>{nameOf(p)}</a><small>{progress(p.id)}</small></div>
      <a className="btn" href={`#practice/blind/${p.id}`}>{attempts.has(p.id) ? 'Blind retry' : 'Blind attempt'}</a>
    </div>)}
    {filtered.length > limit && <button onClick={() => setLimit(limit + 12)}>Show more</button>}
    {['paste','correct'].includes(editing) ? <NoticeEditor company={editing === 'correct' ? company : null}
      close={() => { reset(); setEditing(null) }} /> : editing && <CompanyForm company={editing === 'edit' ? company : null} close={() => { reset(); setEditing(null) }} />}
  </Panel>
}
