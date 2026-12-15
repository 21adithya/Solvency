import { shift } from './plan.js'
import { allocate, capacity, eligible, taskList } from './schedule.js'

export const labels = {
  name: 'Company', role: 'Role', drive: 'Drive', source: 'Source', batch: 'Eligible batches',
  branch: 'Eligible branches', cgpa: 'CGPA', percentage: 'Percentage', backlogs: 'Backlogs',
  registration: 'Registration deadline', deadline: 'Assessment date', documents: 'Required documents',
  url: 'Registration URL', topics: 'Required topics'
}
const aliases = {
  'company name':'name', 'job role':'role', 'drive id':'drive', batch:'batch', batches:'batch',
  'eligible batch':'batch', branch:'branch', branches:'branch', 'eligible branch':'branch',
  deadline:'registration', 'registration date':'registration', 'last date to register':'registration',
  assessment:'deadline', 'assessment deadline':'deadline', 'test date':'deadline', documents:'documents',
  'registration link':'url', 'apply link':'url', 'minimum cgpa':'cgpa', 'min cgpa':'cgpa',
  'minimum percentage':'percentage', 'maximum backlogs':'backlogs', 'active backlogs':'backlogs', topics:'topics'
}
const norm = text => (text || '').trim().toLowerCase().replace(/\s+/g,' ')
const fields = new Map([...Object.entries(aliases), ...Object.entries(labels).map(([k,v]) => [norm(v),k])])
export const splitList = text => [...new Set((text || '').split(/[,;|\n]/).map(s => s.trim()).filter(Boolean))]
export const isDate = s => /^\d{4}-\d\d-\d\d$/.test(s) && s >= '1900-01-01' && s <= '9998-12-31' &&
  Number.isFinite(Date.parse(s)) && new Date(s).toISOString().startsWith(s)
