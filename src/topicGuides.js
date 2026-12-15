export const descriptions = {
  complexity: 'Count how often the busiest line runs as input grows. Compare a single scan, nested scans and a loop that doubles its counter. Explain the running time in Big O notation and count extra memory separately.',
  J1: 'Trace how an array changes as you scan, reorder or sort it. Decide when a set or frequency map saves a second scan, and test your approach with duplicates and missing values.',
  prefix: 'Store the sum before each position so you can subtract two totals to answer a range query. Work through an example with negative numbers and explain why the initial zero matters.',
  J2: 'Identify the part of the search space you can safely discard after each comparison. Trace the boundaries for a missing target, repeated values and the smallest feasible answer.',
  strings: 'Compare characters, count frequencies and build output without repeatedly copying the entire string. Decide how your solution treats case, punctuation and Unicode characters.',
  lists: 'Draw the links between nodes before changing them. Save the next node before reversing a link, then check what happens to the head and tail of an empty or single-node list.',
  recursion: 'Define what one call must return and when it can stop. For backtracking, draw a small decision tree and undo each choice before exploring the next branch.',
  J4: 'Compare last-in-first-out stacks with first-in-first-out queues. Trace a stack of unresolved indices and explain when a new value lets you remove an earlier one.',
  J3: 'Maintain a running count or sum as a window moves. Decide when to expand or shrink it and explain why no valid candidate gets skipped.',
  pointers: 'Move two indices through a sequence without revisiting every pair. Use sorted order or a matching rule to justify each move and test where the indices meet.',
  trees: 'Trace preorder, inorder, postorder and level-order visits on the same tree. Use the ordering rule of a binary search tree to narrow a search, then compare balanced and skewed inputs.',
  heap: 'Use a priority queue to keep the next candidate available without sorting everything. For a greedy choice, explain why taking it now cannot make the final answer worse.',
  graph: 'Represent connections with adjacency lists and trace which vertices are visited. Compare BFS, DFS and weighted shortest paths, then use disjoint sets to detect cycles while building a spanning tree.',
  dp: 'Name the result stored in each state, write the base cases and identify which earlier answers it needs. Convert a memoized solution to a table and check whether you can discard old rows.',
  bits: 'Follow a shared prefix through a trie and compare it with a path through binary digits. Use masks to isolate a bit and XOR to cancel matching values.',
  git: 'Follow a change from the working tree through staging, commit and pull request. Resolve conflicting edits on a branch and inspect the diff before merging.',
  html: 'Structure a page with semantic elements, then use flexible CSS layouts to fit its content. Check reading order, keyboard focus and text wrapping on narrow and wide screens.',
  W1: 'Trace a click from the target element through its parents. Use event delegation to handle new items and check that each click triggers exactly one update.',
  async: 'Follow a request from pending to success or failure. Use async/await to handle errors, clear loading state and prevent stale responses from replacing newer data.',
  W2: 'Give each piece of state one owner. Derive filtered lists and counts during render, use effects for external synchronization and keep shareable navigation state in the URL.',
  W3: 'Trace an Express request through routing, middleware and the handler. Validate the route parameters and return distinct responses for a successful edit, invalid input and a missing record.',
  rest: 'Model resources with URLs and choose methods and status codes for each operation. Document request fields, pagination, error responses and what happens when a client retries.',
  S1: 'Use a LEFT JOIN to keep every row from the first table even when the second has no match. Compare filtering in the join condition with filtering the result.',
  S2: 'Group rows by a shared value and calculate a count for each group. Use WHERE to filter input rows and HAVING to filter the calculated groups.',
  W4: 'Model a task as a MongoDB document and update it by its stable ID. Compare embedding related data with storing references and verify repeated saves update one record.',
  auth: 'Separate identity from permission. Trace a signed-in request and check both the user’s role and ownership of the requested record on the server.',
  errors: 'Validate incoming fields before saving data. Return useful field errors to the learner and keep internal diagnostics in server logs.',
  cache: 'Track which key was used least recently and decide what to evict when space runs out. Compare local eviction with a shared cache and explain when a saved value becomes stale.',
  redis: 'Follow a read through Redis and the database. Decide when to expire or invalidate a value and how WebSocket clients catch up after reconnecting.',
  testing: 'Isolate one rule in a unit test, then exercise the full request and storage path in an integration test. Check the saved state after both success and failure.',
  docker: 'Build a reproducible image and separate runtime configuration from application code. Trace a change through CI tests, deployment, health checks and rollback.',
  logging: 'Follow one request across services using a shared request ID. Use logs to locate the failure, metrics to measure its impact and traces to find slow calls.',
  java: 'Model objects with clear responsibilities and choose a list, set or map based on lookup and ordering needs. Handle invalid input without leaving objects partially updated.',
  os: 'Trace how the scheduler shares CPU time among ready processes. Draw a resource wait cycle and explain how a consistent lock order prevents deadlock.',
  threads: 'Compare process isolation with memory shared by threads. Interleave two updates to expose a lost write, then protect the smallest operation that must run atomically.',
  network: 'Follow a URL through DNS lookup, connection setup, TLS and an HTTP exchange. Identify where delays can occur and what a reused connection saves.',
  db: 'Split repeated data into related tables and use keys to enforce relationships. Compare query plans with and without an index and explain which writes must commit together.',
  sql: 'Join related tables and use a CTE or subquery to name intermediate results. Rank rows within each department using a window function and decide how to handle ties.',
  solid: 'Sketch a UML diagram showing which objects own data and which depend on interfaces. Change one business rule and check how many classes need to change.',
  composition: 'Compare inheriting behavior with delegating it to another object. Replace a pricing subclass with a policy that can change independently of the cart.',
  patterns: 'Use a Factory to choose what to create, an Adapter to connect incompatible interfaces and a Strategy to swap behavior. Explain when an Observer helps several listeners react to one event.',
  parking: 'Model resources, requests and state changes in a parking lot, elevator or library. Trace allocation and release when two requests compete for the last available resource.',
  notifications: 'Separate cart updates from logging and notification delivery. Let multiple channels respond to the same event and decide what should happen if one fails.',
  implementation: 'Translate a design into small Java interfaces and classes. Test normal operations, exhausted capacity and repeated requests against the rules the design promises.',
  requirements: 'Describe who uses the system and what they need to do. Turn expectations about speed, availability and data retention into measurable targets.',
  estimates: 'Estimate peak reads, writes and storage from user activity. Use those estimates to choose payload sizes, pagination and the shape of a write request.',
  scaling: 'Trace traffic through a load balancer to multiple servers. Explain where session state lives and how requests move when a server becomes unhealthy.',
  cdn: 'Decide which responses can be reused at the edge and how long they stay fresh. Compare limits per user and per client when traffic arrives in bursts.',
  shards: 'Distinguish copying data for availability from splitting it for capacity. Choose a shard key and trace how a popular key or a delayed replica affects reads.',
  cap: 'Trace a request when two replicas cannot communicate. Compare accepting a potentially stale feed read with confirming a reservation that must be unique.',
  queues: 'Follow an event from producer to consumer and decide when to acknowledge it. Design the handler so a repeated delivery cannot apply the same order twice.',
  services: 'Draw service boundaries and follow a request across them. Set a time budget, identify safe retries and describe the fallback when a dependency is unavailable.',
  short: 'Compare the read and write paths for redirects, feeds and chat. Explain how you handle short-code collisions, fan-out to followers and message ordering.',
  tickets: 'Trace a seat from available to held to booked. Prevent conflicting reservations, send confirmations after commit and separate media delivery from booking traffic.'
}

