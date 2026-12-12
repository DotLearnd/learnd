import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { moduleRouteParams, moduleArticles, hasContent } from '@/lib/modules';
import { moduleInfo } from '@/lib/catalog';
import { loadModuleQuiz } from '@/lib/markdown';
import { finalLength } from '@/lib/course';
import { FinalTest } from '@/components/FinalTest';

// A course's final test: questions drawn from every lesson's quiz. The static segment
// "final-test" wins over app/learn/[module]/[slug], and no lesson may use that slug.
export const dynamicParams = false;

export function generateStaticParams() {
  return moduleRouteParams();
}

type Params = { params: Promise<{ module: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { module } = await params;
  return { title: `Final test · ${moduleInfo(module).short}`, description: `The final test of the ${moduleInfo(module).name} course.` };
}

export default async function FinalTestPage({ params }: Params) {
  const { module } = await params;
  if (!hasContent(module)) notFound();
  const pools = moduleArticles(module).map(a => ({ slug: a.slug, title: a.title, questions: loadModuleQuiz(module, a.slug) }));
  const info = moduleInfo(module);
  return <FinalTest id={module} name={info.name} short={info.short} length={finalLength(module)} pools={pools} />;
}
