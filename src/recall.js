import { intervals, shift } from './plan.js'

export const outcomes = {
  independent: 'Independent solution', hint: 'Needed a hint',
  solution: 'Needed a complete solution', forgot: 'Could not recall'
}
export const categories = [
  'Pattern choice', 'Reasoning', 'Implementation', 'Boundary cases', 'Complexity', 'Misread prompt', 'Time management'
]
export const problemKey = a => a.problem || a.title.trim().toLowerCase()
export const draftKey = a => a.problem || `manual:${problemKey(a)}`
export const blindLink = a => a.problem ? `#practice/blind/${a.problem}` : `#practice/retry/${encodeURIComponent(a.id)}`
export const newest = (a, b) => b.date.localeCompare(a.date) || (b.timestamp ?? 0) - (a.timestamp ?? 0)
export const strongest = (a, b) => [a, b].includes('solution') ? 'solution' : [a, b].includes('hint') ? 'hint' : 'none'

// Old checkboxes record attendance, not an assessment of unaided recall.
export function resultOf(a) {
  if (a.fromCheck) return
  if (a.outcome === 'forgot') return 'forgot'
  const help = strongest(a.help, a.hint ? 'hint' : a.outcome)
  if (help !== 'none') return help
  return a.outcome || (a.solved ? 'independent' : undefined)
}

export function practiceRates(attempts) {
  const graded = attempts.filter(resultOf).sort(newest)
  const rate = rows => ({
    total: rows.length, independent: rows.filter(a => resultOf(a) === 'independent').length,
    from: rows.at(-1)?.date, to: rows[0]?.date
  })
  return { solves: rate(graded), recall: rate(graded.filter(a => a.blind && a.revision && !a.variationOf)) }
}

export function mistakeTrends(attempts, date) {
  const groups = new Map()
  for (const a of attempts.filter(a => a.date <= date).sort(newest)) {
    const tags = a.tags?.length ? a.tags : a.mistakes.trim() || a.failure ? ['Unclassified'] : []
    for (const tag of new Set(tags)) {
      if (!groups.has(tag)) groups.set(tag, [])
      groups.get(tag).push(a)
    }
  }
  const distinct = rows => new Set(rows.map(problemKey)).size
  const start = shift(date, -6), previous = shift(date, -13)
  return [...groups].map(([tag, rows]) => ({
    tag, rows, count: distinct(rows), recent: distinct(rows.filter(a => a.date >= start)),
    previous: distinct(rows.filter(a => a.date >= previous && a.date < start))
  })).sort((a, b) => b.count - a.count || b.rows.length - a.rows.length)
}

// Histories are newest first. An initial solve is not itself a successful review.
export function adaptiveDays(history) {
  const outcome = resultOf(history[0])
  if (outcome !== 'independent') return { forgot: 1, solution: 2, hint: 3 }[outcome]
  let consecutive = 0
  for (const a of history) {
    if (!a.revision || resultOf(a) !== 'independent') break
    if (++consecutive === 3) return 30
  }
  return consecutive === 2 ? 14 : 7
}

function review(key, root, number, offset, mode, catalog) {
  const due = shift(root.date, offset)
  return {
    id: mode === 'adaptive' ? `${key}:adaptive:${root.id}` : `${key}:review:${number}`,
    title: root.title, topic: root.topic || catalog.problems[root.problem]?.topic,
    reviewTitle: root.title, problems: root.problem ? [root.problem] : [], original: root.id,
    review: number, offset, mode, due, earliest: due, track: 'review', priority: 'High', minutes: 15,
    order: number - 1, legacyDone: root.learned?.reviews.includes(offset)
  }
}

