'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useStore } from './Store';
import { MODULES, ROLES, modulesFor } from '@/lib/catalog';

export function LearnHome() {
  const { ready, state } = useStore();
  const mine = ready ? state.profile.roles : [];
  const [role, setRole] = useState<string | null>(null);
  const chosen = role ?? (mine[0] || null);
  const shown = chosen ? modulesFor([chosen]) : MODULES;
  const mineIds = new Set(ready && state.profile.onboarded ? modulesFor(state.profile.roles, state.profile.extraModules).map(m => m.id) : []);
  return (
    <div className="page">
      <h1 style={{ marginBottom: 4 }}>Learn</h1>
      <p className="muted">Every subject is written once and shared by the roles that need it. Pick a role to see its subjects.</p>
      <div className="chip-select" style={{ margin: '16px 0 22px' }}>
        <button aria-pressed={chosen === null} onClick={() => setRole('')}>All subjects</button>
        {ROLES.map(r => <button key={r.id} aria-pressed={chosen === r.id} onClick={() => setRole(r.id)}>{r.name}</button>)}
      </div>
      <div className="grid three">
        {(role === '' ? MODULES : shown).map(m => {
          const live = m.status === 'live';
          const body = (
            <>
              <div className="row between"><strong>{m.name}</strong>{live ? <span className="badge green">Live</span> : <span className="badge">Coming in stage {m.stage}</span>}</div>
              <p className="small muted" style={{ margin: '8px 0 0' }}>{m.blurb}</p>
              {mineIds.has(m.id) && <p className="tiny gold" style={{ margin: '8px 0 0' }}>In your plan</p>}
            </>
          );
          return live
            ? <Link key={m.id} href={`/learn/${m.id}/`} className="card hover module-card" style={{ color: 'var(--text)' }}>{body}</Link>
            : <div key={m.id} className="card module-card" style={{ opacity: 0.75 }}>{body}</div>;
        })}
      </div>
    </div>
  );
}
