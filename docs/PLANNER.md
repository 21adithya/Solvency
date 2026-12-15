# Unified Software Engineering Master Plan · Planner upgrade

**Goal** — Open the existing main page, see the most important task for the selected day, study from its checklist, and return tomorrow with progress intact.

**Scope** — This is an implementation plan. The project source was unavailable for inspection. The supplied 24-week curriculum, checklist and daily log are the baseline. All other capabilities need verification before coding. Durations, priorities and streak rules below are proposed defaults.

## 1. Check the existing project first

- [x] Run the app and its current tests. Trace one checklist item from display through completion, persistence and reload. Record the component, route, data key and tests in the table below.
- [x] Search for equivalent behaviour under different names, including settings, hidden routes, mobile layouts and existing dependencies. Mark each row **Reuse**, **Extend** or **Add**. Skip complete features. Only add a feature after confirming the gap.
- [x] Capture a sample with completed, pending and custom work before changing storage. Test upgrades on a copy. Keep existing IDs, URLs, styling conventions and user data.

Baseline, 2026-12-15: the native app, 12 Node checks, 6 Chrome workflows, Java assertions and 2,000 WebSocket deliveries passed. `tests/fixtures/study-v1.json` captures an isolated browser reload with completed DSA, four pending blocks, one learned topic and one custom attempt. Project accounts are for the independent demos; the planner has one local browser owner.

| Area to inspect | Evidence and decision | Smallest change if missing |
| --- | --- | --- |
| Home and task editor | Extend `#overview` → `Overview.Schedule` → `updateDay` → `days[date].done` in `project-z.study.v1` → `initial` on reload. `tests/browser/workspace.spec.js` covers it. TaskFlow is a separate project. | Keep date controls; add one task editor. |
| Roadmap and calendar | Extend `#roadmap` and `#settings`: `Syllabus` assumes Monday + 7-day offsets. No calendar. | Shared study-day scheduler. |
| Topic and problem checklist | Reuse `#topics` steps and `#practice` prompts; extend resource links beyond `#resources`. | Catalogue references and evidence. |
| Timer and study layout | Extend `Practice.Timer`: only a weekly deadline existed. | One clock with work records and focus view. |
| Theme and preferences | Extend `src/style.css` and `#settings`; no dark preference. | Pre-paint mode and token overrides. |
| Profile and integrations | Add. No planner account, OAuth client or authorized imports in dependencies or routes. | Validated personal links and manual evidence. |
| Progress, history and streak | Extend `#log`, `#progress`, `plan.stats` and `store.decode`. Existing hours were block estimates or manual edits. | Separate measured work and historical streaks. |

**Rule for implementation** — If the same task appears on Home, the calendar and a roadmap, every view reads and updates the same task ID. Never copy an entire checklist when a date or template changes.

## 2. Make the main page useful every day

- [x] Put **Today**, previous/next day, a date picker and **Add task** above the current list. Show the selected date, scheduled minutes versus available minutes, current streak and a compact profile link.
- [x] Show overdue work once in a separate section on Today. Sort remaining open items by High, Medium, Low, then earliest deadline and original order. Collapse completed items. Highlight the first actionable item with **Start focus**. Explain blocked prerequisites.
- [x] Reuse the task editor for manual and scheduled work. Require a title. Default to the selected date, Medium and 25 minutes. Allow changes to priority, estimate, optional deadline, topic, notes and resource URL. Support edit, reschedule, complete, reopen and archive with undo.
- [x] Keep custom work pinned to its chosen date until explicitly moved. A date change only changes the view. Show the actual completion day in history even when viewing yesterday's checklist.

## 3. Offer different roadmaps through one calendar

Use one catalogue of topics and problems. Each template references catalogue IDs in order. The default is the supplied 24-week plan. The shorter tracks are filters over the same topics and progress. A placement sprint temporarily takes priority over long-term preparation. Preview the impact on the original finish date and resume at the first unfinished item. Durations count study days. Adjust the forecast to the user's availability.

