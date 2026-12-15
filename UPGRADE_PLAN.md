# Study planner upgrade • From practice to placement

**Companion to PLAN.md · Features 31–42 · 15 December 2026**

The next release should answer three questions for Adithya. Can I solve a new problem without help? What can I realistically finish before my assessment? Can I explain a project I built?

The existing 24-week roadmap and its 30 proposed features remain in PLAN.md. This document adds 12 capabilities. The application source was unavailable during planning. The references below identify planned behaviour, so verify implementation status in the repository before making changes.

## Instructions for the coding agent

1. Begin after the current coding task finishes. Read repository instructions, PLAN.md if present, and this file. Inspect the working tree and preserve existing changes. Do not restart the project or replace its stack.
2. Trace one attempt, one calendar edit and one application record from the UI through storage. Run the existing tests and record baseline failures. For each feature below, record the relevant file paths, existing behaviour, missing behaviour and decision to reuse, extend or add.
3. Implement the first unfinished release in order. Skip completed behaviour. A missing dependency only blocks the features that need it. Use the existing pages and persistence layer. Do not build parallel dashboards, schedulers, task lists, timers or scoring systems.
4. Unless the user requests a specific release, proceed through A–D in order. After each release, run the relevant checks and update the release checklist with evidence. If interrupted, resume at the first unchecked item. Never mark a feature complete based solely on a mock-up.
5. Keep all examples as test fixtures. Do not seed them as Adithya's actual grades, employer requirements, interview results or application history.

## Release order

| Release | Student outcome | Features | Existing area to extend | Effort |
| --- | --- | --- | --- | --- |
| A · First priority | Make an actionable plan from a campus notice | 31–33 | Company preparation, applications and calendar | Medium |
| B · First priority | Distinguish remembering a solution from applying it | 34–36 | Practice, attempts and review | Medium |
| C · Next | Improve performance under assessment conditions | 37–39 | Timed mocks and Java/SQL practice | Medium to large |
| D · Next | Turn projects into credible interview answers | 40–42 | Project evidence and interview journal | Medium |

Effort is relative. A medium release reuses existing records and adds interactions. A larger one may need a new content format or assessment event history. Re-estimate after inspecting the code.

## Release A · Campus placement planning

### 31. Turn a placement notice into an editable checklist

**Build** — Add “Paste notice” to company preparation. Extract company, role, eligible batches and branches, deadline, assessment date, required documents and registration URL. Show the original sentence beside each proposed value. Use simple parsing for labelled fields and leave ambiguous values blank. Manual entry must work without an AI service.

**Why it adds value** — Company profiles and reminders in PLAN.md already store information. This removes repeated typing and makes it easier to spot missing details.

**Pass when** — A notice with separate registration and assessment dates produces two distinct events after confirmation. Pasting it twice opens a comparison with the existing entry. A changed deadline updates the original reminder only after approval. No application is submitted.

### 32. Explain eligibility and missing documents

**Build** — On the same notice, compare confirmed requirements with optional profile fields. Show each rule, the learner's value, its source and a result of “Meets”, “Check with placement cell” or “Missing information”. Allow manual correction. Track document readiness with checkboxes instead of collecting certificates.

**Pass when** — A test profile with 8.0 meets a minimum of 8.0 but fails a strictly greater-than-8.0 rule. An omitted backlog count stays unknown. Never convert CGPA to percentage without the applicable formula. Conflicting notices remain visible. The tool never rejects or hides an opportunity.

### 33. Compare study plans before a deadline

**Build** — Add “Compare plans” to the existing date preview. Compare the current schedule, a campus-first alternative and a reduced-hours alternative. For each option show available minutes, coverage of required topics, omitted work, next project date and moved reviews. Respect existing focus breaks, pinned commitments, Sundays and completed work. Let users pin must-cover topics.

**Example** — With three days of 120 usable minutes each and 450 minutes of requested work, show a 90-minute shortfall. Prioritising 240 minutes of Java and 120 minutes of SQL leaves 90 minutes of project work to reschedule.

**Pass when** — Previewing all three options writes no tasks. Applying one changes only the displayed items. Undo restores dates and priorities. If a task changed while the preview was open, refresh the comparison before applying.

## Release B · Independent problem solving

### 34. Test a familiar pattern on an unseen problem

