import { MockInterview } from '@/components/MockInterview';

export const metadata = {
  title: 'Mock interview',
  description: 'Practise a realistic interview with an AI interviewer using your own API key, then get a scorecard.',
};

export default function Page() {
  return (
    <div className="page" style={{ maxWidth: 920 }}>
      <header className="page-intro">
        <h1 style={{ marginBottom: 4 }}>Mock interview</h1>
        <p className="muted">An AI interviewer asks one question at a time and follows up on your answers. When you finish you get a scorecard with model answers. Bring your own API key; it stays in this browser.</p>
      </header>
      <MockInterview />
    </div>
  );
}
