'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useStore } from './Store';
import { cloudEnabled, fetchLeaderboard, type LeaderRow } from '@/lib/supabase';

export function Leaderboard() {
  const { state, user, points, streak } = useStore();
  const [rows, setRows] = useState<LeaderRow[] | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    if (!cloudEnabled) return;
    fetchLeaderboard().then(setRows).catch(() => setErr(true));
  }, []);
  const me = state.profile.handle;
  return (
    <div className="page">
      <h1 style={{ marginBottom: 4 }}>Leaderboard</h1>
      <p className="muted">One global ranking by points. Only public profiles appear.</p>
      {!cloudEnabled ? (
        <div className="empty">The leaderboard goes live once LearnD is connected to its database. Your points ({points}) are counted already.</div>
      ) : err ? (
        <div className="empty">I couldn&apos;t load the leaderboard just now. Check your connection and try again.</div>
      ) : rows === null ? (
        <div className="skeleton" style={{ height: 260 }} />
      ) : (
        <>
          {!user && <div className="callout small" style={{ marginBottom: 14 }}><Link href="/signin/">Sign in</Link> to join the leaderboard with your {points} points.</div>}
          {rows.length === 0 ? <div className="empty">No one is on the board yet. Be the first.</div> : (
            <div className="card table-wrap" style={{ padding: 0 }}>
              <table className="table">
                <thead><tr><th>#</th><th>Learner</th><th>Points</th><th>Streak</th><th>Solved</th></tr></thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={r.handle} className={r.handle === me ? 'me' : ''}>
                      <td className={`lb-rank ${i < 3 ? 'top' : ''}`}>{i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</td>
                      <td><Link href={`/u/?h=${r.handle}`}>{r.display_name || r.handle}</Link> <span className="tiny faint">@{r.handle}</span></td>
                      <td><strong>{r.points}</strong></td><td>{r.streak}</td><td>{r.solved}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {user && !state.profile.isPublic && <p className="small muted">Your profile is private, so you&apos;re not listed. You can change that in <Link href="/settings/">Settings</Link>.</p>}
          {user && streak === 0 && <p className="small muted">Tip: a daily streak counts in the ranking too.</p>}
        </>
      )}
    </div>
  );
}
