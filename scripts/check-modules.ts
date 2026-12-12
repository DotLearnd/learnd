// Checks every subject module in content/modules and every company guide in
// content/companies. Run it with `npx tsx scripts/check-modules.ts [module ...]`;
// it also runs before tests and builds. It exits with an error listing every problem.
import fs from 'node:fs';
import path from 'node:path';
import { parseSeq, parseFlow } from '../lib/diagram';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const MOD = path.join(root, 'content/modules');
const COMP = path.join(root, 'content/companies');
const LEVELS = ['beginner', 'intermediate', 'advanced'];
const GROUP = ['python', 'cpp', 'java', 'javascript'];
const problems: string[] = [];
const bad = (where: string, what: string) => problems.push(`${where}: ${what}`);

export function frontmatter(src: string) {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(src);
  const data: Record<string, string> = {};
  if (!m) return { data, body: src, ok: false };
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) data[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return { data, body: src.slice(m[0].length), ok: true };
}

function checkBody(where: string, body: string) {
  const fences = [...body.matchAll(/^```([\w-]*)[^\n]*\n([\s\S]*?)^```\s*$/gm)];
  // Consecutive fenced blocks in the four tab languages must form a full group, in order.
  let run: string[] = [];
  let lastEnd = -1;
  const closeRun = () => {
    if (run.length > 1 && run.join(',') !== GROUP.join(',')) bad(where, `code tab group must be python, cpp, java, javascript in that order (got ${run.join(', ')})`);
    run = [];
  };
  for (const f of fences) {
    const lang = f[1];
    const start = f.index!;
    const between = lastEnd >= 0 ? body.slice(lastEnd, start) : 'x';
    if (!GROUP.includes(lang) || between.trim() !== '') closeRun();
    if (GROUP.includes(lang)) {
      if (run.includes(lang)) closeRun();
      run.push(lang);
    }
    lastEnd = start + f[0].length;
    try {
      if (lang === 'seq') parseSeq(f[2]);
      if (lang === 'flow') parseFlow(f[2]);
    } catch (e) {
      bad(where, (e as Error).message);
    }
  }
  closeRun();
  for (const m of body.matchAll(/\]\((http[^)\s]*)\)/g)) if (!m[1].startsWith('https://')) bad(where, `link should use https: ${m[1]}`);
  if (/^:::viz/m.test(body)) bad(where, ':::viz is only for DSA articles');
  if (/^#\s/m.test(body.replace(/^```[\s\S]*?^```\s*$/gm, ''))) bad(where, 'use ## and ### headings; the title is shown already');
}

function checkModule(id: string) {
  const dir = path.join(MOD, id);
  const mf = path.join(dir, 'module.json');
  if (!fs.existsSync(mf)) return bad(id, 'missing module.json');
  let mod: any;
  try { mod = JSON.parse(fs.readFileSync(mf, 'utf8')); } catch (e) { return bad(id, 'module.json is not valid JSON'); }
  if (!Array.isArray(mod.sections) || !mod.sections.length) return bad(id, 'module.json needs sections');
  const listed = new Set<string>();
  for (const s of mod.sections) {
    if (!s.title || !Array.isArray(s.articles) || !s.articles.length) bad(id, 'each section needs a title and articles');
    for (const slug of s.articles || []) {
      if (listed.has(slug)) bad(id, `${slug} listed twice`);
      listed.add(slug);
    }
  }
  const files = fs.existsSync(path.join(dir, 'articles')) ? fs.readdirSync(path.join(dir, 'articles')).filter(f => f.endsWith('.md')) : [];
  for (const f of files) if (!listed.has(f.replace(/\.md$/, ''))) bad(id, `articles/${f} is not listed in module.json`);
  for (const slug of listed) {
    const where = `${id}/${slug}`;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) bad(where, 'slug must be lower-case words joined by dashes');
    if (slug === 'final-test') bad(where, 'final-test is the course final test page; pick another slug');
    const af = path.join(dir, 'articles', slug + '.md');
    if (!fs.existsSync(af)) { bad(where, 'article file missing'); continue; }
    const { data, body, ok } = frontmatter(fs.readFileSync(af, 'utf8'));
    if (!ok) bad(where, 'missing --- frontmatter ---');
    if (!data.title) bad(where, 'frontmatter needs title');
    if (!data.summary) bad(where, 'frontmatter needs summary');
    if (!LEVELS.includes(data.level)) bad(where, 'frontmatter level must be beginner, intermediate or advanced');
    if (!(Number(data.minutes) > 0)) bad(where, 'frontmatter needs minutes');
    const words = body.split(/\s+/).length;
    if (words < 700) bad(where, `only ${words} words; aim for 1200 or more`);
    checkBody(where, body);
    if (!body.includes('## Interview questions')) bad(where, 'needs a "## Interview questions" section');
    if (!body.includes('## Further reading')) bad(where, 'needs a "## Further reading" section');
    const qf = path.join(dir, 'quizzes', slug + '.json');
    if (!fs.existsSync(qf)) { bad(where, 'quiz file missing'); continue; }
    let quiz: any[];
    try { quiz = JSON.parse(fs.readFileSync(qf, 'utf8')); } catch { bad(where, 'quiz is not valid JSON'); continue; }
    if (!Array.isArray(quiz) || quiz.length < 6) bad(where, 'quiz needs at least 6 questions');
    for (const [i, q] of (quiz || []).entries()) {
      if (!q.q || !Array.isArray(q.options) || q.options.length !== 4 || !Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3 || !q.why)
        bad(where, `quiz question ${i + 1} needs q, 4 options, answer 0-3 and why`);
    }
    if (quiz && quiz.length >= 6) {
      const spread = new Set(quiz.map(q => q.answer));
      if (spread.size < 3) bad(where, 'quiz answers should not all be in the same one or two positions');
    }
  }
}

function checkCompany(file: string) {
  const where = `companies/${file}`;
  const { data, body, ok } = frontmatter(fs.readFileSync(path.join(COMP, file), 'utf8'));
  if (!ok) bad(where, 'missing frontmatter');
  for (const k of ['name', 'group', 'summary', 'updated']) if (!data[k]) bad(where, `frontmatter needs ${k}`);
  if (!['big-tech', 'product-india', 'services'].includes(data.group)) bad(where, 'group must be big-tech, product-india or services');
  for (const h of ['## Hiring process', '## What they ask', '## Tips']) if (!body.includes(h)) bad(where, `needs a "${h}" section`);
  checkBody(where, body);
}

const only = process.argv.slice(2);
// Folders and files whose names start with "_" (or ".") are scratch space and are never checked.
const hidden = (name: string) => name.startsWith('_') || name.startsWith('.');
const mods = fs.existsSync(MOD) ? fs.readdirSync(MOD).filter(d => !hidden(d) && fs.statSync(path.join(MOD, d)).isDirectory()) : [];
for (const id of mods) if (!only.length || only.includes(id)) checkModule(id);
if (!only.length || only.includes('companies')) {
  const comps = fs.existsSync(COMP) ? fs.readdirSync(COMP).filter(f => f.endsWith('.md') && !hidden(f)) : [];
  for (const f of comps) checkCompany(f);
}
if (problems.length) {
  console.error(problems.map(p => '  - ' + p).join('\n'));
  console.error(`\n${problems.length} problem(s) in subject content.`);
  process.exit(1);
}
console.log(`modules: ${only.length ? only.join(', ') : mods.length + ' checked'}, no problems`);
