'use client';
import { useEffect, useState } from 'react';
import { ICopy, ICheck } from './icons';

const LABEL: Record<string, string> = { python: 'Python', cpp: 'C++', java: 'Java', javascript: 'JavaScript' };
const KEY = 'learnd:lang';
const EVENT = 'learnd-lang';

/** The language a learner picked once applies to every code box on every page. */
export function usePreferredLang(available: string[]) {
  const [lang, setLang] = useState(available[0]);
  useEffect(() => {
    const read = () => {
      const saved = localStorage.getItem(KEY);
      if (saved && available.includes(saved)) setLang(saved);
    };
    read();
    window.addEventListener(EVENT, read);
    return () => window.removeEventListener(EVENT, read);
  }, [available.join()]);
  const choose = (l: string) => {
    try { localStorage.setItem(KEY, l); } catch {}
    setLang(l);
    window.dispatchEvent(new Event(EVENT));
  };
  return [lang, choose] as const;
}

export function CodeTabs({ blocks }: { blocks: { lang: string; html: string; raw: string }[] }) {
  const langs = blocks.map(b => b.lang);
  const [lang, choose] = usePreferredLang(langs);
  const [copied, setCopied] = useState(false);
  const cur = blocks.find(b => b.lang === lang) || blocks[0];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(cur.raw);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {}
  };
  return (
    <div className="code-tabs">
      <div className="tabbar" role="tablist">
        {blocks.map(b => (
          <button key={b.lang} role="tab" aria-selected={b.lang === cur.lang} onClick={() => choose(b.lang)}>{LABEL[b.lang] || b.lang}</button>
        ))}
        <button className="copy" onClick={copy} aria-label="Copy code" title="Copy code">
          {copied ? <ICheck width={15} /> : <ICopy width={15} />}
        </button>
      </div>
      <pre className="code" key={cur.lang}><code className={`hljs lang-${cur.lang}`} dangerouslySetInnerHTML={{ __html: cur.html }} /></pre>
    </div>
  );
}
