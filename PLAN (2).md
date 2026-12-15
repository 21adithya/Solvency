# Unified Software Engineering Master Plan

**Product upgrade • December 2026**  
Help a student prepare for campus placements, identify weak skills and practise them again without hints. Keep the existing 24-week roadmap, schedule, resources and daily history together.

**Start here** — Audit the current project using section 1 below. Then build the first release described here. The six development phases are independent of the student's 24 learning weeks. All estimates assume one developer and require revision after the code audit.

## First release

Give the learner one useful action on Home today. For example, if they used a hint on Daily Temperatures, offer a blind retry at the next available review. Ask them to explain the algorithm before showing any topic label. After submission, show the previous mistake and the next scheduled review.

- [x] Trace Home → problem → attempt → review → history. Mark existing behaviour as complete.
- [x] Add an optional company deadline and a filtered practice queue using existing problem IDs.
- [x] Add blind attempts, pattern selection and mistake categories to the same practice screen.
- [x] Let the learner opt into adaptive review. Keep the fixed calendar as the default.
- [x] Test a full attempt and retry across two devices or browser sessions. Confirm one problem, two attempts, one pending adaptive review and no duplicate tasks.

**Release evidence** — [Practice guide](README.md#placement-practice-and-recall) · [Recovery](README.md#backups-and-rollback) · [Browser workflows](tests/browser/placement.spec.js) · [Review rules](tests/recall.test.js).

- In an isolated desktop browser, a hint on Daily Temperatures (`J4`) on Dec 14 produced a Dec 17 review. An export restored in a separate phone-sized browser opened the blind retry from Overview. An independent result revealed the previous mistake and scheduled Dec 24. Reload showed one problem, two attempts, one completed review and one pending review alongside the 720 original schedule blocks.
- The default fixed cycle, opt-in preview, cancel, undo, held reviews, elapsed offsets, rest days, capacity, idempotent saves, distinct-problem trends, version 2 snapshot and rollback were checked against saved data. A candidate report is unverified even if the user supplies a source. Exercises and results are manual.

**Defer until this works** — AI services, code execution, multiplayer sessions and rewards. The first release should work with manual results and the current exercise links.

## Feature backlog and acceptance tests

**Extend** means change the planned workflow in place. **Add** means the supplied plan has no equivalent. Verify both decisions against the actual application. Feature numbers match the competitor analysis.

### Phase 1 · Placement practice and recall · 2–3 weeks

| ID | Change | Acceptance test |
| --- | --- | --- |
| 05 | Extend the placement sprint with company profiles, assessment dates, rounds, sources and practice filters | Selecting a company shows relevant existing problems. Unverified candidate reports are labelled separately from company notices |
| 06 | Add pattern recognition before coding | Hide tags, ask for an approach and reasoning, then allow multiple defensible approaches in the explanation |
| 09 | Extend revision with blind retries | Hide prior code, topic breadcrumbs, hints and notes. Revealing help marks the attempt as assisted without deleting it |
| 07 | Extend the mistake log with categories and trends | Selecting a recurring error opens its attempts and offers a retry. Five errors on one problem still count as one distinct problem |
| 03 | Extend the review scheduler with adaptive intervals | Switching modes previews future changes, preserves completed reviews and never schedules both modes for the same problem |

### Phase 2 · Planning and feedback · 2–3 weeks

| ID | Change | Acceptance test |
| --- | --- | --- |
| 02 | Add a target-role skill gap view | Select a Java backend role and see required skills, linked evidence and the next exercise. Unassessed topics show “No evidence” |
| 15 | Extend analytics with estimate accuracy, independent solves and delayed recall | A 30-minute estimate and 45 minutes of work display a 15-minute overrun. Breaks are excluded |
| 11 | Extend task creation with natural language | “Revise joins tomorrow at 4 PM for 30 minutes” previews a dated task. Ambiguous dates require review before saving |
| 13 | Extend scheduling with optional energy levels | A low-energy selection suggests review work while preserving deadlines and pinned tasks |
| 14 | Add a 40-minute minimum-day preset | Preview 15 minutes of DSA, 10 of SQL, 10 of development and 5 of recall. Show deferred work and record only actual activity |
| 27 | Add a keyboard command palette | Ctrl/Cmd + K opens search over tasks, notes and topics. Escape restores the previous focus |
| 28 | Extend reminders with a notification centre | A rescheduled task cancels the old reminder. Quiet hours and per-category opt-outs apply |

**Calendar integration** — After local rescheduling passes tests, offer optional read-only busy-time import. Preview affected sessions before moving them. Store only availability where possible. Disconnecting must leave local study tasks intact.

### Phase 3 · Career and assessment · 2–3 weeks

| ID | Change | Acceptance test |
| --- | --- | --- |
| 16 | Add an application tracker with role, stage, deadline, resume version, contact and follow-up | Moving a role to Interview updates its existing reminder. No recruiter message is sent automatically |
| 18 | Extend daily logs with interview reflections | A missed SQL question generates a suggested retry. Accepting twice creates one task |
| 19 | Extend GitHub profiles with a project evidence checklist | Show documentation, tests, demo and deployment evidence. Inaccessible repository data appears as unknown |
| 20 | Extend the skill view with placement readiness | Show category weights, evidence dates and missing assessments. Every result links to its contributing records |
| 10 | Extend timed assessments with section clocks and result reports | Reload preserves the deadline. Timeout submits once. Start with self-scored external exercises and use automated judging only after phase 5 |

### Phase 4 · Optional AI assistance · 2–3 weeks

| ID | Change | Acceptance test |
| --- | --- | --- |
| 01 | Add a mentor that uses the selected deadline, recent attempts and available minutes | A three-hour request fits within 180 minutes including breaks. Explain each recommendation and require approval to modify the calendar |
| 04 | Add question generation from selected notes, PDFs or supplied transcripts | Every draft has a source passage, expected answer and explanation. A rejected draft stays out of tests |
| 17 | Extend the application tracker with resume and job-description comparison | Highlight evidence and gaps side by side. Never claim experience absent from the resume. Save suggested tasks only after review |
| 29 | Extend the Saturday review with a generated summary | Each number matches the underlying weekly totals. A template report remains usable without an AI provider |

### Phase 5 · Interactive engineering practice · 3–5 weeks

| ID | Change | Acceptance test |
| --- | --- | --- |
| 08 | Add an isolated Java and SQL playground. Follow with JavaScript and Python | Run sample tests, enforce time and memory limits, isolate runs from application data and reset SQL fixtures after each attempt |
| 30 | Add a system design whiteboard to existing HLD exercises | Save and reopen a versioned diagram with components, connections, estimates and trade-offs. Export an image and an accessible text outline |

### Phase 6 · Optional focus and collaboration tools · 3–4 weeks

| ID | Change | Acceptance test |
| --- | --- | --- |
| 25 | Extend local persistence with an installable offline experience | Finish a review offline and reconnect twice. Sync once, preserve conflicting edits and allow manual resolution |
| 26 | Add a prerequisite graph to the roadmap | Selecting a node opens the existing checklist. Reject dependency cycles and supply an equivalent list view |
| 12 | Extend Focus Mode with optional browser site blocking | Block selected sites only during focus. Allow a linked lesson, provide immediate override and restore access when the timer ends |
| 23 | Add private study rooms with shared goals and synchronized timers | Rejoining restores the session. Only invited members see shared goals. Personal notes remain private |
| 21 | Add optional XP for verified milestones | Deduplicate rewards by user, rule and activity. Reopening and completing the same task cannot farm points |
| 22 | Add badges for demonstrated skills and consistency | Selecting a badge explains its criteria and shows the evidence. Hiding badges has no effect on mastery |
| 24 | Add a virtual study garden | Each eligible focus interval grows one plant. A replayed completion event cannot grow a second plant |

## Rules shared by all phases

### Adaptive revision

Start with transparent rules. These are proposed intervals and do not implement Anki's full FSRS algorithm.

| Last outcome | Next review after this attempt |
| --- | --- |
| Could not recall | 1 day |
| Needed a complete solution | 2 days |
| Needed a hint | 3 days |
| Independent solution | 7 days |
| Two consecutive independent reviews | 14 days |
| Three or more consecutive independent reviews | 30 days |

Use the next eligible study slot on or after the due date. Keep the original due date for overdue reports. A missed session is unscheduled work, never a failed attempt. When a learner changes modes, preview and replace only future unstarted reviews. Preserve personal tasks and history. Offer undo.

### Metrics and evidence

- **Independent solve rate** = correct attempts without hints or solution views divided by all graded attempts. Exclude abandoned drafts. Label self-reported outcomes.
- **Delayed recall** = unassisted successful blind reviews divided by graded blind reviews. Show sample size and date range. Display “No reviews yet” for an empty denominator.
- **Readiness** uses suggested weights of DSA 30%, development 20%, SQL and DBMS 15%, CS 10%, projects 10%, mocks 10% and communication 5%. Use graded evidence on a 0–100 scale. Show coverage and withhold the overall score until all categories have evidence. This is a preparation indicator, never a hiring probability.
- **Time estimates** compare equivalent completed tasks. Offer the median actual duration after five examples. Let the learner accept or dismiss the change.

### Data and privacy

| Existing record or new concept | Minimum addition | Duplicate prevention |
| --- | --- | --- |
| Attempt | Outcome, help level, selected pattern, mistake tags, review mode, evidence source | Reuse the attempt ID for retries of the same save operation |
| Review | Mode, due date, scheduled slot, source attempt | One pending adaptive review per user and problem |
| Company and application | Role, round, source, verification date, next action | Link a follow-up to the application and action ID |
| Skill evidence | Skill, rubric version, score, evidence reference and date | One contribution per skill and assessment item |
| Rewards and notifications | Originating event, rule and delivery state | Process each event once per rule and user |

Keep schema changes additive. Back up before migration and verify that a second migration changes no counts. Keep the planner usable when integrations are disconnected. Require opt-in before sending notes or resumes to an external AI provider. Restrict stored files to their owner and support deletion. Never execute learner code in the planner server process. Keep external credentials out of browser storage.

## Inspiration and scope

Use these references for product ideas. Confirm current integration permissions and availability before choosing an external dependency.

| Product references | Adaptation |
| --- | --- |
| [Anki](https://docs.ankiweb.net/manual/deck-options) and [Quizlet](https://help.quizlet.com/hc/en-us/articles/25946589648013-Studying-with-Practice-Tests) | Recall-based revision and source-based tests |
| [LeetCode](https://leetcode.com/) and [roadmap.sh](https://roadmap.sh/teams) | Company filters and role-specific skill gaps |
| [Sunsama](https://help.sunsama.com/docs/usage-guides/analytics/) and [Todoist](https://www.todoist.com/help/todoist/features/schedule-a-date-and-time-for-your-todoist-tasks-q7VobO) | Time estimation and quick task entry |
| [Reclaim](https://reclaim.ai/) and [Teal](https://www.tealhq.com/) | Calendar conflicts and career follow-ups |
| [Forest](https://forestapp.cc/) and [Focusmate](https://www.focusmate.com/) | Distraction controls and accountability |
| [Hello Interview](https://www.hellointerview.com/practice/overview) and [ByteByteGo](https://bytebytego.com/) | Architecture practice and case-study learning |

## Original planner specification and learning resources

Sections 1–10 define the base behaviour. Apply the audit and release tests below to each phase. The fixed revision tests cover the default mode. The adaptive mode has separate tests above.


**Goal** — Open the existing main page, see the most important task for the selected day, study from its checklist, and return tomorrow with progress intact.

**Scope** — This is an implementation plan. The project source was unavailable for inspection. The supplied 24-week curriculum, checklist and daily log are the baseline. All other capabilities need verification before coding. Durations, priorities and streak rules below are proposed defaults.

## 1. Check the existing project first

- [x] Run the app and its current tests. Trace one checklist item from display through completion, persistence and reload. Record the component, route, data key and tests in the table below.
- [x] Search for equivalent behaviour under different names, including settings, hidden routes, mobile layouts and existing dependencies. Mark each row **Reuse**, **Extend** or **Add**. Skip complete features. Only add a feature after confirming the gap.
- [x] Capture a sample with completed, pending and custom work before changing storage. Test upgrades on a copy. Keep existing IDs, URLs, styling conventions and user data.

| Area to inspect | Evidence and decision | Smallest change if missing |
| --- | --- | --- |
| Home and task editor | **Extend** `#overview` → `Overview.jsx` → `Tasks.jsx`, `workspace.js` writes `tasks` and `days`. `planner.spec.js` covers pin, complete and reopen. | Offer one blind action from the existing schedule. |
| Roadmap and calendar | **Extend** `#roadmap`, `#calendar`, `#revision` → `Planner.jsx`, `Syllabus.jsx`, `schedule.js`. Six tracks and fixed recall already share `slots`. `planner.test.js` covers capacity and IDs. | Preview optional result-based spacing; keep the allocator. |
| Topic and problem checklist | **Extend** `#topics` and `#practice/:id` → `catalog.js`, `Practice.jsx`. Existing 288 exercises have IDs and hints. `planner.spec.js` covers link and attempt evidence. | Add a company filter, blind workflow and structured results to Practice. |
| Timer and study layout | **Reuse** `Tasks.jsx`, `time.js`, `clock` and `sessions`. Two-tab timer covered by `planner.spec.js`. | Reuse full-screen dialog and keyboard behavior. |
| Theme and preferences | **Reuse** `#settings` → `Syllabus.jsx`, `planner.css`, `theme`. Phone and desktop coverage in `planner.spec.js`. | Reuse existing light/dark tokens. |
| Profile and integrations | **Add** company shortlists. `#profile` → `Planner.jsx` already has personal GitHub and LeetCode links. Existing evidence is manual. | Keep company notices and unverified reports separate from personal links. |
| Progress, history and streak | **Extend** `#log`, `#progress`, `#practice/attempt/:id` → `Syllabus.jsx`, `Practice.jsx`, `time.js`. `workspace.spec.js` and the weekly pilot cover persistence. | Link daily entries to results and group mistakes by distinct problem. |

**Pre-change trace:** 25 Node tests and 13 Chrome workflows passed. On 2026-12-14 in the test browser, completing Development saved `u:0:dev` and pinning “Finish lab report” left `u:0:dsa` pending. Study mode → `#practice/java-1-1-1` → Log → `#revision` generated five fixed slots. Checking the first review and reloading `#log` retained the solve, retry and actual completion dates in `project-z.study.v2`. [Fixture](tests/fixtures/study-v2.json) retains those records and the relevant slots from the 726-slot capture. [Base release evidence](docs/PLANNER.md#release-evidence--2026-12-15) covers the original planner and project checkpoints.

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
5