export function reviewsFor(state, catalog) {
  const topics = new Map()
  for (const [name, topic] of Object.entries(state.topics)) {
    if (!topic.learned) continue
    const key = catalog.masters[name]?.[0] ?? name
    topics.set(`topic:${key}`, { title: name, topic: key, date: topic.learned, learned: topic })
  }
  const histories = new Map()
  for (const a of state.attempts.filter(resultOf).sort(newest)) {
    const key = a.problem === 'cache' ? 'topic:cache' : `problem:${problemKey(a)}`
    if (!histories.has(key)) histories.set(key, [])
    histories.get(key).push(a)
  }
  const reviews = []
  const kept = new Set(state.keptReviews)
  const done = r => state.tasks[r.id]?.completed || r.legacyDone
  const protectedReview = r => !done(r) && !state.tasks[r.id]?.archived &&
    (kept.has(r.id) || state.clock?.taskId === r.id)
  for (const key of new Set([...topics.keys(), ...histories.keys()])) {
    const history = histories.get(key) ?? []
    // Keep the original fixed IDs, including the shared cache-aside topic.
    const root = history.findLast(a => !a.revision && (a.solved || a.outcome) && resultOf(a) !== 'forgot') ??
      history.findLast(a => a.outcome && resultOf(a) !== 'forgot') ?? topics.get(key)
    const fixed = root ? intervals.map((n, i) => review(key, root, i + 1, n, 'fixed', catalog)) : []
    const adaptive = []
    for (const [i, a] of history.entries()) {
      const id = `${key}:adaptive:${a.id}`
      if (i && !state.tasks[id]?.completed && !kept.has(id) && state.clock?.taskId !== id) continue
      adaptive.push(review(key, a, history.length - i, adaptiveDays(history.slice(i, i + 3)), 'adaptive', catalog))
    }
    const mode = history.length ? state.reviewMode ?? 'fixed' : 'fixed'
    const candidates = [...fixed, ...adaptive]
    // A missed or started review remains the next action across a mode switch.
    // Activate its replacement only after that work is resolved.
    const protectedItems = candidates.filter(protectedReview)
    const first = protectedItems.find(r => r.id === state.clock?.taskId) ??
      protectedItems.sort((a, b) => a.due.localeCompare(b.due))[0]
    const held = first?.mode === 'adaptive' ? [first] : protectedItems.filter(r => r.mode === 'fixed')
    const waiting = held.some(h => h.mode !== mode || mode === 'adaptive')
    for (const r of candidates) {
      if (done(r) || held.includes(r)) {
        reviews.push(r)
        continue
      }
      if (waiting || r.mode !== mode) continue
      // A return to the fixed calendar must not manufacture past assignments.
      if (mode === 'fixed' && r.original && r.due <= state.fixedSince) continue
      if (mode === 'fixed' || r === adaptive[0]) reviews.push(r)
    }
  }
  return reviews
}

export function nextReview(tasks, attempt) {
  return tasks.filter(t => t.original && !t.completed && !t.archived &&
    (attempt.problem ? t.problems.includes(attempt.problem) :
      !t.problems.length && t.reviewTitle.trim().toLowerCase() === problemKey(attempt)))
    .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') || a.review - b.review)[0]
}

// One transaction owns the attempt, its review credit and the draft it replaces.
// Retrying a save with the same ID cannot consume another scheduled review.
export function attemptChanges(state, item, catalog, action = 'add') {
  const old = state.attempts.find(a => a.id === item.id)
  if (action === 'add' ? old : !old) return
  const tasks = { ...state.tasks }
  const attempts = state.attempts.filter(a => a.id !== item.id)
  if (old?.reviewId) {
    tasks[old.reviewId] = { ...tasks[old.reviewId], completed: undefined, completedAt: undefined }
  }
  if (action === 'delete') return { tasks, attempts }
  const manualRetry = item.revision && state.attempts.some(a => !a.problem && problemKey(a) === problemKey(item))
  const match = item.problem ? catalog.problems[item.problem] : !manualRetry && catalog.findProblem(item.title)
  const key = problemKey({ ...item, problem: match?.id })
  const draftId = draftKey(item)
  const drafts = { ...state.drafts }, pendingHelp = { ...state.pendingHelp }
  const draft = drafts[draftId]
  if (item.blind && !old && draft && draft.id !== item.id) return
  const revealed = strongest(old?.revealed, !old && (item.blind ? draft?.revealed : pendingHelp[key]))
  const help = strongest(strongest(revealed, item.revealed), item.outcome)
  const outcome = help === 'none' || item.outcome === 'forgot' ? item.outcome : help
  const next = {
    ...item, title: item.title.trim(), problem: match?.id, topic: item.topic || match?.topic,
    fromCheck: false, timestamp: item.timestamp ?? Date.now(), source: 'manual',
    mode: old?.mode ?? state.reviewMode, outcome, help, revealed: strongest(revealed, item.revealed),
    solved: outcome === 'independent', hint: help === 'hint', reviewId: undefined
  }
  // Later retries must not invalidate the original first encounter on edit.
  if (next.variationOf && (!outcome || next.revision || (!old && attempts.some(a => a.problem === next.problem && resultOf(a))))) {
    delete next.variationOf
  }
  if (item.revision) {
    const reviews = reviewsFor(state, catalog).map(t => ({
      ...t, ...state.tasks[t.id], date: state.slots[t.id]?.[0].date
    }))
    const due = nextReview(reviews.filter(t => t.date <= item.date && (t.mode !== 'adaptive' || outcome)), next)
    const previous = old?.reviewId && problemKey(old) === key && old.reviewId
    const id = previous || (!old && due?.id)
    if (id && !attempts.some(a => a.reviewId === id)) {
      next.reviewId = id
      if (!previous) next.mode = due.mode
      tasks[id] = { ...tasks[id], completed: item.date, completedAt: next.timestamp }
    }
  }
  if (item.blind && draft?.id === item.id) delete drafts[draftId]
  if (!old && !item.blind) delete pendingHelp[key]
  return { tasks, drafts, pendingHelp, attempts: old ? state.attempts.map(a => a.id === next.id ? next : a) : [next, ...attempts] }
}
