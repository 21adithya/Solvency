import { useState } from 'react'
import { Box, Modal, Panel, useStudy } from './ui.jsx'
import { distance, toggle } from './plan.js'
import { comparePlans, confirmNotice, eligibility, events, labels, matches, parseNotice, profileFields, registrationURL, splitList } from './campus.js'

export function NoticeEditor({ company, close }) {
  const { state, patch, today } = useStudy()
  const [raw, setRaw] = useState('')
  const [notice, setNotice] = useState(company?.notices.at(-1))
  const [id, select] = useState(company?.id ?? '')
  const companies = state.companies ?? []
  const old = companies.find(c => c.id === id)
  const previous = old?.notices?.at(-1)?.values ?? old
  const v = notice?.values
  const similar = v && matches(companies,v)
  function parse() {
    const next = parseNotice(raw)
    const candidates = matches(companies,next.values)
    select(candidates.length === 1 ? candidates[0].id : '')
    setNotice(next)
  }
  return <Modal title={company ? 'Correct notice' : 'Paste notice'} close={close}>
    {!notice ? <>
      <label>Original notice<textarea rows="9" value={raw} onChange={e => setRaw(e.target.value)}
        placeholder="One labelled field per line. Use YYYY-MM-DD for dates." /></label>
      <button className="primary" onClick={parse}>{raw.trim() ? 'Review notice' : 'Enter manually'}</button>
    </> : <form className="stack" onSubmit={e => {
      e.preventDefault()
      patch(confirmNotice(companies,old?.id ?? crypto.randomUUID(),notice,today))
      close()
    }}>
      <details><summary>Original notice</summary><p className="quote">{notice.raw || 'Manual entry'}</p></details>
      {companies.length > 0 && <>
        <label>Compare with existing entry<select value={id} onChange={e => select(e.target.value)}>
          <option value="">Choose an entry</option><option value="new">Create separate application</option>
          {[...similar,...companies.filter(c => !similar.includes(c))].map(c => <option key={c.id} value={c.id}>
            {[c.name,c.role,c.notices?.at(-1)?.values.drive,c.source].filter(Boolean).join(' · ')}</option>)}
        </select></label>
        {similar.length > 0 && <small>Possible match. Check the role, drive and source before confirming.</small>}
      </>}
      <p>Blank values are unknown. Use commas for lists and explicit limits like ≥ written as &gt;=. Confirming replaces the displayed fields and retains prior notices.</p>
      {Object.entries(labels).map(([key,label]) => {
        const date = ['registration','deadline'].includes(key)
        return <div className="grid compact" key={key}>
          <label>{label}<input type={date ? 'date' : key === 'url' ? 'url' : 'text'} required={key === 'name'}
            min={date ? '1900-01-01' : undefined} max={date ? '9998-12-31' : undefined} value={v[key] ?? ''}
            onChange={e => setNotice({ ...notice,values:{ ...v,[key]:e.target.value } })} /></label>
          <div><small className="quote">{notice.quotes[key] || 'No labelled source'}</small>
            {old && <small className={previous[key] !== v[key] ? 'assisted' : ''}>Current: {previous[key] || 'Not provided'}</small>}
          </div>
        </div>
      })}
      {v.url && !registrationURL(v.url) && <small role="alert">Use a valid HTTP or HTTPS link.</small>}
      <button className="primary" disabled={!v.name.trim() || (!!v.url && !registrationURL(v.url)) || (!id && similar.length > 0)}>
        {old ? 'Approve update' : 'Confirm notice'}</button>
    </form>}
  </Modal>
}

export function AcademicProfile() {
  const { state, patch } = useStudy()
  return <details><summary>Academic profile · optional</summary><div className="grid compact">
    {Object.entries(profileFields).map(([key,label]) => <label key={key}>{label}
      <input type={['branch','batch'].includes(key) ? 'text' : 'number'} min="0" step={key === 'backlogs' ? '1' : 'any'}
        value={state.academic?.[key] ?? ''} onChange={e => {
          if (e.target.validity.valid) patch({ academic:{ ...state.academic,[key]:e.target.value } })
        }} /></label>)}
  </div><small>Saved in your workspace. CGPA and percentage are assessed separately.</small></details>
}

