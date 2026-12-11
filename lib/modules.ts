// Subject modules (everything except DSA): typed access to content/generated/modules.json,
// which scripts/build-content.mjs writes from content/modules/<id>/. A module is "live"
// as soon as it has at least one article, so this file never assumes particular slugs.
import data from '@/content/generated/modules.json';
import companyData from '@/content/generated/companies.json';
import type { Level } from './dsa';

export interface ModuleArticleMeta {
  slug: string;
  title: string;
  summary: string;
  level: Level;
  minutes: number;
  /** Number of quiz questions (0 when the quiz is not written yet). */
  quiz: number;
  /** Number of animated diagrams (seq and flow blocks). */
  diagrams: number;
}

export interface ModuleSection {
  title: string;
  blurb: string;
  articles: ModuleArticleMeta[];
}

export interface ModuleContent {
  id: string;
  sections: ModuleSection[];
}

/** One module article with where it sits, for flat lists (search, planner, badges). */
export interface PlacedArticle extends ModuleArticleMeta {
  module: string;
  section: number;
  sectionTitle: string;
  /** Position in the module's reading order, from 0. */
  index: number;
}

export interface CompanyGuide {
  id: string;
  name: string;
  group: string;
  summary: string;
  updated: string;
  roles: string[];
}

export const MODULE_CONTENT: ModuleContent[] = (data as unknown as { modules: ModuleContent[] }).modules.filter(m => m.id !== 'dsa');
export const COMPANY_GUIDES: CompanyGuide[] = (companyData as unknown as { companies: CompanyGuide[] }).companies;

const byId = new Map(MODULE_CONTENT.map(m => [m.id, m]));

/** Ids of modules that have content, in the order the index lists them. */
export const liveModuleIds: string[] = MODULE_CONTENT.map(m => m.id);

export function moduleContent(id: string): ModuleContent | undefined {
  return byId.get(id);
}

export function hasContent(id: string): boolean {
  return byId.has(id);
}

/** A module's articles in reading order (section by section). */
export function moduleArticles(id: string): PlacedArticle[] {
  const m = byId.get(id);
  if (!m) return [];
  return placed(m);
}

function placed(m: ModuleContent): PlacedArticle[] {
  const out: PlacedArticle[] = [];
  m.sections.forEach((s, section) =>
    s.articles.forEach(a => out.push({ ...a, module: m.id, section, sectionTitle: s.title, index: out.length })),
  );
  return out;
}

export function moduleArticle(id: string, slug: string): PlacedArticle | undefined {
  return moduleArticles(id).find(a => a.slug === slug);
}

/** Every module article, module by module, each in reading order. */
export const allModuleArticles: PlacedArticle[] = MODULE_CONTENT.flatMap(placed);

/** The article before and after this one in the module's reading order. */
export function moduleNeighbours(id: string, slug: string): { prev: PlacedArticle | null; next: PlacedArticle | null } {
  const list = moduleArticles(id);
  const i = list.findIndex(a => a.slug === slug);
  if (i < 0) return { prev: null, next: null };
  return { prev: list[i - 1] ?? null, next: list[i + 1] ?? null };
}

// Progress keys share the flat namespace with DSA (a:, q:), with the module id in front.
export const moduleKey = {
  article: (module: string, slug: string) => `a:${module}/${slug}`,
  quiz: (module: string, slug: string) => `q:${module}/${slug}`,
};

/** Splits a module progress key back into its parts; null for DSA keys and anything else. */
export function parseModuleKey(key: string): { kind: 'article' | 'quiz'; module: string; slug: string } | null {
  const m = /^([aq]):([^/]+)\/(.+)$/.exec(key);
  if (!m) return null;
  return { kind: m[1] === 'a' ? 'article' : 'quiz', module: m[2], slug: m[3] };
}

export function moduleHref(id: string, slug?: string) {
  return slug ? `/learn/${id}/${slug}/` : `/learn/${id}/`;
}

type Done = Record<string, unknown>;

export interface ModuleProgress {
  read: number;
  total: number;
  quizzes: number;
  quizTotal: number;
}

/** Articles read and quizzes taken in a module, or in a list of its articles. */
export function moduleProgress(done: Done, id: string, list: { slug: string; quiz: number }[] = moduleArticles(id)): ModuleProgress {
  let read = 0;
  let quizzes = 0;
  let quizTotal = 0;
  for (const a of list) {
    if (done[moduleKey.article(id, a.slug)]) read++;
    if (a.quiz) {
      quizTotal++;
      if (done[moduleKey.quiz(id, a.slug)]) quizzes++;
    }
  }
  return { read, total: list.length, quizzes, quizTotal };
}

const RANK: Record<Level, number> = { beginner: 0, intermediate: 1, advanced: 2 };

/**
 * Where a reader should start in a module: the first unread article at or above their
 * level (so an advanced reader skips the basics), else the first unread article, else
 * the first article for a re-read.
 */
export function startArticle(done: Done, id: string, level: Level | null): PlacedArticle | undefined {
  const list = moduleArticles(id);
  const unread = list.filter(a => !done[moduleKey.article(id, a.slug)]);
  const r = RANK[level || 'beginner'];
  return unread.find(a => RANK[a.level] >= r) || unread[0] || list[0];
}

/**
 * A static export must generate at least one page per dynamic route. While no module has
 * content, the routes get this one placeholder, whose page renders the not-found page.
 */
export const PLACEHOLDER = '_none';

/** Static params for app/learn/[module]: only modules with content. */
export function moduleRouteParams(): { module: string }[] {
  return liveModuleIds.length ? liveModuleIds.map(module => ({ module })) : [{ module: PLACEHOLDER }];
}

/** Static params for app/learn/[module]/[slug]: every module article. */
export function articleRouteParams(): { module: string; slug: string }[] {
  return allModuleArticles.length ? allModuleArticles.map(a => ({ module: a.module, slug: a.slug })) : [{ module: PLACEHOLDER, slug: PLACEHOLDER }];
}

/** A readable name for a module folder that is not in the catalogue (such as a sample). */
export function fallbackName(id: string) {
  const s = id.replace(/^_+/, '').replace(/-/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}
