'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { STEPS, START_STEP, LEVEL_LABEL, stepArticles, keyFor, ARTICLES, PROBLEMS, type Step } from '@/lib/dsa';
import { stepProgress } from '@/lib/progress';
import { useStore } from './Store';
import { ProblemRow } from './ProblemRow';
import { IChevron, IBook, ICheck } from './icons';
import { saveAllOffline } from './ServiceWorker';

export function DsaPath() {
  const { ready, state, isDone } = useStore();
  const level = state.profile.level;
  const start = START_STEP[level || 'beginner'];
  // The step to work on: the first unfinished step at or after the learner's start.
  const current = STEPS.find(s => s.n >= start && stepProgress(state, s.n).done < s.items.length)?.n ?? start;
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [offline, setOffline] = useState('');

  useEffect(() => {
    if (!ready) return;
    const go = (first: boolean) => {
      const hash = /^#step-(\d+)$/.exec(window.location.hash);
      const n = hash ? Number(hash[1]) : current;
      setOpen(o => (first ? new Set([n]) : new Set([...o, n])));
      if (hash) setTimeout(() => document.getElementById(`step-${n}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    };
    go(true);
    const onHash = () => go(false);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (n: number) => setOpen(o => { const x = new Set(o); x.has(n) ? x.delete(n) : x.add(n); return x; });
  const doneItems = STEPS.reduce((a, s) => a + stepProgress(state, s.n).done, 0);
  const totalItems = STEPS.reduce((a, s) => a + s.items.length, 0);
  const readCount = ARTICLES.filter(a => isDone(keyFor.article(a.slug))).length;

  const download = async () => {
    setOffline('Saving…');
    try {
      const n = await saveAllOffline(['/learn/dsa/', ...ARTICLES.map(a => `/learn/dsa/${a.slug}/`)]);
      setOffline(`Saved ${n} pages. You can read them without internet.`);
    } catch (e) {
      setOffline((e as Error).message);
    }
  };

  return (
    <div className="page">
      <div className="row between wrap" style={{ alignItems: 'flex-end', marginBottom: 20 }}>
        <div>
          <div className="small gold" style={{ fontWeight: 650 }}>Module · Live</div>
          <h1 style={{ marginBottom: 6 }}>Data structures and algorithms</h1>
          <p className="muted" style={{ margin: 0, maxWidth: '62ch' }}>
            {STEPS.length} steps from Big-O to dynamic programming. Read the article, watch the visualizer, take the quiz, then solve the problems on LeetCode and tick them off here.
          </p>
        </div>
        <div className="row">
          <button className="btn sm" onClick={download} title="Download every article for offline reading">Save for offline</button>
        </div>
      </div>
      {offline && <p className="small muted" role="status">{offline}</p>}

      <div className="grid four" style={{ marginBottom: 24 }}>
        <div className="card kpi"><span className="label">Items done</span><span className="big-number">{doneItems}<span className="faint" style={{ fontSize: '1rem' }}> / {totalItems}</span></span><div className="bar"><span style={{ width: `${(doneItems / totalItems) * 100}%` }} /></div></div>
        <div className="card kpi"><span className="label">Articles read</span><span className="big-number">{readCount}<span className="faint" style={{ fontSize: '1rem' }}> / {ARTICLES.length}</span></span><div className="bar"><span style={{ width: `${(readCount / ARTICLES.length) * 100}%` }} /></div></div>
        <div className="card kpi"><span className="label">Problems</span><span className="big-number">{PROBLEMS.length}</span><span className="small muted">to practise</span></div>
        <div className="card kpi"><span className="label">Your level</span><span className="big-number" style={{ fontSize: '1.4rem' }}>{level ? LEVEL_LABEL[level] : 'Not placed'}</span>{level ? <span className="small muted">Starting at step {start}</span> : <Link href="/start/" className="small">Take the placement quiz</Link>}</div>
      </div>

      {start > 1 && (
        <div className="callout plain small" style={{ marginBottom: 16 }}>
          Your placement put you at step {start}. Steps 1 to {start - 1} stay open if you want to review.
        </div>
      )}

      {STEPS.map(step => (
        <StepCard key={step.n} step={step} open={open.has(step.n)} onToggle={() => toggle(step.n)} current={ready && step.n === current} review={step.n < start} />
      ))}
    </div>
  );
}

function StepCard({ step, open, onToggle, current, review }: { step: Step; open: boolean; onToggle: () => void; current: boolean; review: boolean }) {
  const { state, isDone } = useStore();
  const { done, total } = stepProgress(state, step.n);
  const arts = stepArticles(step);
  const complete = total > 0 && done === total;
  const [filter, setFilter] = useState<'all' | 'todo'>('all');
  const items = step.items.filter(i => filter === 'all' || !isDone(keyFor.item(i.key)));
  return (
    <section id={`step-${step.n}`} className={`step ${open ? 'open' : ''} ${current ? 'current' : ''} ${complete ? 'complete' : ''}`}>
      <button className="step-head" onClick={onToggle} aria-expanded={open}>
        <span className="step-num">{complete ? <ICheck width={18} /> : step.n}</span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span className="row wrap" style={{ gap: 8 }}>
            <strong>{step.title}</strong>
            {current && <span className="badge gold">You are here</span>}
            {review && <span className="badge">Review</span>}
          </span>
          <span className="small muted" style={{ display: 'block' }}>{step.blurb}</span>
        </span>
        <span className="hide-sm" style={{ width: 120 }}>
          <span className="small muted" style={{ display: 'block', textAlign: 'right' }}>{done}/{total}</span>
          <span className="bar" style={{ display: 'block' }}><span style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></span>
        </span>
        <IChevron width={18} className="chev" />
      </button>
      {open && (
        <div className="step-body">
          {arts.length > 0 && (
            <>
              <div className="group-title">Learn</div>
              <div className="grid two">
                {arts.map(a => {
                  const read = isDone(keyFor.article(a.slug));
                  const q = state.done[keyFor.quiz(a.slug)];
                  return (
                    <Link key={a.slug} href={`/learn/dsa/${a.slug}/`} className={`article-card ${read ? 'read' : ''}`}>
                      <span className="ic">{read ? <ICheck width={18} /> : <IBook width={18} />}</span>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <strong style={{ display: 'block' }}>{a.title}</strong>
                        <span className="small muted">{a.minutes} min · {a.viz.length ? `${a.viz.length} visualizer${a.viz.length > 1 ? 's' : ''} · ` : ''}{q ? `quiz ${q.score}/${q.of}` : 'quiz'}</span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            </>
          )}
          <div className="row between" style={{ marginTop: 6 }}>
            <div className="group-title">Practice</div>
            <div className="seg" role="group" aria-label="Show">
              <button aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>All</button>
              <button aria-pressed={filter === 'todo'} onClick={() => setFilter('todo')}>To do</button>
            </div>
          </div>
          {items.length ? items.map(i => <ProblemRow key={i.key} item={i} />) : <p className="muted small">Everything in this step is done.</p>}
        </div>
      )}
    </section>
  );
}