function noticeDate(s) {
  if (isDate(s)) return s
  const match = s.match(/^(\d\d?)\s+([A-Za-z]+)\s+(\d{4})$/)
  if (!match) return ''
  const month = 'january february march april may june july august september october november december'.split(' ')
    .findIndex(m => [m,m.slice(0,3)].includes(norm(match[2]))) + 1
  const date = `${match[3]}-${String(month).padStart(2,'0')}-${match[1].padStart(2,'0')}`
  return isDate(date) ? date : ''
}
export function registrationURL(s) {
  try {
    const u = new URL(s)
    return ['http:','https:'].includes(u.protocol) && !u.username && !u.password && !/\s/.test(s) ? u.href : ''
  } catch { return '' }
}
const numeric = /^(>=|<=|>|<|=)\s*(\d+(?:\.\d+)?)%?$/
export function parseNotice(raw) {
  const values = Object.fromEntries(Object.keys(labels).map(k => [k,'']))
  const quotes = {}
  for (const line of raw.split(/\r?\n|;\s*(?=[\w ]+:)|(?<=\.)\s+(?=[\w ]+:)/)) {
    const match = line.trim().match(/^[-•\s]*([\w ]+?)\s*(?::|–| - |(?=[<>]))\s*(.+)$/)
    if (!match) continue
    const key = fields.get(norm(match[1]))
    if (!key) continue
    let value = match[2].trim().replace(/\.$/,'')
    if (['deadline','registration'].includes(key)) value = noticeDate(value)
    if (key === 'url' && !registrationURL(value)) value = ''
    if (['cgpa','percentage','backlogs'].includes(key)) {
      value = value.replace(/^at least |^minimum /i,'>=').replace(/^greater than /i,'>').replace(/^at most /i,'<=')
        .replace(/^no(?: active)? backlogs?$/i,'=0')
      if (/^\d+(?:\.\d+)?%?$/.test(value) && /min|max/i.test(match[1])) value = (key === 'backlogs' ? '<=' : '>=') + value
      if (!numeric.test(value)) value = ''
    }
    if (quotes[key] && values[key] !== value) value = ''
    values[key] = value
    quotes[key] = [quotes[key],line.trim()].filter(Boolean).join('\n')
  }
  return { raw, values, quotes }
}
export function matches(companies, values) {
  const keys = ['name','role','drive','source']
  const value = (c,k) => c.notices?.at(-1)?.values[k] ?? c[k]
  const score = c => keys.reduce((n,k) => n + Number(!!norm(values[k]) && norm(value(c,k)) === norm(values[k])),0)
  return companies.filter(c => (values.name && norm(c.name) === norm(values.name)) || score(c) >= 2)
    .sort((a,b) => score(b) - score(a))
}
export function confirmNotice(companies, id, notice, today) {
  const old = companies.find(c => c.id === id)
  const v = notice.values
  const history = old?.notices ?? []
  const same = history.at(-1)
  const unchanged = same?.raw === notice.raw && Object.keys(labels).every(k => same.values[k] === v[k])
  const company = { problems: [], round:'', nextAction:'', ready:[], ...old, id, name:v.name.trim(), role:v.role,
    sourceType:'notice', source:v.source, verifiedOn:today, deadline:v.deadline,
    notices: unchanged ? history : [...history, { ...notice, confirmed:today }] }
  return { companyId:id, companies:[...companies.filter(c => c.id !== id),company] }
}
export function events(companies = []) {
  return companies.flatMap(c => [['Registration',c.notices?.at(-1)?.values.registration],['Assessment',c.deadline]]
    .filter(([,date]) => date).map(([kind,date]) => ({ id:`${c.id}:${kind}`, date, company:c.id, title:`${c.name} · ${kind}` })))
    .sort((a,b) => a.date.localeCompare(b.date))
}
export const profileFields = { batch:'Batch', branch:'Branch', cgpa:'CGPA', percentage:'Percentage', backlogs:'Active backlogs' }
export function eligibility(key, rule, learner) {
  if (!rule?.trim() || !learner?.trim()) return 'Missing information'
  let pass
  if (['batch','branch'].includes(key)) {
    pass = splitList(rule).map(norm).some(v => ['all','any',norm(learner)].includes(v))
  } else {
    const match = rule.match(numeric)
    if (!match || !Number.isFinite(+learner)) return 'Check with placement cell'
    const n = +learner, limit = +match[2]
    pass = ({ '>':n>limit, '>=':n>=limit, '<':n<limit, '<=':n<=limit, '=':n===limit })[match[1]]
  }
  return pass ? 'Meets' : 'Check with placement cell'
}
export function covers(task, topic, catalog) {
  const key = norm(topic)
  return !!key && ([task.topic, catalog.topics[task.topic]?.name, task.title].some(t => norm(t) === key) ||
    (key === 'java' && (task.block === 'dsa' || /^J\d$/.test(task.topic))) ||
    (['sql','mysql'].includes(key) && ['S1','S2','sql'].includes(task.topic)) ||
    (key === 'project' && task.block === 'dev'))
}
export function comparePlans(state, catalog, today, end, topics, pins, reduced) {
  const start = state.start > today ? state.start : today
  const items = taskList(state, catalog).filter(t => !t.inactive || t.parts.length)
  const fixed = t => t.completed || t.pinned || t.date < today || t.id === state.clock?.taskId || t.parts.some(p => p.overflow)
  const requested = items.filter(t => !fixed(t) && t.date && t.date <= end)
  const must = t => pins.some(k => covers(t,k,catalog))
  const wanted = t => topics.some(k => covers(t,k,catalog))
  const pool = items.filter(t => !fixed(t) && t.date && (t.date <= end || (wanted(t) && !t.review)))
  const first = new Set()
  for (const topic of topics) {
    const task = pool.filter(t => covers(t,topic,catalog)).sort((a,b) => a.date.localeCompare(b.date))[0]
    if (task) first.add(task.id)
  }
  const candidates = new Set([...requested.map(t => t.id), ...first])
  const tasks = items.filter(t => candidates.has(t.id))
  const requestedMinutes = tasks.reduce((sum,t) => sum + t.minutes,0)
  const locked = items.filter(t => !candidates.has(t.id) && t.parts.length)
  const reserved = {}
  for (const t of locked) for (const p of t.parts) reserved[p.date] = (reserved[p.date] || 0) + p.minutes
  return ['Current','Campus first','Reduced hours'].map((title,i) => {
    const rules = { ...state.rules, minutes:i === 2 ? reduced : state.rules.minutes }
    const limit = capacity(rules).minutes
    let available = 0
    for (let d=start;d<=end;d=shift(d,1)) if (eligible(rules,d)) available += Math.max(0,limit-(reserved[d] || 0))
    const changes = {}
    let slots = state.slots
    if (i) {
      const prepared = tasks.map(t => {
        const priority = must(t) || wanted(t) ? 'High' : t.priority
        if (priority !== t.priority) changes[t.id] = { ...state.tasks[t.id], priority }
        const earliest = t.review ? (t.due > start ? t.due : start) : start
        return { ...t, priority, earliest, campusRank:must(t) ? 0 : first.has(t.id) ? 1 : wanted(t) ? 2 : 3 }
      })
      const result = allocate([...locked.map(t => ({ ...t, running:true })), ...prepared],state.rules,today,false,{end,minutes:limit})
      slots = { ...state.slots, ...result.slots }
      const omitted = tasks.filter(t => !result.slots[t.id])
      for (const t of locked) if (!t.completed && slots[t.requires]?.at(-1)?.date > t.date) omitted.push(t)
      if (omitted.length) return { title, available, requestedMinutes, unavailable:omitted.map(t => t.title) }
    }
    const inTime = t => slots[t.id]?.at(-1)?.date <= end
    const moved = tasks.filter(t => changes[t.id] || JSON.stringify(slots[t.id]) !== JSON.stringify(t.parts))
    const project = items.filter(t => !t.completed && (t.block === 'dev' || /project/i.test(t.title)))
      .map(t => slots[t.id]?.[0].date).filter(d => d >= today).sort()[0]
    return { title, available, requestedMinutes, shortfall:Math.max(0,requestedMinutes-available), slots, changes, moved,
      covered:topics.filter(k => items.some(t => (t.completed || inTime(t)) && covers(t,k,catalog))),
      omitted:tasks.filter(t => !inTime(t)), project, reviews:moved.filter(t => t.review) }
  })
}
