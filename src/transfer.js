import { resultOf } from './recall.js'
import { covers, splitList } from './campus.js'

// Explicit links between tasks with different outputs or constraints.
const pairs = [
  ['J1','java-1-6-2'],['J1','java-1-4-2'],['J2','java-3-1-2'],['J2','java-3-2-2'],
  ['J3','java-4-4-1'],['J3','java-4-6-2'],['J4','java-6-5-2'],['J4','java-6-4-2'],
  ['java-1-1-1','java-1-1-2'],['java-1-2-1','java-1-2-2'],['java-1-3-1','java-1-3-2'],
  ['java-2-4-1','java-2-4-2'],['java-3-5-1','java-3-5-2'],['java-5-2-1','java-5-2-2'],
  ['java-8-4-1','java-8-4-2'],['java-13-4-1','java-13-4-2'],['java-17-5-1','java-17-5-2']
]
export function unseen(state,id) {
  return state.seen?.[id] == null && !state.pendingHelp?.[id] && !state.drafts?.[id] &&
    !state.attempts.some(a => a.problem === id)
}
export function variation(state,id) {
  return [...(state.related?.[id] ?? []), ...pairs.filter(p => p.includes(id)).flat()]
    .find(other => other !== id && unseen(state,other))
}
export function measures(rows) {
  const graded = rows.filter(resultOf)
  const assisted = a => ['hint','solution'].includes(resultOf(a)) || ['hint','solution'].includes(a.help)
  const transfer = graded.filter(a => a.variationOf && !a.revision && a.firstSeen != null)
  const high = graded.filter(a => a.confidence === 'High' && !assisted(a))
  return { transfer, successes:transfer.filter(a => resultOf(a) === 'independent'), high,
    mistakes:high.filter(a => resultOf(a) === 'forgot'), assisted:graded.filter(assisted) }
}
export function coverage(state,schedule,catalog,date) {
  const company = state.companies?.find(c => c.id === state.companyId)
  const topics = splitList(company?.notices?.at(-1)?.values.topics)
  const evidence = [...schedule.history.filter(t => t.completed && t.completed <= date),
    ...state.attempts.filter(a => a.date <= date && resultOf(a) === 'independent').map(a =>
      ({ ...a,block:a.problem ? 'dsa' : undefined }))]
  const known = [...schedule.history, ...Object.values(catalog.topics).map(t => ({ topic:t.id,title:t.name }))]
  return { topics, company, unknown:topics.filter(k => !known.some(t => covers(t,k,catalog))),
    complete:topics.filter(k => evidence.some(t => covers(t,k,catalog))) }
}
