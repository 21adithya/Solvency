import { useEffect, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Panel, Tabs } from '../ui.jsx'
import { filterTasks, readLegacyTasks, readTasks, statuses, taskKey } from './tasks.js'
import { workspaceStorage, connected } from '../cloud.js'

export default function TaskFlow() {
  const [tasks, setTasks] = useState(() => readTasks(workspaceStorage))
  const [title, setTitle] = useState('')
  const [id, edit] = useState(null)
  const [filter, select] = useState('All')
  const [query, search] = useState('')
  const [error, setError] = useState('')
  function save(next) {
    try {
      workspaceStorage.setItem(taskKey, JSON.stringify(next))
      setTasks(next)
      setError('')
      return true
    } catch { setError('Unable to save. Check browser storage.') }
  }
  useEffect(() => {
    if (connected() && !tasks.length) {
      const legacy = readLegacyTasks(localStorage)
      if (legacy.length) save(legacy)
    }
    // One-time legacy import only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const visible = filterTasks(tasks, query, filter)
  const update = (id, values) => save(tasks.map(t => t.id === id ? { ...t, ...values } : t))
  const cancel = () => { setTitle(''); edit(null) }
  return <div className="stack large tasks">
    <div><h1>TaskFlow</h1><p>{tasks.filter(t => t.status === 'Done').length} of {tasks.length} complete</p></div>
    <Panel>
      <form className="row entry wrap" onSubmit={e => {
        e.preventDefault()
        if (!title.trim()) return
        const ok = id ? update(id, { title: title.trim() }) :
          save([{ id: crypto.randomUUID(), title: title.trim(), status: statuses[0] }, ...tasks])
        if (ok) { cancel(); select('All'); search('') }
      }}>
        <label>Task title<input value={title} onChange={e => setTitle(e.target.value)} maxLength="200" required /></label>
        <button className="primary" disabled={!title.trim()}>{id ? 'Save changes' : <><Plus size={17} />Add task</>}</button>
        {id && <button type="button" onClick={cancel}>Cancel</button>}
      </form>
      {error && <p role="alert">{error}</p>}
    </Panel>
    <label>Search tasks<input type="search" value={query} onChange={e => search(e.target.value)} /></label>
    <Tabs tabs={['All', ...statuses]} current={filter} select={select} />
    <Panel>
      {!visible.length && <p>{tasks.length ? 'No tasks match these filters.' : 'Add a task to get started.'}</p>}
      {visible.map(t => <div className="list-row" key={t.id}>
        <strong className={t.status === 'Done' ? 'strike' : ''}>{t.title}</strong>
        <div className="row">
          <select aria-label={`Status of ${t.title}`} value={t.status} onChange={e => update(t.id, { status: e.target.value })}>
            {statuses.map(s => <option key={s}>{s}</option>)}
          </select>
          <button className="icon" aria-label={`Edit ${t.title}`} onClick={() => { setTitle(t.title); edit(t.id); window.scrollTo(0, 0) }}><Pencil /></button>
          <button className="icon danger" aria-label={`Delete ${t.title}`} onClick={() => {
            if (confirm('Delete this task?') && save(tasks.filter(item => item.id !== t.id)) && id === t.id) cancel()
          }}><Trash2 /></button>
        </div>
      </div>)}
    </Panel>
  </div>
}
