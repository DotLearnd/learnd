import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyState, markDone, unmark, mergeStates, points, streaks, badges, heatmap, addDays, daysBetween, cleanHandle, counts } from '../lib/progress';
import { PROBLEMS, keyFor, pointsForItem } from '../lib/dsa';

const at = (day: string) => new Date(day + 'T10:00:00');

test('dates', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(daysBetween('2026-12-11', '2026-12-17'), 6);
});

test('marking work done adds points and activity once', () => {
  const p = PROBLEMS.find(x => x.difficulty === 'Medium')!;
  let s = markDone(emptyState(), keyFor.item(p.key), at('2026-12-10'));
  s = markDone(s, keyFor.item(p.key), at('2026-12-11')); // ticking again changes nothing
  assert.equal(points(s), pointsForItem(p));
  assert.deepEqual(s.activity, { '2026-12-10': 1 });
  s = unmark(s, keyFor.item(p.key));
  assert.equal(points(s), 0);
});

test('quiz keeps the best score', () => {
  let s = markDone(emptyState(), 'q:arrays', at('2026-12-10'), { score: 3, of: 5 });
  s = markDone(s, 'q:arrays', at('2026-12-11'), { score: 2, of: 5 });
  assert.equal(s.done['q:arrays'].score, 3);
  assert.equal(points(s), 12);
});

test('streaks count consecutive days and survive until tomorrow', () => {
  const act = { '2026-12-08': 1, '2026-12-09': 2, '2026-12-10': 1, '2026-12-05': 1 };
  assert.deepEqual(streaks(act, '2026-12-10'), { current: 3, longest: 3 });
  assert.equal(streaks(act, '2026-12-11').current, 3); // nothing yet today, streak still alive
  assert.equal(streaks(act, '2026-12-12').current, 0); // a missed day breaks it
});

test('merge never loses work and keeps a finished setup', () => {
  const local = markDone(emptyState(), 'a:arrays', at('2026-12-10'));
  local.profile = { ...local.profile, onboarded: true, name: 'Sam', handle: 'sam1234' };
  const cloud = markDone(emptyState(), 'p:two-sum', at('2026-12-09'));
  cloud.updatedAt = '2030-01-01T00:00:00.000Z'; // a brand new account row is "newer"
  const m = mergeStates(local, cloud);
  assert.ok(m.done['a:arrays'] && m.done['p:two-sum']);
  assert.equal(m.profile.onboarded, true);
  assert.equal(m.profile.name, 'Sam');
  assert.equal(m.activity['2026-12-10'], 1);
  assert.equal(m.activity['2026-12-09'], 1);
});

test('badges and counts', () => {
  let s = emptyState();
  for (const p of PROBLEMS.slice(0, 10)) s = markDone(s, keyFor.item(p.key), at('2026-12-10'));
  assert.equal(counts(s).problems, 10);
  const b = Object.fromEntries(badges(s, '2026-12-10').map(x => [x.id, x.earned]));
  assert.equal(b['first-step'], true);
  assert.equal(b['solver-10'], true);
  assert.equal(b['solver-50'], false);
});

test('heatmap has full weeks ending this week', () => {
  const cols = heatmap({ '2026-12-10': 2 }, 4, '2026-12-10');
  assert.equal(cols.length, 4);
  assert.ok(cols.every(c => c.length === 7));
  assert.equal(cols.flat().find(d => d.day === '2026-12-10')?.n, 2);
  assert.ok(cols[3].some(d => d.future));
});

test('handles are tidied', () => {
  assert.equal(cleanHandle('  Sam D!! 2026 '), 'sam-d-2026');
});
