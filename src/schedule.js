import { shift, weekday } from './plan.js'
import { blocks } from './catalog.js'
import { draftKey, reviewsFor } from './recall.js'

export { reviewsFor }

export const presets = {
  unified: 'Unified · 24 weeks', sprint: 'Placement sprint · 15 days', java: 'Java DSA · 4 weeks',
  mysql: 'MySQL · 7 days', mern: 'MERN · 4 weeks', custom: 'Custom'
}
const weeks = keys => keys.split(' ').flatMap(k => Array(6).fill(k))
const templates = {
  sprint: 'J1 J1 J2 J2 S1 S1 S2 J3 J3 J4 W1 W2 J1 S2 W2'.split(' '),
  java: weeks('J1 J2 J3 J4'), mysql: 'S1 S1 S1 S2 S2 S1 S2'.split(' '), mern: weeks('W1 W2 W3 W4')
}
const sqlSteps = [
  'Join each person to an address by ID.', 'Keep people with no matching address.', 'Test a missing row and multiple matches.',
  'Count distinct students per class.', 'Test the threshold with four and five students.',
  'Join a class list to its enrollments and include empty classes.', 'Report classes with at least five distinct students. Verify the boundary.'
]
const sprintMocks = [
  'Solve Two Sum in Java under time pressure. Explain the invariant and test duplicates.',
  'Write a timed report using LEFT JOIN, GROUP BY and HAVING. Correct missing-match errors.',
  'Build a timed React checklist with one update per click. Retest after correcting mistakes.'
]
export const defaults = () => ({
  tracks: ['unified'], weekdays: [0, 1, 2, 3, 4, 5], minutes: 420, rest: [], target: '',
  custom: [], zone: 'Asia/Kolkata', work: 25, short: 5, long: 15
})
export const eligible = (rules, date) => rules.weekdays.includes(weekday(date)) && !rules.rest.includes(date)
export const rank = { High: 0, Medium: 1, Low: 2 }
export const compare = (a, b) => rank[a.priority] - rank[b.priority] ||
  (a.deadline || '9999').localeCompare(b.deadline || '9999') || a.order - b.order

// Budgets are focused minutes. Bound each block separately so dinner and the
// afternoon break never become schedulable, even on a very long study day.
export const windows = [[900, 1050], [1065, 1185], [1230, 1290], [1290, 1350], [1350, 1380]]
export function capacity(rules) {
  let cycle = 0
  const limits = windows.map(([start, end]) => {
    let available = end - start, work = 0
    while (available > 0) {
      work += Math.min(rules.work, available)
      available -= rules.work
      if (available >= 0) available -= ++cycle % 4 === 0 ? rules.long : rules.short
    }
    return work
  })
  return { limits, minutes: Math.min(rules.minutes, limits.reduce((x, y) => x + y, 0)) }
}

function trackTasks(catalog, track, rules) {
  if (track === 'unified') return catalog.unified
  const ids = track === 'custom' ? rules.custom : templates[track]
  const counts = {}
  let previous
  return ids.map((topic, ordinal) => {
    const t = catalog.topics[topic]
    const number = counts[topic] = (counts[topic] ?? 0) + 1
    const id = `${topic}:${number}`
    const stages = ['Trace', 'Implement', 'Test boundaries', 'Try a variation', 'Explain', 'Solve without notes']
    const stage = track === 'sprint' && ordinal >= 12 ? 'Timed mock and corrections' :
      track === 'mysql' && ordinal >= 5 ? 'Combine joins and grouping' : stages[(number - 1) % stages.length]
    const objective = track === 'mysql' ? sqlSteps[ordinal] : track === 'sprint' && ordinal >= 12 ? sprintMocks[ordinal - 12] :
      track === 'mern' && ordinal === ids.length - 1 ? 'Reload a saved task, simulate a failed update and recover the draft.' : t.exercise
    const task = {
      id, title: `${t.name}: ${stage}`, objective, topic, number, track, ordinal, order: ordinal,
      priority: track === 'sprint' ? 'High' : 'Medium', minutes: /^J/.test(topic) ? 45 : 25,
      requires: previous, problems: catalog.problems[topic] ? [topic] : []
    }
    previous = id
    return task
  })
}

