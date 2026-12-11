// Builds content/generated/index.json from the Markdown articles and quiz files.
// Runs before `next dev` and `next build` (see package.json), so pages and the
// planner share one list of articles without reading the file system in the browser.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dir = path.join(root, 'content/dsa/articles');
const qdir = path.join(root, 'content/dsa/quizzes');

export function parseFrontmatter(src) {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(src);
  if (!m) return { data: {}, body: src };
  const data = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i < 0) continue;
    data[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return { data, body: src.slice(m[0].length) };
}

const articles = [];
for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.md')).sort()) {
  const src = fs.readFileSync(path.join(dir, file), 'utf8');
  const { data, body } = parseFrontmatter(src);
  const fm = /^([fp])(\d+)-(.+)\.md$/.exec(file);
  if (!fm) throw new Error('bad article file name ' + file);
  const slug = fm[3];
  const qfile = path.join(qdir, slug + '.json');
  const quiz = fs.existsSync(qfile) ? JSON.parse(fs.readFileSync(qfile, 'utf8')) : [];
  for (const [i, q] of quiz.entries()) {
    if (!q.q || !Array.isArray(q.options) || q.answer < 0 || q.answer >= q.options.length)
      throw new Error(`bad quiz question ${slug} #${i}`);
  }
  articles.push({
    slug,
    file,
    group: fm[1] === 'f' ? 'fundamentals' : 'patterns',
    order: Number(fm[2]),
    title: data.title,
    summary: data.summary || '',
    level: data.level || 'beginner',
    minutes: Number(data.minutes) || 10,
    problems: (data.problems || '').split(',').map(s => s.trim()).filter(Boolean),
    viz: [...body.matchAll(/^:::viz\s+([\w-]+)\s*$/gm)].map(x => x[1]),
    quiz: quiz.length,
  });
}
fs.mkdirSync(path.join(root, 'content/generated'), { recursive: true });
fs.writeFileSync(path.join(root, 'content/generated/index.json'), JSON.stringify({ articles }, null, 1));
console.log(`content: ${articles.length} articles, ${articles.reduce((a, b) => a + b.quiz, 0)} quiz questions`);
