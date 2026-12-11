// The study planner. It always plans from what is still left today, so when a day
// is missed the remaining work spreads over the days that are left (re-planning).
import { STEPS, START_STEP, stepArticles, keyFor, itemMinutes, type PathItem, type Level } from './dsa';
import { type State, dayKey, addDays, daysBetween } from './progress';
import { MODULE_CONTENT, moduleKey, type ModuleContent } from './modules';
import { modulesFor, moduleInfo } from './catalog';

export interface PlanEntry {
  type: 'article' | 'quiz' | 'item';
  key: string; // progress key
  title: string;
  minutes: number;
  href: string; // in-app link
  item?: PathItem;
  /** The DSA step title, or the section title for a subject module entry. */
  stepTitle: string;
  /** Set for subject module entries (theory): the module id, its name and the article's level. */
  module?: string;
  moduleName?: string;
  level?: Level;
}

export interface PlanOptions {
  horizon?: number;
  base?: string;
  /** Module content to plan from; defaults to the generated index (tests pass their own). */
  modules?: ModuleContent[];
}

export interface PlanDay {
  day: string;
  entries: PlanEntry[];
  minutes: number;
}

export interface Plan {
  days: PlanDay[];
  totalMinutes: number; // all work left in the plan's scope
  plannedMinutes: number; // what fits before the interview
  daysLeft: number | null;
  capacityPerDay: number;
  neededHoursPerDay: number | null; // for the work kept in the plan
  fullHoursPerDay: number | null; // for everything left
  focusedMinutes: number; // work kept in the plan's scope
  focused: boolean; // true when the plan was trimmed to must-do items
  dropped: number;
  pace: 'ahead' | 'on-track' | 'behind' | null;
}

const QUIZ_MINUTES = 5;

/** Everything left to do, in learning order, from the user's starting step. */
export function remainingWork(s: State, base = ''): PlanEntry[] {
  const start = START_STEP[s.profile.level || 'beginner'];
  const out: PlanEntry[] = [];
  for (const step of STEPS) {
    if (step.n < start) continue;
    for (const a of stepArticles(step)) {
      if (!s.done[keyFor.article(a.slug)])
        out.push({ type: 'article', key: keyFor.article(a.slug), title: a.title, minutes: a.minutes, href: `${base}/learn/dsa/${a.slug}/`, stepTitle: step.title });
      if (a.quiz && !s.done[keyFor.quiz(a.slug)])
        out.push({ type: 'quiz', key: keyFor.quiz(a.slug), title: `Quiz: ${a.title}`, minutes: QUIZ_MINUTES, href: `${base}/learn/dsa/${a.slug}/#quiz`, stepTitle: step.title });
    }
    for (const item of step.items) {
      if (s.done[keyFor.item(item.key)]) continue;
      out.push({ type: 'item', key: keyFor.item(item.key), title: item.title, minutes: itemMinutes(item), href: `${base}/learn/dsa/#step-${step.n}`, item, stepTitle: step.title });
    }
  }
  return out;
}

/** Unread articles and untaken quizzes of the learner's subject modules (not DSA), in module and section order. */
export function theoryWork(s: State, base = '', modules: ModuleContent[] = MODULE_CONTENT): PlanEntry[] {
  const mine = modulesFor(s.profile.roles, s.profile.extraModules).map(m => m.id).filter(id => id !== 'dsa');
  const byId = new Map(modules.map(m => [m.id, m]));
  const out: PlanEntry[] = [];
  for (const id of mine) {
    const m = byId.get(id);
    if (!m) continue;
    const moduleName = moduleInfo(id).name;
    for (const sec of m.sections) {
      for (const a of sec.articles) {
        const common = { stepTitle: sec.title, module: id, moduleName, level: a.level };
        if (!s.done[moduleKey.article(id, a.slug)])
          out.push({ type: 'article', key: moduleKey.article(id, a.slug), title: a.title, minutes: a.minutes, href: `${base}/learn/${id}/${a.slug}/`, ...common });
        if (a.quiz && !s.done[moduleKey.quiz(id, a.slug)])
          out.push({ type: 'quiz', key: moduleKey.quiz(id, a.slug), title: `Quiz: ${a.title}`, minutes: QUIZ_MINUTES, href: `${base}/learn/${id}/${a.slug}/#quiz`, ...common });
      }
    }
  }
  return out;
}

