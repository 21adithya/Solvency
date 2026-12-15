import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parsePlan, shift, weekday } from '../src/plan.js'
import { decode, upgrade } from '../src/store.js'
import { makeCatalog } from '../src/catalog.js'
import { defaults, allocate, capacity, schedule, scheduleIndex, reviewsFor, eligible, windows } from '../src/schedule.js'
import { begin, credited, crossesBoundary, streaks, timerAction, workByDate } from '../src/time.js'

const read = path => readFileSync(path, 'utf8')
const catalog = makeCatalog(parsePlan(read('PLAN.md')), read('docs/PLANNER.md'))
const today = '2026-12-14'
const fresh = () => upgrade(null, catalog, today)

test('v1 → v2 reload twice and rollback retain completed, pending, and custom work', () => {
  const raw = read('tests/fixtures/study-v1.json')
  const old = decode(raw)
  const state = upgrade(old, catalog, '2026-12-15')
  for (let i = 0; i < 2; i++) {
    const again = upgrade(decode(JSON.stringify(state)), catalog, '2026-12-15')
    assert.deepEqual(again, state)
    const list = scheduleIndex(again, catalog).days['2026-12-15']
    assert.equal(list.find(t => t.completed).block, 'dsa')
    assert.equal(list.filter(t => !t.completed).length, 4)
    assert.deepEqual(again.attempts, old.attempts)
  }
  assert.deepEqual(old, decode(raw))
})

test('catalogue covers every master and all 288 problems with one resource per URL', () => {
  assert.equal(Object.keys(catalog.masters).length, 49)
  for (const ids of Object.values(catalog.masters)) for (const id of ids) {
    const t = catalog.topics[id]
    assert.ok(catalog.resources[t.read.id] && catalog.resources[t.watch.id] && t.exercise)
    assert.ok(t.description, `Missing guide for ${id}`)
    assert.equal(new Set(t.exercises.map(p => p.id)).size, t.exercises.length)
    for (const p of t.exercises) {
      assert.ok(p.href === catalog.problems[p.id]?.practice && p.href || catalog.resources[p.link?.id])
      if (p.video) assert.match(p.video, /^[\w-]{11}$/)
    }
  }
  assert.equal(new Set(Object.values(catalog.resources)).size, Object.keys(catalog.resources).length)
  assert.equal(Object.keys(catalog.problems).length, 288)
  for (const p of Object.values(catalog.problems)) {
    assert.ok(catalog.topics[p.topic].exercises.some(item => item.id === p.id), p.title)
  }
  assert.equal(new Set(Object.values(catalog.problems).map(p => p.practice)).size, 288)
  for (const p of Object.values(catalog.problems)) assert.ok(catalog.topics[p.topic] && p.hint && !p.hint.includes('undefined'))
  assert.match(catalog.findProblem('Two Sum').title, /indices.*target/)
  assert.equal(catalog.findProblem('Two Sum').id, 'J1')
  assert.equal(new Set(catalog.unified.map(t => t.id)).size, 720)
})

test('90 minute budget reserves pinned work, respects priority and shows the 10 minute shortfall', () => {
  const rules = { ...defaults(), minutes: 90 }
  const task = { date: today, parts: [], priority: 'Medium', order: 1 }
  const out = allocate([
    { ...task, id: 'sql', minutes: 25, deadline: today },
    { ...task, id: 'pinned', minutes: 30, pinned: true },
    { ...task, id: 'java', minutes: 45, priority: 'High' }
  ], rules, today)
  assert.equal(out.used[today].total, 75)
  assert.equal(out.slots.sql[0].date, '2026-12-15')
  assert.equal(out.problems[0].minutes, 10)
})

test('midweek starts and changed availability keep fixed work and remain idempotent', () => {
  const state = upgrade(null, catalog, '2026-12-16')
  const idx = scheduleIndex(state, catalog)
  assert.deepEqual(idx.weeks[0], ['2026-12-16','2026-12-17','2026-12-18','2026-12-19','2026-12-21','2026-12-22'])
  const fixed = idx.days['2026-12-16'][0]
  state.tasks[fixed.id] = { completed: '2026-12-16' }
  state.tasks.p = { title: 'Assignment', minutes: 30, pinned: true, custom: true, date: '2026-12-23', priority: 'High' }
  state.rules.rest = ['2026-12-24']
  for (const start of ['2026-12-21','2026-12-22']) {
    state.start = start
    state.slots = schedule(state, catalog, today).slots
    assert.equal(state.slots[fixed.id][0].date, fixed.date)
    assert.equal(state.slots.p[0].date, '2026-12-23')
    assert.ok(Object.values(state.slots).flat().every(p => eligible(state.rules, p.date) && weekday(p.date) !== 6))
    assert.equal(schedule(state, catalog, today).moved.length, 0)
  }
})

