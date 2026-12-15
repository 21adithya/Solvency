# Solvency

An interactive version of [the 24-week placement plan](PLAN.md) with a study workspace, Java exercises and four working projects. The workspace reads the Markdown syllabus at build time. Progress starts empty.

## Start locally

Use Node.js 22.13+ and npm. Java exercises require JDK 21 or newer.

```sh
npm ci
npm run dev
```

Open **http://localhost:5173**. In Windows PowerShell, use `npm.cmd` if script execution is disabled. For a compiled build, stop the development server and run:

```sh
npm run build
npm start
```

The same Express process serves React, the API and WebSockets. No database setup, account or API key is needed for the study workspace. By default the projects use persistent SQLite under `.data/` and simulated payments. Node 22 may print an experimental SQLite warning.

## Follow the plan

1. **Overview:** open the highlighted task for its objective, resources, practice, notes and checklist. **Add task** pins personal work to the selected date. The pencil edits a scheduled or personal item; changing its study date pins it. Click a checked item under **Completed** to reopen it. Today also shows missed work. Browsing dates never reschedules it.
2. **Calendar → Plan schedule:** choose weekdays, rest dates, time zone, focused minutes and a target date. First use starts on the next eligible day, including today, in Asia/Kolkata. The unified roadmap has 24 learning weeks of six study days. Add a 15-day placement sprint, Java, MySQL, MERN or an ordered custom track. Shared exercises have one task ID. Review moves, capacity and finish date before applying. **Cancel** discards a preview. **Undo** reverses a schedule or archive action. Choose **Reschedule missed tasks** to move overdue work.
3. **Start focus:** run a 25-minute interval, with 5-minute breaks and 15 minutes after the fourth full interval. Phases start on request. **Escape** returns to the previous view. Use the timer dock to return, pause, reset, finish early or end the session. Time survives reloads and a second tab. Ending a timer never checks a task. Change durations, theme and dates under **Settings**.
4. **Practice:** each of 144 unified study days pairs a basic Java exercise with a variation. Try independently for 20–30 minutes. Record approaches, complexity, edge cases and optional evidence. **Profile** stores editable external links. GitHub and LeetCode activity is logged manually; opening a link never awards credit. The other practice tabs contain 15 LLD designs, 20 HLD cases and 15 mocks.
5. **Topic checklist:** expand any of 49 master topics for six learning steps. Mark a topic learned or record a solution to generate default reviews at +1, +3, +7, +14 and +30 calendar days. A rest day pushes the review to the next available day. A retry counts as an attempt, not another unique solve. **Resources** includes the link audit and downloadable Java references.
6. **Projects and weekly review:** reproduce a feature before marking its dated milestone. On Saturday, run the 45-minute assessment, repeat five problems, explain three concepts, demonstrate a feature and record corrections. Complete both the checklist and mastery checks to finish a week. Queue targeted revision for gaps. Aim for 19 attempts a week including retries: 456 over 24 weeks.
7. **Daily log and Progress:** a single journal per local date combines study records with editable notes. Manual hours override legacy block estimates; clear the field to restore the estimate. The 42 weekly hours are capacity before timer breaks. Measured time includes only elapsed work, split at local midnight. A completed task or full work interval credits its actual local date once. Today's streak stays pending until midnight. Rest days are neutral.

### Placement practice and recall

