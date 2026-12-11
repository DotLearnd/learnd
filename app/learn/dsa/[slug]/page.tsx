import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ARTICLES, articleBySlug, itemByKey, stepForArticle, STEP_ARTICLES, STEPS } from '@/lib/dsa';
import { loadArticle, loadQuiz } from '@/lib/markdown';
import { ArticleView } from '@/components/ArticleView';

export const dynamicParams = false;

export function generateStaticParams() {
  return ARTICLES.map(a => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = articleBySlug((await params).slug);
  return a ? { title: a.title, description: a.summary } : {};
}

// Articles in path order, so "next" follows the learning path.
const ORDER = STEPS.flatMap(s => STEP_ARTICLES[s.id] || []).filter((s, i, all) => all.indexOf(s) === i);

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const meta = articleBySlug(slug);
  if (!meta) notFound();
  const { segments, headings } = loadArticle(meta);
  const quiz = loadQuiz(slug);
  const step = stepForArticle(slug);
  const pos = ORDER.indexOf(slug);
  const prev = pos > 0 ? articleBySlug(ORDER[pos - 1]) : undefined;
  const next = pos >= 0 && pos < ORDER.length - 1 ? articleBySlug(ORDER[pos + 1]) : undefined;
  const problems = meta.problems.map(k => itemByKey(k)).filter(Boolean) as NonNullable<ReturnType<typeof itemByKey>>[];
  return (
    <ArticleView
      meta={meta}
      segments={segments}
      headings={headings.filter(h => h.depth <= 3)}
      quiz={quiz}
      step={step ? { n: step.n, title: step.title } : null}
      prev={prev ? { slug: prev.slug, title: prev.title } : null}
      next={next ? { slug: next.slug, title: next.title } : null}
      problems={problems}
    />
  );
}
