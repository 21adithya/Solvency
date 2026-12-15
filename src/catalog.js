import { labs } from './curriculum.js'
import { workshops } from './workshops.js'
import { descriptions, relatedVideo } from './topicGuides.js'

// Stable topic keys follow the two tables in the supplied upgrade. Several topic
// keys can teach different parts of a single existing checklist entry.
const resourceKeys = [
  'J1','J2','J3','J4','S1','S2','W1','W2','W3','W4',
  'complexity','prefix','lists','recursion','trees','heap','graph','dp','bits','pointers','strings','cache',
  'git','html','async','rest','auth','errors','redis','testing','docker','logging',
  'java','os','threads','network','db','sql','solid','composition','patterns','parking','notifications','implementation',
  'requirements','estimates','scaling','cdn','shards','cap','queues','services','short','tickets'
]
const masterKeys = [
  'complexity','J1','prefix','J2','strings','lists','recursion','J4','J3 pointers','trees','heap','graph','dp','bits',
  'git','html','W1 async','W2','W3','rest','S1 S2 W4','auth','errors','cache redis','testing','docker','logging',
  'java','os','threads','network','db','sql','solid','composition','patterns','parking','notifications','implementation',
  'requirements','estimates','scaling','cdn','shards','cap','queues','services','short','tickets'
]
const dsaKeys = [
  'complexity J1 J1 J1 J1 J1','J1 J1 J1 prefix prefix prefix','J2 J2 J2 J2 strings strings',
  'pointers pointers J3 J3 J3 J3','lists','J4','recursion','trees','trees','trees','heap','heap','graph','graph','graph','graph',
  'dp','dp','dp','dp','bits','prefix J3 lists trees graph cache','J1 strings J2 J4 trees heap','J1 strings trees graph dp complexity'
]
const devKeys = 'git html W1 S1 W2 W2 W3 W4 auth rest testing cache docker docker logging queues composition db errors redis rest scaling implementation services'.split(' ')
const csKeys = 'threads os network db rest db solid patterns patterns parking notifications cache scaling shards cap queues estimates short short short tickets tickets implementation requirements'.split(' ')
const special = { '1.4.1':'J1','3.0.0':'J2','4.3.1':'J3','6.4.0':'J4','22.5.1':'cache' }
const anchors = { '3.0':'W1','4.1':'S1','4.2':'S2','5.2':'W2','7.0':'W3','8.1':'W4','12.2':'cache' }
const buildTopics = {
  1: 'java java java git git git', 2: 'html html html W1 W1 html', 3: 'W1 W1 W1 async errors W1',
  4: 'db S1 S2 sql sql S2', 7: 'W3 errors rest db errors rest', 8: 'db W4 W4 W4 db W4',
  12: 'rest implementation cache cache redis cache'
}
const easyHints = [
  'Increment a counter once per visited element|Initialize the maximum from the input, not zero|Swap the outermost remaining pair|Increment the entry for the current value|Stop when a set refuses an insertion|Build membership from one input and probe with the other',
  'Shift larger prefix elements right|Compare the first unconsumed values|Partition around the first one|Define prefix[0] as zero|Keep the left sum and derive the right sum|Compare starting here with extending the current sum',
  'Compare the midpoint and discard one half|Maintain a half-open candidate range|Compare the midpoint with the last element|Compare mid with n / mid to avoid overflow|Compare matching ends|Cancel each letter against a frequency table',
  'Compare the two ends with the target|Write only when a new value appears|Subtract the outgoing value and add the incoming one|Update both incoming and outgoing frequencies|Add the bit entering and subtract the bit leaving|Compare the current character counts with the pattern',
  'Handle an empty head before searching for the tail|Save next before changing the link|Move one pointer at twice the speed|Check whether fast catches slow|Splice the smaller head first|Skip an adjacent duplicate without advancing the current node',
  'Keep the next free index as the stack size|Wrap the indices with modulo capacity|Match each closer to the latest unclosed opener|Resolve pending indices when a larger value arrives|Store indices of unresolved days|Pop bars until the top is strictly shorter',
  'Remove the last decimal digit with division by ten|Append each possible bit before recursing|Choose whether to include each element|Track which positions have already been used|Pass the next allowed index to the recursive call|Mark a cell before exploring its neighbors',
  'Visit the root before either child|Visit left, root, then right|Process both children before the node|Remove one queued node at a time|Add one to the larger child height|Exchange the two child references at every node',
  'Save the first value encountered at each depth|Track a signed column offset|Count nodes in one queue layer|Pass depth down and record it at leaves|Undo the last path entry when leaving a node|Return success through the branch containing the target',
  'Choose a child by comparing keys|Remember the last visited key no larger than the query|Pass ancestor bounds down both sides|Count inorder visits|Stop where the two keys take different branches|Choose the middle sorted key as the root',
  'Compare a new leaf with its parent|Keep the k largest values in a min-heap|Consider the next k+1 values only|Count occurrences before comparing frequencies|Find the middle position in sorted order|Remove the two shortest lengths first',
  'Compare finishing times, not starting times|Use a comparator on the left endpoint|Pair the smallest need with the smallest sufficient resource|Track the furthest reachable index|Count the smaller denominations available for change|Compare a sorted start stream with a sorted end stream',
  'Initialize a neighbor list per vertex|Mark vertices when enqueued|Use a stack of unexplored vertices|Mark a cell before exploring matching neighbors|Test bounds after applying each direction|Map each original vertex to a newly allocated copy',
  'Increment the destination count once per edge|Start with courses having no unmet dependencies|Exclude the parent from visited-neighbor checks|Mark vertices currently on the DFS path|Order by unmet dependency count|Compare only the first mismatch in consecutive words',
  'Compare a direct estimate with the distance through the edge|Process the smallest tentative distance next|Treat each cell as a vertex|Relax all edges up to V−1 times|Allow one new intermediate vertex per pass|Keep the cheapest edge per ordered pair',
  'Follow parents until a self-parent is reached|Start with one group per element|Compare representatives before union|Sort by the weight field|Track the lightest edge leaving the visited set|Use the email as a shared lookup key',
  'Cache results by argument|Consider the last one or two steps|Compute the cost of arriving from each previous stone|Compare taking and skipping this position|Combine the counts from above and left|Add the cell cost to the cheaper predecessor',
  'Start with sum zero reachable|Count ways to include or exclude each element|Use the previous item row when taking an item|Start with zero coins for amount zero|Allow reuse of this item in the current row|Branch into include and exclude at each position',
  'Compare the last characters of two prefixes|Reset a contiguous match on a mismatch|Compare the two ends of each range|Try adding, removing or replacing the last letter|Scan every smaller predecessor|Store a count alongside each ending length',
  'Track the lowest price seen before today|Separate the best first and second transaction states|Apply the fee exactly once per sale|Build longer palindromes from inner ranges|Add the cost of multiplying the resulting dimensions|Maintain a running maximum as the block grows',
  'Create one child edge per character|Follow a prefix without requiring an end marker|Traverse from the final prefix node|Consider what subtracting one does to a single set bit|Equal pairs cancel under XOR|Compare the XOR prefixes at each boundary',
  'Remember zero before processing the first value|Increment the count for each element|Save the node before the segment|Sum one queue layer at a time|Run BFS from the initial cell|Separate key lookup from eviction order',
  'Cancel each observed value against the expected range|Flush a run at the first different character|Compare the midpoint with its right neighbor|Reinsert each removed item into its sorted position|Track which subtree may still accept a key|Sort by finish time before considering compatibility',
  'Write down a failed input first|Track what state each character changes|Draw a tree with just one child at each level|Mark the first vertex before exploring|Identify the cache key and its base case|Ask for the smallest legal input before coding'
].map(row => row.split('|'))
const dailyHints = [
  'Compare adding one with doubling the loop index|Track two distinct candidates|Use symmetric swaps on a range|Separate counting from the order of output|Check membership before insertion|Remove a matched occurrence before continuing',
  'Count the unmerged left values when the right wins|Advance only the stream you consumed|Maintain a boundary for each finished region|Subtract an earlier prefix from the current one|Draw the excluded regions of a prefix table|Compare restarting with extending at every index',
  'Locate the first valid position rather than an arbitrary hit|Compare lower bounds at either end of the range|Identify the sorted half before discarding a side|Ask whether a smaller candidate is feasible|Advance pointers over ignored characters|Find an order-independent signature',
  'Sort and discard impossible endpoint pairs|Write only admissible values into a prefix|Shrink while the window still qualifies|Remember the last index of each character|Count zeros rather than testing every possible flip|Track how many required counts remain unsatisfied',
  'Create a gap between two pointers|Draw the cut and reconnect points|Advance one pointer twice as fast|Compare distances to the cycle entry|Merge by relinking existing nodes|Compare node identity rather than values',
  'Store the running minimum alongside each item|Transfer only when the outgoing stack empties|Remember indices of unmatched openings|Keep candidates in decreasing order|Store unresolved indices|When a bar is popped its right boundary is known',
  'Reduce the argument at every call|Pass the last bit into the next decision|Skip equal choices at the same recursion depth|Record which positions are already used|Bound the remaining sum|Undo each mark when leaving a branch',
  'Push right before left|Descend the left spine first|Record the last subtree visited|Snapshot the queue size before processing a level|Return a sentinel on an unbalanced subtree|Compare opposite children in pairs',
  'Record the first node seen at each depth|Pass a horizontal offset to children|Normalize position indices at each level|Combine the two child heights|Backtrack the running prefix counts|Propagate matches from both children',
  'Descend until the first empty child|Keep the last qualifying ancestor|Pass strict lower and upper bounds|Use inorder rank|Replace a removed key with its successor|Consume preorder values only when inside bounds',
  'Compare a parent with its smaller child|Discard the smallest of k+1 candidates|Store one frontier per list|Keep the least useful candidate at the heap root|Balance a min-heap and a max-heap|Compare the two smallest available weights',
  'Compare finishing times|Track the rightmost merged end|Compare marginal value per unit|Track the furthest reachable boundary|Reset the proposed start after a negative balance|Process simultaneous departures before arrivals',
  'Start a traversal at every unseen vertex|Store the predecessor on first discovery|Use stack frames that track the next neighbor|Mark a cell before adding it to the queue|Queue all starting sources together|Map each original vertex to its copy or color',
  'Initialize a queue with zero indegrees|Trace parent edges back to a vertex on the current path|Compare the two representatives before joining components|Follow parents back to the gray vertex|Take the maximum completion time of dependencies|Check a longer word preceding its prefix and look for cycles',
  'Process vertices in topological order|Ignore stale heap entries|Use the maximum edge as the path cost|Check for changes after V−1 passes|Consider one new intermediate vertex per round|Read distances from the previous round only',
  'Link smaller trees under larger roots|Decrement the count only for a successful union|Count spare edges between connected vertices|Skip edges whose endpoints share a root|Store only frontier edges|Group identities by representative',
  'Only the last two terms are needed|Compare the cost of the preceding steps|Try every legal jump into this state|Compare including with skipping the current house|Combine paths from above and left|Store a parent choice for reconstruction',
  'Check the parity of the total, then target half of it|One sign group determines the other|Iterate target capacities backward for single use|Make coin types the outer loop for combinations|Consider the first cut and reuse the shorter rod state|Compare reachable sums closest to half the total',
  'Backtrack equal characters first|Merge around a longest common subsequence|Compare the string length with its longest palindromic subsequence|Record the operation realizing each minimum|Keep the smallest tail for every length|Combine increasing lengths from each side',
  'Track the lowest earlier purchase price|Use remaining trades as a state dimension|Separate holding from cash states|Precompute palindrome endpoints|Choose the final multiplication first|Grow the last block while tracking its maximum',
  'A wildcard branches into existing children|Count words passing through a node|Visit child edges in lexical order|Clear the lowest set bit|Partition on a differing bit|Prefer the opposite bit from most significant to least',
  'Store the earliest occurrence of each prefix|Track a deficit for each required character|Split and reverse the second half|Return only one downward branch to a parent|Compare arrival times at each cell|Combine a hash index with an access-ordered list',
  'Cancel pairs with XOR|Separate the read and write indices|Follow the larger neighboring value|Move items only when the output stack is empty|Use a map of inorder positions|Binary search the last compatible finish time',
  'State which intermediate values can be discarded|Iterate code points rather than UTF-16 units|Make the implicit call stack explicit|Restart from each unseen component|Identify the dependency order before looping|Test empty, duplicate and extreme inputs'
].map(row => row.split('|'))
export const blocks = ['dsa', 'dev', 'cs', 'practice', 'recall']
export const titles = ['DSA practice', 'Development', 'CS & system design', 'Interview practice', 'Active recall']
const problemKey = title => title.trim().toLowerCase().replace(/^\d+\s*·\s*/, '')
const hints = [
  'Write down what is known before the next index. Check duplicates and empty input.',
  'Track a sorted prefix or a running sum. What state from the previous step can you reuse?',
  'Trace the endpoints on a one-element input, then try duplicates.',
  'Which condition allows you to advance the left boundary without losing an answer?',
  'Draw three nodes. Save the next reference before changing a pointer.',
  'Identify what must stay on the stack or queue after each operation.',
  'Write a base case and undo the last choice before exploring its sibling.',
  'Trace a leaf and a one-sided tree before combining results.',
  'Decide what information each subtree must return to its parent.',
  'Carry the valid range down from the root. Test equal keys.',
  'Which candidate must remain at the heap root after every insertion?',
  'Try exchanging your first choice with the first choice in an optimal solution.',
  'Record when a vertex becomes visited. Test an isolated vertex.',
  'Trace the indegrees after removing one vertex. What if none are ready?',
  'Write the distance relaxation condition. Check whether weights can be negative.',
  'Track component representatives before and after accepting an edge.',
  'Define the answer for an empty prefix, then for a one-element prefix.',
  'Decide whether the same element can be reused before choosing iteration direction.',
  'Write the recurrence for two short prefixes and test repeated symbols.',
  'Name the decisions available in each state before writing a transition.',
  'Trace a shared prefix or write the lowest three bits of a small input.',
  'Choose the invariant before the data structure. Test a repeated value.',
  'State the input constraints aloud and reserve time for a boundary test.',
  'Start with a tiny counterexample to your first approach, then tighten the bound.'
]

