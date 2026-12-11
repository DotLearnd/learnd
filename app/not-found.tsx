import Link from 'next/link';
export default function NotFound() {
  return (
    <div className="page"><div className="empty" style={{ marginTop: 40 }}>
      <h1>Page not found</h1>
      <p>This page doesn&apos;t exist, or it moved.</p>
      <Link className="btn primary" href="/">Go home</Link>
    </div></div>
  );
}
