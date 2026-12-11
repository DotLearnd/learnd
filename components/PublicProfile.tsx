'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useStore } from './Store';
import { cloudEnabled, fetchPublicProfile } from '@/lib/supabase';
import { badges as badgesOf, emptyState, streaks, points as pointsOf, counts, type State } from '@/lib/progress';
import { LEVEL_LABEL, PROBLEMS } from '@/lib/dsa';
import { ROLES } from '@/lib/catalog';
import { Heatmap, Badges } from './ProgressBits';

export function PublicProfile() {
  const h = (useSearchParams().get('h') || '').toLowerCase();
  const { state: mine, ready } = useStore();
  const [remote, setRemote] = useState<{ name: string; handle: string; state: State } | null | 'missing'>(null);
  const isMe = ready && h && mine.profile.handle === h;

  useEffect(() => {
    if (!h || isMe || !cloudEnabled) return;
    fetchPublicProfile(h).then(r => {
      if (!r) return setRemote('missing');
      const s = emptyState();
      s.profile = { ...s.profile, name: r.profile.display_name || r.profile.handle, handle: r.profile.handle, roles: r.profile.roles || [], level: r.profile.level };
      for (const d of r.progress) s.done[d.item_key] = { at: d.done_at, ...(d.score != null ? { score: d.score, of: d.max_score } : {}) };
      for (const a of r.activity) s.activity[a.day] = a.count;
      setRemote({ name: s.profile.name, handle: r.profile.handle, state: s });
    }).catch(() => setRemote('missing'));
  }, [h, isMe]);

  if (!ready) return <div className="page"><div className="skeleton" style={{ height: 240 }} /></div>;
  if (!h) return <div className="page"><div className="empty">No profile named. Profiles live at /u/?h=handle.</div></div>;
  const data = isMe ? { name: mine.profile.name, handle: mine.profile.handle, state: mine } : remote && remote !== 'missing' ? remote : null;
  if (!data) {
    if (!cloudEnabled || remote === 'missing') return <div className="page"><div className="empty">I couldn&apos;t find a public profile called @{h}.</div></div>;
    return <div className="page"><div className="skeleton" style={{ height: 240 }} /></div>;
  }
  const s = data.state;
  const st = streaks(s.activity);
  const c = counts(s);
  const roleNames = s.profile.roles.map(r => ROLES.find(x => x.id === r)?.name).filter(Boolean);
  const share = typeof window !== 'undefined' ? window.location.href : '';
  return (
    <div className="page">
      <div className="card profile-head">
        <div className="avatar">{(data.name || data.handle).slice(0, 1).toUpperCase()}</div>
        <div style={{ flex: 1 }}>
          <h1 style={{ margin: 0 }}>{data.name}</h1>
          <p className="muted" style={{ margin: '2px 0 0' }}>@{data.handle}{s.profile.level ? ` · ${LEVEL_LABEL[s.profile.level]}` : ''}{roleNames.length ? ` · ${roleNames.join(', ')}` : ''}</p>
        </div>
        {isMe && <button className="btn" onClick={() => navigator.clipboard?.writeText(share)}>Copy link</button>}
      </div>
      {isMe && !mine.profile.isPublic && <div className="callout small section">This is your profile. It&apos;s private right now, so only you see it. Turn it public in <Link href="/settings/">Settings</Link>.</div>}
      <div className="grid four section">
        <div className="card kpi"><span className="label">Points</span><span className="big-number">{pointsOf(s)}</span></div>
        <div className="card kpi"><span className="label">Streak</span><span className="big-number">{st.current}</span><span className="small muted">Longest {st.longest}</span></div>
        <div className="card kpi"><span className="label">Solved</span><span className="big-number">{c.problems}</span><span className="small muted">of {PROBLEMS.length}</span></div>
        <div className="card kpi"><span className="label">Articles</span><span className="big-number">{c.articles}</span></div>
      </div>
      <div className="card section"><h3>Activity</h3><Heatmap activity={s.activity} /></div>
      <div className="section"><h2>Badges</h2><Badges badges={badgesOf(s).filter(b => b.earned)} />{badgesOf(s).every(b => !b.earned) && <p className="muted">No badges yet.</p>}</div>
    </div>
  );
}
