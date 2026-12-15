import { z } from 'zod'
import { iso, monday } from './plan.js'
import { allocate, defaults, schedule, taskList } from './schedule.js'
import { normalized } from './catalog.js'
import { localDate, begin } from './time.js'
import { categories, draftKey, outcomes } from './recall.js'

export const legacyKey = 'project-z.study.v1'
export const storageKey = 'project-z.study.v2'
export const previousKey = `${storageKey}.previous`
export const placementBackupKey = `${storageKey}.before-placement`
const date = z.iso.date().refine(d => d >= '1900-01-01' && d <= '9998-12-31')
const strings = z.array(z.string())
const list = (max) => z.array(z.number().int().min(0).max(max)).refine(a => new Set(a).size === a.length)
const record = schema => z.record(z.string(), schema)
const daily = z.object({
  done: z.array(z.enum(['dsa', 'dev', 'cs', 'practice', 'recall', 'review'])).optional(),
  hours: z.number().min(0).max(24).optional(),
  notes: strings.optional(), checked: list(6).optional(),
  blockers: z.string().optional(), priorities: z.string().optional()
})
const legacy = z.object({
  version: z.literal(1),
  start: date.refine(d => monday(d) === d),
  days: z.record(date, daily),
  topics: record(z.object({
    steps: list(5), learned: date.optional(), reviews: z.array(z.number()), note: z.string().optional()
  })),
  features: strings,
  attempts: z.array(z.object({
    id: z.string(), date, title: z.string().trim().min(1), revision: z.boolean(),
    approach: z.string(), cost: z.string(), mistakes: z.string()
  })),
  cases: record(z.object({ type: z.enum(['LLD', 'HLD', 'Mock']), date, done: z.boolean(), notes: z.string() })),
  weeks: record(z.object({
    checks: list(4).optional(), reflection: z.string().optional(), next: z.string().optional(),
    deadline: z.number().optional(), result: z.string().optional(), mastery: list(3).optional()
  }))
})

