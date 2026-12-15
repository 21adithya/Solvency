// Treat the supplied Markdown as the syllabus, including names and ordering.
export function parsePlan(text) {
  const source = text.replaceAll('\r', '')
  const section = n => source.split(`\n## ${n}. `)[1].split('\n## ')[0]
  const rows = n => section(n).split('\n').filter(line => line.startsWith('|'))
    .slice(2).map(line => line.split('|').slice(1, -1).map(cell => cell.trim()))
  const checks = body => Array.from(body.matchAll(/^- \[ \] (.+)$/gm), m => m[1])
  const groups = n => section(n).split('\n### ').slice(1).map(body => ({
    title: body.split('\n')[0], items: checks(body)
  }))
  return {
    resources: rows(2).map(([link, purpose]) => {
      const [, name, url] = link.match(/\[(.+)\]\((.+)\)/)
      return { name, url, purpose }
    }),
    schedule: rows(3),
    weeks: rows(4).map(([number, dsa, dev, cs]) => ({ number: Number(number), dsa, dev, cs })),
    topics: groups(5),
    method: Array.from(section(6).matchAll(/^\d+\. (.+)$/gm), m => m[1]),
    example: section(6).split('Example: Caching')[1].trim().split('\n').map(s => s.slice(2)),
    rules: section(7).split('\n').filter(line => line.startsWith('- ')).map(s => s.slice(2)),
    projects: groups(8).map(({ title, items }) => {
      const [, name, start, end] = title.match(/: (.+) \(Weeks (\d+)–(\d+)\)/)
      return { name, start: +start, end: +end, items }
    }),
    assessment: checks(section(9)),
    fields: checks(section(10)).map(s => s.replace(/:$/, '')),
    targets: rows(11)
  }
}

export function iso(day = new Date()) {
  return [day.getFullYear(), day.getMonth() + 1, day.getDate()].map(v => String(v).padStart(2, '0')).join('-')
}
const noon = key => new Date(`${key}T12:00:00`)
export function shift(key, days) {
  const d = noon(key)
  d.setDate(d.getDate() + days)
  return iso(d)
}
export const distance = (a, b) => (Date.parse(b) - Date.parse(a)) / 86400000
export const weekday = key => (noon(key).getDay() + 6) % 7
export const monday = key => shift(key, -weekday(key))
export const pretty = (key, options = { month: 'short', day: 'numeric' }) =>
  noon(key).toLocaleDateString('en-US', options)
export const fullDate = key => pretty(key, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
export const weekOf = (start, key) => Math.floor(distance(start, key) / 7) + 1
export const toggle = (array = [], key) => array.includes(key) ? array.filter(k => k !== key) : [...array, key]
export const intervals = [1, 3, 7, 14, 30]
export const hours = day => day?.hours ?? (day?.done ?? []).reduce((sum, item) => sum + durations[item], 0)
export const durations = { dsa: 2.5, dev: 2, cs: 1, practice: 1, recall: 0.5, review: 0.5 }
export const rounded = n => Number(n.toFixed(2))

export function dueReviews(topics, today) {
  return Object.entries(topics).flatMap(([name, topic]) => topic.learned
    ? intervals.filter(n => !topic.reviews.includes(n)).map(n => ({
      name, n, date: shift(topic.learned, n)
    })) : []).filter(r => r.date <= today).sort((a, b) => a.date.localeCompare(b.date))
}

export function stats(state, week, projects, lookup = date => weekOf(state.start, date)) {
  const inScope = date => week == null || lookup(date) === week
  const attempts = state.attempts.filter(a => inScope(a.date))
  const entries = Object.entries(state.days).filter(([date]) => inScope(date))
  const cases = type => Object.values(state.cases).filter(c => c.type === type && c.done && inScope(c.date)).length
  const finished = projects.filter(p => p.items.every(i => state.features.includes(i))).length
  return {
    attempts: attempts.length,
    unique: new Set(attempts.filter(a => a.solved && !a.revision).map(a => a.problem || a.title.trim().toLowerCase())).size,
    revisions: new Set(attempts.filter(a => a.revision).map(a => a.problem || a.title.trim().toLowerCase())).size,
    hours: rounded(entries.reduce((total, [, d]) => total + hours(d), 0)),
    projects: finished, lld: cases('LLD'), hld: cases('HLD'), mocks: cases('Mock')
  }
}
