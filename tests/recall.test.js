import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parsePlan } from '../src/plan.js'
import { makeCatalog } from '../src/catalog.js'
import { decode, upgrade } from '../src/store.js'
import { previewMode, schedule, scheduleIndex } from '../src/schedule.js'
import { attemptChanges, mistakeTrends, practiceRates, resultOf } from '../src/recall.js'
import { promptFor } from '../src/prompts.js'

const read = path => readFileSync(path, 'utf8')
const catalog = makeCatalog(parsePlan(read('PLAN.md')), read('docs/PLANNER.md'))
const monday = '2026-12-14'
const fresh = () => ({ ...upgrade(null, catalog, monday), reviewMode: 'adaptive' })
const reload = state => upgrade(decode(JSON.stringify(state)), catalog, monday)
const attempt = (id, date, outcome, revision = false) => ({
  id, date, outcome, revision, blind: true, title: 'Daily Temperatures', problem: 'J4',
  approach: 'Scan from the right.', reasoning: 'Later days are resolved.', pattern: 'Jump pointers',
  tags: [], mistakes: '', cost: 'O(n)'
})
function record(state, item, action) {
  const next = { ...state, ...attemptChanges(state, item, catalog, action) }
  next.slots = schedule(next, catalog, item.date, { reviewsOnly: true }).slots
  return reload(next)
}
const reviews = state => scheduleIndex(state, catalog).tasks.filter(t => t.review)
const pending = state => reviews(state).filter(t => !t.completed)

test('pre-placement v2 reload is additive; mode previews protect prior work and never schedule both modes', () => {
  const old = decode(read('tests/fixtures/study-v2.json'))
  const state = reload(reload(old))
  assert.deepEqual(state, { ...old, reviewMode: 'fixed' })
  const preview = previewMode(state, catalog, monday, 'adaptive')
  assert.equal(preview.before.length, 4)
  assert.equal(preview.after.length, 1)
  assert.deepEqual(old.slots, state.slots)
  const next = reload({ ...state, ...preview.changes })
  assert.deepEqual(next.attempts, old.attempts)
  assert.deepEqual(next.tasks, old.tasks)
  for (const id of Object.keys(old.tasks)) assert.deepEqual(next.slots[id], old.slots[id])
  assert.deepEqual(reviews(next).map(t => [t.mode, Boolean(t.completed)]), [['fixed', true], ['adaptive', false]])
  const back = reload({ ...next, ...previewMode(next, catalog, monday, 'fixed').changes })
  assert.deepEqual(pending(back).map(t => t.date), ['2026-12-17', '2026-12-21', '2026-12-28', '2027-01-13'])
})

test('adaptive intervals use graded review streaks, survive repeated saves and reset after help', () => {
  let state = fresh()
  const run = [
    [monday, 'forgot', 1], ['2026-12-15', 'solution', 2], ['2026-12-17', 'hint', 3],
    ['2026-12-21', 'independent', 7], ['2026-12-28', 'independent', 14], ['2027-01-11', 'independent', 30],
    ['2027-02-10', 'hint', 3]
  ]
  for (const [i, [date, outcome, days]] of run.entries()) {
    const item = attempt(`a${i}`, date, outcome, i > 0)
    state = record(state, item)
    assert.equal(attemptChanges(state, item, catalog), undefined)
    assert.equal(state.attempts.length, i + 1)
    assert.equal(pending(state).length, 1)
    assert.equal(pending(state)[0].offset, days)
    assert.equal(pending(state)[0].original, item.id)
    assert.equal(reviews(state).filter(t => t.completed).length, i)
  }
  assert.equal(practiceRates(state.attempts).recall.independent, 3)
  assert.equal(practiceRates(state.attempts).recall.total, 6)
})

test('a full slot, a rest day and rescheduling change only the scheduled date, never the due date or outcome', () => {
  const state = fresh()
  state.rules.rest = ['2026-12-16']
  state.rules.minutes = 265
  state.slots = schedule(state, catalog, monday).slots
  const next = record(state, attempt('a', monday, 'forgot'))
  const [review] = pending(next)
  assert.equal(review.due, '2026-12-15')
  assert.ok(review.date > '2026-12-16')
  const later = '2027-12-15'
  const missed = schedule(next, catalog, later)
  assert.deepEqual(missed.slots[review.id], next.slots[review.id])
  const moved = schedule(next, catalog, later, { missed: true })
  assert.ok(moved.slots[review.id][0].date >= later)
  assert.equal(pending({ ...next, slots: moved.slots })[0].due, review.due)
  assert.equal(next.attempts.length, 1)
})

