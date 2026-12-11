'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { useStore } from './Store';
import { Prompt, Reveal } from './Motion';
import { IHome, IBook, IPath, ICode, ICalendar, IChart, ITrophy, ISettings, ISun, IMoon, IMenu, IFlame, IStar, Logo } from './icons';

const NAV = [
  { href: '/', label: 'Home', icon: IHome },
  { href: '/learn/', label: 'Learn', icon: IBook },
  { href: '/learn/dsa/', label: 'DSA path', icon: IPath },
  { href: '/practice/', label: 'Practice', icon: ICode },
  { href: '/planner/', label: 'Planner', icon: ICalendar },
  { href: '/progress/', label: 'Progress', icon: IChart },
  { href: '/leaderboard/', label: 'Leaderboard', icon: ITrophy },
];

export function useTheme() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  useEffect(() => {
    setTheme((document.documentElement.dataset.theme as 'dark' | 'light') || 'dark');
  }, []);
  const set = (next: 'dark' | 'light') => {
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('learnd:theme', next); } catch {}
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute('content', next === 'dark' ? '#050505' : '#f6f5f0');
    setTheme(next);
  };
  const toggle = () => set(theme === 'dark' ? 'light' : 'dark');
  return { theme, toggle, setTheme: set };
}

function isOn(path: string, href: string) {
  if (href === '/') return path === '/';
  if (href === '/learn/') return path === '/learn/' || path === '/learn';
  return path.startsWith(href.replace(/\/$/, ''));
}

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname() || '/';
  const [open, setOpen] = useState(false);
  const { theme, toggle } = useTheme();
  const { ready, state, user, cloud, sync, points, streak, toasts } = useStore();
  useEffect(() => setOpen(false), [path]);

  const name = state.profile.name || user?.email || '';
  return (
    <div className="app">
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Main">
        <Link href="/" className="brand"><Logo /> <span>Learn<b>D</b></span></Link>
        <nav className="nav">
          {NAV.map(n => (
            <Link key={n.href} href={n.href} className={isOn(path, n.href) ? 'on' : ''} aria-current={isOn(path, n.href) ? 'page' : undefined}>
              <n.icon /> {n.label}
            </Link>
          ))}
          <div className="nav-label">You</div>
          <Link href="/settings/" className={isOn(path, '/settings/') ? 'on' : ''}><ISettings /> Settings</Link>
        </nav>
        <div className="sidebar-foot">
          {ready && cloud && !user && <Link href="/signin/" className="btn primary sm">Sign in to sync</Link>}
          {ready && !cloud && <span className="tiny faint">Local mode: progress is saved in this browser.</span>}
          {ready && user && (
            <span className="tiny faint">{sync === 'saving' ? 'Saving…' : sync === 'error' ? 'Could not sync. Your progress is safe here.' : 'Synced to your account'}</span>
          )}
        </div>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <div className="main">
        <header className="topbar">
          <button className="icon-btn mobile-only" aria-label="Open menu" onClick={() => setOpen(true)}><IMenu /></button>
          <Link href="/" className="brand mobile-only" style={{ padding: 0 }}><Logo size={26} /></Link>
          <Prompt />
          <div className="spacer" />
          {ready && state.profile.onboarded && (
            <>
              <Link href="/progress/" className="stat-pill" title="Day streak" style={{ color: 'var(--text)' }}><IFlame width={16} className="flame flame-live" /> {streak}</Link>
              <Link href="/progress/" className="stat-pill" title="Points" style={{ color: 'var(--text)' }}><IStar width={16} className="flame" /> {points}</Link>
            </>
          )}
          <button className="icon-btn" aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggle}>{theme === 'dark' ? <ISun /> : <IMoon />}</button>
          {ready && user && (
            <Link href="/settings/" className="avatar" title={name} aria-label="Your account">
              {user.avatar ? <img src={user.avatar} alt="" /> : (name[0] || '?').toUpperCase()}
            </Link>
          )}
        </header>
        {children}
      </div>
      <div className="toasts" aria-live="polite">
        {toasts.map(t => <div key={t.id} className={`toast ${t.tone}`}><span className="toast-p">&gt;</span> {t.text}</div>)}
      </div>
      <Reveal />
    </div>
  );
}
