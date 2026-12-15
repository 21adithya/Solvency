export function examEvent(exam, type, elapsed, question = exam.active, correct) {
  if (exam.finished || (type === 'enter' && exam.active === question) ||
    (['exit','flag','submit'].includes(type) && exam.active == null)) return exam
  const at = Math.min(exam.duration,Math.max(0,elapsed,exam.events.at(-1)?.at ?? 0))
  const event = { id:`${exam.id}:${exam.events.length}`, type, at, question, correct }
  const finished = ['finish','timeout'].includes(type)
  return { ...exam, events:[...exam.events,event], active:finished || type === 'exit' ? null : question, finished }
}

export function observe(exam,type,at,question,correct) {
  if (exam.finished || (type === 'enter' && exam.active === question)) return exam
  if (['enter','finish','timeout'].includes(type) && exam.active != null) exam = examEvent(exam,'exit',at)
  return examEvent(exam,type,at,question,correct)
}

export function trackClock(state, next, now) {
  const old = state.clock
  const clock = next.clock
  const exams = { ...state.exams }
  if (old?.phase === 'assessment' && exams[old.id] && !exams[old.id].finished) {
    const remaining = old.paused ?? Math.max(0,old.deadline-now)
    const at = old.duration - remaining
    const item = exams[old.id]
    if (clock?.id !== old.id || clock.waiting) exams[old.id] = observe(item,remaining ? 'finish' : 'timeout',at)
    else if (clock.paused != null) exams[old.id] = observe(item,'exit',at)
    else if (old.paused != null) exams[old.id] = observe(item,'enter',at,item.events.at(-1)?.question ?? 0)
  }
  if (clock?.phase === 'assessment' && clock.id !== old?.id && !exams[clock.id]) {
    exams[clock.id] = observe({ id:clock.id, taskId:clock.taskId, started:clock.started, duration:clock.duration,
      active:null, events:[], finished:false },'enter',0,0)
  }
  return { ...next, exams }
}

export function report(exam) {
  const rows = [0,1].map(() => ({ visits:0, ms:0, answered:false, flagged:false }))
  let active = null, previous = 0, lastQuestion = null
  const seen = new Set()
  for (const event of exam.events) {
    if (seen.has(event.id)) continue
    seen.add(event.id)
    const at = Math.min(exam.duration,Math.max(previous,event.at))
    if (active != null) rows[active].ms += at-previous
    previous = at
    const row = rows[event.question]
    if (event.type === 'enter' && active !== event.question) {
      active = event.question
      if (lastQuestion !== active) row.visits++
      lastQuestion = active
    }
    if (event.type === 'exit') active = null
    if (event.type === 'flag') row.flagged = !row.flagged
    if (event.type === 'submit') {
      row.answered = true
      if (event.correct) row.left ??= exam.duration-at
    }
    if (['finish','timeout'].includes(event.type)) break
  }
  return { rows, elapsed:previous, gap:previous-rows.reduce((sum,r)=>sum+r.ms,0) }
}
