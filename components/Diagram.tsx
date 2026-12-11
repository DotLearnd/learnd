'use client';
// Animated players for the two diagram blocks in theory articles (see lib/diagram.ts).
// SeqDiagram draws one message per step between actor lifelines; FlowDiagram lights up
// one edge per step between boxes. Both are SVG, scale to the page width, use the
// theme's CSS variables and skip the motion when the reader prefers reduced motion.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { SeqDiagram as SeqData, FlowDiagram as FlowData } from '@/lib/diagram';
import { IPlay, IPause } from './icons';

export function Diagram({ diagram, initialStep }: { diagram: SeqData | FlowData; initialStep?: number }) {
  return diagram.kind === 'seq' ? <SeqDiagram data={diagram} initialStep={initialStep} /> : <FlowDiagram data={diagram} initialStep={initialStep} />;
}

// ---------- shared player ----------

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const on = () => setReduced(mq.matches);
    on();
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  return reduced;
}

/** 0 → 1 over `ms` each time `key` changes (or looping, for the flow packet). */
function useTween(key: unknown, ms: number, off: boolean, loop = false) {
  const [t, setT] = useState(1);
  useEffect(() => {
    if (off) { setT(1); return; }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const k = (now - start) / ms;
      if (loop) { setT(k % 1); raf = requestAnimationFrame(tick); return; }
      setT(Math.min(1, k));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    setT(0);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [key, ms, off, loop]);
  return t;
}

/** Step state shared by both players: 0 is the start, 1..total are the steps. */
function usePlayer(total: number, initial = 0) {
  const [i, setI] = useState(Math.max(0, Math.min(total, initial)));
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setI(k => {
        if (k >= total) { setPlaying(false); return k; }
        return k + 1;
      });
    }, 1700);
    return () => clearInterval(id);
  }, [playing, total]);
  useEffect(() => { if (playing && i >= total) setPlaying(false); }, [i, total, playing]);
  return {
    i,
    playing,
    next: () => setI(k => Math.min(total, k + 1)),
    back: () => setI(k => Math.max(0, k - 1)),
    reset: () => { setPlaying(false); setI(0); },
    toggle: () => { if (i >= total) setI(0); setPlaying(p => !p); },
    stop: () => setPlaying(false),
  };
}

function Frame(props: {
  kind: string;
  title: string;
  total: number;
  player: ReturnType<typeof usePlayer>;
  minWidth: number;
  caption: ReactNode;
  children: ReactNode;
}) {
  const { kind, title, total, player, minWidth, caption, children } = props;
  const { i, playing } = player;
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') { player.stop(); player.next(); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { player.stop(); player.back(); e.preventDefault(); }
    else if (e.key === 'Home') { player.reset(); e.preventDefault(); }
  };
  return (
    <figure className={`viz diagram diagram-${kind}`} tabIndex={0} onKeyDown={onKey} aria-label={`${kind === 'seq' ? 'Sequence diagram' : 'Flow diagram'}: ${title || 'untitled'}. Use the left and right arrow keys to step.`}>
      <div className="viz-head">
        <span className="tag">{kind === 'seq' ? 'Sequence' : 'Flow'}</span>
        <h4>{title || (kind === 'seq' ? 'Sequence diagram' : 'Flow diagram')}</h4>
      </div>
      <div className="diagram-stage">
        <div className="diagram-canvas" style={{ minWidth }}>{children}</div>
      </div>
      <div className="viz-note diagram-note" key={i} aria-live="polite">{caption}</div>
      <div className="viz-controls">
        <button className="btn sm" onClick={() => { player.stop(); player.back(); }} disabled={i === 0} aria-label="Previous step">Back</button>
        <button className="btn sm" onClick={player.toggle} aria-label={playing ? 'Pause' : 'Play'}>
          {playing ? <IPause width={14} /> : <IPlay width={14} />} {playing ? 'Pause' : 'Play'}
        </button>
        <button className="btn sm primary" onClick={() => { player.stop(); player.next(); }} disabled={i >= total} aria-label="Next step">Next</button>
        <button className="btn sm ghost" onClick={player.reset} disabled={i === 0}>Reset</button>
        <span className="count">{i === 0 ? `Start · ${total} step${total === 1 ? '' : 's'}` : `Step ${i} of ${total}`}</span>
      </div>
    </figure>
  );
}