test('sprint shares initial identity, pauses and resumes unified work; recall skips rest dates', () => {
  const state = fresh()
  state.rules.tracks.push('sprint','java')
  state.slots = schedule(state, catalog, today).slots
  const sprint = scheduleIndex(state, catalog)
  assert.equal(sprint.tasks.filter(t => t.id === 'J1:1').length, 1)
  assert.equal(sprint.byId.get('J1:1').date, today)
  assert.ok(sprint.byId.get('u:0:dsa').date > shift(today, 14))
  state.tasks['J1:1'] = { completed: today }
  state.rules.tracks = ['unified']
  state.attempts.push({ id: 'first', title: 'Two Sum', problem: 'J1', solved: true, date: '2026-12-19' })
  state.slots = schedule(state, catalog, today).slots
  const reviews = reviewsFor(state, catalog)
  assert.equal(reviews.length, 5)
  assert.equal(state.slots[reviews[0].id][0].date, '2026-12-21')
  assert.equal(state.slots['J1:1'][0].date, today)
})

test('pause, reload, resume and duplicate finish credit exactly 25 minutes across midnight', () => {
  const state = fresh()
  const at = Date.parse('2026-12-14T18:15:00Z')
  state.clock = begin('study', 'work', 25, state.rules.zone, at)
  const id = state.clock.id
  const paused = timerAction(state, 'pause', at + 600000, id)
  const resumed = timerAction(decode(JSON.stringify(paused)), 'resume', at + 1200000, id)
  const done = timerAction(resumed, 'elapsed', at + 4000000, id)
  assert.deepEqual(workByDate(done), { '2026-12-14': 10, '2026-12-15': 15 })
  assert.deepEqual(credited([[at, at + 1800000]], state.rules.zone), { '2026-12-14': 900000, '2026-12-15': 900000 })
  assert.equal(done.sessions[id].date, '2026-12-15')
  assert.equal(Object.keys(timerAction(done, 'elapsed', at + 5000000, id).sessions).length, 1)
  assert.equal(Object.keys(done.tasks).length, 0)
})

test('Sunday is neutral, Tuesday pending then missed; corrections and historical calendar are respected', () => {
  const state = fresh()
  state.tasks = { a: { completed: '2026-12-19' }, b: { completed: '2026-12-21' } }
  assert.deepEqual(streaks(state, '2026-12-22'), { current: 2, longest: 2 })
  state.tasks.c = { completed: '2026-12-23' }
  state.rules.weekdays = [0, 2]
  assert.deepEqual(streaks(state, '2026-12-23'), { current: 1, longest: 2 })
  delete state.tasks.b
  assert.equal(streaks(state, '2026-12-23').longest, 1)
})

test('each preset counts eligible days, reuses its shared tasks and preserves the sprint sequence', () => {
  const state = fresh()
  state.rules.rest = ['2026-12-15']
  for (const [track, length] of Object.entries({ java: 24, mysql: 7, mern: 24, sprint: 15, unified: 144 })) {
    state.rules.tracks = [track]
    const next = schedule(state, catalog, today)
    assert.equal(Object.keys(next.used).length, length)
    assert.ok(Object.keys(next.used).every(day => eligible(state.rules, day)))
    assert.equal(next.problems.length, 0)
    state.slots = next.slots
    assert.equal(schedule(state, catalog, today).moved.length, 0)
    if (track === 'sprint') {
      const tasks = scheduleIndex(state, catalog).tasks
      assert.equal(tasks.at(-1).topic, 'W2')
      assert.match(tasks[12].objective, /Two Sum/)
      assert.match(tasks[13].objective, /HAVING/)
    }
  }
  state.rules.tracks = ['custom']
  state.rules.custom = ['W3','S1','J1']
  state.slots = schedule(state, catalog, today).slots
  assert.deepEqual(Object.keys(state.slots), ['W3:1','S1:1','J1:1'])
  assert.equal(scheduleIndex(state, catalog).byId.get('S1:1').requires, 'W3:1')
})

