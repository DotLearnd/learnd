'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import hljs from 'highlight.js/lib/core';
import python from 'highlight.js/lib/languages/python';
import {
  KIND_LABEL, QUIZ_LENGTH, TIER_LABEL, pickNext, scorePlacement,
  type PlacementAnswer, type PlacementQuestion, type PlacementResult, type TreeNode, type Visual,
} from '@/lib/placement';

if (!hljs.getLanguage('python')) hljs.registerLanguage('python', python);

/** Code from our own question bank, highlighted (hljs escapes the text it is given). */
function Code({ code }: { code: string }) {
  const html = useMemo(() => hljs.highlight(code, { language: 'python' }).value, [code]);
  return <pre className="code pq-code"><code className="hljs language-python" dangerouslySetInnerHTML={{ __html: html }} /></pre>;
}

interface Point { x: number; y: number }

/** Places a binary tree on a grid: x is the inorder position, y the depth. */
function layoutTree(root: TreeNode): { nodes: (Point & { v: number })[]; edges: [Point, Point][]; cols: number; rows: number } {
  const pos = new Map<TreeNode, Point>();
  let cols = 0;
  let rows = 0;
  const place = (n: TreeNode | undefined, depth: number): void => {
    if (!n) return;
    place(n.l, depth + 1);
    pos.set(n, { x: cols++, y: depth });
    rows = Math.max(rows, depth + 1);
    place(n.r, depth + 1);
  };
  place(root, 0);
  const nodes: (Point & { v: number })[] = [];
  const edges: [Point, Point][] = [];
  const walk = (n: TreeNode): void => {
    nodes.push({ v: n.v, ...pos.get(n)! });
    for (const c of [n.l, n.r]) if (c) { edges.push([pos.get(n)!, pos.get(c)!]); walk(c); }
  };
  walk(root);
  return { nodes, edges, cols, rows };
}

