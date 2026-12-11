'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getViz } from '@/lib/viz';
import type { Frame, Panel, GraphPanel, ListPanel } from '@/lib/viz/types';
import { IPlay, IPause } from './icons';

const CELL = 46;

export function Visualizer({ id }: { id: string }) {
  const def = getViz(id);
  const [input, setInput] = useState(def?.defaultInput || '');
  const [applied, setApplied] = useState(def?.defaultInput || '');
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const { frames, error } = useMemo((): { frames: Frame[]; error: string } => {
    if (!def) return { frames: [], error: 'Unknown visualizer' };
    try {
      return { frames: def.run(applied), error: '' };
    } catch (e) {
      return { frames: [], error: (e as Error).message };
    }
  }, [def, applied]);

  useEffect(() => setI(0), [frames]);
  useEffect(() => {
    if (timer.current) clearInterval(timer.current);
    if (!playing) return;
    timer.current = setInterval(() => {
      setI(k => {
        if (k >= frames.length - 1) {
          setPlaying(false);
          return k;
        }
        return k + 1;
      });
    }, 1300 / speed);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [playing, speed, frames.length]);

  if (!def) return null;
  const frame = frames[Math.min(i, frames.length - 1)];
  const last = frames.length - 1;

  const onKey = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).tagName === 'INPUT') return;
    if (e.key === 'ArrowRight') { setI(k => Math.min(last, k + 1)); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { setI(k => Math.max(0, k - 1)); e.preventDefault(); }
  };

  return (
    <figure className="viz" onKeyDown={onKey} tabIndex={-1} aria-label={`Visualizer: ${def.title}`}>
      <div className="viz-head">
        <span className="tag">Visualize</span>
        <h4>{def.title}</h4>
      </div>
      {def.inputLabel && (
        <form className="viz-input" onSubmit={e => { e.preventDefault(); setPlaying(false); setApplied(input); }}>
          <label htmlFor={`vi-${id}`}>{def.inputLabel}</label>
          <input type="text" id={`vi-${id}`} value={input} onChange={e => setInput(e.target.value)} spellCheck={false} />
          <button className="btn sm" type="submit">Use this</button>
          {applied !== def.defaultInput && (
            <button className="btn sm ghost" type="button" onClick={() => { setInput(def.defaultInput!); setApplied(def.defaultInput!); }}>Reset</button>
          )}
        </form>
      )}
      {error ? (
        <p className="viz-error" role="alert">{error}</p>
      ) : frame ? (
        <>
          <div className="viz-stage">
            {frame.panels.map((p, k) => <PanelView key={k} panel={p} />)}
          </div>
          <div className="viz-note" key={i} aria-live="polite">{frame.note}</div>
        </>
      ) : null}
      <div className="viz-controls">
        <button className="btn sm" onClick={() => { setPlaying(false); setI(0); }} disabled={i === 0}>Start</button>
        <button className="btn sm" onClick={() => setI(k => Math.max(0, k - 1))} disabled={i === 0} aria-label="Previous step">Prev</button>
        <button className="btn sm primary" onClick={() => setI(k => Math.min(last, k + 1))} disabled={i >= last} aria-label="Next step">Next</button>
        <button className="btn sm" onClick={() => { if (i >= last) setI(0); setPlaying(p => !p); }} aria-label={playing ? 'Pause' : 'Play'} disabled={!frames.length}>
          {playing ? <IPause width={14} /> : <IPlay width={14} />} {playing ? 'Pause' : 'Play'}
        </button>
        <div className="seg" role="group" aria-label="Speed">
          {[0.5, 1, 2].map(s => (
            <button key={s} aria-pressed={speed === s} onClick={() => setSpeed(s)}>{s}×</button>
          ))}
        </div>
        <input className="viz-scrub" type="range" min={0} max={Math.max(0, last)} value={i} onChange={e => setI(Number(e.target.value))} aria-label="Step" />
        <span className="count">Step {Math.min(i + 1, frames.length)} of {frames.length}</span>
      </div>
    </figure>
  );
}