export const blank = () => ({
  version: 1, start: monday(iso()), days: {}, topics: {}, attempts: [], cases: {}, features: [], weeks: {}
})
const minutes = z.number().int().min(1).max(1440)
const zone = z.string().refine(s => {
  try { new Intl.DateTimeFormat('en', { timeZone: s }); return true } catch { return false }
})
const calendar = z.object({ weekdays: list(6).refine(v => v.length > 0), rest: z.array(date), start: date })
const settings = calendar.omit({ start: true }).extend({
  tracks: z.array(z.enum(['unified','sprint','java','mysql','mern','custom'])).min(1),
  minutes, target: z.union([date, z.literal('')]), custom: strings, zone, work: minutes, short: minutes, long: minutes
})
const http = z.string().refine(value => {
  try { return !value || Boolean(normalized(value)) } catch { return false }
})
const task = z.object({
  title: z.string().trim().min(1).optional(), date: date.optional(), priority: z.enum(['High','Medium','Low']).optional(),
  minutes: minutes.optional(), deadline: z.union([date, z.literal('')]).optional(), topic: z.string().optional(),
  notes: z.string().optional(), url: http.optional(), pinned: z.boolean().optional(), split: z.boolean().optional(),
  custom: z.boolean().optional(), problem: z.string().optional(), completed: date.optional(), completedAt: z.number().optional(),
  archived: z.boolean().optional(), order: z.number().optional(), requires: z.string().optional()
}).refine(t => !t.custom || Boolean(t.date && t.title && t.priority && t.minutes))
const clock = z.object({
  id: z.string(), taskId: z.string(), phase: z.enum(['work','short','long','assessment','rehearsal']),
  count: z.number(), duration: z.number(), started: z.number(), zone, since: z.number(), deadline: z.number().nullable(),
  paused: z.number().nullable().optional(), spans: z.array(z.tuple([z.number(), z.number()])),
  waiting: z.boolean().optional(), next: z.enum(['work','short','long']).optional()
})
const mode = z.enum(['fixed', 'adaptive'])
const help = z.enum(['none', 'hint', 'solution'])
const attempt = legacy.shape.attempts.element.extend({
  problem: z.string().optional(), topic: z.string().optional(), solved: z.boolean().optional(),
  pattern: z.string().optional(), time: z.number().nonnegative().optional(), hint: z.boolean().optional(),
  brute: z.string().optional(), improved: z.string().optional(), edge: z.string().optional(), evidence: http.optional(),
  reviewId: z.string().optional(), fromCheck: z.boolean().optional(), timestamp: z.number().optional(),
  outcome: z.enum(Object.keys(outcomes)).optional(), help: help.optional(), revealed: help.optional(),
  reasoning: z.string().optional(), blind: z.boolean().optional(), tags: z.array(z.enum(categories)).optional(),
  confidence:z.enum(['Low','Medium','High']).optional(), assumption:z.string().optional(),
  variationOf:z.string().optional(), firstSeen:z.number().optional(), changed:z.string().optional(),
  failure:z.object({ input:z.string(), expected:z.string(), actual:z.string(), explanation:z.string(), correction:z.string() }).optional(),
  trace:z.string().optional(), traceFor:z.string().optional(),
  mode: mode.optional(), source: z.enum(['manual', 'checklist']).optional()
})
const company = z.object({
  id: z.string().min(1), name: z.string().trim().min(1), role: z.string(), round: z.string(),
  deadline: z.union([date, z.literal('')]), sourceType: z.enum(['personal', 'notice', 'report']),
  source: z.string(), verifiedOn: z.union([date, z.literal('')]), nextAction: z.string(),
  problems: strings.refine(ids => new Set(ids).size === ids.length),
  ready: strings.optional(), stage:z.string().optional(),
  notices:z.array(z.object({ raw:z.string(), quotes:record(z.string()), confirmed:date,
    values:record(z.string()).refine(v => v.name?.trim() && [v.registration,v.deadline].every(d => d === '' || date.safeParse(d).success) &&
      http.safeParse(v.url).success) })).optional()
}).refine(c => (c.problems.length || c.notices?.length) && (c.notices?.length || c.sourceType === 'personal' || c.source.trim()))
const current = legacy.extend({
  problemChecks: record(z.boolean()).optional(),
  version: z.literal(2), start: date, tasks: record(task), rules: settings, calendars: record(calendar),
  days: z.record(date, daily.extend({ edited: list(6).optional() }).refine(d => !d.edited || d.edited.every(i => d.notes?.[i] != null))),
  slots: record(z.array(z.object({ date, block: z.number().int().min(0).max(4), minutes, overflow: z.boolean().optional() })).min(1)),
  attempts: z.array(attempt).refine(a => new Set(a.map(v => v.id)).size === a.length),
  reviewMode: mode.optional(), fixedSince: date.optional(), keptReviews: strings.optional(), pendingHelp: record(help).optional(),
  drafts: record(attempt.extend({ evidence: z.string().optional(), step: z.enum(['explain','pattern','solve']) })).optional(),
  companies: z.array(company).refine(rows => new Set(rows.map(c => c.id)).size === rows.length).optional(),
  companyId: z.string().optional(),
  academic:record(z.string()).optional(),
  stories:record(z.object({
    project:z.number().int().min(0).max(3), milestone:z.string(), tags:strings, evidence:z.string().optional(),
    situation:z.string().optional(), task:z.string().optional(), action:z.string().optional(), result:z.string().optional(),
    contribution:z.string().optional(), decision:z.string().optional(), proof:z.string().optional(),
    status:z.enum(['Implemented','Proposed']).optional(), prompts:record(z.string()).optional(), answers:record(z.string()).optional(),
    rehearsals:z.array(z.object({id:z.string(), date, duration:z.number().positive(), elapsed:z.number().nonnegative(),
      text:z.string(), covered:list(3), improvement:z.string(), assessed:z.boolean()}))
  })).optional(),
  sqlQuery:z.string().optional(),
  exercises:z.array(z.object({id:z.string(),date,version:z.string(),type:z.enum(['debug','sql']),checks:list(2),
    answer:z.string(),query:z.string().optional(),diagnosis:z.string().optional(),regression:z.string().optional()})).optional(),
  exams:record(z.object({ id:z.string(), taskId:z.string(), started:z.number(), duration:z.number().positive(),
    active:z.number().int().min(0).max(1).nullable(), finished:z.boolean(), events:z.array(z.object({
      id:z.string(), type:z.enum(['enter','exit','flag','submit','finish','timeout']), at:z.number().nonnegative(),
      question:z.number().int().min(0).max(1).nullish(), correct:z.boolean().optional()
    })) })).optional(),
  seen:record(z.number()).optional(), related:record(strings).optional(),
  featureDates: record(date), theme: z.enum(['system','light','dark']), amoled: z.boolean().optional(),
  profile: z.object({ github: z.string(), leetcode: z.string() }),
  resources: record(http), resourceAliases: record(z.string()).optional(), verified: record(z.number()).optional(),
  flagged: strings, clock: clock.nullable(),
  sessions: record(z.object({ id: z.string(), taskId: z.string(), start: z.number(), end: z.number(),
    full: z.boolean(), date, credit: z.record(date, z.number().nonnegative()) }))
})
export const decode = raw => z.discriminatedUnion('version', [legacy, current]).parse(JSON.parse(raw))

