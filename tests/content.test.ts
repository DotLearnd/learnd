import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARTICLES, STEPS, STEP_ARTICLES, itemByKey } from '../lib/dsa';
import { loadArticle, loadQuiz, CODE_LANGS } from '../lib/markdown';
import { VIZ, getViz } from '../lib/viz/index';
import { PLACEMENT, levelFromScore } from '../lib/placement';

test('every article renders, with complete four-language code groups', () => {
  for (const a of ARTICLES) {
    const { segments } = loadArticle(a);
    const groups = segments.filter(s => s.kind === 'code');
    assert.ok(groups.length > 0, `${a.slug} has code`);
    for (const g of groups) {
      if (g.kind !== 'code') continue;
      if (g.blocks.length > 1) assert.deepEqual(g.blocks.map(b => b.lang), [...CODE_LANGS], `${a.slug} code group order`);
    }
    for (const v of a.viz) assert.ok(getViz(v), `${a.slug} uses unknown visualizer ${v}`);
    for (const k of a.problems) assert.ok(itemByKey(k), `${a.slug} links unknown problem ${k}`);
  }
});

test('every article has a valid quiz', () => {
  for (const a of ARTICLES) {
    const q = loadQuiz(a.slug);
    assert.ok(q.length >= 5, a.slug);
    for (const x of q) assert.ok(x.answer >= 0 && x.answer < x.options.length, `${a.slug}: ${x.q}`);
  }
});

test('every step article mapping points at a real article', () => {
  const slugs = new Set(ARTICLES.map(a => a.slug));
  for (const s of STEPS) for (const slug of STEP_ARTICLES[s.id] || []) assert.ok(slugs.has(slug), slug);
});

test('every visualizer runs on its own example', () => {
  for (const v of Object.values(VIZ)) {
    const frames = v.run(v.defaultInput || '');
    assert.ok(frames.length > 1, v.id);
    assert.ok(frames.every(f => f.note && f.panels.length), v.id);
  }
});

test('placement levels', () => {
  assert.equal(PLACEMENT.length, 12);
  assert.equal(levelFromScore(3), 'beginner');
  assert.equal(levelFromScore(8), 'intermediate');
  assert.equal(levelFromScore(12), 'advanced');
});
