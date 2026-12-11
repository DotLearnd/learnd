'use client';
// Client-side search over every article (DSA and subject modules) and company guide.
// Arrow keys move through the results, Enter opens one, "/" focuses the box.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, Fragment } from 'react';

export interface SearchEntry {
  group: string;
  title: string;
  summary: string;
  href: string | null;
  meta?: string;
}

function norm(s: string) {
  return s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');
}

/** Every word of the query must appear in the title or summary; title hits rank first. */
export function searchEntries(entries: SearchEntry[], query: string): SearchEntry[] {
  const words = norm(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const scored: { e: SearchEntry; score: number; i: number }[] = [];
  entries.forEach((e, i) => {
    const t = norm(e.title);
    const hay = t + ' ' + norm(e.summary) + ' ' + norm(e.group) + ' ' + norm(e.meta || '');
    if (!words.every(w => hay.includes(w))) return;
    let score = 0;
    for (const w of words) score += t.startsWith(w) ? 4 : t.includes(w) ? 2 : 0;
    scored.push({ e, score, i });
  });
  return scored.sort((a, b) => b.score - a.score || a.i - b.i).map(x => x.e);
}

function Highlight({ text, words }: { text: string; words: string[] }) {
  if (!words.length) return <>{text}</>;
  const re = new RegExp(`(${words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  return <>{text.split(re).map((part, k) => (k % 2 ? <mark key={k}>{part}</mark> : <Fragment key={k}>{part}</Fragment>))}</>;
}

export function SearchView({ entries }: { entries: SearchEntry[] }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get('q');
    if (initial) setQ(initial);
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement !== input.current) { e.preventDefault(); input.current?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const results = useMemo(() => searchEntries(entries, q), [entries, q]);
  const words = useMemo(() => norm(q).split(/\s+/).filter(Boolean), [q]);
  // Group in first-hit order, keeping each result's overall position for keyboard selection.
  const groups = useMemo(() => {
    const map = new Map<string, { e: SearchEntry; n: number }[]>();
    results.forEach((e, n) => {
      if (!map.has(e.group)) map.set(e.group, []);
      map.get(e.group)!.push({ e, n });
    });
    return [...map.entries()];
  }, [results]);
  const order = groups.flatMap(([, list]) => list);

  useEffect(() => setSel(0), [q]);
  useEffect(() => {
    document.getElementById(`hit-${sel}`)?.scrollIntoView({ block: 'nearest' });
  }, [sel]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { setSel(s => Math.min(order.length - 1, s + 1)); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { setSel(s => Math.max(0, s - 1)); e.preventDefault(); }
    else if (e.key === 'Enter') {
      const hit = order[sel]?.e;
      if (hit?.href) { router.push(hit.href); e.preventDefault(); }
    } else if (e.key === 'Escape') setQ('');
  };

  const subjects = new Set(entries.filter(e => e.group !== 'Companies').map(e => e.group)).size;
  return (
    <div className="page narrow">
      <h1 style={{ marginBottom: 4 }}>Search</h1>
      <p className="muted" style={{ margin: 0 }}>{entries.length} articles and guides across {subjects} subject{subjects === 1 ? '' : 's'}. Use ↑ ↓ to move and Enter to open.</p>
      <div className="search-box" role="search">
        <span className="prompt-sign" aria-hidden="true">$</span>
        <input
          ref={input}
          type="search"
          value={q}
          onChange={e => setQ(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="binary search, indexes, TLS, Amazon…"
          aria-label="Search articles and companies"
          aria-controls="search-results"
          aria-activedescendant={order.length ? `hit-${sel}` : undefined}
          autoComplete="off"
          spellCheck={false}
        />
      </div>
      <div id="search-results" role="listbox" aria-label="Results">
        {q.trim() === '' ? (
          <p className="small muted">Type to search titles and summaries. Press / from anywhere on this page to jump back here.</p>
        ) : results.length === 0 ? (
          <div className="empty">Nothing matches “{q}”. Try a shorter word.</div>
        ) : (
          groups.map(([group, list]) => (
            <section key={group} className="search-group">
              <h2>{group} <span className="faint">({list.length})</span></h2>
              {list.map(({ e }) => {
                const n = order.findIndex(o => o.e === e);
                const body = (
                  <>
                    <strong><Highlight text={e.title} words={words} /></strong>
                    {e.summary && <span className="s"><Highlight text={e.summary} words={words} /></span>}
                    {e.meta && <span className="tiny faint">{e.meta}</span>}
                  </>
                );
                const cls = `search-hit${n === sel ? ' sel' : ''}`;
                return e.href ? (
                  <Link key={e.href} id={`hit-${n}`} href={e.href} className={cls} role="option" aria-selected={n === sel} onMouseEnter={() => setSel(n)}>{body}</Link>
                ) : (
                  <div key={e.title} id={`hit-${n}`} className={cls} role="option" aria-selected={n === sel}>{body}</div>
                );
              })}
            </section>
          ))
        )}
      </div>
    </div>
  );
}
