import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PLACEMENT, QUIZ_LENGTH, MAX_POINTS, WEIGHT, START_TIER,
  pickNext, targetTier, scorePlacement, levelFromPercent, simulate,
  type PlacementQuestion,
} from '../lib/placement';

test('the question bank is well formed', () => {
  assert.ok(PLACEMENT.length >= QUIZ_LENGTH, 'enough questions for a full run');
  assert.ok(QUIZ_LENGTH >= 12 && QUIZ_LENGTH <= 15);
  const ids = new Set<string>();
  for (const q of PLACEMENT) {
    assert.ok(!ids.has(q.id), `duplicate id ${q.id}`);
    ids.add(q.id);
    assert.ok(q.q.trim().length > 10, `${q.id} has a question`);
    assert.ok(q.options.length >= 3 && q.options.length <= 4, `${q.id} has 3 or 4 options (keys 1 to 4)`);
    assert.equal(new Set(q.options).size, q.options.length, `${q.id} options are distinct, so exactly one is right`);
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length, `${q.id} answer points at an option`);
    assert.ok(q.why.trim().length > 20, `${q.id} has an explanation`);
  }
  // Every tier can feed a full run, and the bank mixes formats and topics.
  for (const t of [1, 2, 3] as const) assert.ok(PLACEMENT.filter(q => q.tier === t).length >= 5, `tier ${t} has enough questions`);
  for (const k of ['scenario', 'output', 'bug', 'complexity', 'visual'] as const) assert.ok(PLACEMENT.some(q => q.kind === k), `has a ${k} question`);
  for (const t of ['dsa', 'complexity', 'python', 'cs', 'design'] as const) assert.ok(PLACEMENT.some(q => q.topic === t), `covers ${t}`);
});

test('the run starts on a medium question', () => {
  assert.equal(START_TIER, 2);
  assert.equal(targetTier([]), 2);
  assert.equal(pickNext([])!.tier, 2);
});

test('a right answer raises the tier, a wrong one lowers it, within 1 to 3', () => {
  const medium = PLACEMENT.find(q => q.tier === 2)!;
  const hard = PLACEMENT.find(q => q.tier === 3)!;
  const easy = PLACEMENT.find(q => q.tier === 1)!;
  assert.equal(targetTier([{ id: medium.id, correct: true }]), 3);
  assert.equal(targetTier([{ id: medium.id, correct: false }]), 1);
  assert.equal(targetTier([{ id: hard.id, correct: true }]), 3);
  assert.equal(targetTier([{ id: easy.id, correct: false }]), 1);
  assert.equal(pickNext([{ id: medium.id, correct: true }])!.tier, 3);
  assert.equal(pickNext([{ id: medium.id, correct: false }])!.tier, 1);
});

test('never repeats a question and stops after QUIZ_LENGTH', () => {
  for (const pattern of [() => true, () => false, (_: PlacementQuestion, i: number) => i % 2 === 0, (_: PlacementQuestion, i: number) => i % 3 !== 0]) {
    const { asked } = simulate(pattern);
    assert.equal(asked.length, QUIZ_LENGTH);
    assert.equal(new Set(asked.map(q => q.id)).size, QUIZ_LENGTH);
  }
});

test('when the target tier runs out it takes the nearest tier', () => {
  const pool: PlacementQuestion[] = [
    { id: 'm1', tier: 2, topic: 'dsa', kind: 'scenario', q: 'medium one?', options: ['a', 'b'], answer: 0, why: 'because' },
    { id: 'm2', tier: 2, topic: 'cs', kind: 'scenario', q: 'medium two?', options: ['a', 'b'], answer: 0, why: 'because' },
    { id: 'e1', tier: 1, topic: 'dsa', kind: 'scenario', q: 'easy one?', options: ['a', 'b'], answer: 0, why: 'because' },
  ];
  // No hard questions: after a right answer the next one is medium.
  assert.equal(pickNext([{ id: 'm1', correct: true }], pool)!.id, 'm2');
  assert.equal(pickNext([{ id: 'm1', correct: false }], pool)!.id, 'e1');
  assert.equal(pickNext([{ id: 'm1', correct: false }, { id: 'e1', correct: false }], pool)!.id, 'm2');
  assert.equal(pickNext([{ id: 'm1', correct: true }, { id: 'm2', correct: true }, { id: 'e1', correct: true }], pool), null);
});

test('it avoids two questions in a row on the same topic when it can', () => {
  const { asked } = simulate(() => true);
  const first = asked[0];
  assert.notEqual(asked[1].topic, first.topic);
});

test('harder questions are worth more', () => {
  assert.ok(WEIGHT[1] < WEIGHT[2] && WEIGHT[2] < WEIGHT[3]);
  const easy = PLACEMENT.find(q => q.tier === 1)!;
  const hard = PLACEMENT.find(q => q.tier === 3)!;
  assert.ok(scorePlacement([{ id: hard.id, correct: true }]).points > scorePlacement([{ id: easy.id, correct: true }]).points);
});

test('all right is Advanced at 100, all wrong is Beginner at 0', () => {
  const all = scorePlacement(simulate(() => true).history);
  assert.equal(all.points, MAX_POINTS);
  assert.equal(all.percent, 100);
  assert.equal(all.right, QUIZ_LENGTH);
  assert.equal(all.level, 'advanced');
  assert.equal(all.gaps.length, 0);

  const none = scorePlacement(simulate(() => false).history);
  assert.equal(none.percent, 0);
  assert.equal(none.right, 0);
  assert.equal(none.level, 'beginner');
  assert.equal(none.strengths.length, 0);
});

test('mixed answers land in Intermediate', () => {
  // Right on every medium question, wrong on every hard one: solid but not yet advanced.
  const medium = scorePlacement(simulate(q => q.tier <= 2).history);
  assert.equal(medium.level, 'intermediate');
  // Alternating right and wrong.
  assert.equal(scorePlacement(simulate((_, i) => i % 2 === 0).history).level, 'intermediate');
});

test('the patterns the end-to-end tests use give the levels they expect', () => {
  // e2e/plan.spec.ts answers the first n questions right and the rest wrong.
  const firstRight = (n: number) => scorePlacement(simulate((_, i) => i < n).history);
  assert.equal(firstRight(QUIZ_LENGTH).level, 'advanced');
  assert.equal(firstRight(2).level, 'beginner');
  assert.equal(firstRight(7).level, 'intermediate');
  // Right on easy questions only is still Beginner.
  assert.equal(scorePlacement(simulate(q => q.tier === 1).history).level, 'beginner');
});

test('level thresholds', () => {
  assert.equal(levelFromPercent(0), 'beginner');
  assert.equal(levelFromPercent(34), 'beginner');
  assert.equal(levelFromPercent(35), 'intermediate');
  assert.equal(levelFromPercent(69), 'intermediate');
  assert.equal(levelFromPercent(70), 'advanced');
  assert.equal(levelFromPercent(100), 'advanced');
});

test('strengths and gaps come from the topics answered', () => {
  const r = scorePlacement(simulate(q => q.topic !== 'python').history);
  assert.ok(r.gaps.some(t => t.topic === 'python'), 'python should be a gap');
  assert.ok(!r.strengths.some(t => t.topic === 'python'));
  assert.ok(r.strengths.length <= 2 && r.gaps.length <= 2);
  for (const t of [...r.strengths, ...r.gaps]) assert.ok(t.total > 0 && t.right <= t.total);
});