function fit(text: string, chars: number) {
  if (chars < 4) return '';
  return text.length > chars ? text.slice(0, Math.max(1, chars - 1)) + '…' : text;
}

function useMarkerIds() {
  const raw = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return { cur: `dg-cur-${raw}`, past: `dg-past-${raw}`, dim: `dg-dim-${raw}` };
}

function Markers({ ids }: { ids: ReturnType<typeof useMarkerIds> }) {
  return (
    <defs>
      {(['cur', 'past', 'dim'] as const).map(k => (
        <marker key={k} id={ids[k]} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 10 5 0 10z" className={`dg-head dg-head-${k}`} />
        </marker>
      ))}
    </defs>
  );
}

// ---------- sequence diagram ----------

const TOP = 12;
const HEAD = 34;
const ROW = 46;

export function SeqDiagram({ data, initialStep = 0 }: { data: SeqData; initialStep?: number }) {
  const total = data.steps.length;
  const player = usePlayer(total, initialStep);
  const reduced = useReducedMotion();
  const ids = useMarkerIds();
  const { i } = player;
  const t = useTween(i, 750, reduced);

  const n = data.actors.length;
  // Columns widen (up to a point) so most message labels fit between their lifelines.
  const COL = Math.round(Math.min(240, Math.max(140, ...data.steps.map(st => {
    const gap = Math.abs(data.actors.indexOf(st.from) - data.actors.indexOf(st.to));
    return gap ? (st.label.length * 7 + 28) / gap : 0;
  }))));
  const W = n * COL;
  const firstY = TOP + HEAD + 30;
  const H = firstY + total * ROW + 4;
  const x = (a: string) => (data.actors.indexOf(a) + 0.5) * COL;

  const cur = i > 0 ? data.steps[i - 1] : null;
  const caption = cur ? (
    <>
      <span className="diagram-label"><b>{cur.from}</b> {cur.dashed ? '⇠' : '→'} <b>{cur.to}</b>{cur.label ? `: ${cur.label}` : ''}</span>
      {cur.note && <span className="diagram-sub">{cur.note}</span>}
    </>
  ) : (
    <span>{data.intro || 'Press Next or Play to send the first message.'}</span>
  );

  return (
    <Frame kind="seq" title={data.title} total={total} player={player} minWidth={Math.max(300, n * 120)} caption={caption}>
      <svg className="diagram-svg" viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: W * 1.15 }} role="img" aria-label={data.title || 'Sequence diagram'}>
        <Markers ids={ids} />
        {data.actors.map(a => {
          const cx = x(a);
          const active = cur && (cur.from === a || cur.to === a);
          return (
            <g key={a} className={`dg-actor ${active ? 'on' : ''}`}>
              <line className="dg-life" x1={cx} y1={TOP + HEAD} x2={cx} y2={H} />
              <rect x={cx - COL / 2 + 10} y={TOP} width={COL - 20} height={HEAD} rx={4} />
              <text x={cx} y={TOP + HEAD / 2}>{fit(a, 16)}</text>
            </g>
          );
        })}
        {data.steps.slice(0, i).map((s, k) => {
          const y = firstY + k * ROW;
          const isCur = k === i - 1;
          const x1 = x(s.from), x2 = x(s.to);
          const self = s.from === s.to;
          // A step inside one actor loops out to the right (to the left for the last actor).
          const dir = data.actors.indexOf(s.from) === n - 1 && n > 1 ? -1 : 1;
          const loop: [Pt, Pt, Pt, Pt] = [[x1, y - 8], [x1 + dir * 52, y - 8], [x1 + dir * 52, y + 14], [x1 + dir * 4, y + 14]];
          const d = self
            ? `M${loop[0][0]} ${loop[0][1]} C ${loop[1][0]} ${loop[1][1]}, ${loop[2][0]} ${loop[2][1]}, ${loop[3][0]} ${loop[3][1]}`
            : `M${x1 + (x2 > x1 ? 4 : -4)} ${y} L${x2 + (x2 > x1 ? -6 : 6)} ${y}`;
          const span = self ? COL - 50 : Math.abs(x2 - x1) - 16;
          const lx = self ? x1 + dir * 48 : (x1 + x2) / 2;
          const ly = self ? y + 3 : y - 8;
          // the moving dot
          const p = isCur && t < 1 ? (self ? cubic(...loop, t) : [x1 + (x2 - x1) * t, y]) : null;
          return (
            <g key={k} className={`dg-msg ${isCur ? 'cur' : 'past'} ${s.dashed ? 'dashed' : ''}`}>
              <path d={d} pathLength={1} className={isCur && !s.dashed ? 'draw' : ''} markerEnd={`url(#${isCur ? ids.cur : ids.past})`} />
              <text x={lx} y={ly} className="dg-label" style={self ? { textAnchor: dir > 0 ? 'start' : 'end' } : undefined}>{fit(s.label, Math.floor(span / 6.6))}</text>
              {p && <circle className="dg-dot" cx={p[0]} cy={p[1]} r={5} />}
            </g>
          );
        })}
      </svg>
    </Frame>
  );
}

