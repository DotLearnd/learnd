import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { moduleRouteParams, hasContent } from '@/lib/modules';
import { moduleInfo } from '@/lib/catalog';
import { ModuleOverview } from '@/components/ModuleOverview';

// Static export: one page per module that has content. DSA has its own static route
// (app/learn/dsa), which wins over this dynamic segment.
export const dynamicParams = false;

export function generateStaticParams() {
  return moduleRouteParams();
}

export async function generateMetadata({ params }: { params: Promise<{ module: string }> }): Promise<Metadata> {
  const { module } = await params;
  const m = moduleInfo(module);
  return { title: m.name, description: m.blurb || `Learn ${m.name} for interviews.` };
}

export default async function ModulePage({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params;
  if (!hasContent(module)) notFound();
  return <ModuleOverview id={module} />;
}
