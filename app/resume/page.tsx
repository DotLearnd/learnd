import { ResumeBuilder } from '@/components/ResumeBuilder';

export const metadata = {
  title: 'Resume builder',
  description: 'Build a clean, ATS-friendly one-column resume from a template, print it to PDF and check it against a 30-point checklist.',
};

export default function Page() {
  return (
    <div className="page resume-wrap">
      <header className="page-intro no-print">
        <h1 style={{ marginBottom: 4 }}>Resume builder</h1>
        <p className="muted">Pick a template, fill in your details and print a clean one-column resume that applicant tracking systems can read. Everything stays in this browser.</p>
      </header>
      <ResumeBuilder />
    </div>
  );
}
