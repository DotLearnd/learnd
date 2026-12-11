'use client';
import Link from 'next/link';
import { useStore } from './Store';
import { counts, stepProgress } from '@/lib/progress';
import { ARTICLES, PROBLEMS, STEPS } from '@/lib/dsa';
import { Heatmap, Badges } from './ProgressBits';
import { CountUp } from './Motion';
import { MODULE_CONTENT, allModuleArticles, moduleProgress } from '@/lib/modules';
import { moduleInfo } from '@/lib/catalog';

const QUIZ_TOTAL = ARTICLES.filter(a => a.quiz).length + allModuleArticles.filter(a => a.quiz).length;

export function ProgressPage() {
  const { ready, state, points, streak, longest, badges } = useStore();
  if (!ready) return <div className="page"><div className="skeleton" style={{ height: 300 }} /></div>;
  const c = counts(state);
  const byDiff = (d: string) => PROBLEMS.filter(p => p.difficulty === d);
  const solvedOf = (d: string) => byDiff(d).filter(p => state.done[`p:${p.key}`]).length;
  const earned = badges.filter(b => b.earned).length;
  return (
    <div className="page">
      <div className="section-head">
        <div><h1 style={{ marginBottom: 4 }}>Progress</h1><p className="muted" style={{ margin: 0 }}>Everything you&apos;ve done, in one place.</p></div>
        {state.profile.handle && state.profile.isPublic && <Link className="btn" href={`/u/?h=${state.profile.handle}`}>View my public profile</Link>}
      </div>
      <div className="grid four">
        <div className="card kpi"><span className="label">Points</span><span className="big-number"><CountUp value={points} /></span></div>
        <div className="card kpi"><span className="label">Streak</span><span className="big-number"><CountUp value={streak} /></span><span className="small muted">Longest {longest}</span></div>
        <div className="card kpi"><span className="label">Problems</span><span className="big-number"><CountUp value={c.problems} /></span><span className="small muted">of {PROBLEMS.length}</span></div>
        <div className="card kpi"><span className="label">Quizzes taken</span><span className="big-number"><CountUp value={c.quizzes} /></span><span className="small muted">of {QUIZ_TOTAL}</span></div>
      </div>
      <div className="card section"><h3>Activity, last 26 weeks</h3><Heatmap activity={state.activity} /></div>
      <div className="grid two section">
        <div className="card">
          <h3>By difficulty</h3>
          {(['Easy', 'Medium', 'Hard'] as const).map(d => {
            const n = solvedOf(d), t = byDiff(d).length;
            return (
              <div key={d} style={{ marginBottom: 12 }}>
                <div className="row between small"><span className={`diff-${d}`}>{d}</span><span className="muted">{n} / {t}</span></div>
                <div className="bar"><span style={{ width: `${t ? (n / t) * 100 : 0}%` }} /></div>
              </div>
            );
          })}
        </div>
        <div className="card">
          <h3>By step</h3>
          <div className="stack" style={{ gap: 8, maxHeight: 340, overflowY: 'auto' }}>
            {STEPS.map(s => {
              const sp = stepProgress(state, s.n);
              return (
                <Link key={s.id} href={`/learn/dsa/#step-${s.n}`} style={{ color: 'var(--text)' }}>
                  <div className="row between small"><span>{s.n}. {s.title}</span><span className="muted">{sp.done}/{sp.total}</span></div>
                  <div className="bar thin"><span style={{ width: `${(sp.done / sp.total) * 100}%` }} /></div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
      {MODULE_CONTENT.length > 0 && (
        <div className="card section">
          <div className="section-head" style={{ marginBottom: 10 }}><h3 style={{ margin: 0 }}>By subject</h3><span className="small muted">{c.moduleArticles} of {allModuleArticles.length} articles read</span></div>
          <div className="grid two">
            {MODULE_CONTENT.map(m => {
              const mp = moduleProgress(state.done, m.id);
              return (
                <Link key={m.id} href={`/learn/${m.id}/`} style={{ color: 'var(--text)' }}>
                  <div className="row between small"><span>{moduleInfo(m.id).name}</span><span className="muted">{mp.read}/{mp.total} · quizzes {mp.quizzes}/{mp.quizTotal}</span></div>
                  <div className="bar thin"><span style={{ width: `${mp.total ? (mp.read / mp.total) * 100 : 0}%` }} /></div>
                </Link>
              );
            })}
          </div>
        </div>
      )}
      <div className="section">
        <div className="section-head"><h2>Badges</h2><span className="small muted">{earned} of {badges.length} earned</span></div>
        <Badges badges={badges} />
      </div>
    </div>
  );
}
