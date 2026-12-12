// Courses (lib/course.ts) and the 9-role catalogue with its migration of old role ids.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { courseStatus, finalKey, finalLength, passMark, pickFinal, courseExercises, completedCourses, FINAL_MAX } from '../lib/course';
import { moduleArticles, moduleKey, MODULE_CONTENT } from '../lib/modules';
import { ROLES, MODULES, migrateRoles, roleName, modulesFor } from '../lib/catalog';
import { emptyState, badges, points } from '../lib/progress';
import { POINTS } from '../lib/dsa';

test('nine roles, each built from live subjects, including the new AI, FDE and GTM roles', () => {
  assert.equal(ROLES.length, 9);
  const ids = new Set(MODULES.map(m => m.id));
  for (const r of ROLES) for (const m of [...r.modules, ...(r.focuses || []).map(f => f.module)]) assert.ok(ids.has(m), `${r.id}: unknown subject ${m}`);
  for (const id of ['ai-engineer', 'fde', 'gtm']) assert.ok(ROLES.some(r => r.id === id), `missing role ${id}`);
  for (const id of ['ai-agents', 'fde', 'gtm']) assert.equal(MODULES.find(m => m.id === id)?.status, 'live', `${id} should be live`);
});

test('old role ids move to the merged roles and keep their subjects', () => {
  assert.deepEqual(migrateRoles(['sde'], []), { roles: ['sde'], extraModules: [] });
  assert.deepEqual(migrateRoles(['backend', 'fullstack'], ['os']), { roles: ['sde'], extraModules: ['os', 'backend', 'frontend'] });
  assert.deepEqual(migrateRoles(['data-scientist', 'ml-engineer', 'cloud'], []), { roles: ['ml-engineer', 'devops'], extraModules: [] });
  assert.deepEqual(migrateRoles(['tpm'], []), { roles: [], extraModules: ['product', 'hld', 'analytics'] });
  assert.deepEqual(migrateRoles(['made-up'], []), { roles: [], extraModules: [] });
  assert.equal(roleName('qa'), 'Software engineer');
  assert.equal(roleName('fde'), 'Forward deployed engineer');
  // A migrated plan still covers the subjects the old role had.
  const { roles, extraModules } = migrateRoles(['frontend'], []);
  assert.ok(modulesFor(roles, extraModules).some(m => m.id === 'frontend'));
});

test('the final test draws from every lesson before repeating one, up to 15 questions', () => {
  const pools = [
    { slug: 'a', questions: [1, 2, 3] },
    { slug: 'b', questions: [4] },
    { slug: 'c', questions: [5, 6] },
  ];
  const picked = pickFinal(pools, 4, () => 0.3);
  assert.equal(picked.length, 4);
  assert.deepEqual(new Set(picked.slice(0, 3).map(p => p.from)), new Set(['a', 'b', 'c']));
  assert.equal(new Set(picked.map(p => p.q)).size, 4, 'no question twice');
  assert.equal(pickFinal(pools, 99).length, 6, 'never more than the pool');
  for (const m of MODULE_CONTENT) {
    const pool = moduleArticles(m.id).reduce((n, a) => n + a.quiz, 0);
    assert.equal(finalLength(m.id), Math.min(FINAL_MAX, pool), m.id);
  }
  assert.equal(passMark(15), 11);
});

test('a course is complete once every lesson is read and the final test is passed', () => {
  const id = 'ai-agents';
  const lessons = moduleArticles(id);
  const n = finalLength(id);
  let s = emptyState();
  const st0 = courseStatus(s.done, id);
  assert.equal(st0.lessons, lessons.length);
  assert.equal(st0.exercises, courseExercises(id).length);
  assert.ok(st0.exercises >= 2);
  assert.equal(st0.complete, false);
  assert.equal(st0.percent, 0);
  const at = new Date().toISOString();
  for (const a of lessons) s.done[moduleKey.article(id, a.slug)] = { at };
  assert.equal(courseStatus(s.done, id).complete, false, 'the final test is still needed');
  s.done[finalKey(id)] = { at, score: passMark(n) - 1, of: n };
  assert.equal(courseStatus(s.done, id).complete, false, 'below the pass mark');
  s.done[finalKey(id)] = { at, score: passMark(n), of: n };
  const st = courseStatus(s.done, id);
  assert.equal(st.passed, true);
  assert.equal(st.complete, true);
  assert.deepEqual(completedCourses(s.done), [id]);
  s = { ...s, profile: { ...s.profile, onboarded: true, roles: ['ai-engineer'] } };
  const b = badges(s);
  assert.equal(b.find(x => x.id === `course:${id}`)?.earned, true);
  assert.equal(b.find(x => x.id === 'course-1')?.earned, true);
  assert.equal(b.find(x => x.id === 'course:ml')?.earned, false, 'courses in the plan show as badges to earn');
  assert.equal(b.find(x => x.id === 'course:os'), undefined, 'courses outside the plan are not listed');
  assert.equal(points(s), lessons.length * POINTS.article + passMark(n) * POINTS.quizCorrect);
});
