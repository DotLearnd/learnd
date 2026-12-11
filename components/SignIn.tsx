'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useStore } from './Store';
import { cloudEnabled, signInWith, sendMagicLink, type Provider } from '@/lib/supabase';
import { Logo } from './icons';

export function SignIn() {
  const { user } = useStore();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState('');

  const go = async (p: Provider) => {
    setErr(''); setBusy(p);
    try { await signInWith(p); } catch (e: any) { setErr(e.message || 'Sign-in failed. Please try again.'); setBusy(null); }
  };
  const mail = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setBusy('email');
    try { await sendMagicLink(email.trim()); setSent(true); } catch (e: any) { setErr(e.message || 'Could not send the link. Please try again.'); }
    setBusy(null);
  };

  return (
    <div className="page">
      <div className="card" style={{ maxWidth: 440, margin: '30px auto', padding: 28 }}>
        <div className="row" style={{ marginBottom: 14 }}><Logo size={36} /><h1 style={{ margin: 0 }}>Sign in</h1></div>
        {user ? (
          <p>You&apos;re signed in{user.email ? ` as ${user.email}` : ''}. Your progress saves to your account. <Link href="/">Go home</Link></p>
        ) : !cloudEnabled ? (
          <div className="callout plain small">Accounts aren&apos;t switched on in this copy of LearnD yet. Your progress is saved in this browser, so nothing is lost, and it moves to your account the first time you sign in.</div>
        ) : sent ? (
          <div className="callout">Check your inbox for a sign-in link. It opens LearnD signed in. You can close this tab.</div>
        ) : (
          <>
            <p className="muted small">Sign in to keep your progress on every device, appear on the leaderboard and share your profile. Anything you&apos;ve done in this browser comes with you.</p>
            <div className="stack" style={{ gap: 10, marginTop: 16 }}>
              <button className="btn block lg" onClick={() => go('google')} disabled={!!busy}>{busy === 'google' ? 'Opening Google…' : 'Continue with Google'}</button>
              <button className="btn block lg" onClick={() => go('github')} disabled={!!busy}>{busy === 'github' ? 'Opening GitHub…' : 'Continue with GitHub'}</button>
            </div>
            <div className="divider" />
            <form onSubmit={mail} className="stack" style={{ gap: 10 }}>
              <label className="field"><span>Or get a sign-in link by email</span><input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></label>
              <button className="btn primary block" disabled={!!busy || !email}>{busy === 'email' ? 'Sending…' : 'Email me a link'}</button>
            </form>
          </>
        )}
        {err && <p className="small" style={{ color: 'var(--red)', marginTop: 12 }}>{err}</p>}
      </div>
    </div>
  );
}
