'use client';
import { useState } from 'react';

export interface Q { q: string; options: string[]; answer: number; why: string; code?: string }

/** One question at a time; shows the explanation after each answer and the score at the end. */
export function Quiz({ questions, onFinish, title, doneLabel = 'Try again' }: { questions: Q[]; onFinish?: (score: number, of: number) => void; title?: string; doneLabel?: string }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const q = questions[i];

  if (!questions.length) return null;
  if (finished) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <div className="quiz" style={{ textAlign: 'center' }}>
        <div className="ring" style={{ ['--p' as any]: pct, margin: '6px auto 12px', width: 84, height: 84 }}><span style={{ width: 68, height: 68, fontSize: '1rem' }}>{score}/{questions.length}</span></div>
        <h3>{pct === 100 ? 'Perfect score!' : pct >= 60 ? 'Nicely done.' : 'Good start.'}</h3>
        <p className="muted">{pct === 100 ? 'You know this topic well.' : 'Read the explanations again, then have another go whenever you like.'}</p>
        <button className="btn" onClick={() => { setI(0); setPicked(null); setScore(0); setFinished(false); }}>{doneLabel}</button>
      </div>
    );
  }

  const choose = (k: number) => {
    if (picked !== null) return;
    setPicked(k);
    if (k === q.answer) setScore(s => s + 1);
  };
  const next = () => {
    if (i + 1 >= questions.length) {
      const final = score;
      setFinished(true);
      onFinish?.(final, questions.length);
    } else {
      setI(i + 1);
      setPicked(null);
    }
  };

  return (
    <div className="quiz">
      <div className="row between" style={{ marginBottom: 10 }}>
        <span className="badge gold">{title || 'Quiz'}</span>
        <span className="small muted">Question {i + 1} of {questions.length}</span>
      </div>
      <div className="bar" style={{ marginBottom: 16 }}><span style={{ width: `${(i / questions.length) * 100}%` }} /></div>
      <div className="q" key={i}>{q.q}</div>
      {q.code && <pre className="code"><code>{q.code}</code></pre>}
      {q.options.map((o, k) => {
        const cls = picked === null ? '' : k === q.answer ? 'right' : k === picked ? 'wrong' : '';
        return (
          <button key={k} className={`option ${cls}`} onClick={() => choose(k)} disabled={picked !== null}>
            <span className="key">{String.fromCharCode(65 + k)}</span>
            <span>{o}</span>
          </button>
        );
      })}
      {picked !== null && (
        <>
          <div className="explain"><strong>{picked === q.answer ? 'Correct. ' : 'Not quite. '}</strong>{q.why}</div>
          <button className="btn primary" onClick={next}>{i + 1 >= questions.length ? 'See my score' : 'Next question'}</button>
        </>
      )}
    </div>
  );
}
