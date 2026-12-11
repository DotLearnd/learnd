'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from './Store';
import { ROLES, COMPANIES, COMPANY_GROUPS, MODULES, type Company } from '@/lib/catalog';
import { PLACEMENT, levelFromScore } from '@/lib/placement';
import { LEVEL_LABEL, START_STEP, STEPS, type Level } from '@/lib/dsa';
import { buildPlan, formatMinutes } from '@/lib/planner';
import { addDays, dayKey, makeHandle, type State } from '@/lib/progress';
import { Quiz } from './Quiz';

const STAGES = ['About you', 'Goal', 'Timeline', 'Placement', 'Your plan'];

function WizardInner() {
  const { state, setProfile, markDone, ready } = useStore();
  const router = useRouter();
  const p = state.profile;
  const [stage, setStage] = useState(0);
  const [name, setName] = useState(p.name);
  const [roles, setRoles] = useState<string[]>(p.roles.length ? p.roles : ['sde']);
  const [companies, setCompanies] = useState<string[]>(p.companies);
  const [extra, setExtra] = useState<string[]>(p.extraModules);
  const [date, setDate] = useState(p.interviewDate || addDays(dayKey(), 30));
  const [hours, setHours] = useState(p.dailyHours || 2);
  const [score, setScore] = useState<number | null>(p.placementScore);
  const [level, setLevel] = useState<Level | null>(p.level);

  if (!ready) return <div className="page"><div className="skeleton" style={{ height: 300 }} /></div>;

  const toggle = (list: string[], set: (v: string[]) => void, id: string) => set(list.includes(id) ? list.filter(x => x !== id) : [...list, id]);
  const lvl: Level = level || 'beginner';
  const preview: State = { ...state, profile: { ...p, roles, companies, extraModules: extra, interviewDate: date || null, dailyHours: hours, level: lvl, planStart: null } };
  const plan = buildPlan(preview);

  const finish = () => {
    setProfile({
      name: name.trim(),
      handle: p.handle || makeHandle(name || 'learner'),
      roles, companies, extraModules: extra,
      interviewDate: date || null, dailyHours: hours,
      level: lvl, placementScore: score,
      planStart: { day: dayKey(), minutes: plan.totalMinutes },
      onboarded: true,
    });
    if (score !== null && !state.done.placement) markDone('placement', { score, of: PLACEMENT.length }, 20);
    router.push('/');
  };

  const next = () => setStage(s => Math.min(s + 1, STAGES.length - 1));
  const back = () => setStage(s => Math.max(s - 1, 0));
  const groups = Object.keys(COMPANY_GROUPS) as Company['group'][];

  return (
    <div className="page">
      <div className="wizard">
        <div className="wizard-steps" aria-hidden="true">{STAGES.map((s, i) => <span key={s} className={i <= stage ? 'on' : ''} />)}</div>
        <p className="tiny faint" style={{ textTransform: 'uppercase', letterSpacing: '0.07em' }}>Step {stage + 1} of {STAGES.length} · {STAGES[stage]}</p>

        {stage === 0 && (
          <div className="wizard-pane" key="0">
            <h1>Welcome to LearnD</h1>
            <p className="muted">A few quick questions and you&apos;ll have a plan built around you. Everything is saved in this browser, and you can sign in later to keep it on all your devices.</p>
            <label className="field"><span>What should I call you?</span>
              <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Your first name" autoFocus maxLength={40} />
            </label>
            <div className="row" style={{ marginTop: 24 }}><button className="btn primary" onClick={next} disabled={!name.trim()}>Next</button></div>
          </div>
        )}

        {stage === 1 && (
          <div className="wizard-pane" key="1">
            <h1>What are you preparing for?</h1>
            <p className="muted">Pick one or more roles. Each role is built from shared subjects, so they combine without repeating anything.</p>
            <div className="group-title">Roles</div>
            <div className="chip-select">
              {ROLES.map(r => <button key={r.id} aria-pressed={roles.includes(r.id)} onClick={() => toggle(roles, setRoles, r.id)}>{r.name}</button>)}
            </div>
            <div className="group-title">Target companies (optional)</div>
            {groups.map(g => (
              <div key={g} style={{ marginBottom: 10 }}>
                <div className="tiny muted" style={{ marginBottom: 6 }}>{COMPANY_GROUPS[g]}</div>
                <div className="chip-select">
                  {COMPANIES.filter(c => c.group === g).map(c => <button key={c.id} aria-pressed={companies.includes(c.id)} onClick={() => toggle(companies, setCompanies, c.id)}>{c.name}</button>)}
                </div>
              </div>
            ))}
            <div className="group-title">Extra subjects (optional)</div>
            <div className="chip-select">
              {MODULES.map(m => <button key={m.id} aria-pressed={extra.includes(m.id)} onClick={() => toggle(extra, setExtra, m.id)}>{m.short}</button>)}
            </div>
            <p className="small muted" style={{ marginTop: 14 }}>Your roles decide which subjects go into your plan. Add any extra subject here, and you can change this later in Settings.</p>
            <div className="row" style={{ marginTop: 24 }}><button className="btn" onClick={back}>Back</button><button className="btn primary" onClick={next} disabled={!roles.length && !extra.length}>Next</button></div>
          </div>
        )}

        {stage === 2 && (
          <div className="wizard-pane" key="2">
            <h1>When is your interview?</h1>
            <p className="muted">I&apos;ll spread the work over the days you have. If you fall behind, the plan spreads what&apos;s left again.</p>
            <div className="grid two">
              <label className="field"><span>Interview or test date</span>
                <input type="date" value={date} min={dayKey()} onChange={e => setDate(e.target.value)} />
                <span className="tiny muted">Leave empty if you don&apos;t have one yet.</span>
              </label>
              <label className="field"><span>Hours a day you can study: <strong className="gold">{hours}</strong></span>
                <input type="range" min={0.5} max={8} step={0.5} value={hours} onChange={e => setHours(Number(e.target.value))} />
                <span className="tiny muted">That&apos;s about {formatMinutes(hours * 60 * 7)} a week.</span>
              </label>
            </div>
            <div className="row" style={{ marginTop: 24 }}><button className="btn" onClick={back}>Back</button><button className="btn primary" onClick={next}>Next</button></div>
          </div>
        )}

        {stage === 3 && (
          <div className="wizard-pane" key="3">
            <h1>Quick placement quiz</h1>
            <p className="muted">{PLACEMENT.length} questions, easy to hard. Your score decides where your path starts. Earlier steps stay open for review.</p>
            {score === null ? (
              <>
                <Quiz questions={PLACEMENT} title="Placement" doneLabel="Retake" onFinish={(s) => { setScore(s); setLevel(levelFromScore(s)); }} />
                <button className="btn ghost sm" onClick={() => { setScore(null); setLevel('beginner'); next(); }}>Skip and start from the beginning</button>
              </>
            ) : (
              <div className="card">
                <h2 style={{ marginBottom: 6 }}>You scored {score} of {PLACEMENT.length}</h2>
                <p className="muted">That puts you at <strong className="gold">{LEVEL_LABEL[lvl]}</strong>. Your path starts at step {START_STEP[lvl]}: {STEPS.find(s => s.n === START_STEP[lvl])?.title}.</p>
                <div className="group-title">Want a different start?</div>
                <div className="seg">
                  {(['beginner', 'intermediate', 'advanced'] as Level[]).map(l => <button key={l} aria-pressed={lvl === l} onClick={() => setLevel(l)}>{LEVEL_LABEL[l]}</button>)}
                </div>
                <div className="row" style={{ marginTop: 20 }}><button className="btn" onClick={() => { setScore(null); setLevel(null); }}>Retake quiz</button><button className="btn primary" onClick={next}>See my plan</button></div>
              </div>
            )}
            {score === null && <div className="row" style={{ marginTop: 14 }}><button className="btn" onClick={back}>Back</button></div>}
          </div>
        )}

        {stage === 4 && (
          <div className="wizard-pane" key="4">
            <h1>Your plan is ready{name ? `, ${name.trim().split(' ')[0]}` : ''}</h1>
            <div className="grid three" style={{ margin: '16px 0' }}>
              <div className="card kpi"><span className="label">Work left</span><span className="big-number">{formatMinutes(plan.totalMinutes)}</span></div>
              <div className="card kpi"><span className="label">Days left</span><span className="big-number">{plan.daysLeft ?? 'Open'}</span></div>
              <div className="card kpi"><span className="label">Per day</span><span className="big-number">{formatMinutes(plan.capacityPerDay)}</span></div>
            </div>
            {plan.focused ? (
              <div className="callout">The full path would need about {plan.fullHoursPerDay} hours a day before your date, so your plan starts with the must-do problems{companies.includes('amazon') ? ', Amazon favourites included' : ''}. {plan.dropped} optional items wait until after, and the days run in learning order.</div>
            ) : (
              <div className="callout plain">Everything fits in your time. You&apos;ll start with: {plan.days[0]?.entries.slice(0, 3).map(e => e.title).join(', ')}.</div>
            )}
            <div className="row" style={{ marginTop: 24 }}><button className="btn" onClick={back}>Back</button><button className="btn primary lg" onClick={finish}>Start learning</button></div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Waits until the saved state has loaded, so the form starts from the learner's real values. */
export function Wizard() {
  const { ready, user, cloudLoaded } = useStore();
  // Wait for the account's saved data, so edits made now are not overwritten when it arrives.
  if (!ready || (user && !cloudLoaded)) return <div className="page"><div className="skeleton" style={{ height: 300 }} /></div>;
  return <WizardInner key={user?.id || 'local'} />;
}