| Track | Suggested sequence | Finish line |
| --- | --- | --- |
| Unified · 24 weeks | Follow the weekly sequence in section 5 | Four project milestones and final interview simulations |
| Placement sprint · 15 days | Days 1–4 J1–J2, 5–7 S1–S2, 8–10 J3–J4, 11–12 W1–W2, 13–15 mixed timed practice and corrections | Complete a timed Java, SQL and web mock and retry mistakes |
| Java DSA · 4 weeks | One pattern per week, J1 → J2 → J3 → J4. Trace, implement, test and solve again without notes | Explain each invariant and complexity and solve all four problems independently |
| MySQL · 7 days | Days 1–3 S1 including missing matches, 4–5 S2 including boundary cases, 6–7 combine and review | Write a report with a join, grouping and a threshold |
| MERN · 4 weeks | W1 → W2 → W3 → W4, one per week. Use a practice branch or sandbox | Demonstrate a task that survives reload and handles a failed save |
| Custom | Select existing topics, order them and add personal tasks | Complete the selected work within a chosen date range |

### Scheduling rules

1. Choose a start date, optional target date, study weekdays, minutes per day and rest dates. Use the saved local timezone, initially Asia/Kolkata for Adithya. Provide month and week views plus a keyboard-accessible date input.
2. Reserve time for pinned tasks and existing commitments. Keep completed items, past logs and active sessions fixed. Match shared work by catalogue ID and attempt number. Selecting two tracks with J1 should produce one initial attempt.
3. Place unfinished work on eligible dates in prerequisite order. Break ties by priority and deadline. Split only tasks marked splittable. If an item never fits, show the shortfall and offer a longer day or smaller tasks.
4. Preview moved items, overflow and projected finish date before **Apply**. Offer **Cancel** and **Undo**. Reapplying the same plan must make zero further changes. Include overdue work only when the user selects **Reschedule missed tasks**.
5. By default schedule recall attempts 1, 3, 7, 14 and 30 days after a solve. Move reviews to the next available study day. Link each review to its original problem, with a unique review number. Exclude reviews from unique problem counts.

**Example** — With 90 minutes on Monday, a pinned 30-minute assignment leaves 60 minutes. Schedule a 45-minute Java problem. A 25-minute SQL task moves to Tuesday if eligible. Show 15 minutes unused on Monday. If Monday is the deadline, flag the 10-minute shortfall before applying.

## 4. Put learning resources inside each checklist item

- [x] Expand the current row to show **Read**, **Watch**, **Practice**, notes and a **Try again** action. Keep solution videos behind a labelled reveal so an independent attempt comes first. Opening a link never marks a task complete.
- [x] Use the starter links below. Prefer authoritative reading, a video matching the pattern or language, and an exercise with a clear outcome. For every existing topic outside this sample, add equivalent links during the catalogue audit. Map each existing problem to a topic and provide its own practice URL and hint.
- [x] Store each resource once by normalized URL. Reference it from topics and problems. Allow editing and reporting broken links. Check availability before release and periodically afterward. Flag missing coverage and manually review links that reject automated checks.