**Build** — After a successful retry, offer “Try a new variation”. Select an unattempted problem from the same underlying concept with a different input or output requirement. Use curated links between problem IDs and hide the relationship until submission. Ask the learner to state what changed and why their approach still works.

**Example** — After Two Sum, try counting pairs that add to a target when duplicates are allowed. For [1, 1, 2, 2] and target 3, there are four index pairs. A set alone loses the counts.

**Pass when** — A familiar retry contributes to recall. The first graded encounter with the variation contributes to transfer. The same attempt cannot count toward both measures. If the catalogue has no unseen variation, show that explicitly and offer to link another problem.

### 35. Compare confidence with actual results

**Build** — Before revealing hints or solutions, offer an optional prediction of Low, Medium or High confidence. Save it with the attempt. After grading, surface high-confidence mistakes in Saturday review. Ask which assumption failed and link back to the problem.

**Pass when** — An incorrect High prediction appears once in review. A skipped prediction does not count as Low. Assisted results are shown separately. Always display sample counts. Predictions never alter grades, streaks or XP.

### 36. Save the smallest failing example

**Build** — In the existing mistake journal, let learners record input, expected result, actual result, a short explanation and the correction. Hide the example during the next blind attempt. Afterward, ask the learner to trace the corrected algorithm on it. Support manual tracing before any code runner exists.

**Example** — For longest substring without repeats, input “abba” should produce 2. Trace the final “a” to check that the left pointer never moves backwards.

**Pass when** — Reopening an attempt preserves its original failure and later correction. A manual trace remains labelled “Self-checked”. Only an executed passing case can receive “Test passed”.

## Release C · Assessment practice

### 37. Replay how time was spent in a mock

**Build** — Save question entry, exit, flag, submission and timeout events using the existing assessment clock. After submission, show a time bar per question, revisits, unanswered questions and remaining time at the first correct submission when grading supports it. Offer a suggested skip-and-return strategy for the next mock.

**Pass when** — A learner spends 8 minutes on Q1, 5 on Q2 and another 3 on Q1. The report shows Q1 at 11 minutes and Q2 at 5. Refresh does not duplicate events. Mark unknown gaps as unobserved. Do not capture keystrokes or screen recordings.

### 38. Practise debugging existing Java code

**Build** — Add a “Debug” exercise type alongside normal coding. Give a small original program, intended behaviour and a failing test. Require a diagnosis, minimal patch and one regression example. Compare the submitted change with the starting code after the attempt.

**Starter cases** — Binary search skips the last candidate, a stack solution treats equal temperatures as warmer, and integer division truncates an average.

**Pass when** — A patch that fixes the sample but fails a boundary case cannot pass automatic grading. Until execution is available, provide a manual checklist and show the result as self-assessed. Use only the isolated runner defined in PLAN.md for live execution.

### 39. Practise SQL with changing data

**Build** — Add a schema explorer and a “Change dataset” action to SQL practice. Run the same query against small fixtures containing missing matches, repeated values, nulls and tied ranks. Explain which rows differ after submission. When no SQL engine is available, use a row-prediction exercise with curated answers.

**Starter exercise** — List every student and their enrollment count. With three students and two enrollments for the first student, expected counts are 2, 0, 0. Add one enrollment for the third student and expect 2, 0, 1. This exposes errors with inner joins and COUNT(*).

**Pass when** — Selecting a new fixture preserves the query. Compare rows with duplicates preserved and ignore ordering unless the question explicitly requires it. Reset the fixture after each run.

## Release D · Project and interview preparation

### 40. Build a bank of project stories

**Build** — Add “Prepare interview story” to project milestones. Link one real commit, issue, test or demo to a Situation, Task, Action and Result outline. Capture personal contribution, a trade-off and evidence of the outcome. Offer filters for teamwork, debugging, performance and ownership.

**Pass when** — One story can support multiple interview prompts without copying it. An unsupported performance figure stays unverified. A missing project link prompts for evidence while retaining the draft.

### 41. Rehearse a 90-second explanation

**Build** — Add a timed speaking prompt to each story. Provide 60-, 90- and 180-second options. Show prompts for the problem, personal contribution, design choice and result. Afterward, score each point as covered or missed and record the next improvement. Support a text-only rehearsal. Optional audio recording requires explicit consent and a delete action.