/**
 * Mixes theory into the DSA list: after every two DSA entries comes one theory unit
 * (an article together with its quiz), so a typical day has both. Whatever is left of
 * either list runs on at the end.
 */
export function interleave(dsa: PlanEntry[], theory: PlanEntry[], dsaPerTheory = 2): PlanEntry[] {
  const units: PlanEntry[][] = [];
  for (const e of theory) {
    const last = units[units.length - 1];
    if (e.type === 'quiz' && last && last[0].type === 'article' && last[0].module === e.module && last.length === 1 && e.key.slice(2) === last[0].key.slice(2)) last.push(e);
    else units.push([e]);
  }
  const out: PlanEntry[] = [];
  let i = 0;
  let u = 0;
  while (i < dsa.length || u < units.length) {
    for (let k = 0; k < dsaPerTheory && i < dsa.length; k++) out.push(dsa[i++]);
    if (u < units.length) out.push(...units[u++]);
  }
  return out;
}

/** Items that matter most when time is short: learning material, concepts and well-known lists. */
export function isMustDo(e: PlanEntry, companies: string[]): boolean {
  // Theory: beginner and intermediate articles stay, advanced ones wait.
  if (e.module) return e.level !== 'advanced';
  if (e.type !== 'item' || !e.item) return true;
  if (e.item.kind === 'concept') return true;
  const tags = e.item.tags || [];
  if (companies.includes('amazon') && tags.includes('amazon')) return true;
  return tags.includes('blind75') || (tags.includes('sde') && e.item.difficulty !== 'Hard');
}

export function buildPlan(s: State, today = dayKey(), opts: PlanOptions = {}): Plan {
  const capacity = Math.max(15, Math.round(s.profile.dailyHours * 60));
  let work = interleave(remainingWork(s, opts.base || ''), theoryWork(s, opts.base || '', opts.modules));
  const totalMinutes = sum(work);
  const date = s.profile.interviewDate;
  // Study days run from today up to the day before the interview.
  const daysLeft = date ? Math.max(1, daysBetween(today, date)) : null;
  let focused = false;
  let dropped = 0;
  if (daysLeft !== null && totalMinutes > daysLeft * capacity) {
    const before = work.length;
    work = work.filter(e => isMustDo(e, s.profile.companies));
    focused = true;
    dropped = before - work.length;
  }
  const horizon = daysLeft ?? opts.horizon ?? 7;
  const days: PlanDay[] = [];
  let i = 0;
  for (let d = 0; d < horizon && i < work.length; d++) {
    const day: PlanDay = { day: addDays(today, d), entries: [], minutes: 0 };
    // Always place at least one entry, then fill up to the day's capacity.
    while (i < work.length && (day.entries.length === 0 || day.minutes + work[i].minutes <= capacity)) {
      day.entries.push(work[i]);
      day.minutes += work[i].minutes;
      i++;
    }
    days.push(day);
  }
  const planned = days.reduce((a, d) => a + d.minutes, 0);
  const left = sum(work);
  return {
    days,
    totalMinutes,
    plannedMinutes: planned,
    daysLeft,
    capacityPerDay: capacity,
    neededHoursPerDay: daysLeft ? Math.ceil((left / daysLeft / 60) * 10) / 10 : null,
    fullHoursPerDay: daysLeft ? Math.ceil((totalMinutes / daysLeft / 60) * 10) / 10 : null,
    focusedMinutes: left,
    focused,
    dropped,
    pace: pace(s, today, totalMinutes),
  };
}

/** Compare work left now with where an even pace from the plan's start would be. */
export function pace(s: State, today: string, minutesLeft: number): Plan['pace'] {
  const start = s.profile.planStart;
  const date = s.profile.interviewDate;
  if (!start || !date) return null;
  const span = Math.max(1, daysBetween(start.day, date));
  const elapsed = Math.min(span, Math.max(0, daysBetween(start.day, today)));
  if (elapsed === 0) return 'on-track';
  const expectedLeft = start.minutes * (1 - elapsed / span);
  const slack = s.profile.dailyHours * 60 * 0.5;
  if (minutesLeft > expectedLeft + slack) return 'behind';
  if (minutesLeft < expectedLeft - slack) return 'ahead';
  return 'on-track';
}

function sum(list: PlanEntry[]) {
  return list.reduce((a, e) => a + e.minutes, 0);
}

export function formatMinutes(m: number): string {
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
}