function Picture({ visual }: { visual: Visual }) {
  if (visual.type === 'array') {
    return (
      <div className="pq-visual" role="img" aria-label={visual.alt}>
        <div className="cells" aria-hidden="true">
          {visual.values.map((v, i) => (
            <div className="cell-wrap" key={i} style={{ ['--i' as string]: i }}>
              <div className="cell pq-pop">{v}</div>
              <div className="cell-idx">{i}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (visual.type === 'stack') {
    return (
      <div className="pq-visual pq-stack" role="img" aria-label={visual.alt}>
        <span className="tiny faint" aria-hidden="true">top</span>
        <div className="stack-box" aria-hidden="true">
          {[...visual.values].reverse().map((v, i) => <div className="cell pq-pop" key={i} style={{ ['--i' as string]: i }}>{v}</div>)}
        </div>
      </div>
    );
  }
  const { nodes, edges, cols, rows } = layoutTree(visual.root);
  const gx = 52, gy = 56, r = 18, pad = 24;
  const px = (x: number) => pad + x * gx;
  const py = (y: number) => pad + y * gy;
  return (
    <div className="pq-visual" role="img" aria-label={visual.alt}>
      <svg className="pq-tree" viewBox={`0 0 ${pad * 2 + (cols - 1) * gx} ${pad * 2 + (rows - 1) * gy}`} aria-hidden="true" focusable="false">
        {edges.map(([a, b], i) => <line key={i} x1={px(a.x)} y1={py(a.y)} x2={px(b.x)} y2={py(b.y)} />)}
        {nodes.map((n, i) => (
          <g key={n.v} className="pq-node" style={{ ['--i' as string]: i }}>
            <circle cx={px(n.x)} cy={py(n.y)} r={r} />
            <text x={px(n.x)} y={py(n.y)}>{n.v}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function Pips({ tier }: { tier: number }) {
  return <span className="pq-pips" aria-hidden="true">{[1, 2, 3].map(t => <i key={t} className={t <= tier ? 'on' : ''} />)}</span>;
}

/**
 * The adaptive placement quiz: one question at a time, feedback after each answer, then
 * onFinish with the weighted result. Keys: 1 to 4 pick an option, Enter goes on.
 */
export function PlacementQuiz({ onFinish }: { onFinish: (result: PlacementResult) => void }) {
  const [history, setHistory] = useState<PlacementAnswer[]>([]);
  const [current, setCurrent] = useState<PlacementQuestion | null>(() => pickNext([]));
  /** Index of the chosen option, -1 for "not sure", null before an answer. */
  const [picked, setPicked] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);
  const nextRef = useRef<HTMLButtonElement>(null);
  const qRef = useRef<HTMLParagraphElement>(null);
  const shownId = useRef(current?.id);

  const answered = picked !== null;
  const number = history.length + (answered ? 0 : 1);
  const isLast = answered && !pickNext(history);

  const choose = (k: number) => {
    if (!current || answered) return;
    const correct = k === current.answer;
    setPicked(k);
    setHistory(h => [...h, { id: current.id, correct }]);
    setStreak(s => (correct ? s + 1 : 0));
  };

  const goOn = () => {
    if (!answered) return;
    const q = pickNext(history);
    if (!q) {
      onFinish(scorePlacement(history));
      return;
    }
    setCurrent(q);
    setPicked(null);
  };

  // Move focus with the flow: to Next after an answer, back to the question after Next.
  useEffect(() => {
    if (answered) nextRef.current?.focus({ preventScroll: true });
  }, [answered]);
  useEffect(() => {
    if (!current || current.id === shownId.current) return;
    shownId.current = current.id;
    qRef.current?.focus({ preventScroll: true });
  }, [current]);

  // Keyboard: 1-4 pick an option, Enter goes on (unless a button or field has focus, which handles Enter itself).
  const keys = useRef({ choose, goOn });
  keys.current = { choose, goOn };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (/^[1-9]$/.test(e.key)) {
        const k = Number(e.key) - 1;
        if (current && k < current.options.length) keys.current.choose(k);
      } else if (e.key === 'Enter' && !(t && /^(BUTTON|A)$/.test(t.tagName))) {
        e.preventDefault();
        keys.current.goOn();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [current]);

  if (!current) return null;
  const q = current;
  const right = picked === q.answer;
  const progress = (history.length / QUIZ_LENGTH) * 100;
  const qId = `pq-q-${q.id}`;

  return (
    <div className="quiz placement" data-qid={q.id}>
      <div className="row between pq-top">
        <span className="small muted">Question {number} of {QUIZ_LENGTH}</span>
        <span className="pq-meta">
          {streak >= 2 && <span className="badge green pq-streak" key={streak}>{streak} in a row</span>}
          <span className="badge pq-tier" key={q.tier} title="Difficulty">
            <Pips tier={q.tier} /><span>{TIER_LABEL[q.tier]}</span>
          </span>
        </span>
      </div>
      <div className="bar thin pq-bar" role="progressbar" aria-label="Placement progress" aria-valuemin={0} aria-valuemax={QUIZ_LENGTH} aria-valuenow={history.length}>
        <span style={{ width: `${progress}%` }} />
      </div>

      <div className="pq-card" key={q.id}>
        <span className="pq-kind">{KIND_LABEL[q.kind]}</span>
        <p className="q" id={qId} ref={qRef} tabIndex={-1}>{q.q}</p>
        {q.code && <Code code={q.code} />}
        {q.visual && <Picture visual={q.visual} />}

        <div role="group" aria-labelledby={qId} className="pq-options">
          {q.options.map((o, k) => {
            const cls = !answered ? '' : k === q.answer ? 'right' : k === picked ? 'wrong' : 'dim';
            return (
              <button
                key={k}
                type="button"
                className={`option ${cls}`}
                aria-pressed={picked === k}
                disabled={answered}
                onClick={() => choose(k)}
                style={{ ['--i' as string]: k }}
              >
                <span className="key" aria-hidden="true">{k + 1}</span>
                <span className={q.mono ? 'pq-mono' : undefined}>{o}</span>
                {answered && k === q.answer && <span className="sr-only"> (right answer)</span>}
                {answered && k === picked && k !== q.answer && <span className="sr-only"> (your answer)</span>}
              </button>
            );
          })}
        </div>
        {!answered && <button type="button" className="btn ghost sm pq-unsure" onClick={() => choose(-1)}>Not sure, show me</button>}
      </div>

      <div aria-live="polite" className="pq-live">
        {answered && (
          <div className={`explain pq-feedback ${right ? 'is-right' : 'is-wrong'}`} key={q.id}>
            <strong>{right ? 'Correct.' : picked === -1 ? 'No problem.' : 'Not quite.'}</strong>{' '}
            {!right && <>The answer is <span className={q.mono ? 'pq-mono' : undefined}>{q.options[q.answer]}</span>. </>}
            {q.why}
          </div>
        )}
      </div>
      {answered && (
        <div className="row between pq-next">
          <button type="button" ref={nextRef} className="btn primary" onClick={goOn}>{isLast ? 'See my result' : 'Next question'}</button>
          <span className="tiny faint hide-sm" aria-hidden="true">Enter</span>
        </div>
      )}
      <p className="tiny faint pq-help">Press 1 to {q.options.length} to answer, then Enter for the next question.</p>
    </div>
  );
}
