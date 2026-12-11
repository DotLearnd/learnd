// The database counts leaderboard points from public.item_points, which is generated from the
// catalogue. These tests keep the two in step with each other and with the app's own counting.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { itemPoints, itemPointsSql, EXTRA_TEMPLATES } from '../lib/item-points';
import { emptyState, points, counts, type State } from '../lib/progress';
import { PROBLEMS } from '../lib/dsa';

const migrations = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../supabase/migrations');

test('the newest *_item_points.sql migration matches the catalogue (run `npm run gen:points` if not)', () => {
  const files = fs.readdirSync(migrations).filter(f => /^\d{14}_item_points\.sql$/.test(f)).sort();
  assert.ok(files.length > 0, 'no supabase/migrations/*_item_points.sql: run `npm run gen:points`');
  const latest = fs.readFileSync(path.join(migrations, files[files.length - 1]), 'utf8');
  assert.equal(latest, itemPointsSql(), 'the item list is out of date: run `npm run gen:points` and apply the new migration in Supabase');
});

test('the generated SQL is deterministic and sorted', () => {
  assert.equal(itemPointsSql(), itemPointsSql());
  const keys = itemPoints().map(r => r.key);
  assert.deepEqual(keys, [...keys].sort());
  assert.equal(new Set(keys).size, keys.length);
});

test('the database rules give the same points as the app for every item', () => {
  const rows = itemPoints().filter(r => !EXTRA_TEMPLATES.some(t => t.key === r.key));
  const s: State = emptyState();
  let expected = 0;
  for (const r of rows) {
    s.done[r.key] = r.kind === 'quiz' ? { at: '2026-12-11T00:00:00Z', score: r.max!, of: r.max! } : { at: '2026-12-11T00:00:00Z' };
    expected += r.kind === 'quiz' ? r.points * r.max! : r.points;
  }
  assert.equal(points(s), expected);
  assert.equal(rows.filter(r => r.kind === 'problem').length, PROBLEMS.length);
  assert.equal(counts(s).problems, PROBLEMS.length);
  for (const r of rows) if (r.kind === 'quiz') assert.ok(r.max! > 0, `${r.key} has no questions`);
});

test('quotes in keys are escaped', () => {
  assert.match(itemPointsSql([{ key: "a:it's", kind: 'article', points: 10, max: null }]), /'a:it''s'/);
});
