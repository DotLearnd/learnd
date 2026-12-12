import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Fragment } from 'react';
import { PY_EXERCISES, pyExercise, pyPoints } from '@/lib/py-exercises';
import { articleBySlug } from '@/lib/dsa';
import { moduleArticle } from '@/lib/modules';
import { Workbench } from '@/components/py/Workbench';

export const dynamicParams = false;

export function generateStaticParams() {
  return PY_EXERCISES.map(e => ({ id: e.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const e = pyExercise((await params).id);
  if (!e) return {};
  return { title: `${e.title} (Python)`, description: e.prompt.split('\n')[0].slice(0, 160) };
}

/** The prompt's tiny format: blank lines split paragraphs, `backticks` mark code. */
function Prompt({ text }: { text: string }) {
  return (
    <>
      {text.split(/\n\s*\n/).map((p, i) => (
        <p key={i}>
          {p.split(/(`[^`]+`)/).map((part, j) => (part.startsWith('`') && part.endsWith('`') && part.length > 2 ? <code key={j}>{part.slice(1, -1)}</code> : <Fragment key={j}>{part}</Fragment>))}
        </p>
      ))}
    </>
  );
}

export default async function ExercisePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const e = pyExercise(id);
  if (!e) notFound();
  const i = PY_EXERCISES.indexOf(e);
  const prev = PY_EXERCISES[i - 1];
  const next = PY_EXERCISES[i + 1];
  const article = e.module ? null : articleBySlug(e.article);
  const lesson = e.module ? moduleArticle(e.module, e.article) : undefined;
  return (
    <div className="page wide">
      <nav className="crumbs small"><Link href="/code/">Python</Link> <span className="faint">/</span> <span className="muted">{e.title}</span></nav>
      <h1 style={{ marginBottom: 6 }}>{e.title}</h1>
      <div className="row wrap small" style={{ gap: 8, marginBottom: 12 }}>
        <span className={`badge ${e.difficulty === 'Easy' ? 'green' : 'gold'}`}>{e.difficulty}</span>
        <span className="badge">{e.topic}</span>
        <span className="muted">{pyPoints(e)} points</span>
        {article && <Link href={`/learn/dsa/${article.slug}/`} className="small">Learn the idea: {article.title}</Link>}
        {lesson && <Link href={`/learn/${e.module}/${lesson.slug}/`} className="small">Learn the idea: {lesson.title}</Link>}
      </div>
      <div className="prose py-prompt">
        <Prompt text={e.prompt} />
        <p className="small muted">Write the function <code>{e.fn}</code>. Check answer runs {e.tests.length} visible tests and {e.hidden.length} hidden ones.</p>
      </div>
      <Workbench storageName={`py:code:${e.id}`} starter={e.starter} exercise={e} />
      <nav className="row between wrap section small" aria-label="More exercises">
        {prev ? <Link href={`/code/${prev.id}/`}>Previous: {prev.title}</Link> : <span />}
        {next ? <Link href={`/code/${next.id}/`}>Next: {next.title}</Link> : <Link href="/code/">All exercises</Link>}
      </nav>
    </div>
  );
}
