'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Segment, Heading } from '@/lib/markdown';
import { keyFor, LEVEL_LABEL, POINTS, type ArticleMeta, type PathItem } from '@/lib/dsa';
import { CodeTabs } from './CodeTabs';
import { Visualizer } from './Visualizer';
import { Quiz, type Q } from './Quiz';
import { ProblemRow } from './ProblemRow';
import { useStore } from './Store';

export function ArticleView(props: {
  meta: ArticleMeta;
  segments: Segment[];
  headings: Heading[];
  quiz: Q[];
  step: { n: number; title: string } | null;
  prev: { slug: string; title: string } | null;
  next: { slug: string; title: string } | null;
  problems: PathItem[];
}) {
  const { meta, segments, headings, quiz, step, prev, next, problems } = props;
  const { isDone, markDone, toggle, state } = useStore();
  const readKey = keyFor.article(meta.slug);
  const read = isDone(readKey);
  const quizEntry = state.done[keyFor.quiz(meta.slug)];
  const [active, setActive] = useState('');

  // Highlight the section being read in the table of contents.
  useEffect(() => {
    const ids = [...headings.map(h => h.id), 'quiz'];
    let raf = 0;
    const update = () => {
      raf = 0;
      let cur = ids[0] || '';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 110) cur = id;
      }
      setActive(cur);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); if (raf) cancelAnimationFrame(raf); };
  }, [headings]);

  return (
    <div className="page">
      <div className="article-layout">
        <article>
          <nav className="small muted" style={{ marginBottom: 14 }}>
            <Link href="/learn/dsa/">DSA path</Link>
            {step && <> <span className="faint">/</span> <Link href={`/learn/dsa/#step-${step.n}`}>Step {step.n}: {step.title}</Link></>}
          </nav>
          <h1>{meta.title}</h1>
          <p className="muted" style={{ fontSize: '1.08rem' }}>{meta.summary}</p>
          <div className="row wrap" style={{ marginBottom: 26 }}>
            <span className="badge gold">{LEVEL_LABEL[meta.level]}</span>
            <span className="badge">{meta.minutes} min read</span>
            {meta.viz.length > 0 && <span className="badge blue">{meta.viz.length} visualizer{meta.viz.length > 1 ? 's' : ''}</span>}
            {quiz.length > 0 && <span className="badge">{quiz.length}-question quiz</span>}
            {read && <span className="badge green">Read</span>}
          </div>
          <div className="prose">
            {segments.map((s, k) =>
              s.kind === 'html' ? <div key={k} dangerouslySetInnerHTML={{ __html: s.html }} /> :
              s.kind === 'code' ? <CodeTabs key={k} blocks={s.blocks} /> :
              <Visualizer key={k} id={s.id} />,
            )}
          </div>

          <div className="card" style={{ marginTop: 30, display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 220 }}>
              <strong>{read ? 'You have read this article.' : 'Finished reading?'}</strong>
              <div className="small muted">{read ? 'It counts toward your streak and your plan.' : `Mark it as read for ${POINTS.article} points.`}</div>
            </div>
            <button className={`btn ${read ? '' : 'primary'}`} onClick={() => toggle(readKey, POINTS.article)}>{read ? 'Mark as unread' : 'Mark as read'}</button>
          </div>

          {quiz.length > 0 && (
            <section className="section" id="quiz" style={{ scrollMarginTop: 80 }}>
              <div className="section-head">
                <h2>Check yourself</h2>
                {quizEntry && <span className="small muted">Best score: {quizEntry.score}/{quizEntry.of}</span>}
              </div>
              <Quiz
                questions={quiz}
                title={`${quiz.length} questions`}
                onFinish={(score, of) => {
                  const prevBest = quizEntry?.score ?? 0;
                  markDone(keyFor.quiz(meta.slug), { score, of }, Math.max(0, score - prevBest) * POINTS.quizCorrect || undefined);
                  if (!read && score >= Math.ceil(of * 0.6)) markDone(readKey, {}, POINTS.article);
                }}
              />
            </section>
          )}

          {problems.length > 0 && (
            <section className="section">
              <div className="section-head"><h2>Practice these</h2><span className="small muted">Solve on LeetCode, then tick them off</span></div>
              <div className="card" style={{ padding: '6px 14px' }}>
                {problems.map(p => <ProblemRow key={p.key} item={p} />)}
              </div>
            </section>
          )}

          <div className="row between wrap" style={{ marginTop: 34 }}>
            {prev ? <Link className="btn" href={`/learn/dsa/${prev.slug}/`}>← {prev.title}</Link> : <span />}
            {next && <Link className="btn primary" href={`/learn/dsa/${next.slug}/`}>Next: {next.title} →</Link>}
          </div>
        </article>
        <aside className="toc" aria-label="On this page">
          <div className="small faint" style={{ marginBottom: 8, fontWeight: 650 }}>On this page</div>
          {headings.map(h => (
            <a key={h.id} href={`#${h.id}`} className={`d${h.depth}`} style={active === h.id ? { color: 'var(--gold-ink)', borderColor: 'var(--gold)' } : undefined}>{h.text}</a>
          ))}
          {quiz.length > 0 && <a href="#quiz" className="d2" style={active === 'quiz' ? { color: 'var(--gold-ink)', borderColor: 'var(--gold)' } : undefined}>Quiz</a>}
        </aside>
      </div>
    </div>
  );
}
