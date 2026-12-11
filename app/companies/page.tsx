import type { Metadata } from 'next';
import { allCompanyMeta } from '@/lib/companies';
import { CompaniesList } from '@/components/CompaniesList';

export const metadata: Metadata = {
  title: 'Company guides',
  description: 'How hiring works at big tech, Indian product companies and service companies, with interview experiences shared by learners.',
};

export default function Page() {
  return <CompaniesList companies={allCompanyMeta()} />;
}
