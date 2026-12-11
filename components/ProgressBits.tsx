'use client';
import { heatmap, type Badge } from '@/lib/progress';

export function Heatmap({ activity, weeks = 26 }: { activity: Record<string, number>; weeks?: number }) {
  const cols = heatmap(activity, weeks);
  const level = (n: number) => (n === 0 ? '' : n <= 1 ? 'l1' : n <= 3 ? 'l2' : n <= 6 ? 'l3' : 'l4');
  const active = Object.values(activity).filter(n => n > 0).length;
  return (
    <div>
      <div className="heatmap" role="img" aria-label={`Activity over the last ${weeks} weeks: ${active} active days`}>
        {cols.map((col, k) => (
          <div className="col" key={k} style={{ ["--i" as string]: k }}>
            {col.map(d => <div key={d.day} className={`d ${level(d.n)} ${d.future ? 'future' : ''}`} title={`${d.day}: ${d.n} done`} />)}
          </div>
        ))}
      </div>
      <div className="row tiny faint" style={{ marginTop: 8, gap: 6 }}>
        Less <span className="heatmap"><span className="d" /><span className="d l1" /><span className="d l2" /><span className="d l3" /><span className="d l4" /></span> More
      </div>
    </div>
  );
}

export function Badges({ badges }: { badges: Badge[] }) {
  return (
    <div className="badges">
      {badges.map(b => (
        <div key={b.id} className={`badge-card ${b.earned ? 'earned' : ''}`} title={b.desc}>
          <div className="medal" aria-hidden="true">{b.icon}</div>
          <div className="name">{b.name}</div>
          <div className="desc">{b.desc}</div>
        </div>
      ))}
    </div>
  );
}
