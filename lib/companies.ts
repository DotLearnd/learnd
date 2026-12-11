// Company guides, read at build time from content/companies/<id>.md.
// Only companies listed in lib/catalog.ts COMPANIES get pages. A company without a file
// (or with a broken one) still gets a page: "Guide coming soon" plus interview experiences.
import fs from 'node:fs';
import path from 'node:path';
import { COMPANIES, COMPANY_GROUPS, type Company } from './catalog';
import { renderMarkdown, type Heading, type Segment } from './markdown';

const DIR = path.join(process.cwd(), 'content/companies');

export interface CompanyMeta {
  id: string;
  name: string;
  group: Company['group'];
  groupLabel: string;
  summary: string;
  updated: string;
  roles: string[];
  hasGuide: boolean;
}

export interface CompanyGuide {
  meta: CompanyMeta;
  segments: Segment[];
  headings: Heading[];
}

function parseFrontmatter(src: string): { data: Record<string, string>; body: string } {
  const text = src.replace(/^﻿/, '').replace(/\r\n/g, '\n');
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (!m) return { data: {}, body: text };
  const data: Record<string, string> = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i < 0) continue;
    data[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^["']|["']$/g, '');
  }
  return { data, body: text.slice(m[0].length) };
}

function readSource(id: string): string | null {
  const file = path.join(DIR, `${id}.md`);
  try {
    return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  } catch {
    return null;
  }
}

function metaFor(c: Company, data: Record<string, string> | null): CompanyMeta {
  return {
    id: c.id,
    name: c.name, // the catalogue's name and group always win, so lists stay consistent
    group: c.group,
    groupLabel: COMPANY_GROUPS[c.group],
    summary: data?.summary || '',
    updated: data?.updated || '',
    roles: (data?.roles || '').split(',').map(s => s.trim()).filter(Boolean),
    hasGuide: !!data,
  };
}

export function companyById(id: string): Company | undefined {
  return COMPANIES.find(c => c.id === id);
}

/** Every catalogue company with whatever its guide's frontmatter says. */
export function allCompanyMeta(): CompanyMeta[] {
  return COMPANIES.map(c => {
    const src = readSource(c.id);
    return metaFor(c, src ? parseFrontmatter(src).data : null);
  });
}

/** The rendered guide, or the company with hasGuide=false when there is no usable file yet. */
export function loadCompanyGuide(id: string): CompanyGuide | null {
  const c = companyById(id);
  if (!c) return null;
  const src = readSource(id);
  if (!src) return { meta: metaFor(c, null), segments: [], headings: [] };
  try {
    const { data, body } = parseFrontmatter(src);
    if (!body.trim()) return { meta: metaFor(c, null), segments: [], headings: [] };
    const { segments, headings } = renderMarkdown(body);
    return { meta: metaFor(c, data), segments, headings };
  } catch (e) {
    console.warn(`company guide ${id} could not be rendered:`, e);
    return { meta: metaFor(c, null), segments: [], headings: [] };
  }
}