| ID and topic | Read | YouTube | Practice and first hint |
| --- | --- | --- | --- |
| J1 · Hashing | [Java HashMap](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html) | [Two Sum in Java](https://www.youtube.com/watch?v=Yyyi12oaK94) | [1 · Two Sum](https://leetcode.com/problems/two-sum/) — look up the complement before inserting the current index |
| J2 · Binary search | [Search boundaries](https://cp-algorithms.com/num_methods/binary_search.html) | [Binary search in Java](https://www.youtube.com/watch?v=f6UU7V3szVw) | [704 · Binary Search](https://leetcode.com/problems/binary-search/) — test a single element and a missing target |
| J3 · Sliding window | [Java HashSet](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashSet.html) | [Longest substring in Java](https://www.youtube.com/watch?v=LKSyxAY8-x8) | [3 · Longest Substring](https://leetcode.com/problems/longest-substring-without-repeating-characters/) — trace the left boundary on abba |
| J4 · Monotonic stack | [Java ArrayDeque](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/ArrayDeque.html) | [Monotonic stacks in Java](https://www.youtube.com/watch?v=DmHEl0v_hO0) | [739 · Daily Temperatures](https://leetcode.com/problems/daily-temperatures/) — keep indices of days awaiting warmer weather |
| S1 · LEFT JOIN | [MySQL joins](https://dev.mysql.com/doc/refman/8.4/en/join.html) | [MySQL joins in five minutes](https://www.youtube.com/watch?v=G3lJAxg1cy8) | [175 · Combine Two Tables](https://leetcode.com/problems/combine-two-tables/) — preserve people without addresses |
| S2 · GROUP BY and HAVING | [MySQL SELECT](https://dev.mysql.com/doc/refman/8.4/en/select.html) | [MySQL GROUP BY](https://www.youtube.com/watch?v=FztbYXeOEQ4) | [596 · Classes With at Least 5 Students](https://leetcode.com/problems/classes-with-at-least-5-students/) — test groups of four and five |
| W1 · DOM events | [MDN event listeners](https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener) | [JS event listeners](https://www.youtube.com/watch?v=XF1_MlZ5l6M) | Toggle a class on a sample card. Check that one click causes one change |
| W2 · React state | [React state](https://react.dev/learn/state-a-components-memory) | [useState explained](https://www.youtube.com/watch?v=O6P86uwfdR0) | Filter a sample checklist and derive remaining count from the same array |
| W3 · Express routing | [Express routing guide](https://expressjs.com/en/guide/routing.html) | [Express tutorial](https://www.youtube.com/watch?v=SccSCuHhOw0) | Save an edit by task ID and test an unknown ID |
| W4 · MongoDB persistence | [MongoDB CRUD](https://www.mongodb.com/docs/manual/crud/) | [MongoDB crash course](https://www.youtube.com/watch?v=ofme2o29ngU) | Update a sample task twice and verify one stored record |

The MERN exercises are learning activities. Keep the actual planner's current technology stack.

## 5. Preserve the unified curriculum

Import the owner's existing weekly rows only if absent. The following is a mapping for the scheduler. Each week references checklist items by ID. Multiple resources on a topic lead to one learning outcome. Use [Striver A2Z](https://takeuforward.org/) for DSA order, [roadmap.sh](https://roadmap.sh/) for development, [ByteByteGo](https://bytebytego.com/) for architecture and [Hello Interview](https://www.hellointerview.com/) for case practice.

| Week | Java DSA | Development | CS and design |
| --- | --- | --- | --- |
| 1 | Complexity, arrays, hashing | Java, Git and GitHub | OS, processes and threads |
| 2 | Sorting, prefix sums, Kadane | HTML, CSS and JS | Memory, stack, heap and concurrency |
| 3 | Binary search and strings | DOM, events and async JS | TCP/IP, DNS, HTTP and HTTPS |
| 4 | Two pointers and sliding window | SQL joins, aggregation and subqueries | Normalization and ACID |
| 5 | Linked lists | React components, props and state | Client-server and REST |
| 6 | Stacks, queues and monotonic stack | Hooks, routing and forms | Indexes and isolation |
| 7 | Recursion and backtracking | Node, Express and middleware | OOP, UML and SOLID |
| 8 | Tree traversals | MongoDB, Mongoose and CRUD | Strategy, Factory and Observer |
| 9 | Tree views, diameter and paths | JWT, permissions and validation | Builder, Adapter and Decorator |
| 10 | BST | Full-stack integration | Parking lot and library |
| 11 | Heaps and priority queues | Tests and error handling | Elevator and logging |
| 12 | Greedy | Redis, caching and WebSockets | Cache policies and rate limiting |
| 13 | Graphs, BFS and DFS | Docker and configuration | Load balancing, proxies and CDN |
| 14 | Topological sorting and cycles | CI/CD and deployment | Replication and sharding |
| 15 | Shortest paths | Logging and monitoring | CAP and consistency |
| 16 | DSU and MST | Background jobs and queues | Event-driven architecture |
| 17 | 1D and 2D DP | Refactoring | Interview approach and estimates |
| 18 | Subsequences and knapsack | Database optimization | URL shortener |
| 19 | String DP and LIS | Security and integration tests | Feed and notifications |
| 20 | Stock and partition DP | Real-time collaboration | Chat |
| 21 | Tries and bits | Documentation | Ticket booking |
| 22 | Mixed revision | Performance | Streaming |
| 23 | Timed assessments | Portfolio and resume | LLD and HLD mocks |
| 24 | Weak topics and interviews | Project demos | Full simulations |

**Project checkpoints** — Link each milestone to the existing repository or demo when available. Count an existing feature after verifying it. Create tasks only for gaps.

- [x] Weeks 1–6 · TaskFlow. Demonstrate responsive CRUD, search, status filters and persistent tasks through the React migration. Include tests and README.
- [x] Weeks 7–11 · Student Management System. Check the actual stack before planning Express work. Demonstrate admin and student roles, enrollments, validation, pagination, JWT, API docs and integration tests against MySQL.
- [ ] Weeks 12–19 · E-Commerce Platform. Demonstrate catalogue, cart, inventory, admin, sandbox checkout, Redis invalidation, jobs and a deployed version.
- [x] Weeks 20–24 · Real-Time Collaboration. Demonstrate private rooms, permissions, persistent messages and reconnect without duplicates. Document architecture and load tests.

## 6. Study mode, focus mode and themes

| Local time | Default block |
| --- | --- |
| 3:00–5:30 PM | Java DSA, new attempts and due reviews |
| 5:30–5:45 PM | Protected break |
| 5:45–7:45 PM | Development and current project |
| 7:45–8:30 PM | Dinner |
| 8:30–9:30 PM | CS, LLD or HLD |
| 9:30–10:30 PM | Applied practice or mock interview |
| 10:30–11:00 PM | Active recall, daily log and tomorrow's priorities |

Use Monday through Saturday. Keep Sunday free unless the user chooses a short review or catch-up. When starting midweek, begin on the selected study date and count six eligible days per learning week. Show any shift in the finish date. Respect the boundaries of each block when scheduling. Estimate capacity after short timer breaks.

- [x] **Study mode** expands the selected topic with objectives, reading, video, practice, notes and progress. Flow from explanation to an easy attempt, a variation, relevant design or project work, assessment and scheduled recall.
- [x] **Focus mode** hides navigation and unrelated tasks. Keep the active problem, timer, notes, pause and exit visible. Escape returns to the previous view with scroll position and draft preserved. Switching modes never starts another timer.
- [x] **Pomodoro** defaults to 25 minutes working, 5 resting and a 15-minute rest instead of the fourth short break. Allow custom lengths, pause, resume, reset, finish early and skip break. Prompt before starting another phase. Warn if the next interval overlaps dinner or the end of a block.
- [x] Persist phase, task ID, session ID, start time, remaining paused duration and deadline. Recalculate from timestamps after refresh. Stop credit at the deadline. Allow one active timer per user and deduplicate completion across tabs. Count only elapsed work. A timer ending never completes a problem automatically.
- [x] **Dark mode** uses System, Light and Dark preferences. Reuse theme tokens for calendars, priorities, charts, code, forms and dialogs. Restore before first paint. Check keyboard access, visible focus and contrast. Pair colour cues with text.

## 7. Profiles, daily history and streaks

- [x] Show [GitHub · 21adithya](https://github.com/21adithya) as Adithya's editable profile suggestion. Leave LeetCode blank until the owner supplies a handle. Build the link using https://leetcode.com/u/{handle}/ and show a preview before saving. Validate the host and handle. Provide edit, open and disconnect actions.
- [x] Distinguish profile links from verified activity. Let users attach a submission or commit URL to an attempt. Only add automatic imports through an available authorized integration. Match imported activity by provider and external ID, ask before merging ambiguous matches and keep manual logging available. Never infer a solve from visiting a link.
- [x] Save one log per user and local date. Fill in new and revised DSA problems, development topic, project feature, CS/design topic, interview question, active recall and actual focus minutes from existing records. Autosave mistakes, blockers and tomorrow's priorities with a saved indicator and retry on failure.
- [x] Record the pattern, time spent, hint use, approach, complexity, edge cases and next review for each attempt. Encourage 20–30 minutes independently before a hint. Offer brute-force, improved and optimal comparisons when relevant.
- [x] Show **current and longest study streak**. Credit a scheduled day once for a completed study task or a full work interval. Rest Sundays are neutral. A missed required day breaks the run after local midnight. Today stays pending until it ends. Recompute after corrections and retain the historical study calendar when dates change. Calendar navigation, notes and imports of unrelated commits earn no credit.
- [x] Use the existing persistence layer. Keep one record per task, attempt, session and dated log. Store timestamps in UTC and preserve local study dates. Split elapsed work across midnight and credit a finished interval on its end date. Store edits separately from computed totals. Reopening a task reverses its completion credit while retaining actual study time.
- [x] If the app is local-only, keep its existing data and add versioned JSON export and restore with a preview. If it has accounts, scope all reads and writes by signed-in owner. Test an upgrade, reload, restore and rollback without losing history.

## 8. Weekly review and targets

Every Saturday, surface a timed assessment, five previously attempted problems, three explanations without notes, one working project demo and a review of mistakes. Count the five retries within the weekly 15–20 attempts. Advance when the learner can explain, solve independently, handle edge cases and justify complexity. Queue targeted revision for gaps without restarting a week.

Track **450+ attempts** separately from unique solves. This requires 18.75 attempts per week on average. Display a suggested pace of 19, plus targets of 3–4 demonstrated projects, 15+ LLD designs, 20+ HLD cases and 15+ mocks. Count dated evidence rather than opened links. The 42 hours per week and 1,008 hours over 24 weeks are scheduled capacity before Pomodoro breaks. Report measured work separately.

**Integrated example** — In week 12, attach one caching topic to the Java LRU exercise, Redis integration, cache-aside explanation and E-Commerce demo. Test a product price change and verify the next read returns the new price. Record the design trade-off once and schedule reviews against that topic.

## 9. Resource map for the master checklist

Combine section 4 with the rows below. Each row supplies one starting point for its checklist group. For grouped entries the video may cover one representative subtopic. Label the relevant subtopic on the link. Use J1 for arrays and hashing, J2 for search, J3 for windows, J4 for stacks, W1–W4 for DOM, React, Express and MongoDB, and S1–S2 for introductory SQL. Treat videos that show solutions in another language as pattern demonstrations and implement in Java.

| Checklist group | Reading | YouTube | Exercise |
| --- | --- | --- | --- |
| DSA · Complexity | [Read](https://usaco.guide/bronze/time-comp) | [Watch](https://www.youtube.com/watch?v=h7AIAexf2-Y) | Count operations for a scan and nested loops |
| DSA · Prefix sums | [Read](https://usaco.guide/silver/prefix-sums) | [Watch](https://www.youtube.com/watch?v=fFVZt-6sgyo) | [subarray sum equals k](https://leetcode.com/problems/subarray-sum-equals-k/) |
| DSA · Linked lists | [Read](https://visualgo.net/en/list) | [Watch](https://www.youtube.com/watch?v=7dZoTMGdH_s) | [reverse linked list](https://leetcode.com/problems/reverse-linked-list/) |
| DSA · Recursion and backtracking | [Read](https://www.geeksforgeeks.org/dsa/backtracking-algorithms/) | [Watch](https://www.youtube.com/watch?v=9HTOWRiwYOI) | [subsets](https://leetcode.com/problems/subsets/) |
| DSA · Trees and BST | [Read](https://visualgo.net/en/bst) | [Watch](https://www.youtube.com/watch?v=MFnB2ovgkAw) | [binary tree inorder traversal](https://leetcode.com/problems/binary-tree-inorder-traversal/) |
| DSA · Heaps and greedy | [Read](https://visualgo.net/en/heap) | [Watch](https://www.youtube.com/watch?v=L3hfc7Hvirw) | [kth largest element in an array](https://leetcode.com/problems/kth-largest-element-in-an-array/) |
| DSA · Graphs and shortest paths | [Read](https://cp-algorithms.com/graph/breadth-first-search.html) | [Watch](https://www.youtube.com/watch?v=dAq-Kwb2SOQ) | [number of islands](https://leetcode.com/problems/number-of-islands/) |
| DSA · Dynamic programming | [Read](https://cp-algorithms.com/dynamic_programming/intro-to-dp.html) | [Watch](https://www.youtube.com/watch?v=NFJ3m9a1oJQ) | [climbing stairs](https://leetcode.com/problems/climbing-stairs/description/) |
| DSA · Tries and bits | [Read](https://www.geeksforgeeks.org/dsa/trie-insert-and-search/) | [Watch](https://www.youtube.com/watch?v=oobqoCJlHA0) | [implement trie prefix tree](https://leetcode.com/problems/implement-trie-prefix-tree/) |
| DSA · Two pointers | [Read](https://usaco.guide/silver/two-pointers) | [Watch](https://www.youtube.com/watch?v=2n8z4lblUYo) | [valid palindrome](https://leetcode.com/problems/valid-palindrome/) |
| DSA · Strings | [Read](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html) | [Watch](https://www.youtube.com/watch?v=wtOQaovlvhY) | [longest common prefix](https://leetcode.com/problems/longest-common-prefix/) |
| DSA · Cache eviction | [Read](https://redis.io/docs/latest/develop/reference/eviction/) | [Watch](https://www.youtube.com/watch?v=S6IfqDXWa10) | [lru cache](https://leetcode.com/problems/lru-cache/) |
| Web · Git and GitHub | [Read](https://git-scm.com/book/en/v2) | [Watch](https://www.youtube.com/watch?v=vA5TTz6BXhY) | Resolve a merge conflict in a practice branch |
| Web · Responsive HTML and CSS | [Read](https://web.dev/learn/design/) | [Watch](https://www.youtube.com/watch?v=x4u1yp3Msao) | Test TaskFlow at 360 px and 1280 px |
| Web · Async JavaScript | [Read](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function) | [Watch](https://www.youtube.com/watch?v=V_Kr9OSfDeU) | Handle a rejected request and retry |
| Web · REST and documentation | [Read](https://swagger.io/specification/) | [Watch](https://www.youtube.com/watch?v=GeAvqKqClsw) | Document a paginated students endpoint |
| Web · Authentication and roles | [Read](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) | [Watch](https://www.youtube.com/watch?v=mbsmsi7l3r4) | Test that a student cannot edit another record |
| Web · Validation and errors | [Read](https://expressjs.com/en/guide/error-handling.html) | [Watch](https://www.youtube.com/watch?v=7i7xmwowwCY) | Return a helpful error for a missing field |
| Web · Redis and WebSockets | [Read](https://redis.io/docs/latest/develop/) | [Watch](https://www.youtube.com/watch?v=jgpVdJB2sKQ) | Expire cached inventory and notify a client |
| Web · Unit and integration testing | [Read](https://jestjs.io/docs/getting-started) | [Watch](https://www.youtube.com/watch?v=FgnxcUQ5vho) | Test task creation and failed persistence |
| Web · Docker and delivery | [Read](https://docs.docker.com/get-started/) | [Watch](https://www.youtube.com/watch?v=pg19Z8LL06w) | Run the app from a clean checkout |
| Web · Logging and monitoring | [Read](https://opentelemetry.io/docs/concepts/signals/) | [Watch](https://www.youtube.com/watch?v=umm-MyCl3Q4) | Follow one failed request through logs and traces |
| CS · Java OOP and collections | [Read](https://dev.java/learn/) | [Watch](https://www.youtube.com/watch?v=d-uzzu2Jre4) | Model enrollments with a Set and handle invalid IDs |
| CS · OS and deadlocks | [Read](https://pages.cs.wisc.edu/~remzi/OSTEP/) | [Watch](https://www.youtube.com/watch?v=KrbjE6IRrM4) | Trace a circular wait and break it |
| CS · Processes and threads | [Read](https://docs.oracle.com/javase/tutorial/essential/concurrency/procthread.html) | [Watch](https://www.youtube.com/watch?v=biZ4pBUbFsc) | Explain a lost update with two threads |
| CS · Networks and DNS | [Read](https://www.cloudflare.com/learning/dns/what-is-dns/) | [Watch](https://www.youtube.com/watch?v=HnUDtycXSNE) | Trace a URL from lookup to HTTPS response |
| CS · DBMS and indexes | [Read](https://dev.mysql.com/doc/refman/8.4/en/mysql-indexes.html) | [Watch](https://www.youtube.com/watch?v=b3bBGEzi4lg) | Compare query plans before and after indexing |
| CS · Advanced SQL | [Read](https://dev.mysql.com/doc/refman/8.4/en/window-functions.html) | [Watch](https://www.youtube.com/watch?v=ew_afdYhV-E) | [department top three salaries](https://leetcode.com/problems/department-top-three-salaries/) |
| LLD · SOLID and UML | [Read](https://www.baeldung.com/solid-principles) | [Watch](https://www.youtube.com/watch?v=g2-hC8P_BKI) | Draw interfaces for two payment methods |
| LLD · Composition and inheritance | [Read](https://refactoring.guru/replace-inheritance-with-delegation) | [Watch](https://www.youtube.com/watch?v=nnwD5Lwwqdo) | Replace a subclass with a pricing policy |
| LLD · Design patterns | [Read](https://refactoring.guru/design-patterns/catalog) | [Watch](https://www.youtube.com/watch?v=tv-_1er1mWI) | Compare Strategy, Factory and Observer |
| LLD · Parking lot, elevator and library | [Read](https://github.com/ashishps1/awesome-low-level-design) | [Watch](https://www.youtube.com/watch?v=0tX2h6cgTDg) | Design allocation and release of parking spots |
| LLD · Logging, cart and notifications | [Read](https://refactoring.guru/design-patterns/observer) | [Watch](https://www.youtube.com/watch?v=Ma6zG5C4KNk) | Add email and in-app channels to one event |
| LLD · Java implementation and tests | [Read](https://junit.org/junit5/docs/current/user-guide/) | [Watch](https://www.youtube.com/watch?v=vZm0lHciFsQ) | Test a full car park and repeated exit |
| HLD · Requirements | [Read](https://www.hellointerview.com/learn/system-design/in-a-hurry/delivery) | [Watch](https://www.youtube.com/watch?v=FkLAEAcQXcc) | Define a chat use case and measurable latency goal |
| HLD · Capacity and APIs | [Read](https://github.com/donnemartin/system-design-primer) | [Watch](https://www.youtube.com/watch?v=CJlVKmQ6P6U) | Estimate requests per second and define a write API |
| HLD · Scaling and balancing | [Read](https://www.cloudflare.com/learning/performance/what-is-load-balancing/) | [Watch](https://www.youtube.com/watch?v=LQuuoHTyYz8) | Show how traffic moves when a server fails |
| HLD · Caching, CDN and limits | [Read](https://www.cloudflare.com/learning/cdn/what-is-a-cdn/) | [Watch](https://www.youtube.com/watch?v=RI9np1LWzqw) | Choose a TTL for images and a limit for uploads |
| HLD · Replication and sharding | [Read](https://www.mongodb.com/docs/manual/sharding/) | [Watch](https://www.youtube.com/watch?v=WpXmMxIgzdU) | Choose a shard key and explain hot spots |
| HLD · CAP and consistency | [Read](https://www.ibm.com/think/topics/cap-theorem) | [Watch](https://www.youtube.com/watch?v=MfQGyhtYT-Q) | Compare seat reservation and feed reads during a partition |
| HLD · Queues and events | [Read](https://www.rabbitmq.com/tutorials) | [Watch](https://www.youtube.com/watch?v=RKIhoZJ9wEI) | Process the same order event twice safely |
| HLD · Microservices and failure handling | [Read](https://microservices.io/patterns/microservices.html) | [Watch](https://www.youtube.com/watch?v=lTAcCNbJ7KE) | Trace a timeout and propose a fallback |
| HLD · Short links, feeds and chat | [Read](https://www.hellointerview.com/learn/system-design/problem-breakdowns/bitly) | [Watch](https://www.youtube.com/watch?v=EvHItjLlR1c) | Design redirects and handle collisions |
| HLD · Tickets, notifications and streaming | [Read](https://www.hellointerview.com/learn/system-design/problem-breakdowns/ticketmaster) | [Watch](https://www.youtube.com/watch?v=fhdPyoO6aXI) | Prevent duplicate bookings during checkout |

## 10. Implementation order and release checks

| Step | Deliverable | Test before moving on |
| --- | --- | --- |
| 1 | Inventory, backup and common IDs | Load existing progress twice. Compare IDs and counts. No records lost or duplicated |
| 2 | Home, task priority, custom tasks and calendar | Move the start date twice. Keep completed tasks, pinned work, dinner and Sundays intact. Cancel restores the previous view |
| 3 | Roadmap presets, resources and revision | Switch to the campus sprint and back. One shared problem, five scheduled recall offsets, no duplicate initial attempt. Check every master row has reading, video and exercise |
| 4 | Study, focus, Pomodoro and dark mode | Pause at minute 10, refresh, resume in another tab and finish. Log exactly 25 work minutes once. Verify both themes on phone and desktop |
| 5 | Profiles, logs and streaks | Disconnect a profile without losing notes. Complete Saturday and Monday around a rest Sunday for a two-day streak. Miss Tuesday and verify Wednesday starts a new run |
| 6 | Pilot and release | Run a sample week from first task to Saturday review. Verify the original test suite, backup restore, keyboard navigation and a real reload. Document any gaps |

**Definition of done** — One home page, one editable schedule, one checklist and one progress history. Each addition must have a demonstrated gap, a passing test and a working path back to the existing data.

## Release evidence · 2026-12-15

- `tests/planner.test.js` covers the real v1 fixture, 720 unified blocks, 288 practice routes, track switches, fixed work, the 90-minute example, overflow, split blocks, review identity, midnight, Pomodoro breaks and historical streaks. See [backup and rollback instructions](../README.md#backups-and-rollback).
- `tests/browser/planner.spec.js` covers reload, restore, rollback, quota failure and retry, a two-tab 25-minute session, keyboard focus, phone and desktop themes, shared tasks and link edits. The simulated Monday–Saturday pilot recorded five solves, five retries, a demo and 45 measured assessment minutes. Sunday reload retained six credited days.
- All 25 Node tests and 13 Chrome workflows passed, along with 24 Java algorithm and 15 design exercises and 2,000 unique WebSocket deliveries. The Redis-backed shop check changed a cached price from 425 to 620 cents and verified the very next read.
- 108 of 126 resource URLs confirmed, including four MySQL pages checked in Chrome and four articles verified as Markdown. The 18 LeetCode exercise URLs returned access challenges. They remain flagged under **Resources** for individual review. Each original Java prompt has a local practice route. `npm run check:links` refreshes the audit; `.github/workflows/resources.yml` schedules a weekly report when hosted on GitHub.
- Planner ownership is local to this browser. Profiles and attempt evidence are manual; no authorized activity importer was available. The compiled service ran locally. Compose configuration passed validation, but the Docker engine was unavailable for a deployment run. Checkout used the simulator and mocked Stripe retry tests; no external Stripe credentials were configured.