export function upgrade(value, catalog, today = localDate()) {
  if (value?.version === 2) {
    if (value.rules.custom.some(key => !Object.hasOwn(catalog.topics, key))) throw new Error('Unknown topic')
    if (Object.values(value.tasks).some(t => t.problem && !Object.hasOwn(catalog.problems, t.problem))) throw new Error('Unknown exercise')
    if (value.attempts.some(a => a.problem && !Object.hasOwn(catalog.problems, a.problem))) throw new Error('Unknown problem')
    if (Object.values(value.related ?? {}).flat().some(id => !Object.hasOwn(catalog.problems,id))) throw new Error('Unknown variation')
    if (value.companies?.some(c => c.problems.some(id => !Object.hasOwn(catalog.problems, id))) ||
      (value.companyId && !value.companies?.some(c => c.id === value.companyId))) throw new Error('Unknown company or exercise')
    if (Object.entries(value.drafts ?? {}).some(([key, a]) => !a.blind || key !== draftKey(a) ||
      (a.problem && !Object.hasOwn(catalog.problems, a.problem)))) throw new Error('Invalid draft')
    if (Object.values(value.resourceAliases || {}).some(id => !Object.hasOwn(catalog.resources, id))) throw new Error('Unknown link')
    return { reviewMode: 'fixed', ...value }
  }
  const original = value ?? { ...blank(), start: today }
  const rules = defaults()
  const state = { ...original, version: 2, reviewMode: 'fixed', rules, tasks: {}, slots: {}, resources: {}, flagged: [],
    theme: 'system', profile: { github: '', leetcode: '' }, sessions: {}, clock: null, featureDates: {},
    calendars: { [original.start]: { start: original.start, weekdays: rules.weekdays, rest: [] } } }
  // Match the original six-day timetable before introducing reviews. A large
  // recall backlog must never change the identity of a v1 completion.
  state.slots = schedule({ ...state, topics: {} }, catalog, today, { initial: true }).slots
  const ids = new Map(catalog.unified.map(t => [`${state.slots[t.id][0].date}:${t.block}`, t.id]))
  for (const [when, day] of Object.entries(original.days)) {
    for (const block of day.done ?? []) {
      const id = ids.get(`${when}:${block}`) ?? `legacy:${when}:${block}`
      if (!state.slots[id]) {
        state.slots[id] = [{ date: when, block: 4, minutes: 30 }]
        state.tasks[id] = { title: `Legacy ${block}`, priority: 'Medium', minutes: 30, date: when, pinned: true }
      }
      state.tasks[id] = { ...state.tasks[id], completed: when }
    }
  }
  for (const [week, entry] of Object.entries(original.weeks)) {
    if (entry.deadline > Date.now() && !state.clock) {
      state.clock = begin(`assessment:${week}`, 'assessment', 45, rules.zone, entry.deadline - 2700000, 0, `legacy-${week}-${entry.deadline}`)
    }
  }
  if (Object.keys(original.topics).length) {
    const items = taskList(state, catalog).map(t => t.review ? t : { ...t, running: true })
    state.slots = allocate(items, rules, today).slots
  }
  return state
}
export function download(data, name = `project-z-${iso()}.json`) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
