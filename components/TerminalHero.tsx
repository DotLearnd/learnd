'use client';
import { useEffect, useState } from 'react';

// The home page's moving terminal: the two-pointer code types itself, then the pointers walk the array.
type Tok = [cls: '' | 'k' | 'f' | 'c' | 'n', text: string];
const CODE: Tok[] = [
  ['k', 'def'], ['', ' '], ['f', 'two_sum'], ['', '(a, target):\n    l, r = '], ['n', '0'], ['', ', len(a) - '], ['n', '1'], ['', '\n    '],
  ['k', 'while'], ['', ' l < r:\n        s = a[l] + a[r]\n        '],
  ['k', 'if'], ['', ' s == target: '], ['k', 'return'], ['', ' l, r\n        '],
  ['c', '# too small? move l right'], ['', '\n        '], ['k', 'if'], ['', ' s < target: l += '], ['n', '1'], ['', '\n        '], ['k', 'else'], ['', ': r -= '], ['n', '1'],
];
const TOTAL = CODE.reduce((n, [, t]) => n + t.length, 0);
const ARR = [1, 3, 4, 6, 8, 11];
const TARGET = 10;

function trace() {
  const out: { l: number; r: number; s: number; msg: string }[] = [];
  let l = 0, r = ARR.length - 1;
  while (l < r) {
    const s = ARR[l] + ARR[r];
    out.push({ l, r, s, msg: s === TARGET ? 'found it' : s < TARGET ? 'too small, move l' : 'too big, move r' });
    if (s === TARGET) break;
    if (s < TARGET) l++; else r--;
  }
  return out;
}
const STEPS = trace();

export function TerminalHero() {
  const [chars, setChars] = useState(TOTAL);
  const [step, setStep] = useState(-1);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setStep(STEPS.length - 1); return; }
    setChars(0);
    let c = 0, s = -1, pause = 0;
    const t = setInterval(() => {
      if (c < TOTAL) { c = Math.min(TOTAL, c + 2); setChars(c); return; }
      if (pause > 0) { pause--; return; }
      s = s + 1 >= STEPS.length ? -1 : s + 1;
      setStep(s);
      pause = s === STEPS.length - 1 ? 70 : s === -1 ? 14 : 30;
    }, 30);
    return () => clearInterval(t);
  }, []);

  let left = chars;
  const cur = step >= 0 ? STEPS[step] : null;
  return (
    <div className="term" aria-hidden="true">
      <div className="term-head"><i /><i /><i /><span>two_pointers.py</span></div>
      <pre className="term-code">
        {CODE.map(([cls, text], k) => {
          if (left <= 0) return null;
          const part = text.slice(0, left);
          left -= text.length;
          return cls ? <span key={k} className={`t-${cls}`}>{part}</span> : <span key={k}>{part}</span>;
        })}
        <span className="caret" />
      </pre>
      <div className="term-arr">
        {ARR.map((v, k) => (
          <span key={k} className={cur && (k === cur.l || k === cur.r) ? (cur.s === TARGET ? 'hit' : 'on') : ''}>
            {v}
            {cur && k === cur.l && <em>l</em>}
            {cur && k === cur.r && <em>r</em>}
          </span>
        ))}
      </div>
      <div className="term-log">
        <span className="faint">$</span> {cur ? <>a[{cur.l}] + a[{cur.r}] = {cur.s} <b className={cur.s === TARGET ? 'ok' : ''}>{cur.msg}</b></> : <>target = {TARGET}</>}
      </div>
    </div>
  );
}
