import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { articleRouteParams, moduleArticle, moduleNeighbours } from '@/lib/modules';
import { moduleInfo } from '@/lib/catalog';
import { loadModuleArticle, loadModuleQuiz } from '@/lib/markdown';
import { ArticleView } from '@/components/ArticleView';

export const dynamicParams = false;

export function generateStaticParams() {
  return articleRouteParams();
}

type Params = { params: Promise<{ module: string; slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { module, slug } = await params;
  const a = moduleArticle(module, slug);
  return a ? { title: `${a.title} · ${moduleInfo(module).short}`, description: a.summary } : {};
}

export default async function ModuleArticlePage({ params }: Params) {
  const { module, slug } = await params;
  const meta = moduleArticle(module, slug);
  if (!meta) notFound();
  const { segments, headings } = loadModuleArticle(module, slug);
  const quiz = loadModuleQuiz(module, slug);
  const { prev, next } = moduleNeighbours(module, slug);
  const info = moduleInfo(module);
  return (
    <ArticleView
      module={{ id: module, name: info.name }}
      meta={{ slug: meta.slug, title: meta.title, summary: meta.summary, level: meta.level, minutes: meta.minutes }}
      section={meta.sectionTitle}
      segments={segments}
      headings={headings.filter(h => h.depth <= 3)}
      quiz={quiz}
      prev={prev ? { slug: prev.slug, title: prev.title } : null}
      next={next ? { slug: next.slug, title: next.title } : null}
    />
  );
}
