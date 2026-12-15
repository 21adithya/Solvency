import { shift, rounded } from './plan.js'
import { eligible, windows } from './schedule.js'
import { challenges } from './curriculum.js'

const formats = new Map()
function localParts(ms, zone) {
  if (!formats.has(zone)) formats.set(zone, new Intl.DateTimeFormat('en-CA', {
    timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hourCycle: 'h23', hour: '2-digit', minute: '2-digit'
  }))
  return Object.fromEntries(formats.get(zone).formatToParts(ms).map(p => [p.type, p.value]))
}
export function localDate(ms = Date.now(), zone = 'Asia/Kolkata') {
  const { year, month, day } = localParts(ms, zone)
  return `${year}-${month}-${day}`
}
export function crossesBoundary(ms, duration, zone) {
  const { hour, minute } = localParts(ms, zone)
  const start = Number(hour) * 60 + Number(minute) + (ms % 60000) / 60000
  const end = start + duration / 60000
  return windows.some(([, stop]) => start < stop && end > stop) ||
    (start >= 1050 && start < 1065) || (start >= 1185 && start < 1230)
}

// Binary search for the local midnight instant; UTC offsets are not necessarily
// multiples of an hour and may change while a session is in progress.
export function credited(spans, zone) {
  const result = {}
  for (const [begin, end] of spans) {
    let start = begin
    while (start < end) {
      const date = localDate(start, zone)
      let high = end
      if (localDate(end - 1, zone) !== date) {
        let low = start
        while (high - low > 1) {
          const mid = Math.floor((low + high) / 2)
          if (localDate(mid, zone) === date) low = mid
          else high = mid
        }
      }
      result[date] = (result[date] ?? 0) + high - start
      start = high
    }
  }
  return result
}

export function begin(taskId, phase, minutes, zone, now, count = 0, id = crypto.randomUUID()) {
  const duration = minutes * 60000
  return { id, taskId, phase, zone, count, duration, started: now, since: now, deadline: now + duration, spans: [] }
}
export const left = (clock, now) => clock.paused ?? Math.max(0, clock.deadline - now)
export const isWork = c => ['work', 'assessment'].includes(c.phase)
export function timerAction(state, action, now, id, next) {
  const clock = state.clock
  if (action === 'start') return clock ? state : { ...state, clock: next }
  if (!clock || clock.id !== id) return state
  if (clock.waiting) {
    if (action === 'next' && next) return { ...state, clock: next }
    return action === 'stop' ? { ...state, clock: null } : state
  }
  if (action === 'pause' && clock.paused != null) return state
  const remaining = left(clock, now)
  const spans = [...clock.spans]
  if (clock.paused == null && now > clock.since) spans.push([clock.since, Math.min(now, clock.deadline)])
  if (action === 'pause' && remaining > 0 && clock.paused == null) {
    return { ...state, clock: { ...clock, spans, paused: remaining, deadline: null } }
  }
  if (action === 'resume' && clock.paused != null) {
    return { ...state, clock: { ...clock, since: now, paused: null, deadline: now + remaining } }
  }
  if (action === 'elapsed' && remaining > 0) return state
  if (!['elapsed','finish','reset','stop','pause'].includes(action)) return state
  const full = remaining === 0
  if (clock.phase === 'rehearsal') {
    const key = clock.taskId.slice('story:'.length)
    const story = state.stories?.[key]
    if (!story) return { ...state,clock:null }
    const attempt = { id, date:localDate(spans.at(-1)?.[1] ?? now,clock.zone), duration:clock.duration,
      elapsed:clock.duration-remaining, text:story.answers?.[id] ?? '', covered:[], improvement:'', assessed:false }
    const answers = { ...story.answers }
    delete answers[id]
    return { ...state, clock:null, stories:{ ...state.stories,
      [key]:{ ...story, answers, rehearsals:[attempt,...story.rehearsals] } } }
  }
  const work = isWork(clock)
  const count = clock.count + (work && full ? 1 : 0)
  const sessions = { ...state.sessions }
  if (work && spans.length && !sessions[id]) {
    const end = spans.at(-1)[1]
    sessions[id] = { id, taskId: clock.taskId, start: clock.started, end, full,
      date: localDate(end, clock.zone), credit: credited(spans, clock.zone) }
  }
  const waiting = { ...clock, spans: [], deadline: null, paused: 0, count, waiting: true,
    next: work ? (count && count % 4 === 0 && full ? 'long' : 'short') : 'work' }
  return { ...state, sessions, clock: action === 'stop' ? null : action === 'reset' ? next : waiting }
}

export function workByDate(state, now = Date.now()) {
  const totals = {}
  const add = credit => {
    for (const [day, ms] of Object.entries(credit)) totals[day] = (totals[day] ?? 0) + ms
  }
  for (const session of Object.values(state.sessions)) add(session.credit)
  const c = state.clock
  if (c && isWork(c) && !c.waiting && !state.sessions[c.id]) {
    const spans = [...c.spans]
    if (c.paused == null) spans.push([c.since, Math.min(c.deadline, now)])
    add(credited(spans, c.zone))
  }
  return Object.fromEntries(Object.entries(totals).map(([date, ms]) => [date, rounded(ms / 60000)]))
}

export function streaks(state, today) {
  const credit = new Set(Object.values(state.tasks).map(t => t.completed).filter(Boolean))
  for (const s of Object.values(state.sessions)) if (s.full) credit.add(s.date)
  const history = Object.entries(state.calendars).sort(([a], [b]) => a.localeCompare(b))
  let current = 0, longest = 0, index = 0
  const start = [...credit].sort()[0]
  if (!start) return { current, longest }
  for (let date = start; date <= today; date = shift(date, 1)) {
    while (history[index + 1]?.[0] <= date) index++
    const rules = history[index]?.[1] ?? state.rules
    if (date < rules.start || !eligible(rules, date)) continue
    if (credit.has(date)) current++
    else if (date < today) current = 0
    longest = Math.max(longest, current)
  }
  return { current, longest }
}

export function logValues(state, schedule, date) {
  const finished = schedule.history.filter(t => t.completed === date)
  const attempts = state.attempts.filter(a => a.date === date)
  const forBlock = block => finished.filter(t => t.block === block).map(t => t.objective || t.title)
  const cases = Object.entries(state.cases).filter(([, c]) => c.done && c.date === date)
  const designs = mock => cases.filter(([, c]) => (c.type === 'Mock') === mock)
    .map(([id, c]) => challenges[c.type][id.split('-')[1]] ?? id)
  const dev = finished.filter(t => !t.block && !t.review && /^[SW]\d$/.test(t.topic)).map(t => t.title)
  return [
    attempts.filter(t => !t.revision).map(t => t.title).join('; '),
    attempts.filter(t => t.revision).map(t => t.title).join('; '),
    [...forBlock('dev'), ...dev].join('; '),
    Object.keys(state.featureDates).filter(k => state.featureDates[k] === date).join('; '),
    [...forBlock('cs'), ...designs(false)].join('; '),
    [...forBlock('practice'), ...designs(true)].join('; '),
    [...forBlock('recall'), ...finished.filter(t => t.review).map(t => t.title)].join('; ')
  ]
}
