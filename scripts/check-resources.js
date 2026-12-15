import { readFileSync, writeFileSync } from 'node:fs'
import { parsePlan } from '../src/plan.js'
import { makeCatalog } from '../src/catalog.js'

const plan = parsePlan(readFileSync('PLAN.md', 'utf8'))
const catalog = makeCatalog(plan, readFileSync('docs/PLANNER.md', 'utf8'))
const queue = Object.entries(catalog.resources)
const results = {}
async function worker() {
  while (queue.length) {
    const [id, url] = queue.shift()
    const video = url.includes('youtube.com/watch')
    const address = video ? `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}` : url
    try {
      const res = await fetch(address, { signal: AbortSignal.timeout(15000), headers: { Accept: video ? 'application/json' : 'text/html' } })
      results[id] = { status: res.status }
      if (video && res.ok) results[id].title = (await res.json()).title
      else await res.body?.cancel()
      if (!video && res.status === 403 && /^(www\.cloudflare\.com|www\.baeldung\.com)$/.test(new URL(url).hostname)) {
        const markdown = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { Accept: 'text/markdown' } })
        if (markdown.ok && markdown.headers.get('content-type')?.includes('text/markdown')) results[id].status = markdown.status
        await markdown.body?.cancel()
      }
    } catch { results[id] = { status: 0 } }
  }
}
await Promise.all(Array.from({ length: 5 }, worker))
const report = { checked: new Date().toISOString(), results }
writeFileSync('src/link-status.json', JSON.stringify(report, null, 2) + '\n')
const flagged = Object.entries(results).filter(([, r]) => r.status !== 200)
console.log(`Audited ${Object.keys(results).length} unique links; ${flagged.length} need manual review.`)
for (const [id, r] of flagged) console.log(`${r.status || 'unreachable'} ${catalog.resources[id]}`)
