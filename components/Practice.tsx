'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useStore } from './Store';
import { STEPS, ARTICLES, TAG_LABEL, keyFor } from '@/lib/dsa';
import { ProblemRow } from './ProblemRow';

export function Practice() {
  const { ready, isDone } = useStore();
  const [q, setQ] = useState('');
  const [diff, setDiff] = useState('all');
  const [tag, setTag] = useState('all');
  const [step, setStep] = useState('all');
  const [status, setStatus] = useState('all');
  const articleFor = useMemo(() => {
    const m: Record<string, { slug: string; title: string }> = {};
    for (const a of ARTICLES) for (const k of a.problems) if (!m[k]) m[k] = { slug: a.slug, title: a.title };
    return m;
  }, []);

  const rows = STEPS.flatMap(s => s.items.filter(i => i.kind === 'problem').map(i => ({ s, i })))
    .filter(({ s, i }) =>
      (step === 'all' || String(s.n) === step) &&
      (diff === 'all' || i.difficulty === diff) &&
      (tag === 'all' || (i.tags || []).includes(tag)) &&
      (!q || i.title.toLowerCase().includes(q.toLowerCase())) &&
      (status === 'all' || (ready && (status === 'done') === isDone(keyFor.item(i.key)))));
  const solved = rows.filter(r => ready && isDone(keyFor.item(r.i.key))).length;

  return (
    <div className="page">
      <h1 style={{ marginBottom: 4 }}>Practice</h1>
      <p className="muted">Every problem in the path. Solve it on LeetCode, then tick it here. Points: Easy 10, Medium 20, Hard 30.</p>
      <p className="small muted" style={{ marginTop: -6 }}>Want to write and test code right here? Try the <Link href="/code/">Python exercises</Link>: they run in your browser and check your answer.</p>
      <div className="filters">
        <input type="search" placeholder="Search problems" value={q} onChange={e => setQ(e.target.value)} aria-label="Search problems" />
        <select value={diff} onChange={e => setDiff(e.target.value)} aria-label="Difficulty"><option value="all">All levels</option><option>Easy</option><option>Medium</option><option>Hard</option></select>
        <select value={tag} onChange={e => setTag(e.target.value)} aria-label="List"><option value="all">All lists</option>{Object.entries(TAG_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select value={step} onChange={e => setStep(e.target.value)} aria-label="Step"><option value="all">All steps</option>{STEPS.map(s => <option key={s.n} value={s.n}>{s.n}. {s.title}</option>)}</select>
        <div className="seg">{['all', 'todo', 'done'].map(v => <button key={v} aria-pressed={status === v} onClick={() => setStatus(v)}>{v === 'all' ? 'All' : v === 'todo' ? 'To do' : 'Done'}</button>)}</div>
      </div>
      <p className="small muted">{rows.length} problems · {solved} solved</p>
      <div className="card" style={{ padding: '6px 12px' }}>
        {rows.length === 0 ? <div className="empty" style={{ margin: 12 }}>No problems match. Try clearing a filter.</div> :
          rows.map(({ i }) => <ProblemRow key={i.key} item={i} article={articleFor[i.key]} />)}
      </div>
    </div>
  );
}