export function normalized(url) {
  const value = new URL(url)
  if (!['http:', 'https:'].includes(value.protocol) || value.username || value.password) throw new Error('Use an HTTP or HTTPS URL.')
  value.hash = ''
  for (const key of [...value.searchParams.keys()]) if (key.startsWith('utm_')) value.searchParams.delete(key)
  value.searchParams.sort()
  return value.href.replace(/\/$/, '')
}

export function makeCatalog(plan, markdown) {
  const resources = {}, topics = {}, masters = {}, problems = {}, unified = []
  const index = new Map()
  function link(cell) {
    const match = cell.match(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/)
    if (!match) return null
    const key = normalized(match[2])
    if (!index.has(key)) {
      const id = `r${index.size + 1}`
      resources[id] = match[2]
      index.set(key, id)
    }
    return { id: index.get(key), label: match[1] }
  }
  const rows = markdown.split('\n').filter(l => l.startsWith('| ') && l.includes('](https://www.youtube.com/watch?'))
  if (rows.length !== resourceKeys.length) throw new Error('Update topic keys for the planner resource tables.')
  rows.forEach((line, i) => {
    const [, heading, read, watch, practice] = line.split('|').map(s => s.trim())
    const id = resourceKeys[i]
    const [exercise, hint] = practice.split(' — ')
    const activity = link(exercise)
    topics[id] = { id, name: heading.split(' · ')[1], description: descriptions[id], exercises: [],
      read: link(read), watch: link(watch), practice: activity,
      exercise: activity?.label ?? exercise, hint: hint ?? `Start with one example: ${activity?.label ?? exercise}. Check a boundary case.` }
  })
  plan.topics.flatMap(g => g.items).forEach((name, i) => {
    masters[name] = masterKeys[i].split(' ')
    for (const id of masters[name]) topics[id].master = name
  })
  for (const row of plan.weeks) {
    const w = row.number
    const [, demo, interview, ...daily] = labs[w - 1]
    daily.forEach((pair, i) => {
      const ordinal = 6 * (w - 1) + i
      const keys = dsaKeys[w - 1].split(' ')
      const dsa = keys[i] ?? keys[0]
      const problemIds = pair.split('|').map((title, j) => {
        const alias = special[`${w}.${i}.${j}`]
        const id = alias ?? `java-${w}-${i + 1}-${j + 1}`
        problems[id] = { id, topic: alias ?? dsa, title, practice: `#practice/${id}`,
          resource: alias ? topics[alias].practice : null,
          hint: alias ? topics[alias].hint : `${(j ? dailyHints : easyHints)[w - 1][i]}. ${hints[w - 1]}` }
        return id
      })
      const prompt = workshops[w - 1].interview[i] ?? interview
      const dev = buildTopics[w]?.split(' ')[i] ?? devKeys[w - 1]
      const topicsForDay = [dsa, dev, csKeys[w - 1], csKeys[w - 1], dsa]
      const objectives = [pair.replace('|', ' • '), workshops[w - 1].build[i] ?? demo, row.cs, prompt,
        'Explain three ideas from memory, then record one mistake and tomorrow’s priority.']
      const summaries = [row.dsa, row.dev, row.cs, i === 5 ? 'Timed assessment and weekly review' : prompt, 'Review mistakes and log your progress']
      blocks.forEach((block, b) => {
        const alias = b === 0 ? problemIds.find(id => /^J\d$/.test(id)) : b === 1 && anchors[`${w}.${i}`]
        const id = alias ? `${alias}:1` : `u:${ordinal}:${block}`
        unified.push({
          id, block, week: w, index: i, ordinal, title: titles[b], summary: summaries[b], objective: objectives[b],
          topic: topicsForDay[b], minutes: [90, 75, 40, 40, 20][b], priority: b === 0 ? 'High' : 'Medium',
          problems: b === 0 ? problemIds : [], order: unified.length, track: 'unified'
        })
      })
    })
  }
  // Match linked exercises to existing prompts without changing their saved IDs.
  const linked = {
    prefix: 'java-2-4-2', lists: 'java-5-2-1', recursion: 'java-7-3-1', trees: 'java-8-2-1',
    heap: 'java-11-2-1', graph: 'java-13-4-2', dp: 'java-17-2-1', bits: 'java-21-1-1',
    pointers: 'java-3-5-2'
  }
  for (const [id, problem] of Object.entries(linked)) problems[problem].resource = topics[id].practice
  const exerciseTitle = label => label.replace(/^./, s => s.toUpperCase()).replace(/^Lru /, 'LRU ')
  const problemNames = new Map()
  for (const p of Object.values(problems)) {
    const topic = topics[p.topic]
    const featured = p.resource && p.resource === topic.practice
    const exercise = { id: p.id, title: p.resource ? exerciseTitle(p.resource.label) : p.title,
      href: p.practice, video: featured ? undefined : relatedVideo(p.id) }
    if (featured) topic.exercises.unshift(exercise)
    else topic.exercises.push(exercise)
    problemNames.set(problemKey(p.title), p)
    if (p.resource) problemNames.set(problemKey(p.resource.label), p)
  }
  for (const t of Object.values(topics)) {
    const p = problems[linked[t.id] ?? t.id]
    if (!t.practice || p?.topic === t.id) continue
    t.exercises.unshift({ id: p?.id ?? `exercise:${t.id}`, title: exerciseTitle(t.exercise),
      href: p?.practice, link: t.practice })
  }
  return { resources, topics, masters, problems, unified, findProblem: title => problemNames.get(problemKey(title)) }
}