// Each pair of daily prompts shares a technique. More specific videos override
// the weekly lesson; remaining prompts use the editable topic video.
const weekly = {
  3: 'W9QJ8HaRvJQ', 5: 'Hj_rA0dhr2I', 8: '9D-vP-jcc-Y', 9: '9D-vP-jcc-Y', 10: '9D-vP-jcc-Y',
  11: 'HqPJF2L5h9U', 12: 'bC7o8P_Ste4', 14: 'cIBFEhD77b4', 16: 'aBxjDBC4M1U',
  17: '_i4Yxeh5ceQ', 18: 'ZHyb-A2Mte4', 19: 'NPZn9jBrX8U', 20: 'aPQY__2H3tE'
}
const daily = {
  '1-2': '37E9ckMDdTk', '1-3': 'wvcQg43_V8U', '1-5': '3OamzN90kPg', '1-6': 'wvcQg43_V8U',
  '2-1': 'HGk_ypEuS24', '2-2': 'n7uwj04E0I4', '2-3': 'uvB-Ns_TVis', '2-6': '5WZl3MMT0Eg',
  '3-2': '6zhGS79oQ4k', '3-6': '9UtInBqnCgA', '4-1': 'cQ1Oz4ckceM', '4-2': '37E9ckMDdTk',
  '4-6': 'jSto0O4AJbM', '6-1': 'RBSGKlAvoiM', '6-2': 'RBSGKlAvoiM', '6-3': 'WTzjTskDFMg',
  '7-3': 'REOH22Xwdkk', '7-6': 'i05Ju7AftcM', '11-3': 'dYfM6J1y0mU', '11-5': 'itmhHWaHupI',
  '12-4': 'Zb4eRjuPHbM', '13-4': 'pV2kpPD66nE', '13-5': 'e69C6xhiSQE',
  '15-2': 'EaphyqKU4PQ', '16-4': 'DMnDM_sxVig', '16-5': '4ZlRH0eK-qQ', '16-6': 'FMwpt_aQOGw',
  '17-1': 'tyB0ztf0DNY', '17-2': 'mLfjzJsN8us', '17-4': 'm9-H6AUBLgY',
  '17-5': '_rgTlyky1uQ', '17-6': '_rgTlyky1uQ', '18-3': 'mGfK-j9gAQA', '18-4': 'Y0ZqKpToTic',
  '19-2': '_wP9mWNPL5w', '19-4': 'fJaKO8FbDdo', '19-5': 'on2hvxBXJH4', '19-6': 'on2hvxBXJH4',
  '20-1': '1pkOgXD63yU', '20-4': 'UflHuQj6MVA', '21-4': '5Km3utixwZs',
  '21-5': 'bTauscvOymA', '21-6': 'bTauscvOymA', '22-2': 'jSto0O4AJbM', '22-5': 'e69C6xhiSQE',
  '23-3': 'HtSuA80QTyo', '23-5': '9D-vP-jcc-Y', '23-6': 'bC7o8P_Ste4',
  '24-3': '9D-vP-jcc-Y', '24-5': 'tyB0ztf0DNY'
}
const specific = {
  '2-1-2': 'mB5HXBb_HY8', '2-2-2': 'mB5HXBb_HY8', '4-1-2': 'jzZsG8n2R9A',
  '10-6-1': '0K0uCMYq5ng', '12-4-2': '9kyHYVxL4fw'
}
export function relatedVideo(id) {
  const [, week, day, part] = id.split('-')
  if (!week || week === '3' && day === '5') return
  return specific[`${week}-${day}-${part}`] ?? daily[`${week}-${day}`] ?? weekly[week]
}
