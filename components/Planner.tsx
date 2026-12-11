'use client';
import Link from 'next/link';
import { useStore } from './Store';
import { buildPlan, formatMinutes, type PlanEntry } from '@/lib/planner';
import { addDays, dayKey } from '@/lib/progress';
import { keyFor, pointsForItem } from '@/lib/dsa';

function fmtDay(day: string, today: string) {
  if (day === today) return 'Today';
  if (day === addDays(today, 1)) return 'Tomorrow';
  return new Date(day + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

export function Planner() {
  const { ready, state, setProfile, isDone, toggle } = useStore();
  if (!ready) return <div className="page"><div className="skeleton" style={{ height: 300 }} /></div>;
  const p = state.profile;
  const today = dayKey();
  const plan = buildPlan(state, today, { horizon: 14 });

  const replan = () => setProfile({ planStart: { day: today, minutes: plan.totalMinutes } });
  const Entry = ({ e }: { e: PlanEntry }) => {
    const done = e.type === 'item' && isDone(e.key);
    return (
      <div className="item-row">
        {e.type === 'item' && e.item ? (
          <input type="checkbox" className="check" checked={done} onChange={() => toggle(keyFor.item(e.item!.key), pointsForItem(e.item!))} aria-label={`Mark ${e.title} done`} />
        ) : <span className="tiny faint" style={{ width: 22, textAlign: 'center' }}>{e.type === 'quiz' ? '?' : '❏'}</span>}
        <Link href={e.href} style={{ flex: 1, minWidth: 0, color: 'var(--text)' }}>
          <span style={{ fontWeight: 600 }}>{e.title}</span>
          <span className="tiny muted" style={{ display: 'block' }}>{e.moduleName ? <span className="gold">{e.moduleName} · </span> : null}{e.stepTitle}{e.item?.difficulty ? ` · ${e.item.difficulty}` : ''}</span>
        </Link>
        <span className="tiny muted nowrap">{e.minutes} min</span>
      </div>
    );
  };

  return (
    <div className="page">
      <div className="section-head"><div><h1 style={{ marginBottom: 4 }}>Planner</h1><p className="muted" style={{ margin: 0 }}>Your next two weeks, rebuilt every day from what&apos;s left. Each day mixes DSA practice with the theory of your subjects.</p></div></div>

      <div className="card" style={{ marginBottom: 18 }}>
        <div className="grid three">
          <label className="field"><span>Interview date</span><input type="date" value={p.interviewDate || ''} min={today} onChange={e => setProfile({ interviewDate: e.target.value || null })} /></label>
          <label className="field"><span>Hours a day: <strong className="gold">{p.dailyHours}</strong></span><input type="range" min={0.5} max={8} step={0.5} value={p.dailyHours} onChange={e => setProfile({ dailyHours: Number(e.target.value) })} /></label>
          <div className="kpi"><span className="label">Work left</span><span className="big-number">{formatMinutes(plan.totalMinutes)}</span><span className="small muted">{plan.daysLeft !== null ? `${plan.daysLeft} study day${plan.daysLeft === 1 ? '' : 's'} left` : 'No date set'}</span></div>
        </div>
      </div>

      {plan.pace === 'behind' && (
        <div className="callout" style={{ marginBottom: 14 }}>
          <strong>You&apos;re a little behind.</strong> The plan below already spreads the missed work over your remaining days{plan.neededHoursPerDay ? `, about ${plan.neededHoursPerDay} hours a day` : ''}. <button className="btn sm" onClick={replan} style={{ marginLeft: 8 }}>Reset my pace from today</button>
        </div>
      )}
      {plan.pace === 'ahead' && <div className="callout plain" style={{ marginBottom: 14 }}>You&apos;re ahead of pace. Nice work.</div>}
      {plan.focused && (
        <div className="callout plain" style={{ marginBottom: 14 }}>
          Everything left would need about {plan.fullHoursPerDay} hours a day before your date, so I&apos;ve kept the must-do problems{p.companies.includes('amazon') ? ' (Amazon favourites, Blind 75 and core easy and medium)' : ' (Blind 75 and core easy and medium)'} and the beginner and intermediate theory, and set {plan.dropped} optional items aside.
          {plan.plannedMinutes < plan.focusedMinutes ? ` Even those need about ${plan.neededHoursPerDay} hours a day, so the days below take them in learning order. More hours a day or a later date fits more in.` : ' More hours a day or a later date brings the rest back.'}
        </div>
      )}

      {plan.days.length === 0 ? (
        <div className="empty">Nothing left in your plan. Pick harder problems on the <Link href="/practice/">practice page</Link>.</div>
      ) : (
        <div className="stack" style={{ gap: 12 }}>
          {plan.days.map(d => (
            <div key={d.day} className={`day ${d.day === today ? 'today' : ''}`}>
              <div className="day-head"><strong>{fmtDay(d.day, today)}</strong><span className="small muted">{formatMinutes(d.minutes)} · {d.entries.length} item{d.entries.length > 1 ? 's' : ''}</span></div>
              <div className="day-body">{d.entries.map(e => <Entry key={e.key} e={e} />)}</div>
            </div>
          ))}
          {plan.daysLeft === null && <p className="small muted">Showing the next 14 days. Set an interview date to see the whole plan.</p>}
        </div>
      )}
    </div>
  );
}
