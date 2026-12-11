'use client';
import Link from 'next/link';
import { useStore } from './Store';
import { buildPlan, formatMinutes } from '@/lib/planner';
import { ARTICLES, PROBLEMS, STEPS, START_STEP, keyFor, stepArticles } from '@/lib/dsa';
import { stepProgress, daysBetween, dayKey, counts } from '@/lib/progress';
import { modulesFor } from '@/lib/catalog';
import { Heatmap } from './ProgressBits';
import { Logo, IFlame, IStar, ICheck } from './icons';
import { Visualizer } from './Visualizer';
import { TerminalHero } from './TerminalHero';
import { CountUp } from './Motion';

export function Home() {
  const { ready, state } = useStore();
  if (!ready) return <div className="page"><div className="skeleton" style={{ height: 220 }} /></div>;
  return state.profile.onboarded ? <Dashboard /> : <Landing />;
}

function Landing() {
  return (
    <div className="page">
      <section className="hero">
        <div className="hero-text">
          <div className="row" style={{ marginBottom: 18 }}><Logo size={44} /><span className="badge gold">Free. No ads. No paywall.</span></div>
          <h1>Prepare for your interview, <em>one clear step</em> at a time.<span className="caret big" aria-hidden="true" /></h1>
          <p className="lead">LearnD builds a plan around your role, your target companies and your interview date. Learn each pattern with step-by-step visuals, practise on LeetCode, and watch your streak grow.</p>
          <div className="row wrap" style={{ marginTop: 22 }}>
            <Link href="/start/" className="btn primary lg">Get started, it takes 3 minutes</Link>
            <Link href="/learn/dsa/" className="btn lg">Browse the DSA path</Link>
          </div>
        </div>
        <TerminalHero />
      </section>
      <section className="section grid three">
        {[
          ['▶', 'See it move', `${new Set(ARTICLES.flatMap(a => a.viz)).size} visualizers walk through pointers, trees, graphs and DP tables one step at a time.`],
          ['{ }', 'Four languages', 'Every code example in Python, C++, Java and JavaScript. Pick yours once and it sticks.'],
          ['◎', 'Starts where you are', 'A short placement quiz sets your level, so you skip what you already know.'],
          ['▦', 'A plan that adapts', 'Give your interview date and daily hours. Miss a day and the plan spreads the work again.'],
          ['🔥', 'Stay motivated', 'Streaks, points, badges, an activity heatmap and one global leaderboard.'],
          ['⇩', 'Works offline', 'Install it on your phone or laptop and read articles without internet.'],
        ].map(([ic, t, d]) => (
          <div key={t} className="card feature"><span className="ic">{ic}</span><div><h3>{t}</h3><p className="muted small" style={{ margin: 0 }}>{d}</p></div></div>
        ))}
      </section>
      <section className="section">
        <div className="section-head"><h2>Try a visualizer</h2><span className="small muted">Press Next, or type your own numbers</span></div>
        <Visualizer id="two-pointers" />
      </section>
      <section className="section card" style={{ textAlign: 'center' }}>
        <h2><CountUp value={STEPS.length} /> steps, <CountUp value={ARTICLES.length} /> articles, <CountUp value={PROBLEMS.length} ms={1400} /> problems</h2>
        <p className="muted">DSA is live now. Databases, OS, networks, system design and 14 role paths are on the way.</p>
        <Link href="/start/" className="btn primary">Start my plan</Link>
      </section>
    </div>
  );
}