**Pass when** — Declining microphone access still allows a full rehearsal. Compare two attempts side by side using their checklists. No recording is uploaded by default. Rehearsal time must not double-count time from an active Pomodoro.

### 42. Practise follow-up questions about design decisions

**Build** — For a selected project decision, ask what alternative was considered, what might fail, how the learner would verify it and what would change at higher load. Use editable prompts linked to the story and project evidence. Save one targeted follow-up task for a weak answer.

**Example** — For the Real-Time Collaboration project, ask how reconnecting clients avoid duplicate messages, what happens if an acknowledgement is lost and which test demonstrates the answer. Let the learner mark an improvement as proposed when it has not been built.

**Pass when** — The interview journal separates implemented behaviour from proposals. Accepting the same suggested task twice creates one task. No AI provider or live GitHub connection is required.

## Implementation notes

| Reuse | Minimal additional information | Consistency rule |
| --- | --- | --- |
| Company and application | Notice revision, quoted sources, confirmed rules, document status | Compare updates by company, role, drive and source. Confirm uncertain matches |
| Calendar preview | Baseline version and proposed changes | Discard previews unless applied. Reject stale writes |
| Problem and attempt | Related problem ID, first-seen time, prediction, assistance and result | Determine unseen status at first display. Later hints make the attempt assisted |
| Mistake journal | Counterexample, trace and verification type | Preserve the original failure |
| Assessment | Ordered events with unique IDs and elapsed time | Count overlapping intervals once and cap totals at elapsed exam time |
| Exercise catalogue | Debug starter, SQL schema, fixture and answer versions | Pin each attempt to the exact version shown |
| Project and interview journal | Evidence link, story, rehearsal and decision prompts | Keep stories private and link back to one project record |

### Measures to add to the existing weekly review

- **Unseen problem success** — Independent correct first attempts divided by all graded first attempts on unseen variations, including assisted attempts in the denominator. Report self-graded attempts separately.
- **High-confidence error rate** — Incorrect unassisted High predictions divided by all graded unassisted High predictions. Show counts and exclude missing predictions.
- **Assessment coverage** — Required topics with completed evidence divided by all confirmed required topics. Show unknown requirements separately.
- **Interview practice** — Count distinct stories with evidence and show the most frequently missed rehearsal point.

For an empty denominator display “No data yet”. Do not blend these values into the existing readiness score until the learner can inspect how the measures behave.

### Data protection and migration

Keep profile details, placement notices, draft answers and recordings private by default. Use the existing account boundary. If the app is local-only, explain what survives clearing browser data. Never send notices, grades or recordings to an AI service without explicit opt-in. Use additive changes and test backup restoration. Leave predictions on historical attempts unknown. Avoid inventing past exam events or classifying old attempts as unseen.

## Release checklist

### Repository audit

Project Z 1.0.0, React/Vite/Express, planner storage `project-z.study.v2`. No Git metadata or repository-local agent file. Existing work included `src/Placement.jsx`, `src/Practice.jsx`, `src/Attempt.jsx`, `src/recall.js`, `src/prompts.js`, `src/{store,schedule,workspace}.js`, planner UI/CSS, browser tests, `tests/fixtures/study-v2.json`, README, both plans and four project demos. No reliable Git diff available. `PLAN.md` is the live syllabus; the previous placement backlog lives in `PLAN (2).md`.

Isolated Chrome trace before edits: `#practice/J1` → Log → `saveAttempt` → `attempts[0].problem = J1`; `#calendar` → Plan schedule → Apply → `rules.minutes = 300`, 725 `slots`; `#practice/placement` → Add company → `patch` → `companies[0].deadline` survived reload. No separate application, reminder provider or submission endpoint existed. Baseline copy stored locally in ignored `.data/pre-upgrade-42.json`.

