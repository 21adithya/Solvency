import { useEffect, useMemo, useRef, useState } from 'react'
import { workspaceStorage, connected } from './cloud.js'
import { decode, legacyKey, placementBackupKey, previousKey, storageKey, upgrade } from './store.js'
import { schedule, scheduleIndex } from './schedule.js'
import { attemptChanges, blindLink, strongest } from './recall.js'
import { observe, trackClock } from './exam.js'
import { begin, crossesBoundary, localDate, streaks, timerAction, workByDate } from './time.js'
import { stats, shift, weekday, weekOf, toggle } from './plan.js'

function load(catalog) {
  try {
    const saved = workspaceStorage.getItem(storageKey)
    const raw = saved ?? workspaceStorage.getItem(legacyKey)
    const value = raw == null ? null : decode(raw)
    return { data: upgrade(value, catalog), saved, dirty: value?.version === 1,
      backup: value?.version === 2 && !value.reviewMode ? saved : null }
  } catch { return { data: upgrade(null, catalog), locked: true } }
}

export function useWorkspace(plan, catalog) {
  const [init] = useState(() => load(catalog))
  const [state, render] = useState(init.data)
  const ref = useRef(state)
  const saved = useRef(init.saved)
  const backup = useRef(init.backup)
  const [locked, setLocked] = useState(Boolean(init.locked))
  const [error, setError] = useState(false)
  const [today, setToday] = useState(() => localDate(Date.now(), state.rules.zone))
  const [date, setDate] = useState(today)
  const [undo, setUndo] = useState(null)
  const [editor, edit] = useState(null)
  const [study, studyTask] = useState(null)
  const [focus, focusTask] = useState(false)
  const [logging, setLogging] = useState(false)

  function display(next) {
    ref.current = next
    render(next)
    document.documentElement.dataset.theme = next.theme
    document.documentElement.toggleAttribute('data-amoled', next.amoled === true)
  }
  function commit(next, restoring = false) {
    if (!restoring) display(next)
    if (locked && !restoring) return false
    try {
      if (backup.current) {
        if (!workspaceStorage.getItem(placementBackupKey)) workspaceStorage.setItem(placementBackupKey, backup.current)
        backup.current = null
      }
      const raw = JSON.stringify(next)
      workspaceStorage.setItem(storageKey, raw)
      saved.current = raw
      if (restoring) display(next)
      setError(false)
      setLocked(false)
      return true
    } catch { setError(true); return false }
  }
  useEffect(() => {
    if (!init.locked && (init.saved == null || init.backup || init.dirty)) commit(init.data)
    function sync(event) {
      if (connected() || event.key !== storageKey || !event.newValue) return
      try {
        const raw = workspaceStorage.getItem(storageKey)
        if (!raw || raw === saved.current) return
        const next = upgrade(decode(raw), catalog)
        saved.current = raw
        display(next)
        if (!next.clock) focusTask(false)
        setLocked(false)
        setUndo(null)
      } catch { setLocked(true) }
    }
    function cloudSync(event) {
      if (!connected() || !event.detail) return
      try {
        const next = upgrade(decode(event.detail), catalog)
        saved.current = event.detail
        display(next)
        if (!next.clock) focusTask(false)
        setLocked(false)
        setUndo(null)
      } catch { setLocked(true) }
    }
    window.addEventListener('storage', sync)
    window.addEventListener('cloud-sync', cloudSync)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener('cloud-sync', cloudSync)
    }
  }, [])
  useEffect(() => {
    function tick() {
      const key = localDate(Date.now(), state.rules.zone)
      if (key === today) return
      setToday(key)
      if (date === today && !logging) setDate(key)
    }
    tick()
    const id = setInterval(tick, 15000)
    return () => clearInterval(id)
  }, [date, today, state.rules.zone, logging])

  function patch(changes, replan = false) {
    let current = ref.current
    // A suspended tab can receive an input event before the storage event.
    // Preserve a newer timer and unrelated edits made while this tab slept.
    if (!error && !locked) {
      try {
        const raw = workspaceStorage.getItem(storageKey)
        if (raw && raw !== saved.current) {
          const latest = upgrade(decode(raw), catalog)
          for (const field of ['tasks', 'sessions', 'days', 'topics', 'cases', 'weeks']) {
            if (!changes[field]) continue
            const merged = { ...latest[field] }
            for (const [key, value] of Object.entries(changes[field])) {
              if (value !== current[field][key]) merged[key] = value
            }
            for (const key of Object.keys(current[field])) if (!(key in changes[field])) delete merged[key]
            changes[field] = merged
          }
          current = latest
        }
      } catch { setLocked(true); return }
    }
    if (typeof changes === 'function') {
      changes = changes(current)
      if (!changes) return
    }
    const next = { ...current, ...changes }
    if (replan) {
      next.slots = schedule(next, catalog, today, replan === true ? {} : replan).slots
      setUndo(null)
    }
    commit(next)
    return next
  }
  const index = useMemo(() => scheduleIndex(state, catalog),
    [state.rules, state.tasks, state.slots, state.attempts, state.topics, state.clock?.taskId, state.reviewMode, state.keptReviews, state.fixedSince])
  const dayTasks = index.days[date] ?? []
  const anchor = dayTasks.find(t => t.track === 'unified')
  const learningWeek = key => {
    const direct = index.days[key]?.find(t => t.track === 'unified')
    if (direct) return direct.week
    const previous = index.weeks.findLastIndex(days => days.some(d => d && d <= key))
    return key <= index.finish && previous >= 0 ? previous + 1 : weekOf(state.start, key)
  }
  const week = learningWeek(date)
  const day = state.days[date] ?? {}
  const totals = stats(state, week, plan.projects, learningWeek)
  const [elapsedAt, refresh] = useState(Date.now)
  useEffect(() => {
    if (!state.clock?.deadline) return
    const id = setInterval(() => refresh(Date.now()), 15000)
    return () => clearInterval(id)
  }, [state.clock?.deadline])
  const measured = useMemo(() => workByDate(state), [state.sessions, state.clock, elapsedAt, date])
  const streak = useMemo(() => streaks(state, today), [state.calendars, state.tasks, state.sessions, today])
  function updateDay(changes) {
    const days = ref.current.days
    patch({ days: { ...days, [date]: { ...days[date], ...changes } } })
  }
  function updateTask(id, changes, replan = false) {
    const tasks = ref.current.tasks
    patch({ tasks: { ...tasks, [id]: { ...tasks[id], ...changes } } }, replan)
  }
  function recordHelp(problem, level) {
    patch(current => ({ pendingHelp: {
      ...current.pendingHelp, [problem]: strongest(current.pendingHelp?.[problem], level)
    } }))
  }
  function saveAttempt(item, action = 'add') {
    const run = () => patch(current => attemptChanges(current, item, catalog, action), { reviewsOnly: true })
    return navigator.locks ? navigator.locks.request(storageKey, run) : run()
  }
  function switchReviews(changes) {
    const { reviewMode, keptReviews, fixedSince, slots } = ref.current
    setUndo({ title: 'Review mode changed', changes: { reviewMode, keptReviews, fixedSince, slots } })
    patch(changes)
  }
  function applyComparison(baseline, choice) {
    const next = patch(current => {
      if (current !== baseline) return
      return { slots:choice.slots, tasks:{ ...current.tasks, ...choice.changes } }
    })
    if (!next) return false
    setUndo({ title:'Campus plan applied', changes:{ slots:baseline.slots, tasks:baseline.tasks } })
    return true
  }
  function complete(task) {
    const current = ref.current
    if (task.mode === 'adaptive' && !task.completed) {
      location.hash = blindLink({ problem: task.problems[0], id: task.original })
      return
    }
    const edit = current.tasks[task.id] ?? {}
    const when = localDate(Date.now(), current.rules.zone)
    const changes = { tasks: { ...current.tasks, [task.id]: {
      ...edit, completed: task.completed ? undefined : when, completedAt: task.completed ? undefined : Date.now()
    } } }
    if (task.review && task.mode !== 'adaptive' && (!task.original || task.topic === 'cache')) {
      const name = task.original ? catalog.topics.cache.master : task.reviewTitle
      const t = current.topics[name]
      if (t?.learned && t.reviews.includes(task.offset) !== !task.completed) {
        changes.topics = { ...current.topics, [name]: { ...t, reviews: toggle(t.reviews, task.offset) } }
      }
    }
    if (task.original) {
      const attempts = current.attempts.filter(a => a.reviewId !== task.id || !a.fromCheck)
        .map(a => task.completed && a.reviewId === task.id ? { ...a, reviewId: undefined } : a)
      if (!task.completed && !attempts.some(a => a.reviewId === task.id)) attempts.unshift({
        id: crypto.randomUUID(), reviewId: task.id, fromCheck: true, date: when,
        timestamp: Date.now(), revision: true, title: task.reviewTitle, problem: task.problems[0], topic: task.topic,
        approach: '', mistakes: '', cost: '', solved: true, source: 'checklist', mode: task.mode })
      changes.attempts = attempts
      const kept = (current.keptReviews ?? []).filter(id => id !== task.id)
      changes.keptReviews = task.completed ? [...kept, task.id] : kept
    }
    if (task.block) {
      const key = task.completed || when
      const old = current.days[key] ?? {}
      const done = new Set(old.done)
      if (!task.completed) done.add(task.block)
      else if (!index.tasks.some(t => t.id !== task.id && t.block === task.block && t.completed === key)) done.delete(task.block)
      changes.days = { ...current.days, [key]: { ...old, done: [...done] } }
    }
    setUndo(null)
    patch(changes, task.original ? { reviewsOnly: true } : false)
  }
  function archive(id) {
    const before = ref.current
    const task = index.byId.get(id)
    updateTask(id, { archived: true, date: task.date, title: task.title }, true)
    setUndo({ title: 'Task archived', changes: { slots: before.slots }, task: { id, before: before.tasks[id] } })
    edit(null)
    studyTask(null)
  }
  function apply(start, rules, preview) {
    const { slots, calendars } = ref.current
    const day = localDate(Date.now(), rules.zone)
    const credited = Object.values(state.tasks).some(t => t.completed === day) ||
      Object.values(state.sessions).some(s => s.full && s.date === day)
    const effective = credited ? shift(day, 1) : day
    const past = Object.fromEntries(Object.entries(calendars).filter(([key]) => key < effective))
    const history = { ...past, [effective]: { start, weekdays: rules.weekdays, rest: rules.rest } }
    setUndo({ title: 'Schedule applied', changes: { rules: state.rules, start: state.start, slots, calendars } })
    patch({ rules, start, slots: preview.slots, calendars: history })
  }
  function restore(next) {
    try {
      if (!locked) workspaceStorage.setItem(previousKey, JSON.stringify(ref.current))
    } catch { setError(true); return false }
    if (!commit(next, true)) return false
    setUndo(null)
    setDate(localDate(Date.now(), next.rules.zone))
    return true
  }
  function timer(action, taskId, phase = 'work', id = ref.current.clock?.id, seconds) {
    const run = () => {
      // Compare the session under a same-origin lock, including after background
      // tabs wake up. A deadline can be observed by many tabs but settled once.
      let current = ref.current
      try {
        const raw = workspaceStorage.getItem(storageKey)
        if (raw && !error && !locked && raw !== saved.current) current = upgrade(decode(raw), catalog)
      } catch { setLocked(true); return }
      const c = current.clock
      if ((action === 'start' && c) || (action !== 'start' && (!c || c.id !== id))) return
      const now = Date.now()
      let next
      if (['start','reset','next'].includes(action)) {
        const kind = action === 'reset' ? c.phase : action === 'next' ? c.next : phase
        if (!kind) return
        const minutes = kind === 'assessment' ? 45 : kind === 'rehearsal' ? seconds/60 : current.rules[kind]
        if (kind !== 'rehearsal' && crossesBoundary(now, minutes * 60000, current.rules.zone) &&
          !confirm('This interval overlaps a break, dinner or the end of a study block. Start anyway?')) {
          if (action === 'start') focusTask(false)
          return
        }
        next = begin(taskId || c.taskId, kind, minutes, current.rules.zone, now, c?.count ?? 0)
      }
      const changed = timerAction(current, action, now, id, next)
      if (changed !== current) commit(c?.phase === 'assessment' || next?.phase === 'assessment' ? trackClock(current,changed,now) : changed)
    }
    return navigator.locks ? navigator.locks.request(storageKey, run) : run()
  }
  const due = index.tasks.filter(t => t.review && !t.completed && t.date <= date)
  function examAction(id,type,question,correct) {
    patch(current => {
      const clock = current.clock
      const exam = current.exams?.[id]
      if (!exam || clock?.id !== id || !clock.deadline || Date.now() >= clock.deadline) return
      if (type === 'resume') {
        if (exam.active != null) return
        type = 'enter'
        question = exam.events.at(-1)?.question ?? 0
      }
      const updated = observe(exam,type,clock.duration-clock.deadline+Date.now(),question,correct)
      if (updated !== exam) return { exams:{ ...current.exams,[id]:updated } }
    })
  }
  return {
    state, patch, plan, catalog, date, today, day, setDate, updateDay, week, active: plan.weeks[week - 1],
    index: anchor?.index ?? weekday(date), due, totals, measured, streak, schedule: index, learningWeek,
    logging, log: () => setLogging(true), closeLog: () => setLogging(false), locked, error, retry: () => commit(ref.current),
    restore, apply, complete, updateTask, archive, editor, edit, study, studyTask, focus, focusTask, timer,
    recordHelp, saveAttempt, switchReviews, applyComparison, examAction,
    undo, undoLast: () => {
      const changes = { ...undo.changes }
      if (undo.task) {
        const { id, before } = undo.task
        changes.tasks = { ...ref.current.tasks }
        if (before) changes.tasks[id] = before
        else delete changes.tasks[id]
      }
      patch(changes)
      setUndo(null)
    }, dismissUndo: () => setUndo(null)
  }
}
