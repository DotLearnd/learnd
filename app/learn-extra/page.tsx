import { Suspense } from 'react';
import { ExtraReader } from '@/components/ExtraReader';

export const metadata = { title: 'Article' };

export default function Page() {
  return <Suspense fallback={<div className="page narrow"><div className="skeleton" style={{ height: 300 }} /></div>}><ExtraReader /></Suspense>;
}