1. In [Practice → Placement](http://localhost:5173/#practice/placement), search all 288 problems or build a shortlist with **Add company**. Enter the role, round, optional assessment deadline and next action. New lists start with the four Java sprint exercises. Edit the list to match your preparation. Company notices have a source and optional personal check date. Candidate reports are always labelled unverified. Selecting a profile filters the queue without creating tasks or moving the calendar.
2. Pick **Blind attempt** on Overview or in Practice. Explain your approach and reasoning, then select a pattern or type your own. Solve in your editor or open the exercise. Report the outcome, tag any mistakes and save. **I can’t recall** lets you record a miss. Revealing a hint or solution marks the attempt assisted. Closing the screen keeps the draft; opening the same exercise resumes it. Drafts earn no credit.
3. [Revision queue](http://localhost:5173/#revision) and Settings offer **Preview adaptive reviews**. Fixed reviews remain the default. After applying adaptive mode, the last graded outcome sets one next review per problem: no recall +1 day, full solution +2, hint +3, independent +7, two consecutive independent reviews +14, three or more +30. The planner keeps the original due date and finds an eligible slot. Missed days never create failed attempts. Due, pinned and started work stays in place until resolved. Preview changes, cancel or apply, and use **Undo** to revert.
4. Return to **Overview → Blind retry** when the review comes due. After saving, compare your approach with the previous mistake and check the next date. [Practice → Mistakes](http://localhost:5173/#practice/mistakes) groups errors by distinct problem. Select a category for its attempts and retry links. Independent solve rate uses all graded attempts; delayed recall uses graded blind retries. Both show self-reported, unassisted successes with sample size and date range.

### Campus notices, weekly evidence and interviews

- **Practice → Placement → Paste notice** accepts labelled lines such as `Registration deadline: YYYY-MM-DD`, `Assessment date: YYYY-MM-DD`, `Required topics: Java, SQL` and `CGPA: >8`. Review the quoted lines and fill missing values before confirming. Compare updates with the existing application. Registration and assessment appear separately in Calendar. Nothing is submitted to employers. Academic profile fields are optional; document checkboxes store readiness only.
- **Calendar → Plan schedule → Compare plans** compares the saved schedule with campus-first and reduced-hours options. Pin required topics, inspect moved work and shortfalls, then apply or cancel. The reduced budget applies through the selected deadline. Undo restores dates and priorities.
- **Practice** offers an optional confidence prediction, a smallest failing example and a self-checked trace after retry. After an independent retry, choose **Try a new variation** or link a related problem. **Assessment → Weekly evidence** separates first encounters from recall. Assisted first encounters count in the transfer denominator. High-confidence error rates exclude assistance and missing predictions. These measures do not change readiness.
- **Assessment** records question visits, flags and self-graded submissions during a timed mock. Finish to see the time breakdown. **Practice → Debug** compares Java edits with starter code and offers manual checks. **Practice → SQL** compares predicted rows against changing fixtures. Neither runs learner code.
- **Projects → Prepare interview story** links a milestone to evidence. Mark a decision proposed or implemented, rehearse for 60, 90 or 180 seconds, and score four points. Compare attempts and queue a follow-up from an editable question. Rehearsals share the planner timer, need no microphone and earn no Pomodoro credit.

Notices, grades, answers and stories are included in planner exports. Guest work stays in browser storage. Clearing site data deletes the local planner and its recovery copies. Export first and keep the downloaded JSON private. Older backups retain unknown predictions and have no invented assessment events.

### Login and cloud workspace

When the server runs on Aiven PostgreSQL, the whole workspace sits behind a JWT login gate. Sign in or create an account on the gate screen. Passwords are hashed with scrypt. Sessions use a 15-minute access JWT in an HTTP-only cookie plus a rotating 30-day refresh JWT; the browser stores no token in JavaScript-accessible storage. State-changing requests also carry a CSRF token derived from the refresh cookie. Access tokens refresh automatically, and sign-out revokes the server session.

On first sign-in, the planner, its recovery copies and TaskFlow tasks from this browser transfer to your account and are read back for comparison. Later sign-ins open the saved workspace. Edits save to the account’s `project_z.workspaces` row; wait for **Saved to cloud** before closing the tab. Reload to see another device’s changes. Concurrent stale saves are rejected; export unsaved edits before reloading. Temporary carts and unsent messages stay session-local.

Serve the site over HTTPS in production and set `SECURE_COOKIES=true`, or let the server detect HTTPS from the proxy.

### Backups and rollback

The guest planner has one owner per browser profile and origin (host, protocol and port). First load reads `project-z.study.v1` and writes `project-z.study.v2`, preserving the original key. A v1 application continues to read the original data. Later v2 changes live in v2 only. Planner exports exclude TaskFlow, project accounts, orders and private messages.

The placement release adds optional fields to version 2. Before updating an existing v2 store, it saves the original JSON under `project-z.study.v2.before-placement`. **Settings → Restore pre-placement backup** appears when this snapshot is available. The original attempts, pinned tasks and completed reviews retain their IDs. Use export and restore to transfer your work between browser profiles; tabs in one profile share local updates.

**Settings → Export backup** saves the current planner as JSON. **Restore from JSON** validates a v1 or v2 export and previews the start date and record counts. Cancel to keep the current data. Confirm to save the previous snapshot under `project-z.study.v2.previous` and restore the selected file. **Roll back last restore** previews and swaps back that snapshot. If storage is unavailable, export the in-memory data and retry saving. An unreadable stored copy stays protected and can be downloaded for recovery.

## Run the project demonstrations

| Project | Entry point | Walkthrough |
|---|---|---|
| TaskFlow | [React](http://localhost:5173/#taskflow) / [DOM exercise](http://localhost:5173/taskflow-v1.html) | Start with the DOM version, add a task and mark it done. Open React, edit, search and filter by status. React reads `project-z.tasks.v1` until the first save of `project-z.tasks.v2`; later changes stay separate. |
| Student management | [Campus](http://localhost:5173/#campus) | As admin create a course and student, select the student, enroll and withdraw. Sign in as the student to view only their enrollments. Courses, rosters and enrollments are paginated. |
| E-commerce | [Supply shop](http://localhost:5173/#store) | Edit stock as admin. Add products to a cart as a student and try a decline, then an approval. Refresh to see fulfillment. The admin sees aggregate sales, inventory and all orders. |
| Collaboration | [Private rooms](http://localhost:5173/#rooms) | Create a room, open its invitation code and join from a second account in a private window. Send a message, disconnect and reconnect. Reopen the room to replay history. |

**Project accounts:** use **Create account** for student access. The server seeds `admin@example.test` at first startup. Its generated password is in `.data/admin.key` (Compose: `docker compose exec app cat /app/.data/admin.key`). You can set `ADMIN_EMAIL` and `ADMIN_PASSWORD` before creating the database instead. Startup does not overwrite existing accounts. JWTs expire after eight hours. `.data/` and `.env` are excluded from version control.

## Java lab

```sh
npm run test:java
```

This compiles [Algorithms.java](public/java/Algorithms.java), [Designs.java](public/java/Designs.java) and [PracticeTest.java](public/java/PracticeTest.java) into `.data/java` and runs assertions. Each week has one worked algorithm with complexity notes. Try your own implementation before opening it. The 15 in-process design models illustrate invariants and trade-offs, including a bounded LRU, injected clock, payment adapter and replay-safe room.

## SQLite to Aiven PostgreSQL (native server)

1. Download the project CA certificate from Aiven to `.data/ca.pem`. In private `.env`, set `AIVEN_DATABASE_URL` to the service URI, `AIVEN_CA_FILE=.data/ca.pem` and `USE_AIVEN=false`. Keep `MYSQL_URL` and `MONGO_URL` unset. The adapter verifies TLS certificates and hostnames. Use a database where the service account can create the dedicated `project_z` schema.
2. Stop all writers, including the local server. Run `npm run migrate:aiven`. This creates a verified, timestamped SQLite backup under `.data/`, copies nine tables in one PostgreSQL transaction and compares their contents before committing. An identical retry succeeds; conflicting data aborts the transaction. Existing authentication keys stay in `.data/`.
3. After success, set `USE_AIVEN=true`, run `npm start`, check `/api/health` and verify login and inventory before reopening writes. Connection failure stops startup rather than writing to a fallback database.
4. To roll back **before new writes**, stop the server, set `USE_AIVEN=false` and restart against the retained SQLite file. After PostgreSQL receives writes, reconcile those changes before reverting. Browser-local planner data, MongoDB and Redis are outside this migration.

## Full services and deployment

For MySQL, MongoDB and Redis together, install Docker with Compose, copy `.env.example` to `.env`, and set `MYSQL_PASSWORD` to a random URL-safe string. Generate one with `node -p "require('node:crypto').randomBytes(32).toString('base64url')"`. Stop any native instance using the same port.

```sh
docker compose up --build -d --wait
docker compose ps
docker compose logs app
```

Open http://localhost:5173. The app listens on the host loopback interface; data services are private to the Compose network. Use `docker compose down` to stop and retain volumes. MySQL owns users, courses, inventory, orders, jobs and membership. Mongoose stores messages in MongoDB. Redis caches the product list. Native startup can also use any of `MYSQL_URL`, `MONGO_URL` and `REDIS_URL` independently. Use new, dedicated databases. Switching storage connections starts with the data in those stores; it does not transfer existing SQLite records.

By default checkout uses a local approve/decline simulator. For Stripe test mode set `STRIPE_TEST_KEY` to a Stripe **test** secret (`sk_test_…`) and restart. The server uses test payment method IDs, never card numbers. Failed transport leaves an order pending for retry with its original ID. See [API and architecture](docs/API.md) for the transaction boundaries.

The [GitHub Actions workflow](.github/workflows/ci.yml) verifies changes, then publishes commit and `latest` image tags to GitHub Container Registry on pushes to `main`. To deploy a published build, set `PROJECT_Z_IMAGE=ghcr.io/owner/repository:commit-sha` in `.env`, authenticate to the registry if private, and run:

```sh
docker compose pull app
docker compose up -d --no-build --wait
```

For rollback, select the previous commit tag and repeat. For access beyond localhost, put an HTTPS reverse proxy with WebSocket upgrade support in front of port 5173. Health endpoint: `GET /api/health`.

## Verification

| Command | Coverage |
|---|---|
| `npm test` | Calendar boundaries, study counts, backup validation, migration, permissions, enrollment, checkout races, simulated Stripe responses, private chat and replay |
| `npm run test:java` | Java 21 algorithms and domain designs |
| `npm run test:load` | Local WebSocket fan-out, retries and exact delivery counts. Pass `-- 50` to use 50 clients. |
| `npm run build` then `npm run test:browser` | Compiled UI, persistence, backup restore, project workflows and responsive navigation on an isolated server on port 5179 |
| `npm run check:links` | Refresh `src/link-status.json` from the two resource tables. Rebuild to display the report. The weekly Actions workflow publishes a separate audit artifact. |

Browser tests use installed Chrome on Windows. Elsewhere run `npx playwright install chromium` first. Set `PW_CHANNEL` to select another installed browser channel. To exercise service adapters, provide disposable `TEST_MYSQL_URL`, `TEST_MONGO_URL`, `TEST_REDIS_URL` databases to `npm test`. The tests insert records. CI provisions isolated services.

## Source map

- `PLAN.md`, `src/plan.js`: original syllabus, checklists, goals and date arithmetic.
- [Planner specification](docs/PLANNER.md), `src/catalog.js`, `src/schedule.js`: learning links, shared IDs, track templates and capacity allocation.
- `src/Planner.jsx`, `src/Tasks.jsx`, `src/workspace.js`, `src/time.js`: calendar, profiles, study modes, session tracking and historical streaks.
- `src/curriculum.js`, `src/workshops.js`, `src/designNotes.js`: original exercises, interviews, demos and system design notes.
- `src/main.jsx`, `src/Overview.jsx`, `src/Practice.jsx`, `src/Syllabus.jsx`, `src/store.js`: workspace, logs, revision and persistence.
- [Placement release and audit](PLAN%20%282%29.md), `src/Placement.jsx`, `src/Attempt.jsx`, `src/prompts.js`, `src/recall.js`: shortlists, blind prompts, attempts, mistake trends and review rules.
- `src/projects/`, `server/`: the four project interfaces, Express routes and storage adapters.
- `tests/`, `scripts/`: browser and API checks, load exercise and Java runner.
