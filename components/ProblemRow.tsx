'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Comments } from './Comments';
import { keyFor, leetcodeUrl, searchUrl, pointsForItem, TAG_LABEL, type PathItem } from '@/lib/dsa';
import { useStore } from './Store';
import { IExternal, IVideo } from './icons';

export function ProblemRow({ item, showTags = true, article }: { item: PathItem; showTags?: boolean; article?: { slug: string; title: string } }) {
  const { isDone, toggle } = useStore();
  const key = keyFor.item(item.key);
  const done = isDone(key);
  const id = `cb-${item.key}`;
  const [talk, setTalk] = useState(false);
  return (
    <>
    <div className={`item-row ${done ? 'done' : ''}`}>
      <input id={id} type="checkbox" className="check" checked={done} onChange={() => toggle(key, pointsForItem(item))} aria-label={`Mark ${item.title} as done`} />
      <label htmlFor={id} className="title" style={{ cursor: 'pointer' }}>
        <span className="name">{item.title}</span>
        {item.kind === 'concept' && item.note && <div className="small muted">{item.note}</div>}
      </label>
      <div className="links">
        {item.difficulty && <span className={`badge diff-${item.difficulty}`} style={{ background: 'transparent' }}>{item.difficulty}</span>}
        {showTags && item.tags?.filter(t => t !== 'sde').map(t => <span key={t} className="badge gold hide-sm">{TAG_LABEL[t]}</span>)}
        {article && <Link className="link-chip" href={`/learn/dsa/${article.slug}/`} title={article.title}>Read</Link>}
        {item.lc ? (
          <a className="link-chip" href={leetcodeUrl(item.lc)} target="_blank" rel="noopener noreferrer">LeetCode <IExternal width={12} /></a>
        ) : item.kind === 'problem' ? (
          <a className="link-chip" href={`https://www.google.com/search?q=${encodeURIComponent(item.title + ' problem')}`} target="_blank" rel="noopener noreferrer">Find it <IExternal width={12} /></a>
        ) : null}
        {item.kind === 'problem' && <button type="button" className="link-chip" aria-expanded={talk} onClick={() => setTalk(t => !t)} title="Discuss this problem">Discuss</button>}
        <a className="link-chip" href={searchUrl(item.title)} target="_blank" rel="noopener noreferrer" aria-label={`Videos about ${item.title}`}><IVideo width={13} /></a>
      </div>
    </div>
    {talk && <div className="problem-talk"><Comments target={`problem:${item.key}`} title={`Discuss: ${item.title}`} /></div>}
    </>
  );
}
