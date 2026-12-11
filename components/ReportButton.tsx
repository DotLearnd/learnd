'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useStore } from './Store';
import { IFlag } from './icons';
import { communityEnabled, friendlyError, reportPost, REPORT_REASONS, type ReportReason, type ReportTarget } from '@/lib/community';

/** A small "Report" link that opens a reason picker. Posts stay up until an admin decides,
 *  unless three different people report the same post, which hides it automatically. */
export function ReportButton({ type, id, mine = false }: { type: ReportTarget; id: number; mine?: boolean }) {
  const { user, toast } = useStore();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>('spam');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onClick = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onClick); };
  }, [open]);

  if (!communityEnabled || mine) return null;
  if (done) return <span className="tiny faint">Reported</span>;

  const send = async () => {
    setBusy(true);
    try {
      const r = await reportPost(type, id, reason, details);
      setDone(true);
      setOpen(false);
      toast(r === 'already' ? 'You already reported this. Thanks.' : 'Thanks. An admin will take a look.');
    } catch (e) {
      toast(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="report" ref={box}>
      <button type="button" className="link-btn" onClick={() => setOpen(o => !o)} aria-expanded={open} title="Report this post">
        <IFlag width={14} height={14} /> Report
      </button>
      {open && (
        <div className="report-pop card" role="dialog" aria-label="Report this post">
          {!user ? (
            <p className="small" style={{ margin: 0 }}><Link href="/signin/">Sign in</Link> to report a post.</p>
          ) : (
            <>
              <div className="small" style={{ fontWeight: 650, marginBottom: 8 }}>What is wrong with it?</div>
              <div className="stack" style={{ gap: 6 }}>
                {REPORT_REASONS.map(r => (
                  <label key={r.id} className="row small" style={{ gap: 8 }}>
                    <input type="radio" name={`reason-${type}-${id}`} checked={reason === r.id} onChange={() => setReason(r.id)} /> {r.label}
                  </label>
                ))}
              </div>
              <textarea rows={2} maxLength={1000} placeholder="Anything an admin should know (optional)" value={details} onChange={e => setDetails(e.target.value)} style={{ marginTop: 10 }} />
              <div className="row" style={{ marginTop: 10, justifyContent: 'flex-end' }}>
                <button type="button" className="btn sm ghost" onClick={() => setOpen(false)}>Cancel</button>
                <button type="button" className="btn sm primary" onClick={send} disabled={busy}>{busy ? 'Sending…' : 'Send report'}</button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
