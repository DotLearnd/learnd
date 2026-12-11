'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useStore } from './Store';
import { IBuilding, ISearch } from './icons';
import { COMPANY_GROUPS, type Company } from '@/lib/catalog';
import type { CompanyMeta } from '@/lib/companies';

const ORDER: Company['group'][] = ['big-tech', 'product-india', 'services'];

function Card({ c, target }: { c: CompanyMeta; target: boolean }) {
  return (
    <Link href={`/companies/${c.id}/`} className="card hover company-card">
      <div className="row" style={{ gap: 12 }}>
        <div className="company-logo sm" aria-hidden="true">{c.name.slice(0, 1)}</div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="row" style={{ gap: 8 }}>
            <strong className="company-name">{c.name}</strong>
            {target && <span className="badge gold">Target</span>}
          </div>
          <div className="tiny faint">{c.hasGuide ? (c.roles.length ? c.roles.slice(0, 3).join(' · ') : COMPANY_GROUPS[c.group]) : 'Guide coming soon'}</div>
        </div>
      </div>
      {c.summary && <p className="small muted company-summary">{c.summary}</p>}
    </Link>
  );
}

export function CompaniesList({ companies }: { companies: CompanyMeta[] }) {
  const { state, ready } = useStore();
  const [q, setQ] = useState('');
  const targets = ready ? state.profile.companies : [];
  const match = (c: CompanyMeta) => {
    const s = q.trim().toLowerCase();
    if (!s) return true;
    return [c.name, c.summary, c.groupLabel, ...c.roles].join(' ').toLowerCase().includes(s);
  };
  const shown = companies.filter(match);
  const mine = shown.filter(c => targets.includes(c.id));
  const guides = companies.filter(c => c.hasGuide).length;

  return (
    <div className="page">
      <h1 className="row" style={{ gap: 12 }}><IBuilding width={28} height={28} /> Company guides</h1>
      <p className="muted" style={{ maxWidth: '64ch' }}>
        How hiring works at {companies.length} companies, from big tech to India&apos;s product and service companies, with interview experiences shared by learners. {guides < companies.length ? `${guides} guides are ready; more are on the way.` : ''}
      </p>
      <div className="filters">
        <label className="company-search">
          <ISearch width={16} height={16} aria-hidden="true" />
          <span className="sr-only">Search companies</span>
          <input type="search" placeholder="Search companies or roles" value={q} onChange={e => setQ(e.target.value)} />
        </label>
        {!targets.length && ready && <span className="small muted">Tip: pick target companies in <Link href="/settings/">Settings</Link> to see them first.</span>}
      </div>

      {mine.length > 0 && (
        <section className="section" style={{ marginTop: 18 }}>
          <div className="group-title">Your target companies</div>
          <div className="grid three">{mine.map(c => <Card key={c.id} c={c} target />)}</div>
        </section>
      )}
      {ORDER.map(g => {
        const list = shown.filter(c => c.group === g && !targets.includes(c.id));
        if (!list.length) return null;
        return (
          <section key={g} className="section" style={{ marginTop: 24 }}>
            <div className="group-title">{COMPANY_GROUPS[g]}</div>
            <div className="grid three">{list.map(c => <Card key={c.id} c={c} target={false} />)}</div>
          </section>
        );
      })}
      {shown.length === 0 && <div className="empty">No company matches &ldquo;{q}&rdquo;.</div>}
    </div>
  );
}

/** "Add to my targets" toggle on a company page. */
export function CompanyTarget({ id }: { id: string }) {
  const { state, ready, setProfile, toast } = useStore();
  if (!ready) return null;
  const on = state.profile.companies.includes(id);
  return (
    <button
      className={`btn sm ${on ? '' : 'primary'}`}
      aria-pressed={on}
      onClick={() => {
        setProfile({ companies: on ? state.profile.companies.filter(c => c !== id) : [...state.profile.companies, id] });
        toast(on ? 'Removed from your target companies' : 'Added to your target companies');
      }}
    >
      {on ? '✓ Target company' : '+ Add to my targets'}
    </button>
  );
}