function PanelView({ panel }: { panel: Panel }) {
  switch (panel.kind) {
    case 'array':
      return (
        <div>
          {panel.label && <div className="panel-label">{panel.label}</div>}
          <div className="cells" style={{ paddingBottom: panel.pointers?.length ? 30 : 4 }}>
            {panel.cells.map((c, k) => (
              <div className="cell-wrap" key={k}>
                <div className={`cell s-${panel.states?.[k] || 'normal'}`}>{c}</div>
                {panel.indices && <div className="cell-idx">{k}</div>}
              </div>
            ))}
            {groupPointers(panel.pointers || []).map(g => (
              <div key={g.names} className={`ptr tone-${g.tone || 'gold'}`} style={{ transform: `translateX(${g.index * CELL}px)` }}>{g.names}</div>
            ))}
          </div>
        </div>
      );
    case 'vars':
      return (
        <div className="vars">
          {Object.entries(panel.vars).map(([k, v]) => <span className="var" key={k}>{k} = <b>{String(v)}</b></span>)}
        </div>
      );
    case 'chips':
      return (
        <div>
          <div className="panel-label">{panel.label}</div>
          <div className="chips">
            {panel.items.length ? panel.items.map((c, k) => <span key={k + c.text} className={`cell s-${c.state || 'normal'}`}>{c.text}</span>) : <span className="faint small">{panel.empty || 'empty'}</span>}
          </div>
        </div>
      );
    case 'stack':
      return (
        <div>
          <div className="panel-label">{panel.label}{panel.hint ? <span className="faint"> · {panel.hint}</span> : null}</div>
          <div className="stack-box">
            {panel.items.length ? panel.items.map((t, k) => <div key={`${panel.items.length - k}-${t}`} className="cell">{t}</div>) : <span className="faint small" style={{ padding: '6px 4px' }}>empty</span>}
          </div>
        </div>
      );
    case 'grid':
      return (
        <div style={{ overflowX: 'auto' }}>
          {panel.label && <div className="panel-label">{panel.label}</div>}
          <table className="grid-viz">
            {panel.colHeaders && (
              <thead><tr>{panel.rowHeaders && <th />}{panel.colHeaders.map((h, k) => <th key={k}>{h}</th>)}</tr></thead>
            )}
            <tbody>
              {panel.cells.map((row, r) => (
                <tr key={r}>
                  {panel.rowHeaders && <th style={{ textAlign: 'right' }}>{panel.rowHeaders[r]}</th>}
                  {row.map((c, k) => <td key={k}><div className={`cell s-${c.state || 'normal'}`}>{c.text}</div></td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'graph':
      return <GraphView panel={panel} />;
    case 'list':
      return <ListView panel={panel} />;
  }
}

function groupPointers(ps: { name: string; index: number; tone?: string }[]) {
  const by = new Map<number, { names: string; index: number; tone?: string }>();
  for (const p of ps) {
    const g = by.get(p.index);
    if (g) g.names += ', ' + p.name;
    else by.set(p.index, { names: p.name, index: p.index, tone: p.tone });
  }
  return [...by.values()];
}

function GraphView({ panel }: { panel: GraphPanel }) {
  const W = 600;
  const H = panel.height || 240;
  const R = 19;
  const pos = Object.fromEntries(panel.nodes.map(n => [n.id, { x: 24 + n.x * (W - 48), y: 20 + n.y * (H - 40) }]));
  return (
    <div>
      {panel.label && <div className="panel-label">{panel.label}</div>}
      <svg className="graph-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={panel.label || 'diagram'}>
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 10 5 0 10z" className="arrowhead" />
          </marker>
        </defs>
        {panel.edges.map((e, k) => {
          const a = pos[e.from], b = pos[e.to];
          if (!a || !b) return null;
          const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
          const x1 = a.x + (dx / len) * R, y1 = a.y + (dy / len) * R;
          const x2 = b.x - (dx / len) * (R + (e.directed ? 3 : 0)), y2 = b.y - (dy / len) * (R + (e.directed ? 3 : 0));
          return <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} className={e.state === 'dim' ? 'edge-dim' : ''} markerEnd={e.directed ? 'url(#arrow)' : undefined} />;
        })}
        {panel.nodes.map(n => (
          <g key={n.id} className={`node n-${n.state || 'normal'}`} style={{ transform: `translate(${pos[n.id].x}px, ${pos[n.id].y}px)` }}>
            <circle r={R} />
            <text>{n.label}</text>
            {n.sub && <text className="sub" y={R + 11}>{n.sub}</text>}
          </g>
        ))}
      </svg>
    </div>
  );
}

function ListView({ panel }: { panel: ListPanel }) {
  const GAP = 86;
  const W = Math.max(320, panel.nodes.length * GAP + 40);
  const H = 150;
  const y = 62;
  const x = (k: number) => 40 + k * GAP;
  return (
    <div style={{ overflowX: 'auto' }}>
      <svg className="graph-svg list-svg" viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: W }} role="img" aria-label="Linked list">
        <defs>
          <marker id="arrow-g" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 10 5 0 10z" className="arrowhead gold" />
          </marker>
        </defs>
        {panel.next.map((to, k) => {
          if (to === null) return <text key={'n' + k} x={x(k)} y={y - 36} className="sub">→ null</text>;
          const forward = to > k;
          const x1 = x(k) + (forward ? 22 : -22), x2 = x(to) + (forward ? -24 : 24);
          const curve = forward ? 0 : 34;
          return <path key={'e' + k} d={`M${x1} ${y} C ${x1} ${y - curve}, ${x2} ${y - curve}, ${x2} ${y}`} markerEnd="url(#arrow-g)" />;
        })}
        {panel.nodes.map((v, k) => (
          <g key={k} className={`node n-${panel.states?.[k] || 'normal'}`} style={{ transform: `translate(${x(k)}px, ${y}px)` }}>
            <circle r={21} />
            <text>{v}</text>
          </g>
        ))}
        {panel.pointers.map((p, k) =>
          p.index === null ? (
            <text key={p.name} x={20 + k * 70} y={H - 8} className="sub" style={{ textAnchor: 'start' }}>{p.name} = null</text>
          ) : (
            <text key={p.name} className="sub" style={{ fill: `var(--${p.tone === 'blue' ? 'blue' : p.tone === 'green' ? 'green' : 'gold-ink'})`, fontWeight: 700, fontSize: 12, transform: `translate(${x(p.index)}px, ${y + 36 + 14 * panel.pointers.filter((q, j) => j < k && q.index === p.index).length}px)`, transition: 'transform .35s' }}>▲ {p.name}</text>
          ),
        )}
      </svg>
    </div>
  );
}
