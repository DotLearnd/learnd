import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { COMPANIES } from '@/lib/catalog';
import { loadCompanyGuide } from '@/lib/companies';
import { CodeTabs } from '@/components/CodeTabs';
import { Experiences } from '@/components/Experiences';
import { CompanyTarget } from '@/components/CompaniesList';

export const dynamicParams = false;

export function generateStaticParams() {
  return COMPANIES.map(c => ({ id: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const g = loadCompanyGuide((await params).id);
  if (!g) return {};
  return { title: `${g.meta.name} interview guide`, description: g.meta.summary || `How interviews at ${g.meta.name} work, and experiences shared by learners.` };
}

export default async function CompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const guide = loadCompanyGuide(id);
  if (!guide) notFound();
  const { meta, segments, headings } = guide;
  const toc = headings.filter(h => h.depth === 2);
  return (
    <div className="page">
      <nav className="crumbs small"><Link href="/companies/">Companies</Link> <span className="faint">/</span> <span className="muted">{meta.name}</span></nav>
      <header className="company-head">
        <div className="company-logo" aria-hidden="true">{meta.name.slice(0, 1)}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 style={{ margin: 0 }}>{meta.name}</h1>
          <div className="row wrap small muted" style={{ gap: 8, marginTop: 4 }}>
            <span className="badge gold">{meta.groupLabel}</span>
            {meta.updated && <span>Guide updated {meta.updated}</span>}
            {meta.roles.length > 0 && <span>Roles: {meta.roles.join(', ')}</span>}
          </div>
        </div>
        <CompanyTarget id={meta.id} />
      </header>
      {meta.summary && <p className="lead muted" style={{ maxWidth: '70ch' }}>{meta.summary}</p>}

      <div className={meta.hasGuide ? 'article-layout' : ''}>
        <div style={{ minWidth: 0 }}>
          {meta.hasGuide ? (
            <article className="prose">
              {segments.map((s, k) =>
                s.kind === 'html' ? <div key={k} dangerouslySetInnerHTML={{ __html: s.html }} /> :
                s.kind === 'code' ? <CodeTabs key={k} blocks={s.blocks} /> : null,
              )}
              <p className="small faint">Hiring processes change. This guide describes what candidates commonly report; always check the company&apos;s own careers page.</p>
            </article>
          ) : (
            <div className="empty">
              <strong>Guide coming soon.</strong>
              <p className="small" style={{ margin: '6px 0 0' }}>The {meta.name} guide is being written. Meanwhile, read what other learners say below, or share your own interview.</p>
            </div>
          )}
          <Experiences company={meta.id} companyName={meta.name} />
        </div>
        {meta.hasGuide && toc.length > 1 && (
          <aside className="toc" aria-label="On this page">
            <div className="group-title" style={{ marginTop: 0 }}>On this page</div>
            {toc.map(h => <a key={h.id} href={`#${h.id}`}>{h.text}</a>)}
            <a href="#experiences">Interview experiences</a>
          </aside>
        )}
      </div>
    </div>
  );
}
