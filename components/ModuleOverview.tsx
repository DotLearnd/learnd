'use client';
// The overview page of one subject module: sections in reading order with each
// article's level, time, quiz and read/quiz ticks, progress bars, a "Start here" link
// suited to the reader's level, offline saving and the roles that use the module.
import Link from 'next/link';
import { ExtraContent } from './ExtraContent';
import { useState } from 'react';
import { useStore } from './Store';
import { moduleContent, moduleArticles, moduleKey, moduleProgress, startArticle } from '@/lib/modules';
import { moduleInfo, rolesUsing } from '@/lib/catalog';
import { LEVEL_LABEL } from '@/lib/dsa';
import type { DoneEntry } from '@/lib/progress';
import { saveAllOffline } from './ServiceWorker';
import { IBook, ICheck } from './icons';

function slugish(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function pct(a: number, b: number) {
  return b ? Math.round((a / b) * 100) : 0;
}

export function ModuleOverview({ id }: { id: string }) {
  const { ready, state } = useStore();
  const [offline, setOffline] = useState('');
  const content = moduleContent(id);
  const info = moduleInfo(id);
  if (!content) return null;
  const all = moduleArticles(id);
  const done: Record<string, DoneEntry> = ready ? state.done : {};
  const total = moduleProgress(done, id);
  const start = startArticle(done, id, ready ? state.profile.level : null);
  const roles = rolesUsing(id);
  const minutes = all.reduce((a, b) => a + b.minutes, 0);
  const finished = total.total > 0 && total.read === total.total;

  const download = async () => {
    setOffline('Saving…');
    try {
      const n = await saveAllOffline([`/learn/${id}/`, ...all.map(a => `/learn/${id}/${a.slug}/`)]);
      setOffline(`Saved ${n} pages. You can read them without internet.`);
    } catch (e) {
      setOffline((e as Error).message);
    }
  };

  return (
    <div className="page">
      <nav className="small muted" style={{ marginBottom: 14 }} aria-label="Breadcrumb">
        <Link href="/learn/">Learn</Link> <span className="faint">/</span> <span>{info.short}</span>
      </nav>
      <div className="mod-head">
        <div>
          <div className="small gold" style={{ fontWeight: 650 }}>Module · Live</div>
          <h1 style={{ marginBottom: 6 }}>{info.name}</h1>
          {info.blurb && <p className="muted" style={{ margin: 0, maxWidth: '62ch' }}>{info.blurb}</p>}
        </div>
        <button className="btn sm" onClick={download} title="Download every article in this module for offline reading">Save for offline</button>
      </div>
      {offline && <p className="small muted" role="status">{offline}</p>}

      <div className="grid four" style={{ marginBottom: 18 }}>
        <div className="card kpi">
          <span className="label">Articles read</span>
          <span className="big-number">{total.read}<span className="faint" style={{ fontSize: '1rem' }}> / {total.total}</span></span>
          <div className="bar" role="progressbar" aria-valuenow={pct(total.read, total.total)} aria-valuemin={0} aria-valuemax={100} aria-label="Module progress"><span style={{ width: `${pct(total.read, total.total)}%` }} /></div>
        </div>
        <div className="card kpi">
          <span className="label">Quizzes taken</span>
          <span className="big-number">{total.quizzes}<span className="faint" style={{ fontSize: '1rem' }}> / {total.quizTotal}</span></span>
          <div className="bar"><span style={{ width: `${pct(total.quizzes, total.quizTotal)}%` }} /></div>
        </div>
        <div className="card kpi"><span className="label">Sections</span><span className="big-number">{content.sections.length}</span><span className="small muted">in reading order</span></div>
        <div className="card kpi"><span className="label">Reading time</span><span className="big-number">{Math.max(1, Math.round(minutes / 60))} h</span><span className="small muted">about {minutes} min</span></div>
      </div>

      {start && (
        <div className="card start-here" style={{ marginBottom: 8 }}>
          <div style={{ flex: 1, minWidth: 220 }}>
            <div className="label">{finished ? 'All read · read again' : total.read ? 'Continue' : 'Start here'}</div>
            <strong style={{ display: 'block', fontSize: '1.05rem' }}>{start.title}</strong>
            <span className="small muted">{start.sectionTitle} · {LEVEL_LABEL[start.level]} · {start.minutes} min</span>
          </div>
          <Link className="btn primary" href={`/learn/${id}/${start.slug}/`}>{finished ? 'Read again' : total.read ? 'Continue reading' : 'Start reading'} →</Link>
        </div>
      )}

      {content.sections.map((s, k) => {
        const sp = moduleProgress(done, id, s.articles);
        return (
          <section key={s.title + k} className="mod-section" id={`section-${slugish(s.title)}`} style={{ scrollMarginTop: 80 }}>
            <div className="mod-section-head">
              <h2>{s.title}</h2>
              <span className="small muted">{sp.read}/{sp.total} read</span>
              <div className="bar" role="progressbar" aria-valuenow={pct(sp.read, sp.total)} aria-valuemin={0} aria-valuemax={100} aria-label={`${s.title} progress`}><span style={{ width: `${pct(sp.read, sp.total)}%` }} /></div>
            </div>
            {s.blurb && <p className="small muted" style={{ marginTop: 0 }}>{s.blurb}</p>}
            <div className="stack" style={{ gap: 8 }}>
              {s.articles.map(a => {
                const read = !!done[moduleKey.article(id, a.slug)];
                const q = done[moduleKey.quiz(id, a.slug)];
                return (
                  <Link key={a.slug} href={`/learn/${id}/${a.slug}/`} className={`article-card mod-article ${read ? 'read' : ''}`}>
                    <span className="ic">{read ? <ICheck width={18} /> : <IBook width={18} />}</span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <strong style={{ display: 'block' }}>{a.title}</strong>
                      {a.summary && <span className="small muted" style={{ display: 'block' }}>{a.summary}</span>}
                      <span className="meta">
                        <span className={`badge ${a.level === 'advanced' ? 'red' : a.level === 'intermediate' ? 'gold' : 'green'}`}>{LEVEL_LABEL[a.level]}</span>
                        <span className="badge">{a.minutes} min</span>
                        {a.quiz > 0 && <span className="badge">{a.quiz}-question quiz</span>}
                        {a.diagrams > 0 && <span className="badge blue">{a.diagrams} diagram{a.diagrams > 1 ? 's' : ''}</span>}
                      </span>
                    </span>
                    <span className="ticks" aria-label={`${read ? 'Read' : 'Not read'}${a.quiz ? q ? `, quiz ${q.score} of ${q.of}` : ', quiz not taken' : ''}`}>
                      <span className={`tick ${read ? 'on' : ''}`}>{read ? '✓' : '·'} read</span>
                      {a.quiz > 0 && <span className={`tick ${q ? 'on' : ''}`}>{q ? `✓ ${q.score}/${q.of}` : '· quiz'}</span>}
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}

      <ExtraContent moduleId={id} />

      {roles.length > 0 && (
        <section className="section card">
          <h3>Roles that use this module</h3>
          <div className="role-chips">
            {roles.map(r => <Link key={r.id} href={`/learn/?role=${r.id}`} className="link-chip">{r.name}</Link>)}
          </div>
        </section>
      )}
    </div>
  );
}
