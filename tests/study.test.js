import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dueReviews, hours, monday, parsePlan, shift, stats, weekOf } from '../src/plan.js'
import { blank, decode } from '../src/store.js'
import { labs, challenges } from '../src/curriculum.js'
import { workshops } from '../src/workshops.js'
import { filterTasks, readTasks } from '../src/projects/tasks.js'

const plan = parsePlan(readFileSync('PLAN.md', 'utf8'))

test('every week has a project, six paired Java exercises and a demo', () => {
  assert.equal(plan.weeks.length, 24)
  assert.equal(plan.topics.flatMap(g => g.items).length, 49)
  assert.equal(plan.fields.length, 7)
  assert.equal(plan.assessment.length, 5)
  for (const { number } of plan.weeks) {
    assert.equal(plan.projects.filter(p => p.start <= number && p.end >= number).length, 1)
    const [title, build, interview, ...days] = labs[number - 1]
    assert.ok(title && build && interview)
    assert.equal(days.length, 6)
    assert.equal(workshops[number - 1].build.length, 5)
    assert.equal(workshops[number - 1].interview.length, 5)
    for (const task of days) assert.equal(task.split('|').filter(Boolean).length, 2)
  }
  assert.equal(new Set(Object.values(challenges).flat()).size, 50)
})

test('calendar respects Monday, DST, leap years and the end of the plan', () => {
  assert.equal(monday('2024-03-03'), '2024-02-26')
  assert.equal(shift('2024-02-28', 1), '2024-02-29')
  const start = '2026-03-02'
  assert.equal(weekOf(start, '2026-03-01'), 0)
  assert.equal(weekOf(start, '2026-03-09'), 2)
  assert.equal(weekOf(start, shift(start, 167)), 24)
  assert.equal(weekOf(start, shift(start, 168)), 25)
})

test('the five reviews are anchored to learning, skip completed intervals and keep overdue work', () => {
  const topics = { SQL: { learned: '2026-12-31', reviews: [3] }, Java: { reviews: [] } }
  assert.deepEqual(dueReviews(topics, '2027-01-01'), [{ name: 'SQL', date: '2027-01-01', n: 1 }])
  assert.deepEqual(dueReviews(topics, '2027-01-30').map(r => r.n), [1, 7, 14, 30])
})

test('manual focus hours replace generated time; repeated attempts count once toward distinct revision', () => {
  const state = blank()
  const full = { done: ['dsa', 'dev', 'cs', 'practice', 'recall'] }
  assert.equal(hours(full), 7)
  for (let i = 0; i < 6; i++) state.days[shift(state.start, i)] = full
  assert.equal(stats(state, 1, plan.projects).hours, 42)
  state.days[state.start] = { ...full, hours: 0 }
  state.days[shift(state.start, 7)] = full
  state.attempts = ['Two sum', 'two SUM '].map(title => ({ title, revision: true, date: state.start }))
  const totals = stats(state, 1, plan.projects)
  assert.equal(totals.hours, 35)
  assert.equal(totals.attempts, 2)
  assert.equal(totals.revisions, 1)
})

test('backups round-trip; invalid dates and progress are rejected before restore', () => {
  const state = blank()
  state.days[state.start] = { hours: 4.5, checked: [0, 2], notes: ['binary search'] }
  assert.deepEqual(decode(JSON.stringify(state)), state)
  state.days[state.start].hours = -3
  assert.throws(() => decode(JSON.stringify(state)))
  assert.throws(() => decode(JSON.stringify({ ...blank(), start: '2026-02-30' })))
})

test('TaskFlow preserves legacy completion and combines text and status filters', () => {
  const tasks = readTasks({ getItem: key => key.endsWith('v1') ? JSON.stringify([
    { id: 1, text: 'Fix mobile', done: true }, { id: 2, text: 'Fix desktop', done: false }
  ]) : null })
  assert.deepEqual(filterTasks(tasks, ' FIX ', 'Done'), [{ id: '1', title: 'Fix mobile', status: 'Done' }])
})
