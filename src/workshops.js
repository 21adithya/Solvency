// Monday through Friday build toward the Saturday demonstration in curriculum.js.
// The second row supplies a different recall question for each interview session.
export const workshops = [
  [
    'Model a task with a Java record|Compare List, Set and Map for task storage|Validate input and handle exceptions|Initialize Git and commit a fixture|Push a branch to GitHub and review the diff',
    'What happens during a context switch?|Which resources belong to a process?|When would you prefer a thread pool?|Compare round-robin and shortest-job scheduling.|Which four conditions permit deadlock?'
  ],
  [
    'Mark up an accessible form|Lay tasks out with CSS Grid|Adapt the list to small screens|Render task data with JavaScript|Handle submit, edit and delete events',
    'What goes in a Java stack frame?|When is an object eligible for collection?|What causes stack overflow?|Explain a lost update.|How does a lock protect shared state?'
  ],
  [
    'Delegate task actions from the list|Add search and status filters|Serialize tasks to local storage|Handle a rejected fetch and retry|Test empty and malformed saved data',
    'Where is a DNS answer cached?|What does TCP guarantee?|What makes an HTTP request idempotent?|How is a certificate checked?|What can a browser reuse between requests?'
  ],
  [
    'Design owner and task tables|Join owners to open tasks|Group completions by day|Use a subquery for above-average workloads|Rank each owner’s latest tasks with a CTE and window function',
    'Explain a candidate key.|What anomaly does 2NF remove?|When is denormalization justified?|What does atomicity guarantee?|How does isolation affect concurrent updates?'
  ],
  [
    'Map the DOM version into components|Pass tasks through props|Lift editable state into a parent|Keep filtered results derived from state|Import the original storage format',
    'Trace a controlled input event.|What belongs in a request body?|Compare PUT and PATCH.|When should an API return 409?|How should an API represent validation errors?'
  ],
  [
    'Extract a storage hook|Route between the list and editor|Validate edits and focus invalid fields|Test combined filters and persistence|Check migration in a fresh browser profile',
    'What makes a composite index usable?|How can a covering index help?|What is a dirty read?|Explain a phantom row.|How should you handle a transaction deadlock?'
  ],
  [
    'Create an Express health route|Validate course creation|Build a paged student query|Add enrollment constraints|Centralize JSON errors',
    'Where should enrollment invariants live?|Sketch a UML association.|Give a single-responsibility example.|How does dependency inversion help tests?|When does composition beat inheritance?'
  ],
  [
    'Create tables with foreign keys|Define a Mongoose message schema|Insert and retrieve documents|Compare embedded records with references|Test a compound unique index',
    'When is a strategy preferable to a switch?|What should a factory hide?|Who owns observer subscriptions?|How do you remove a stale observer?|How can one failing listener be isolated?'
  ],
  [
    'Hash passwords with a per-user salt|Issue expiring signed tokens|Validate token audience and expiry|Enforce role and ownership checks|Test attempts to edit another student’s records',
    'When is a builder useful?|How does an adapter preserve an interface?|How can decorators add logging?|Does wrapper order matter?|How would you combine these patterns in an API client?'
  ],
  [
    'Build sign-in and registration forms|Display paginated courses|Add an admin student picker|Wire up enroll and withdraw actions|Handle duplicate enrollment gracefully',
    'Who chooses a parking spot?|How could a stale ticket release the wrong spot?|How do holds affect a book renewal?|What should happen when a copy is returned?|What tests prove exclusive ownership?'
  ],
  [
    'Test request validation|Test permissions for both roles|Check pagination boundaries|Test duplicate and missing resources|Write an API usage example',
    'How do elevator calls differ from destinations?|Can nearest-car scheduling starve a request?|Where should a log level be checked?|Why inject a log sink?|How do you handle a slow log destination?'
  ],
  [
    'Create products with integer prices|Implement a quantity-aware cart|Cache catalog reads in Redis|Invalidate after inventory updates|Compare polling with WebSocket notifications',
    'How does cache-aside work?|What sets an appropriate TTL?|What is an eviction policy?|How can you avoid a cache stampede?|Compare fixed windows with token buckets.'
  ],
  [
    'Build a multi-stage image|Run it as a non-root user|Connect services by Compose name|Move configuration into environment variables|Check data survives a restart',
    'Compare layer 4 and layer 7 balancing.|What does a reverse proxy terminate?|When are sticky sessions necessary?|How do health checks affect routing?|How should private content be cached?'
  ],
  [
    'Install dependencies from the lockfile|Run API tests in CI|Add browser and Java checks|Publish a commit-tagged image|Deploy and rehearse a rollback',
    'Compare synchronous and asynchronous replication.|What is a read replica?|Choose a partition key for orders.|How can a hot shard be split?|Which reads require a primary?'
  ],
  [
    'Log payment state changes without secrets|Track checkout failure counts|Measure API response times|Simulate a declined payment|Define an alert for stuck orders',
    'Define a network partition.|What does consistency mean in CAP?|How can eventual consistency affect a cart?|What is read-your-writes consistency?|Which actions may use stale data?'
  ],
  [
    'Reserve stock transactionally|Add test-mode checkout|Create jobs in the payment transaction|Implement repeatable fulfillment|Test retry after a lost response',
    'What is at-least-once delivery?|Why commit an outbox with business data?|When should a message be acknowledged?|Which errors warrant a retry?|What belongs in a dead-letter queue?'
  ],
  [
    'Separate checkout validation from pricing|Isolate the payment provider|Extract stock reservation logic|Make retries idempotent|Prove two buyers cannot oversell one unit',
    'Which requirements determine the API?|Estimate average requests per second.|How would you choose a peak multiplier?|Estimate storage including replicas.|Which bottleneck would you address first?'
  ],
  [
    'Capture an order history query plan|Choose an index from its predicates|Compare offset and keyset pagination|Measure a cold and warm catalog read|Document the write cost of each index',
    'Estimate identifier length for a billion links.|How do you resolve collisions?|Compare 301 and 302 redirects.|How do you expire cached links?|How can click analytics avoid delaying redirects?'
  ],
  [
    'Reject client-supplied totals|Test invalid quantities|Verify cross-user order isolation|Check stock recovery on payment failure|Run catalog invalidation tests against Redis',
    'How do celebrity accounts change fan-out?|How would you paginate a changing feed?|Where are notification preferences applied?|How do you deduplicate retries?|How should a failed provider be isolated?'
  ],
  [
    'Model room membership|Create invitation codes|Authenticate a WebSocket connection|Persist messages before broadcasting|Implement replay on reconnect',
    'How do you authenticate a socket?|Where should membership be checked?|Which key identifies a repeated send?|How do you order concurrent messages?|What happens to messages sent while offline?'
  ],
  [
    'Document room creation|Describe the message schema|Draw the reconnect sequence|Write an invitation walkthrough|Record load-test assumptions',
    'What uniquely identifies a seat?|How would you implement a short hold?|Which clock decides expiration?|How does a late payment affect a released seat?|Which operation must be atomic?'
  ],
  [
    'Measure delivery latency|Profile message replay|Index room history|Simulate a disconnect during delivery|Compare results before and after a change',
    'Why segment a video?|Where does transcoding belong?|How does the player choose quality?|What is the CDN cache key?|How would you measure playback stalls?'
  ],
  [
    'Select two projects for your resume|Write impact bullets with measured results|Prepare screenshots and setup instructions|Rehearse a three-minute walkthrough|Run a timed design interview',
    'How did you define project success?|What was the hardest data invariant?|When did you choose simplicity over scale?|Which test caught a real regression?|How did feedback change the design?'
  ],
  [
    'Review the weakest assessment|Demo TaskFlow from a clean browser|Demo enrollment with two roles|Show checkout failure and recovery|Demonstrate chat reconnection and replay',
    'Introduce yourself in sixty seconds.|Explain a project trade-off to a non-engineer.|How would you debug a latency spike?|Describe a time you changed your mind.|What would you improve with another week?'
  ]
].map(([build, interview]) => ({ build: build.split('|'), interview: interview.split('|') }))
