import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { Panel } from '../ui.jsx'
import { Pager, submit, useAccount, useData } from './api.jsx'

function Students({ selected, choose }) {
  const { api } = useAccount()
  const [page, select] = useState(1)
  const [edit, setEdit] = useState(null)
  const data = useData(`/students?page=${page}`)
  return <Panel title="Students">
    <form key={edit?.id} className="stack" onSubmit={submit(async fields => {
      await api(edit ? `/students/${edit.id}` : '/students', edit ? 'PATCH' : 'POST', fields)
      setEdit(null)
    })}>
      <label>Student name<input name="name" required maxLength="80" defaultValue={edit?.name} /></label>
      <label>Student email<input type="email" name="email" required defaultValue={edit?.email} /></label>
      {!edit && <label>Initial password<input name="password" type="password" autoComplete="new-password" minLength="8" required /></label>}
      <div className="row">
        <button type="submit">{edit ? 'Save student' : 'Add student'}</button>
        {edit && <button type="button" onClick={() => setEdit(null)}>Cancel</button>}
      </div>
    </form>
    {data?.items.map(s => <div className="list-row" key={s.id}>
      <span>{s.name}<small>{s.email}</small></span>
      <button aria-pressed={s.id === selected?.id} onClick={() => choose(s)}>{s.id === selected?.id ? 'Selected' : 'Select'}</button>
      <button className="icon" aria-label={`Edit ${s.name}`} onClick={() => setEdit(s)}><Pencil /></button>
    </div>)}
    <Pager data={data} select={select} />
  </Panel>
}

function Courses({ student }) {
  const { api, admin } = useAccount()
  const [page, select] = useState(1)
  const courses = useData(`/courses?page=${page}`)
  const [edit, setEdit] = useState(null)
  return <Panel title="Courses">
    {admin && <form key={edit?.id} className="row entry wrap" onSubmit={submit(async fields => {
      await api(edit ? `/courses/${edit.id}` : '/courses', edit ? 'PATCH' : 'POST', fields)
      setEdit(null)
    })}>
      <label>Course name<input name="title" defaultValue={edit?.title} required maxLength="100" /></label>
      <button type="submit">{edit ? 'Save course' : 'Add course'}</button>
      {edit && <button type="button" onClick={() => setEdit(null)}>Cancel</button>}
    </form>}
    {admin && <p>{student ? `Enrolling ${student.email}` : 'Select a student to enroll them.'}</p>}
    {courses?.items.length === 0 && <p>No courses on this page.</p>}
    {courses?.items.map(c => <div className="list-row" key={c.id}>
      <strong>{c.title}</strong>
      <div className="row">
        <button disabled={!student} onClick={() => api(`/enrollments/${c.id}/${student.id}`, 'PUT').catch(() => {})}>Enroll</button>
        {admin && <>
          <button className="icon" aria-label={`Edit ${c.title}`} onClick={() => setEdit(c)}><Pencil /></button>
          <button className="icon danger" aria-label={`Remove ${c.title}`} onClick={() => {
            if (confirm('Delete course and its enrollments?')) api(`/courses/${c.id}`, 'DELETE').catch(() => {})
          }}><Trash2 /></button>
        </>}
      </div>
    </div>)}
    <Pager data={courses} select={select} />
  </Panel>
}

export default function Campus() {
  const { api, user, admin } = useAccount()
  const [student, choose] = useState(null)
  const [page, select] = useState(1)
  const data = useData(`/enrollments?page=${page}`)
  return <div className="grid">
    {admin && <Students selected={student} choose={choose} />}
    <div className="stack large">
      <Courses student={admin ? student : user} />
      <Panel title={admin ? 'Enrollments' : 'My enrollments'}>
        {!data?.items.length && <p>No enrollments on this page.</p>}
        {data?.items.map(e => <div key={`${e.studentId}:${e.courseId}`} className="list-row">
          <span>{e.title}<small>{e.name}</small></span>
          <button onClick={() => api(`/enrollments/${e.courseId}/${e.studentId}`, 'DELETE').catch(() => {})}>Withdraw</button>
        </div>)}
        <Pager data={data} select={select} />
      </Panel>
    </div>
  </div>
}
