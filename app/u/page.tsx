import { Suspense } from 'react';
import { PublicProfile } from '@/components/PublicProfile';
export const metadata = { title: 'Profile' };
export default function Page() { return <Suspense fallback={<div className="page"><div className="skeleton" style={{ height: 240 }} /></div>}><PublicProfile /></Suspense>; }