export function NoticeDetails({ company, correct }) {
  const { state, patch } = useStudy()
  const notice = company.notices.at(-1)
  const v = notice.values
  const change = fields => patch({ companies:state.companies.map(c => c.id === company.id ? { ...c,...fields } : c) })
  return <section className="stack">
    <div className="row wrap between"><h3>Application checklist</h3><button onClick={correct}>Correct notice</button></div>
    <label>Application stage<select value={company.stage || 'Preparing'} onChange={e => change({ stage:e.target.value })}>
      {['Preparing','Registered','Assessment','Interview','Offer','Closed'].map(s => <option key={s}>{s}</option>)}
    </select></label>
    <p>{v.drive || 'Drive not specified'} · Register by {v.registration || 'unknown'} · Assessment {v.deadline || 'unknown'}</p>
    {registrationURL(v.url) && <a target="_blank" rel="noreferrer" href={v.url}>Open registration site</a>}
    <fieldset><legend>Documents ready</legend>
      {!v.documents && <small>No documents listed</small>}
      {splitList(v.documents).map(doc => <Box key={doc} checked={company.ready?.includes(doc)}
        change={() => change({ ready:toggle(company.ready,doc) })}>{doc}</Box>)}
    </fieldset>
    <AcademicProfile />
    <div>{Object.entries(profileFields).map(([k,label]) => <div className="list-row" key={k}>
      <div>{label}: {v[k] || 'Unknown'} · Yours: {state.academic?.[k] || 'Unknown'}
        <small>Profile: manual · Rule: {notice.quotes[k] || 'Manual or unspecified'}</small></div>
      <strong>{eligibility(k,v[k],state.academic?.[k])}</strong>
    </div>)}</div>
    <a href="#calendar">Compare plans for {v.topics || 'your assessment'}</a>
    <details><summary>Notice history ({company.notices.length})</summary>
      {company.notices.map((n,i) => <details key={i}><summary>Revision {i+1} · {n.confirmed} · {n.values.source || 'Manual'}</summary>
        <p className="quote">{n.raw}</p>
        {Object.entries(labels).map(([k,label]) => <p key={k}>{label}: {n.values[k] || 'Unknown'}</p>)}
      </details>)}
    </details>
  </section>
}

export function CampusDates() {
  const { state, patch, setDate } = useStudy()
  const list = events(state.companies)
  return list.length > 0 && <Panel title="Campus reminders">
    {list.map(event => <div className="list-row" key={event.id}>
      <a href="#practice/placement" onClick={() => patch({ companyId:event.company })}>{event.title}</a>
      <button onClick={() => setDate(event.date)}>{event.date}</button>
    </div>)}
  </Panel>
}

export function Comparison({ close }) {
  const { state, catalog, today, applyComparison } = useStudy()
  const company = state.companies?.find(c => c.id === state.companyId)
  const [baseline, reset] = useState(state)
  const [end, setEnd] = useState(company?.deadline || state.rules.target || '')
  const [text, setText] = useState(company?.notices?.at(-1)?.values.topics || '')
  const [pins, pin] = useState([])
  const [reduced, reduce] = useState(Math.max(1,Math.floor(state.rules.minutes/2)))
  const [stale, flag] = useState(false)
  const topics = splitList(text)
  const valid = end && end >= today && distance(today,end) <= 3660 && reduced > 0 && reduced <= state.rules.minutes
  const outdated = baseline !== state || stale
  const choices = valid && !outdated ? comparePlans(state,catalog,today,end,topics,pins.filter(t => topics.includes(t)),reduced) : []
  return <div className="stack">
    <h3>Compare plans{company && ` · ${company.name}`}</h3>
    <p>Uses the saved calendar through the deadline. Available minutes exclude breaks and fixed work. A reduced limit applies to this comparison, not future calendar settings.</p>
    <label>Plan through<input type="date" min={today} value={end} onChange={e => setEnd(e.target.value)} /></label>
    <label>Reduced minutes per day<input type="number" min="1" max={state.rules.minutes} value={reduced || ''} onChange={e => reduce(+e.target.value)} /></label>
    <label>Required topics, comma separated<input value={text} onChange={e => setText(e.target.value)} placeholder="Topic names or catalogue IDs" /></label>
    {topics.map(t => <Box key={t} checked={pins.includes(t)} change={() => pin(toggle(pins,t))}>Must cover: {t}</Box>)}
    {!valid && <p>Choose a deadline within ten years and a reduced daily limit within your budget.</p>}
    {outdated && <button onClick={() => { reset(state); flag(false) }}>Schedule changed · Refresh comparison</button>}
    {choices.map(c => <section key={c.title} className="preview stack">
      <h3>{c.title}</h3>
      <p>{c.available} min available · {c.requestedMinutes} min requested</p>
      {c.unavailable ? <p>Cannot fit these blocks. Shorten or split: {c.unavailable.join(', ')}</p> : <>
        <strong>{c.shortfall} min shortfall · {c.covered.length}/{topics.length} topics planned</strong>
        <p>Covered: {c.covered.join(', ') || 'None'} · Missing: {topics.filter(t => !c.covered.includes(t)).join(', ') || 'None'}</p>
        <p>Next project: {c.project || 'Unscheduled'} · {c.reviews.length} reviews moved</p>
        <details><summary>Omitted work ({c.omitted.length})</summary><div className="preview-list">
          {c.omitted.map(t => <p key={t.id}>{t.title} · {t.minutes} min → {c.slots[t.id]?.[0].date}</p>)}
        </div></details>
        {!!c.moved.length && <>
          <details open><summary>Changes ({c.moved.length})</summary><div className="preview-list">
            {c.moved.map(t => <p key={t.id}>{t.title}{t.review && ' (review)'} · {t.date} → {c.slots[t.id].map(p => `${p.date} block ${p.block+1}`).join(', ')}
              {c.changes[t.id] && ` · ${t.priority} → High`}</p>)}
          </div></details>
          <button type="button" onClick={() => applyComparison(baseline,c) ? close() : flag(true)}>Apply {c.title.toLowerCase()}</button>
        </>}
      </>}
    </section>)}
    <button type="button" onClick={close}>Cancel comparison</button>
  </div>
}