function Dashboard() {
  const { state, points, streak, longest } = useStore();
  const p = state.profile;
  const plan = buildPlan(state);
  const today = plan.days[0];
  const c = counts(state);
  const start = START_STEP[p.level || 'beginner'];
  const current = STEPS.find(s => s.n >= start && stepProgress(state, s.n).done < s.items.length) || STEPS[STEPS.length - 1];
  const sp = stepProgress(state, current.n);
  const daysLeft = p.interviewDate ? daysBetween(dayKey(), p.interviewDate) : null;
  const doneToday = state.activity[dayKey()] || 0;
  const mods = modulesFor(p.roles, p.extraModules);
  const unread = (a: { slug: string }) => !state.done[keyFor.article(a.slug)];
  const nextArticle = stepArticles(current).find(unread) || STEPS.filter(s => s.n >= current.n).flatMap(stepArticles).find(unread);
  return (
    <div className="page">
      <div className="row between wrap" style={{ marginBottom: 22 }}>
        <div>
          <h1 style={{ marginBottom: 4 }}>{greeting()}{p.name ? `, ${p.name.split(' ')[0]}` : ''}<span className="caret" aria-hidden="true" /></h1>
          <p className="muted" style={{ margin: 0 }}>
            {daysLeft !== null && daysLeft >= 0 ? `${daysLeft} day${daysLeft === 1 ? '' : 's'} to your interview. ` : ''}
            {doneToday ? `You've done ${doneToday} thing${doneToday > 1 ? 's' : ''} today.` : streak ? 'Do one thing today to keep your streak going.' : 'Do one thing today to start a streak.'}
          </p>
        </div>
        <Link href="/learn/dsa/" className="btn primary">Continue learning</Link>
      </div>

      <div className="grid four">
        <div className="card kpi"><span className="label">Day streak</span><span className="big-number row" style={{ gap: 6 }}><IFlame width={26} className="flame-live" style={{ color: 'var(--gold)' }} /><CountUp value={streak} /></span><span className="small muted">Longest: {longest}</span></div>
        <div className="card kpi"><span className="label">Points</span><span className="big-number row" style={{ gap: 6 }}><IStar width={26} className="star-live" style={{ color: 'var(--gold)' }} /><CountUp value={points} /></span><Link href="/leaderboard/" className="small">See leaderboard</Link></div>
        <div className="card kpi"><span className="label">Problems solved</span><span className="big-number"><CountUp value={c.problems} /></span><span className="small muted">of {PROBLEMS.length}</span></div>
        <div className="card kpi"><span className="label">Articles read</span><span className="big-number"><CountUp value={c.articles} /></span><span className="small muted">of {ARTICLES.length}</span></div>
      </div>

      <div className="grid two section">
        <div className="card">
          <div className="section-head" style={{ marginBottom: 8 }}><h3 style={{ margin: 0 }}>Today&apos;s plan</h3><Link href="/planner/" className="small">Full plan</Link></div>
          {plan.pace === 'behind' && <div className="callout small" style={{ marginBottom: 10 }}>You&apos;re a little behind. I&apos;ve spread the missed work over the days left.</div>}
          {today ? (
            <>
              <p className="small muted">{formatMinutes(today.minutes)} · {today.entries.length} item{today.entries.length > 1 ? 's' : ''}</p>
              <div className="stack" style={{ gap: 6 }}>
                {today.entries.slice(0, 6).map(e => (
                  <Link key={e.key} href={e.href} className="article-card" style={{ padding: '9px 12px' }}>
                    <span className="ic" style={{ width: 30, height: 30 }}>{e.type === 'article' ? '❏' : e.type === 'quiz' ? '?' : '✓'}</span>
                    <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', fontWeight: 600 }}>{e.title}</span><span className="tiny muted">{e.stepTitle} · {e.minutes} min</span></span>
                  </Link>
                ))}
                {today.entries.length > 6 && <span className="small muted">and {today.entries.length - 6} more</span>}
              </div>
            </>
          ) : (
            <p className="muted"><ICheck width={16} /> Everything in your plan is done. Brilliant.</p>
          )}
        </div>
        <div className="card">
          <div className="section-head" style={{ marginBottom: 8 }}><h3 style={{ margin: 0 }}>You are here</h3><span className="small muted">Step {current.n} of {STEPS.length}</span></div>
          <h2 style={{ marginBottom: 4 }}>{current.title}</h2>
          <p className="small muted">{current.blurb}</p>
          <div className="bar" style={{ margin: '12px 0 6px' }}><span style={{ width: `${(sp.done / sp.total) * 100}%` }} /></div>
          <p className="small muted">{sp.done} of {sp.total} done</p>
          <Link href={`/learn/dsa/#step-${current.n}`} className="btn">Open step {current.n}</Link>
          {nextArticle && <Link href={`/learn/dsa/${nextArticle.slug}/`} className="btn ghost">Read: {nextArticle.title}</Link>}
        </div>
      </div>

      <div className="card section">
        <div className="section-head" style={{ marginBottom: 10 }}><h3 style={{ margin: 0 }}>Activity</h3><Link href="/progress/" className="small">Progress and badges</Link></div>
        <Heatmap activity={state.activity} />
      </div>

      <div className="section">
        <div className="section-head"><h2>Your modules</h2><Link href="/learn/" className="small">All modules</Link></div>
        <div className="grid three">
          {mods.slice(0, 6).map(m => (
            <Link key={m.id} href={m.status === 'live' ? `/learn/${m.id}/` : '/learn/'} className="card hover" style={{ color: 'var(--text)', textDecoration: 'none' }}>
              <div className="row between"><strong>{m.name}</strong>{m.status === 'live' ? <span className="badge green">Live</span> : <span className="badge">Soon</span>}</div>
              <p className="small muted" style={{ margin: '6px 0 0' }}>{m.blurb}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}