// Templates reference one identity per attempt. Nothing here copies progress.
export function taskList(state, catalog, includeArchived = false) {
  const { rules, tasks, slots } = state
  const selected = new Map()
  const all = new Map()
  for (const name of ['sprint','java','mysql','mern','custom','unified']) {
    for (const task of trackTasks(catalog, name, rules)) {
      all.set(task.id, task)
      if (!rules.tracks.includes(name)) continue
      const shared = selected.get(task.id)
      if (!shared) selected.set(task.id, { ...task, tracks: [name] })
      else {
        shared.tracks.push(name)
        if (name === 'unified') {
          shared.problems = [...new Set([...shared.problems, ...task.problems])]
          shared.related = task.objective
        }
      }
    }
  }
  for (const review of reviewsFor(state, catalog)) selected.set(review.id, review)
  for (const [id, edit] of Object.entries(tasks)) {
    const retiredReview = id.startsWith('problem:') || id.startsWith('topic:cache:')
    if (!selected.has(id) && (edit.custom || edit.completed || (edit.pinned && !retiredReview) || state.clock?.taskId === id)) {
      selected.set(id, all.get(id) ?? { id, order: edit.order ?? 0, track: 'personal',
        title: 'Previous review', minutes: 15, priority: 'Medium', problems: edit.problem ? [edit.problem] : [] })
    }
  }
  for (const id of Object.keys(slots)) {
    if (!selected.has(id) && all.has(id)) selected.set(id, { ...all.get(id), inactive: true })
  }
  return [...selected.values()].map(base => {
    const edit = tasks[base.id] ?? {}
    const parts = slots[base.id] ?? []
    return { ...base, ...edit, id: base.id, parts, date: edit.date || parts[0]?.date,
      completed: edit.completed ?? (base.legacyDone ? base.earliest : undefined) }
  }).filter(t => includeArchived || !t.archived)
}

function daysFrom(start, rules) {
  const dates = []
  let next = start
  return n => {
    while (dates.length <= n) {
      if (eligible(rules, next)) dates.push(next)
      next = shift(next, 1)
    }
    return dates[n]
  }
}

export function allocate(items, rules, today, reschedule = false, budget) {
  const { limits, minutes } = capacity(rules)
  const slots = {}, problems = [], used = {}, pending = [], fixed = []
  const reserve = (task, parts) => {
    slots[task.id] = parts
    for (const p of parts) {
      const day = used[p.date] ??= { blocks: limits.map(() => 0), total: 0 }
      if (!p.overflow) day.blocks[p.block] += p.minutes
      day.total += p.minutes
    }
  }
  for (const t of items) {
    const missed = t.parts.length && t.parts[0].date < today && !reschedule && !t.pinned
    if (t.parts.length && (t.completed || t.running || missed) && !t.moving) reserve(t, t.parts)
    else if (t.pinned || t.completed || t.running) fixed.push(t)
    else if (!t.inactive) pending.push(t)
  }
  const max = Math.min(minutes, Math.max(...limits))
  const fit = task => {
    let day = task.earliest || task.date || today
    const previous = slots[task.requires]?.at(-1)
    if (previous && day < previous.date && !task.pinned) day = previous.date
    const original = day
    let left = task.minutes
    const parts = []
    let shortfall
    if (left > max && !task.split && !task.pinned) {
      problems.push({ id: task.id, title: task.title, minutes: left - max, reason: 'Too large for one block' })
      return
    }
    const block = task.split ? 0 : blocks.indexOf(task.block)
    const order = limits.map((_, i) => (i + Math.max(block, 0)) % limits.length)
    const deadline = [task.deadline, rules.target].filter(Boolean).sort()[0]
    for (let tries = 0; left > 0 && tries < 3660; tries++, day = shift(day, 1)) {
      if (deadline && day > deadline && shortfall == null) shortfall = left
      const dayUse = used[day] ?? { blocks: limits.map(() => 0), total: 0 }
      let remaining = (budget && day <= budget.end ? Math.min(minutes,budget.minutes) : minutes) - dayUse.total
      const available = eligible(rules, day) || task.pinned
      let largest = 0
      let earliestBlock = previous?.date === day && !task.pinned ? previous.block : 0
      if (available) for (const b of order) {
        if (b < earliestBlock) continue
        const free = Math.max(0, Math.min(remaining, limits[b] - dayUse.blocks[b]))
        largest = Math.max(largest, free)
        if (!free || (free < left && !task.split)) continue
        const take = Math.min(left, free)
        parts.push({ date: day, block: b, minutes: take })
        earliestBlock = b
        remaining -= take
        left -= take
        if (!left) break
      }
      if (day === deadline) shortfall = task.split ? left : Math.max(0, left - largest)
      if (task.pinned && left) {
        // Keep a personal commitment visible without booking over a protected break.
        problems.push({ id: task.id, title: task.title, minutes: task.split ? left : left - largest, reason: 'Pinned over capacity' })
        parts.push({ date: original, minutes: left, block: order[0], overflow: true })
        left = 0
      }
    }
    if (shortfall || left) problems.push({ id: task.id, title: task.title, minutes: shortfall || left, reason: left ? 'No available day' : 'Deadline shortfall' })
    if (!left) reserve(task, parts)
  }
  fixed.sort(compare).forEach(t => fit({ ...t, earliest: t.date || t.earliest, pinned: true }))
  pending.sort((a, b) => (a.campusRank ?? 0) - (b.campusRank ?? 0) ||
    (a.track === 'sprint' ? -1 : 0) - (b.track === 'sprint' ? -1 : 0) ||
    (a.earliest || today).localeCompare(b.earliest || today) || compare(a, b))
  const waiting = new Map(pending.map(t => [t.id, t]))
  const dependencies = new Set(waiting.keys())
  function place(task) {
    if (!waiting.delete(task.id)) return
    if (waiting.has(task.requires)) place(waiting.get(task.requires))
    if (dependencies.has(task.requires) && !slots[task.requires]) {
      problems.push({ id: task.id, title: task.title, minutes: task.minutes, reason: 'Prerequisite not scheduled' })
      return
    }
    fit(task)
  }
  pending.forEach(place)
  return { slots, problems, used }
}

