'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from './Store';
import { MODULES, ROLES, modulesFor, roadmapFor, type Module } from '@/lib/catalog';
import { ARTICLES, STEPS } from '@/lib/dsa';
import { moduleArticles, moduleNeighbours, moduleProgress, parseModuleKey, startArticle } from '@/lib/modules';
import { addDays, dayKey, stepProgress, type State } from '@/lib/progress';
import { moduleInfo } from '@/lib/catalog';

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
    <div className="page wide">
      <div className="learn-split">
      <div className="learn-head">
      <h1 style={{ marginBottom: 4 }}>Learn</h1>
      <p className="muted" style={{ margin: 0 }}>Every subject is a course: chapters of short lessons, quizzes, practice and a final test. Courses are shared by the roles that need them. {live.length} of {MODULES.length} courses are live. Pick a role to see its roadmap.</p>
      </div>
      <SidePanel />
      <div className="learn-body">
      <div className="chip-select" style={{ margin: '16px 0 22px' }}>
        <button aria-pressed={chosen === null} onClick={() => setRole('')}>All subjects</button>
        {ROLES.map(r => <button key={r.id} aria-pressed={chosen === r.id} onClick={() => setRole(r.id)} title={r.blurb}>{r.name}</button>)}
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
                    <span className="count">{st.articles} lesson{st.articles === 1 ? '' : 's'}</span>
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
      </div>
    </div>
  );
}

/** Where to pick up reading: the article after the one read most recently. */
function nextUp(state: State): { title: string; where: string; href: string; pct: number } | null {
  let last: { key: string; at: string } | null = null;
  for (const [key, v] of Object.entries(state.done)) {
    if (!key.startsWith('a:')) continue;
    if (!last || v.at > last.at) last = { key, at: v.at };
  }
  if (!last) return null;
  const mod = parseModuleKey(last.key);
  if (mod) {
    const list = moduleArticles(mod.module);
    const { next } = moduleNeighbours(mod.module, mod.slug);
    const n = next || list.find(a => !state.done[`a:${mod.module}/${a.slug}`]);
    if (!n) return null;
    const i = list.findIndex(a => a.slug === n.slug);
    return { title: n.title, where: `${moduleInfo(mod.module).name}, article ${i + 1} of ${list.length}`, href: `/learn/${mod.module}/${n.slug}/`, pct: Math.round((i / list.length) * 100) };
  }
  const slug = last.key.slice(2);
  const i = ARTICLES.findIndex(a => a.slug === slug);
  const n = (i >= 0 ? ARTICLES.slice(i + 1) : ARTICLES).find(a => !state.done[`a:${a.slug}`]) || ARTICLES.find(a => !state.done[`a:${a.slug}`]);
  if (!n) return null;
  const at = ARTICLES.indexOf(n);
  return { title: n.title, where: `DSA, article ${at + 1} of ${ARTICLES.length}`, href: `/learn/dsa/${n.slug}/`, pct: Math.round((at / ARTICLES.length) * 100) };
}

function SidePanel() {
  const { ready, state, points, streak } = useStore();
  if (!ready) return <aside className="learn-side" aria-label="Your reading" />;
  const up = nextUp(state);
  const today = dayKey();
  let week = 0;
  for (let k = 0; k < 7; k++) week += state.activity[addDays(today, -k)] || 0;
  return (
    <aside className="learn-side" aria-label="Your reading">
      <div className="card">
        <div className="side-label">{up ? 'Continue' : 'Start here'}</div>
        {up ? (
          <Link href={up.href} className="side-next">
            <strong>{up.title}</strong>
            <span className="small faint">{up.where}</span>
            <span className="bar thin" style={{ display: 'block', marginTop: 10 }}><span style={{ width: `${up.pct}%` }} /></span>
          </Link>
        ) : (
          <Link href="/learn/dsa/" className="side-next">
            <strong>Data structures and algorithms</strong>
            <span className="small faint">The most asked subject, from Big-O up</span>
          </Link>
        )}
      </div>
      <div className="card side-week">
        <div className="side-label">This week</div>
        <div className="side-row"><span>Things done</span><b className="tnum">{week}</b></div>
        <div className="side-row"><span>Day streak</span><b className="tnum">{streak}</b></div>
        <div className="side-row"><span>Points</span><b className="tnum">{points}</b></div>
        <Link href="/progress/" className="small">See all progress →</Link>
      </div>
    </aside>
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
          <span className="small muted">{role.blurb} Fundamentals first, then the role&apos;s own subjects, then design and interview prep.</span>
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
      {role.focuses && (
        <div className="focus-pick" style={{ marginTop: 14 }}>
          <div className="small" style={{ marginBottom: 6 }}><strong>Pick a focus</strong> <span className="muted">to add its course to your plan, in Settings or when you set up.</span></div>
          <div className="role-chips">
            {role.focuses.map(f => <Link key={f.module} href={`/learn/${f.module}/`} className="link-chip">{f.label}</Link>)}
          </div>
        </div>
      )}
    </section>
  );
}