// ---------- flow diagram ----------

const CELL_W = 190;
const CELL_H = 86;
const BOX_W = 140;
const BOX_H = 42;
const PAD = 24;

type Pt = [number, number];

function cubic(a: Pt, b: Pt, c: Pt, d: Pt, t: number): Pt {
  const u = 1 - t;
  return [
    u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
    u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
  ];
}

export function FlowDiagram({ data, initialStep = 0 }: { data: FlowData; initialStep?: number }) {
  const total = data.edges.length;
  const player = usePlayer(total, initialStep);
  const reduced = useReducedMotion();
  const ids = useMarkerIds();
  const { i } = player;
  const packet = useTween(i, 1400, reduced || i === 0, true);

  const perCol: Record<number, number> = {};
  for (const n of data.nodes) perCol[n.col] = (perCol[n.col] || 0) + 1;
  const W = data.cols * CELL_W + PAD;
  const H = data.rows * CELL_H + PAD * 2 + 40; // room below for back edges
  const pos: Record<string, { x: number; y: number }> = {};
  for (const n of data.nodes) {
    const offset = ((data.rows - perCol[n.col]) * CELL_H) / 2;
    pos[n.name] = { x: PAD / 2 + n.col * CELL_W + CELL_W / 2, y: PAD + offset + n.row * CELL_H + CELL_H / 2 };
  }

  // Each edge's curve, as the four control points of a cubic Bézier.
  const nodeOf = new Map(data.nodes.map(n => [n.name, n]));
  const curve = (from: string, to: string, k: number): [Pt, Pt, Pt, Pt] => {
    const a = pos[from], b = pos[to];
    const na = nodeOf.get(from)!, nb = nodeOf.get(to)!;
    if (from === to) {
      const y = a.y - BOX_H / 2;
      return [[a.x - 22, y], [a.x - 40, y - 46], [a.x + 40, y - 46], [a.x + 22, y]];
    }
    if (b.x > a.x) {
      // forward: right side to left side
      const p0: Pt = [a.x + BOX_W / 2, a.y], p3: Pt = [b.x - BOX_W / 2 - 2, b.y];
      const dx = (p3[0] - p0[0]) / 2;
      return [p0, [p0[0] + dx, p0[1]], [p3[0] - dx, p3[1]], p3];
    }
    if (b.x < a.x) {
      // Back edge: curves round above or below the boxes, whichever side is clear.
      const lo = Math.min(na.col, nb.col), hi = Math.max(na.col, nb.col);
      const between = data.nodes.filter(n => n.col >= lo && n.col <= hi).map(n => pos[n.name]);
      const crowd = (up: boolean) =>
        [na, nb].reduce((c, end) => c + data.nodes.filter(n => n.col === end.col && (up ? pos[n.name].y < pos[end.name].y : pos[n.name].y > pos[end.name].y)).length, 0);
      const up = crowd(true) < crowd(false);
      const stagger = (k % 2) * 8;
      const sy = up ? -1 : 1;
      const p0: Pt = [a.x - 18, a.y + (sy * BOX_H) / 2], p3: Pt = [b.x + 18, b.y + (sy * BOX_H) / 2 + sy * 2];
      const level = up
        ? Math.min(...between.map(p => p.y)) - BOX_H / 2 - 26 - stagger
        : Math.max(...between.map(p => p.y)) + BOX_H / 2 + 26 + stagger;
      // pick the control height so the curve's middle sits exactly at `level`
      const c = (level - 0.125 * (p0[1] + p3[1])) / 0.75;
      return [p0, [p0[0], c], [p3[0], c], p3];
    }
    // same column: around the right-hand side
    const down = b.y > a.y;
    const p0: Pt = [a.x + BOX_W / 2, a.y + (down ? 6 : -6)], p3: Pt = [b.x + BOX_W / 2 + 2, b.y + (down ? -6 : 6)];
    return [p0, [p0[0] + 46, p0[1]], [p3[0] + 46, p3[1]], p3];
  };
  const pathOf = (c: [Pt, Pt, Pt, Pt]) => `M${c[0][0]} ${c[0][1]} C ${c[1][0]} ${c[1][1]}, ${c[2][0]} ${c[2][1]}, ${c[3][0]} ${c[3][1]}`;

  const cur = i > 0 ? data.edges[i - 1] : null;
  const curCurve = cur ? curve(cur.from, cur.to, i - 1) : null;
  const mid = curCurve ? cubic(...curCurve, 0.5) : null;
  // Keep the label inside the picture: under the curve when the curve runs along the top.
  const labelDy = mid && mid[1] < 34 ? 6 : -22;
  const dot = curCurve && !reduced ? cubic(...curCurve, packet) : curCurve ? curCurve[3] : null;
  const caption = cur ? (
    <>
      <span className="diagram-label"><b>{cur.from}</b> → <b>{cur.to}</b>{cur.label ? `: ${cur.label}` : ''}</span>
      {cur.note && <span className="diagram-sub">{cur.note}</span>}
    </>
  ) : (
    <span>{data.intro || 'Press Next or Play to follow the flow one hop at a time.'}</span>
  );
  // Draw each distinct hop once in the background; the current one is drawn on top.
  const seen = new Set<string>();
  const doneHops = new Set(data.edges.slice(0, Math.max(0, i - 1)).map(e => `${e.from}\u0000${e.to}`));

  return (
    <Frame kind="flow" title={data.title} total={total} player={player} minWidth={Math.max(300, data.cols * 150)} caption={caption}>
      <svg className="diagram-svg" viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: W * 1.15 }} role="img" aria-label={data.title || 'Flow diagram'}>
        <Markers ids={ids} />
        {data.edges.map((e, k) => {
          const id = `${e.from}\u0000${e.to}`;
          if (seen.has(id)) return null;
          seen.add(id);
          const past = doneHops.has(id);
          return <path key={k} d={pathOf(curve(e.from, e.to, k))} className={`dg-edge ${past ? 'past' : 'dim'}`} markerEnd={`url(#${past ? ids.past : ids.dim})`} />;
        })}
        {data.nodes.map(n => {
          const p = pos[n.name];
          const state = cur && cur.to === n.name ? 'to' : cur && cur.from === n.name ? 'from' : '';
          return (
            <g key={n.name} className={`dg-node ${state}`}>
              <rect x={p.x - BOX_W / 2} y={p.y - BOX_H / 2} width={BOX_W} height={BOX_H} rx={4} />
              <text x={p.x} y={p.y}>{fit(n.name, 18)}</text>
            </g>
          );
        })}
        {curCurve && (
          <g className="dg-edge-cur" key={i}>
            <path d={pathOf(curCurve)} pathLength={1} className="glow" />
            <path d={pathOf(curCurve)} pathLength={1} className="draw" markerEnd={`url(#${ids.cur})`} />
            {dot && <circle className="dg-dot" cx={dot[0]} cy={dot[1]} r={5.5} />}
            {mid && cur?.label && (
              <g className="dg-edge-label">
                <rect x={mid[0] - Math.min(cur.label.length, 26) * 3.4 - 8} y={mid[1] + labelDy} width={Math.min(cur.label.length, 26) * 6.8 + 16} height={20} rx={3} />
                <text x={mid[0]} y={mid[1] + labelDy + 10}>{fit(cur.label, 26)}</text>
              </g>
            )}
          </g>
        )}
      </svg>
    </Frame>
  );
}