export const finishOf = slots => Object.values(slots).reduce((end, parts) => parts.at(-1).date > end ? parts.at(-1).date : end, '')

export function schedule(state, catalog, today, { missed = false, initial = false, moving, reviewsOnly = false } = {}) {
  const { rules, start } = state
  const origin = initial || start > today ? start : today
  const at = daysFrom(origin, rules)
  const tasks = taskList(state, catalog)
  const active = tasks.filter(t => !t.inactive && !t.pinned && (!t.completed || t.date === origin) && !t.review && t.track !== 'personal' &&
    (missed || !t.date || t.date >= today))
  const byTrack = {}
  for (const t of active) (byTrack[t.track] ??= new Set()).add(t.ordinal)
  const sprint = byTrack.sprint?.size ?? 0
  const ordered = Object.fromEntries(Object.entries(byTrack).map(([k, set]) => [k, [...set].sort((a, b) => a - b)]))
  for (const task of tasks) {
    task.running = state.clock?.taskId === task.id || (reviewsOnly && task.parts.length &&
      (!task.original || task.completed || state.keptReviews?.includes(task.id)))
    task.moving = moving === task.id
    if (task.review) {
      if (task.earliest < today && (missed || !task.date || task.date >= today)) task.earliest = today
    } else if (ordered[task.track] && !task.pinned) {
      const index = ordered[task.track].indexOf(task.ordinal)
      if (index >= 0) task.earliest = at(index + (task.track === 'sprint' ? 0 : sprint))
    }
  }
  const result = allocate(reviewsOnly ? tasks.filter(t => t.parts.length || t.original) : tasks, rules, today, missed)
  const moved = tasks.filter(t => JSON.stringify(state.slots[t.id]) !== JSON.stringify(result.slots[t.id]))
    .map(t => ({ id: t.id, title: t.title, from: state.slots[t.id]?.[0].date, to: result.slots[t.id]?.[0].date }))
  return { ...result, moved, finish: finishOf(result.slots) }
}

export function previewMode(state, catalog, today, reviewMode) {
  const before = taskList(state, catalog).filter(t => t.original && !t.completed)
  const started = new Set(Object.values(state.sessions).map(s => s.taskId))
  const keptReviews = before.filter(t => t.date <= today || t.pinned || t.notes ||
    started.has(t.id) || state.clock?.taskId === t.id || state.drafts?.[draftKey({
      problem: t.problems[0], title: t.reviewTitle
    })]?.reviewId === t.id).map(t => t.id)
  const fixedSince = reviewMode === 'fixed' ? today : undefined
  const next = { ...state, reviewMode, keptReviews, fixedSince }
  const { slots, problems } = schedule(next, catalog, today, { reviewsOnly: true })
  const after = taskList({ ...next, slots }, catalog).filter(t => t.original && !t.completed)
  return { changes: { reviewMode, keptReviews, fixedSince, slots }, before, after, problems }
}

export function scheduleIndex(state, catalog) {
  const history = taskList(state, catalog, true)
  const tasks = history.filter(t => !t.archived && (t.parts.length || !t.inactive))
  const byId = new Map(tasks.map(t => [t.id, t]))
  const days = {}, weeks = Array.from({ length: 24 }, () => Array(6))
  for (const task of tasks) {
    if (task.track === 'unified' && task.date) {
      const week = weeks[task.week - 1]
      if (!week[task.index] || task.date < week[task.index]) week[task.index] = task.date
    }
    for (const part of task.parts) {
      const day = days[part.date] ??= []
      if (!day.includes(task)) day.push(task)
    }
  }
  for (const list of Object.values(days)) list.sort(compare)
  const blocked = t => t.requires && byId.has(t.requires) && !byId.get(t.requires).completed ? byId.get(t.requires).title : ''
  return { tasks, history, days, byId, weeks, blocked, finish: finishOf(state.slots) }
}