test('unsplittable work and its dependent stay out of protected blocks until the user opts into splitting', () => {
  const rules = { ...defaults(), minutes: 180 }
  const base = { parts: [], date: today, priority: 'Medium', order: 1 }
  const items = [{ ...base, id: 'long', minutes: 220 }, { ...base, id: 'dependent', minutes: 45, requires: 'long' }]
  const first = allocate(items, rules, today)
  assert.deepEqual(first.slots, {})
  assert.equal(first.problems[0].minutes, 220 - Math.max(...capacity(rules).limits))
  items[0].split = true
  const out = allocate(items, rules, today)
  assert.equal(out.slots.long.reduce((sum, part) => sum + part.minutes, 0), 220)
  assert.ok(out.slots.dependent[0].date >= out.slots.long.at(-1).date)
  for (const day of Object.values(out.used)) {
    assert.ok(day.total <= 180)
    day.blocks.forEach((used, i) => {
      assert.ok(used <= capacity(rules).limits[i])
      assert.ok(windows[i][0] + used <= windows[i][1])
    })
  }
  const pinned = allocate([{ ...base, id: 'p', minutes: 300, pinned: true }], rules, today)
  assert.equal(pinned.slots.p[0].date, today)
  assert.ok(pinned.slots.p[0].overflow)
  assert.equal(pinned.used[today].blocks.reduce((sum, v) => sum + v, 0), 0)
})

test('missed work moves only on request, an active task stays fixed, and repeated forecasts converge', () => {
  const state = fresh()
  const later = '2026-12-16'
  state.clock = begin('u:0:dev', 'work', 25, state.rules.zone, Date.now())
  state.start = '2026-12-21'
  const current = schedule(state, catalog, later)
  assert.equal(current.slots['u:0:dsa'][0].date, today)
  const moved = schedule(state, catalog, later, { missed: true })
  assert.equal(moved.slots['u:0:dev'][0].date, today)
  assert.equal(moved.slots['u:0:dsa'][0].date, state.start)
  state.slots = moved.slots
  assert.equal(schedule(state, catalog, later).moved.length, 0)
})

test('cache-aside, the Java LRU problem and the learning checklist share one recall cycle', () => {
  const state = fresh()
  state.topics[catalog.topics.cache.master] = { learned: today, steps: [], note: 'Balance staleness and read latency.', reviews: [] }
  state.attempts = [{ id: 'lru', problem: 'cache', title: 'LRU Cache', date: today, solved: true, revision: false }]
  const reviews = reviewsFor(state, catalog)
  assert.deepEqual(reviews.map(r => r.offset), [1,3,7,14,30])
  assert.ok(reviews.every(r => r.original === 'lru' && r.topic === 'cache'))
  assert.ok(catalog.unified.some(t => t.topic === 'cache' && t.week === 12 && t.block === 'dev'))
})

test('only elapsed work counts, every fourth complete interval earns a long break, and dinner triggers a warning', () => {
  let state = fresh()
  let now = Date.parse('2026-12-14T09:30:00Z')
  const { zone } = state.rules
  assert.ok(crossesBoundary(Date.parse('2026-12-14T14:00:00Z'), 1500000, zone))
  state.clock = begin('study', 'work', 25, zone, now)
  for (let i = 1; i <= 4; i++) {
    const id = state.clock.id
    now += 1500000
    state = timerAction(state, 'elapsed', now, id)
    assert.equal(state.clock.next, i < 4 ? 'short' : 'long')
    const rest = begin('study', state.clock.next, i < 4 ? 5 : 15, zone, now, state.clock.count)
    state = timerAction(state, 'next', now, id, rest)
    now += 60000
    state = timerAction(state, 'finish', now, rest.id)
    state = timerAction(state, 'next', now, rest.id, begin('study', 'work', 25, zone, now, state.clock.count))
  }
  state = timerAction(state, 'pause', now + 120000, state.clock.id)
  assert.equal(timerAction(state, 'pause', now + 130000, state.clock.id), state)
  state = timerAction(state, 'stop', now + 300000, state.clock.id)
  assert.deepEqual(workByDate(state), { [today]: 102 })
  assert.equal(Object.values(state.sessions).filter(s => s.full).length, 4)
})
