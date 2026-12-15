import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parsePlan } from '../src/plan.js'
import { makeCatalog } from '../src/catalog.js'
import { decode, upgrade } from '../src/store.js'
import { comparePlans, confirmNotice, eligibility, events, matches, parseNotice } from '../src/campus.js'
import { measures, variation } from '../src/transfer.js'
import { attemptChanges, practiceRates } from '../src/recall.js'
import { observe, report } from '../src/exam.js'
import { rowDiff, fixtures } from '../src/exercises.js'

const read = path => readFileSync(path,'utf8')
const catalog = makeCatalog(parsePlan(read('PLAN.md')),read('docs/PLANNER.md'))
const today = '2026-12-14'
const fresh = () => upgrade(null,catalog,today)
const reload = state => upgrade(decode(JSON.stringify(state)),catalog,today)
test('B: correcting a saved variation after retry preserves first encounter across backup restore', () => {
  const s = fresh()
  const problem = variation(s,'J1')
  const first = { problem, title:catalog.problems[problem].title, id:'first', date:today,
    revision:false, variationOf:'J1', firstSeen:123, outcome:'forgot', confidence:'High', approach:'', cost:'', mistakes:'' }
  Object.assign(s,attemptChanges(s,first,catalog))
  Object.assign(s,attemptChanges(s,{ ...first, id:'retry',revision:true, outcome:'independent' },catalog))
  Object.assign(s,attemptChanges(s,{ ...s.attempts[1], mistakes:'Missed repeats' },catalog,'edit'))
  const restored = reload(s)
  assert.deepEqual(measures(restored.attempts).transfer.map(a=>a.id),['first'])
  assert.equal(restored.attempts[1].mistakes,'Missed repeats')
})
test('C: exam replay counts once, excludes gaps and stops at timeout', () => {
  let e = {id:'exam',duration:20,active:null,events:[]}
  for (const [type,at,q] of [['enter',0,0],['enter',8,1],['submit',12,1],['enter',13,0],['exit',16],['timeout',25]]) {
    e = observe(e,type,at,q,true)
  }
  e.events.splice(2,0,e.events[0])
  const r = report(e)
  assert.deepEqual(r.rows.map(t=>t.ms),[11,5])
  assert.equal(r.gap,4)
  assert.equal(r.rows[1].left,8)
  assert.equal(observe(e,'timeout',29),e)
})
test('C: SQL comparison preserves duplicate rows and handles missing matches and nullable data', () => {
  assert.deepEqual(rowDiff(fixtures[0].expected,'3,0\n1,2\n2,0\n2,0'),{missing:[],extra:['2,0']})
  for (const f of fixtures) {
    assert.deepEqual(f.expected,[1,2,3].map(id=>`${id},${f.rows.filter(r=>r[1]===id).length}`))
  }
})
test('B: first display, assisted denominator, unknown predictions and disjoint recall', () => {
  const state = fresh()
  const first = variation(state,'J1')
  state.seen = {[first]:123}
  assert.notEqual(variation(state,'J1'),first)
  const rows = [{ date:today,revision:true,blind:true,outcome:'independent' },
    { date:today,variationOf:'J1',firstSeen:123,outcome:'hint',confidence:'High' },
    { date:today,outcome:'forgot',confidence:'High' },{date:today,outcome:'forgot'}]
  const m = measures(rows)
  assert.deepEqual([m.successes.length,m.transfer.length,m.mistakes.length,m.high.length,m.assisted.length],[0,1,1,1,1])
  assert.equal(practiceRates(rows).recall.total,1)
})
test('A: confirmed corrections preserve event IDs, quotes, strict thresholds and unknown fields', () => {
  const raw = 'Company: Test\nRole: Student\nDrive: Winter\nSource: Cell\nMinimum CGPA: 8.0\nRegistration deadline: 16 December 2026\nAssessment date: 2026-12-20'
  const notice = parseNotice(raw)
  const first = confirmNotice([], 'one', notice, today)
  const changed = parseNotice(raw.replace('16 December','17 December'))
  assert.equal(matches(first.companies, changed.values)[0].id,'one')
  assert.equal(eligibility('cgpa',notice.values.cgpa,'8.0'),'Meets')
  assert.equal(eligibility('cgpa','>8','8.0'),'Check with placement cell')
  assert.equal(eligibility('backlogs','<=1',undefined),'Missing information')
  assert.equal(parseNotice('Deadline: 04/05/26').values.registration,'')
  assert.equal(parseNotice('CGPA: >=8\nCGPA: >9').values.cgpa,'')
  const updated = reload({ ...fresh(),...confirmNotice(first.companies,'one',changed,today) })
  assert.deepEqual(events(first.companies).map(e=>e.date),['2026-12-16','2026-12-20'])
  assert.deepEqual(events(updated.companies).map(e=>e.date),['2026-12-17','2026-12-20'])
  assert.deepEqual(events(updated.companies).map(e=>e.id),events(first.companies).map(e=>e.id))
  assert.equal(updated.companies[0].notices[0].quotes.cgpa,'Minimum CGPA: 8.0')
})
test('A: 450 requested minutes over 360 leave 90 project minutes; previews do not write', () => {
  const s = fresh()
  s.rules.minutes = 120
  s.rules.tracks = ['custom']
  s.slots = {}
  for (const [i,title] of ['Project','Java','Java','SQL'].entries()) {
    const minutes = i ? 120 : 90
    s.tasks[i] = { title, date:today, custom:true, minutes, priority:'Medium' }
    s.slots[i] = [{date:today,minutes,block:0}]
  }
  const before = structuredClone(s)
  const [,campus,reduced] = comparePlans(s,catalog,today,'2026-12-16',['Java','SQL'],['Java'],60)
  assert.deepEqual(s,before)
  assert.equal(campus.shortfall,90)
  assert.deepEqual(campus.omitted.map(t=>t.title),['Project'])
  assert.equal(campus.project,'2026-12-17')
  assert.equal(reduced.available,180)
})
