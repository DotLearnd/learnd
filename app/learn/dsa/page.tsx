import type { Metadata } from 'next';
import { DsaPath } from '@/components/DsaPath';

export const metadata: Metadata = { title: 'DSA path', description: 'A step-by-step path through data structures and algorithms.' };

export default function Page() {
  return <DsaPath />;
}
