import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { adminOnly, check, id, text } from './auth.js'

export async function paged(db, req, select, from, order, args = []) {
  const { page, size } = z.object({
    page: z.coerce.number().int().min(1).max(100000).default(1),
    size: z.coerce.number().int().min(1).max(50).default(10)
  }).parse(req.query)
  const { total } = await db.one(`SELECT COUNT(*) AS total ${from}`, args)
  // LIMIT and OFFSET are validated integers. Only server-defined clauses enter the SQL.
  const items = await db.all(`SELECT ${select} ${from} ORDER BY ${order} LIMIT ${size} OFFSET ${(page - 1) * size}`, args)
  return { page, size, total, items }
}

export function campusRoutes(api, db) {
  api.get('/students', adminOnly, async (req, res) => {
    res.json(await paged(db, req, 'id,name,email', "FROM users WHERE role='student'", 'name,id'))
  })
  api.patch('/students/:id', adminOnly, async (req, res) => {
    const { name, email } = z.object({ name: text(80), email: z.email().max(200).toLowerCase() }).parse(req.body)
    check(await db.run("UPDATE users SET name=?,email=? WHERE id=? AND role='student'",
      [name, email, id.parse(req.params.id)]), 404, 'Student not found.')
    res.json({ name, email })
  })
  api.get('/courses', async (req, res) => {
    res.json(await paged(db, req, 'id,title', 'FROM courses', 'title,id'))
  })
  api.post('/courses', adminOnly, async (req, res) => {
    const course = { id: randomUUID(), title: text(100).parse(req.body?.title) }
    await db.run('INSERT INTO courses (id,title) VALUES (?,?)', [course.id, course.title])
    res.status(201).json(course)
  })
  api.patch('/courses/:id', adminOnly, async (req, res) => {
    const title = text(100).parse(req.body?.title)
    check(await db.run('UPDATE courses SET title=? WHERE id=?', [title, id.parse(req.params.id)]), 404, 'Course not found.')
    res.json({ title })
  })
  api.delete('/courses/:id', adminOnly, async (req, res) => {
    check(await db.run('DELETE FROM courses WHERE id=?', [id.parse(req.params.id)]), 404, 'Course not found.')
    res.sendStatus(204)
  })
  api.get('/enrollments', async (req, res) => {
    const own = req.user.role !== 'admin'
    res.json(await paged(db, req, 'u.id AS "studentId",c.id AS "courseId",u.name,c.title',
      `FROM enrollments e JOIN users u ON e.student_id=u.id JOIN courses c ON e.course_id=c.id${own ? ' WHERE u.id=?' : ''}`,
      'c.title,u.name,u.id', own ? [req.user.id] : []))
  })
  api.route('/enrollments/:course/:student').all((req, res, next) => {
    id.parse(req.params.course)
    id.parse(req.params.student)
    check(req.user.role === 'admin' || req.user.id === req.params.student, 403, 'Only your own enrollments are accessible.')
    next()
  }).put(async (req, res) => {
    const { course, student } = req.params
    const inserted = await db.run(`INSERT INTO enrollments (course_id,student_id)
      SELECT c.id,u.id FROM courses c CROSS JOIN users u WHERE c.id=? AND u.id=? AND u.role='student'`, [course, student])
    check(inserted, 404, 'Course or student not found.')
    res.sendStatus(204)
  }).delete(async (req, res) => {
    await db.run('DELETE FROM enrollments WHERE course_id=? AND student_id=?', [req.params.course, req.params.student])
    res.sendStatus(204)
  })
}
