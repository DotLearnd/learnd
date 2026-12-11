'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from './Store';
import { MODULES, ROLES, modulesFor, roadmapFor, type Module } from '@/lib/catalog';
import { ARTICLES, STEPS } from '@/lib/dsa';
import { moduleArticles, moduleProgress, startArticle } from '@/lib/modules';
import { stepProgress, type State } from '@/lib/progress';

/** Articles, and done/total (DSA counts path items, other modules count articles read). */
function stats(state: State, m: Module) {
  if (m.id === 'dsa') {
    const total = STEPS.reduce((a, s) => a + s.items.length, 0);
    const done = STEPS.reduce((a, s) => a + stepProgress(state, s.n).done, 0);
    return { articles: ARTICLES.length, done, total, unit: 'items done' };
  }
  const p = moduleProgress(state.done, m.id);
  return { articles: moduleArticles(m.id).length, done: p.read, total: p.total, unit: 'read' };
}

export function LearnHome() {
  const { ready, state } = useStore();
  const mine = ready ? state.profile.roles : [];
  const [role, setRole] = useState<string | null>(null);

  const router = useRouter();
  // A link such as /learn/?role=backend opens that role's roadmap; "/" opens search.
  useEffect(() => {
    const r = new URLSearchParams(window.location.search).get('role');
    if (r && ROLES.some(x => x.id === r)) setRole(r);
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))) return;
      e.preventDefault();
      router.push('/search/');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [router]);

  const chosen = role === '' ? null : role ?? (mine[0] || null);
  const shown = chosen ? modulesFor([chosen]) : MODULES;
  const mineIds = new Set(ready && state.profile.onboarded ? modulesFor(state.profile.roles, state.profile.extraModules).map(m => m.id) : []);
  const live = MODULES.filter(m => m.status === 'live');
  return (
    <div className="page">
      <h1 style={{ marginBottom: 4 }}>Learn</h1>
      <p className="muted" style={{ margin: 0 }}>Every subject is written once and shared by the roles that need it. {live.length} of {MODULES.length} subjects are live. Pick a role to see its roadmap.</p>
      <Link href="/search/" className="search-link" style={{ margin: '16px 0 4px' }} aria-label="Search every article and company guide">
        <span className="gold">$</span> search articles, subjects and companies…<kbd>/</kbd>
      </Link>
      <div className="chip-select" style={{ margin: '16px 0 22px' }}>
        <button aria-pressed={chosen === null} onClick={() => setRole('')}>All subjects</button>
        {ROLES.map(r => <button key={r.id} aria-pressed={chosen === r.id} onClick={() => setRole(r.id)}>{r.name}</button>)}
      </div>

      {chosen && <Roadmap roleId={chosen} />}

      {chosen && <div className="section-head"><h2>Subjects for this role</h2></div>}
      <div className="grid three">
        {shown.map(m => {
          const isLive = m.status === 'live';
          const st = isLive ? stats(state, m) : null;
          const body = (
            <>
              <div className="row between"><strong>{m.name}</strong>{isLive ? <span className="badge green">Live</span> : <span className="badge">Coming in stage {m.stage}</span>}</div>
              <p className="small muted" style={{ margin: '8px 0 0' }}>{m.blurb}</p>
              {st && (
                <>
                  <div className="row between" style={{ marginTop: 10 }}>
                    <span className="count">{st.articles} article{st.articles === 1 ? '' : 's'}</span>
                    {ready && <span className="count">{st.done}/{st.total} {st.unit}</span>}
                  </div>
                  <div className="bar thin" style={{ marginTop: 6 }}><span style={{ width: `${ready && st.total ? (st.done / st.total) * 100 : 0}%` }} /></div>
                </>
              )}
              {mineIds.has(m.id) && <p className="tiny gold" style={{ margin: '8px 0 0' }}>In your plan</p>}
            </>
          );
          return isLive
            ? <Link key={m.id} href={`/learn/${m.id}/`} className="card hover module-card" style={{ color: 'var(--text)' }}>{body}</Link>
            : <div key={m.id} className="card module-card" style={{ opacity: 0.75 }}>{body}</div>;
        })}
      </div>
    </div>
  );
}

/** A role's modules in study order, with progress and a link to start where it makes sense. */
function Roadmap({ roleId }: { roleId: string }) {
  const { ready, state } = useStore();
  const role = ROLES.find(r => r.id === roleId);
  const order = roadmapFor(roleId);
  if (!role || !order.length) return null;
  const rows = order.map(m => {
    const isLive = m.status === 'live';
    const st = isLive ? stats(state, m) : null;
    const complete = ready && !!st && st.total > 0 && st.done >= st.total;
    return { m, isLive, st, complete };
  });
  const next = rows.find(r => r.isLive && !r.complete);
  let startHref: string | null = null;
  if (next) {
    if (next.m.id === 'dsa') startHref = '/learn/dsa/';
    else {
      const a = startArticle(ready ? state.done : {}, next.m.id, ready ? state.profile.level : null);
      startHref = a ? `/learn/${next.m.id}/${a.slug}/` : `/learn/${next.m.id}/`;
    }
  }
  const started = ready && !!next?.st && next.st.done > 0;
  return (
    <section className="card" style={{ marginBottom: 26 }} aria-label={`${role.name} roadmap`}>
      <div className="section-head" style={{ marginBottom: 6, flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ marginBottom: 2 }}>Roadmap: {role.name}</h2>
          <span className="small muted">Fundamentals first, then the role&apos;s own subjects, then design and interview prep.</span>
        </div>
        {startHref && next && <Link href={startHref} className="btn primary sm">{started ? 'Continue' : 'Start'} {next.m.short} →</Link>}
      </div>
      <div className="roadmap">
        {rows.map(({ m, isLive, st, complete }, k) => {
          const isNext = next?.m.id === m.id;
          const cls = `roadmap-step${complete ? ' done' : ''}${isNext ? ' next' : ''}${isLive ? '' : ' soon'}`;
          const inner = (
            <>
              <span className="n">{complete ? '✓' : k + 1}</span>
              <span style={{ minWidth: 0 }}>
                <strong style={{ display: 'block' }}>{m.name}</strong>
                {st ? (
                  <>
                    <span className="small muted">{ready ? `${st.done}/${st.total} ${st.unit}` : `${st.articles} articles`}</span>
                    <span className="bar thin" style={{ display: 'block' }}><span style={{ width: `${ready && st.total ? (st.done / st.total) * 100 : 0}%` }} /></span>
                  </>
                ) : <span className="small muted">Being written</span>}
              </span>
              <span className="small gold nowrap">{isLive ? (complete ? 'Done' : isNext ? 'Up next' : 'Open') : ''}</span>
            </>
          );
          return isLive
            ? <Link key={m.id} href={`/learn/${m.id}/`} className={cls}>{inner}</Link>
            : <div key={m.id} className={cls}>{inner}</div>;
        })}
      </div>
    </section>
  );
}