| Feature | Finding and decision |
|---|---|
|31|Extend `Placement.jsx`, `store.js`, `Planner.jsx`: profiles have one date. Add confirmed notice versions and derived event IDs.|
|32|Extend `Planner.jsx` profile and `Placement.jsx`: handles only; add optional values, source comparisons and document checks.|
|33|Extend `schedule.js`, `Planner.jsx`, `workspace.js`: allocator and undo exist. Add three deadline scenarios and stale-preview guard.|
|34|Extend `catalog.js`, `Attempt.jsx`, `recall.js`: blind retries exist. Add first-display identity and related exercise selection.|
|35|Extend `Attempt.jsx`, `Practice.jsx`: outcomes exist. Add optional pre-help confidence and weekly calibration.|
|36|Extend `Attempt.jsx`, `Practice.jsx`: free text only. Add retained failing cases and manual traces.|
|37|Extend `time.js`, `workspace.js`, `Practice.jsx`: shared assessment clock, no per-question history. Add session events and report.|
|38|Add versioned manual debug cases to `Practice.jsx`; Java references exist, no isolated learner runner.|
|39|Add versioned row prediction to `Practice.jsx`; `schedule.js` has SQL lessons, no isolated SQL engine.|
|40|Extend `Syllabus.jsx` Projects and `store.js`: milestone checks and demos, no linked story bank.|
|41|Reuse `time.js` clock and `Tasks.jsx` countdown; add text rehearsals and comparative checklists.|
|42|Extend project records and `workspace.js` task updates: no decision journal. Use deterministic follow-up IDs.|

Re-estimate: A and C larger (notice identity, capacity comparisons and event history); B and D medium (extend existing attempts and milestones). No service dependency for the manual workflows.

### Handoff notes

[Usage and privacy](README.md#campus-notices-weekly-evidence-and-interviews) · [Rule tests](tests/upgrade.test.js) · [Chrome workflows](tests/browser/upgrade.spec.js)

- `Campus.jsx` / `campus.js` use company records and calendar allocation. Parsing is limited to labelled fields. Reminders appear in Calendar; registration is external.
- `Transfer.jsx` / `transfer.js` use existing problem IDs, attempts and the weekly review. Curated links cover a subset of problems; users can link additional variations. Historical attempts have no inferred confidence.
- `Mock.jsx` / `exam.js` use the existing assessment clock. `Exercises.jsx` / `exercises.js` support manual Java checks and SQL predictions. No isolated runner is configured. Timing reports record navigation and submissions, not keystrokes.
- `Stories.jsx` uses milestones, the shared timer and pinned tasks. Rehearsals are text or spoken aloud without audio capture. Evidence links and reported performance are not externally verified.
- The local v2 format has optional additions. Two loads of the pre-upgrade export preserved 725 slots, tasks, logs, attempts, company records, rules and sessions. The `PLAN.md` SHA-256 matches the baseline. Production build passed with Zod annotation and bundle-size warnings. Node: `npm test` 39/39. Chrome at 375px in dark mode: no page errors or horizontal overflow on placement, debugging, SQL, story editor, assessment or calendar.

- [x] **Audit** — See above. `npm test` 33/33 and `npm run test:browser` 17/17 passed before edits.
- [x] **A** — `tests/upgrade.test.js` (2 passed) and `tests/browser/upgrade.spec.js` (A passed): distinct event IDs, strict/unknown eligibility, corrected registration, retained quote, 360/450 minutes, stale second-tab change and exact undo.
- [x] **B** — `tests/browser/upgrade.spec.js` B passed: original J1, blind retry, hidden example, persisted self-check and one failed High variation (0/1 transfer, 1/1 High error). 11 focused Node tests passed including assistance, skipped predictions and recall separation.
- [x] **C** — Chrome C workflow: 8+5+3 minutes across reload yielded 11/5 and one revisit. A sample-only Java patch failed the singleton check on manual inspection, with no automatic pass. SQL fixture change retained the query and displayed the missing row. Node tests cover timeout, gaps, repeated events and duplicate rows. Weekly pilot passed.
- [x] **D** — Chrome D workflow linked the TaskFlow demo, retained a proposed story with two tags, compared 60/90-second text rehearsals, and double-clicked one follow-up. One task survived reload, no focus credit was added, and an isolated browser saw no story.
- [x] **Regression** — 39 Node tests and 21 Chrome workflows passed across runs. `npm run test:browser` passed 20; the schedule test matched both help text and Cancel. Targeting the exact button fixed the selector. `npm run test:browser -- planner.spec.js --grep "task identity"` passed cancellation, apply and rollback.
- [x] **Handoff** — See handoff notes above for changes, checks, storage and limitations. `PLAN.md` unchanged.
