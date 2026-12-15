import { ArrowRight, CheckCircle2, Repeat2, Target, FolderKanban, ClipboardCheck } from 'lucide-react'

const features = [
  [Target, 'Placement practice', 'Company-wise shortlists, deadlines and filtered queues built from your existing 288 problems.'],
  [Repeat2, 'Blind retries', 'Solve without hints or notes first, then compare your approach with your previous mistakes.'],
  [ClipboardCheck, 'Adaptive recall', 'Reviews that space out from 1 to 30 days based on how independently you solved.'],
  [FolderKanban, 'Interview-ready projects', 'Turn milestones into stories, rehearse in 90 seconds and queue weak follow-ups.']
]
const steps = [
  ['01', 'Plan the week', 'A 24-week roadmap with daily blocks, reviews and rest days already scheduled.'],
  ['02', 'Practise blind', 'Attempt first, reveal help only when needed, and tag every mistake.'],
  ['03', 'Review and adapt', 'Weekly evidence shows recall, transfer and confidence calibration.']
]

export function LandingPage() {
  return <main className="landing">
    <header className="landing-nav">
      <a className="brand" href="/"><img src="/mark.svg" alt="" width="36" />Project Z</a>
      <nav aria-label="Home">
        <a href="#features">Features</a><a href="#method">Method</a><a href="#projects">Projects</a>
      </nav>
      <div className="row">
        <a className="btn" href="/login?mode=register">Create account</a>
        <a className="btn primary" href="/login">Log in</a>
      </div>
    </header>
    <section className="landing-hero">
      <p className="pill">24-week placement roadmap</p>
      <h1>Can you solve it without help? Project Z checks.</h1>
      <p className="landing-sub">A study workspace that turns daily practice into placement readiness — blind attempts,
        mistake trends, adaptive recall and interview stories, all in one place.</p>
      <div className="row wrap landing-ctas">
        <a className="btn primary" href="/login?mode=register">Start studying <ArrowRight size={17} /></a>
        <a className="btn" href="/login">I already have an account</a>
      </div>
      <dl className="landing-stats">
        <div><dt>288</dt><dd>Java problems</dd></div>
        <div><dt>24</dt><dd>weeks planned</dd></div>
        <div><dt>49</dt><dd>master topics</dd></div>
        <div><dt>4</dt><dd>portfolio projects</dd></div>
      </dl>
    </section>
    <section id="features" className="landing-section">
      <h2>Everything placement season asks for</h2>
      <div className="landing-grid">
        {features.map(([Icon, title, text]) => <article key={title} className="panel stack">
          <Icon size={24} /><h3>{title}</h3><p>{text}</p>
        </article>)}
      </div>
    </section>
    <section id="method" className="landing-section">
      <h2>The method</h2>
      <div className="landing-grid">
        {steps.map(([n, title, text]) => <article key={n} className="panel stack">
          <strong className="landing-step">{n}</strong><h3>{title}</h3><p>{text}</p>
        </article>)}
      </div>
    </section>
    <section id="projects" className="landing-section">
      <h2>Built to be explained</h2>
      <p className="landing-sub">Four working projects — TaskFlow, a student management system, a supply shop and
        real-time rooms — each with tests, demos and interview stories you rehearse out loud.</p>
      <ul className="landing-checks">
        {['Timed mocks with per-question time replay', 'Debug and SQL exercises with manual checks',
          'Company notices turned into checklists and reminders'].map(t =>
          <li key={t}><CheckCircle2 size={18} />{t}</li>)}
      </ul>
      <div className="landing-ctas row wrap">
        <a className="btn primary" href="/login?mode=register">Create your workspace <ArrowRight size={17} /></a>
      </div>
    </section>
    <footer className="landing-footer">
      <span>Project Z · Study workspace</span>
      <a href="/login">Log in</a>
    </footer>
  </main>
}