test('a missed fixed review survives opt-in until attempted, then one adaptive slot replaces the rest', () => {
  const state = record({ ...fresh(), reviewMode: 'fixed' }, attempt('a', monday, 'independent'))
  assert.deepEqual(pending(state).map(r => r.offset), [1,3,7,14,30])
  const today = '2026-12-16'
  const next = { ...state, ...previewMode(state, catalog, today, 'adaptive').changes }
  assert.deepEqual(pending(next).map(r => [r.mode, r.date]), [['fixed', '2026-12-15']])
  const done = record(next, attempt('b', today, 'hint', true))
  assert.deepEqual(pending(done).map(r => [r.mode, r.date]), [['adaptive', '2026-12-19']])
  assert.equal(reviews(done).find(r => r.completed).id, 'problem:J4:review:1')
  assert.equal(done.attempts.length, 2)
})

test('returning to fixed skips elapsed offsets and switching again does not hold phantom missed work', () => {
  const first = record(fresh(), attempt('a', monday, 'hint'))
  const today = '2026-12-17'
  const state = record(first, attempt('b', today, 'independent', true))
  const fixed = reload({ ...state, ...previewMode(state, catalog, today, 'fixed').changes })
  assert.deepEqual(pending(fixed).map(r => r.offset), [7,14,30])
  assert.equal(reviews(fixed).find(t => t.completed).mode, 'adaptive')
  const back = reload({ ...fixed, ...previewMode(fixed, catalog, today, 'adaptive').changes })
  assert.deepEqual(pending(back), pending(state))
  assert.deepEqual(back.slots, state.slots)
})

test('editing or removing a grade updates the next review without losing prior reviews or upgrading assisted results', () => {
  const item = { ...attempt('a', monday, 'independent'), revealed: 'hint' }
  let state = record(fresh(), item)
  assert.equal(resultOf(state.attempts[0]), 'hint')
  assert.equal(pending(state)[0].date, '2026-12-17')
  state = record(state, { ...item, revealed: undefined }, 'edit')
  assert.equal(state.attempts[0].help, 'hint')
  const retry = attempt('b', '2026-12-17', 'independent', true)
  state = record(state, retry)
  assert.equal(pending(state)[0].date, '2026-12-24')
  state = record(state, { ...retry, outcome: 'forgot' }, 'edit')
  assert.equal(pending(state)[0].date, '2026-12-18')
  state = record(state, retry, 'delete')
  assert.equal(pending(state)[0].date, '2026-12-17')
  assert.equal(reviews(state).length, 1)
})

test('five mistakes on the same exercise count once; drafts and ungraded checkmarks earn no recall credit', () => {
  const records = Array.from({ length: 5 }, (_, i) => ({
    ...attempt(`a${i}`, monday, 'hint', i > 0), title: i ? catalog.problems.J4.title : 'Daily Temperatures',
    tags: ['Boundary cases', 'Reasoning']
  }))
  const groups = mistakeTrends(records, monday)
  assert.equal(groups.length, 2)
  assert.ok(groups.every(g => g.count === 1 && g.recent === 1 && g.previous === 0 && g.rows.length === 5))
  assert.ok(mistakeTrends(records, '2026-12-21').every(g => g.previous === 1 && !g.recent))
  const ungraded = [{ solved: true, fromCheck: true, revision: true, blind: true }, { revision: true, blind: true }]
  assert.equal(practiceRates(ungraded).recall.total, 0)
  const { solves, recall } = practiceRates([...records, ...ungraded, attempt('pass', '2026-12-17', 'independent', true)])
  assert.deepEqual(solves, { independent: 1, total: 6, from: monday, to: '2026-12-17' })
  assert.equal(recall.total, 5)
  assert.equal(recall.independent, 1)
})

test('blind prompts omit the prescribed method and backups reject dangling company exercises', () => {
  assert.doesNotMatch(promptFor(catalog.problems.J4), /stack|indices|monotonic/i)
  assert.doesNotMatch(promptFor(catalog.problems.J2), /binary search|midpoint/i)
  assert.doesNotMatch(promptFor(catalog.problems['java-15-2-1']), /heap|dijkstra/i)
  const profile = { id: 'one', role: '', name: 'Campus', round: '', sourceType: 'personal', source: '',
    deadline: '', verifiedOn: '', nextAction: '', problems: ['J4'] }
  assert.throws(() => reload({ ...fresh(), companies: [{ ...profile, problems: ['unknown'] }] }))
  assert.throws(() => reload({ ...fresh(), companies: [profile, profile] }))
  assert.throws(() => reload({ ...fresh(), companies: [{ ...profile, problems: ['J4', 'J4'] }] }))
})
