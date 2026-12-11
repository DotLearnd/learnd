'use client';
import { useState, type ReactNode } from 'react';
import { usePersisted } from './Store';
import {
  CHECKLIST, CHECK_TOTAL, SECTION_TITLES, TEMPLATES, cloneTemplate, lines, resumeText, sectionTitle, visibleSections,
  type Group, type Job, type Project, type Resume, type School, type SectionId,
} from './ResumeData';
import { ResumeReview } from './ResumeReview';
import { IPrinter, ITrash } from './icons';

type Tab = 'build' | 'checklist' | 'review';

// ---------- preview (the printable sheet) ----------

function Sheet({ r }: { r: Resume }) {
  const contact = [r.email, r.phone, r.location, ...lines(r.links)].filter(Boolean);
  return (
    <article className="resume-sheet" aria-label="Resume preview">
      <header className="rs-head">
        <h1>{r.name || 'Your name'}</h1>
        {r.headline ? <p className="rs-headline">{r.headline}</p> : null}
        {contact.length ? <p className="rs-contact">{contact.join('  |  ')}</p> : null}
      </header>
      {visibleSections(r).map(id => (
        <section key={id} className="rs-section">
          <h2>{sectionTitle(r, id)}</h2>
          {id === 'summary' ? <p>{r.summary}</p> : null}
          {id === 'skills' ? (
            <ul className="rs-skills">
              {r.skills.filter(g => g.items.trim()).map((g, i) => <li key={i}>{g.label ? <b>{g.label}: </b> : null}{g.items}</li>)}
            </ul>
          ) : null}
          {id === 'experience' ? r.experience.map((j, i) => (
            <div key={i} className="rs-item">
              <div className="rs-row"><span><b>{j.title}</b>{j.org ? `, ${j.org}` : ''}{j.location ? `, ${j.location}` : ''}</span><span className="rs-dates">{j.dates}</span></div>
              <ul>{lines(j.bullets).map((x, k) => <li key={k}>{x}</li>)}</ul>
            </div>
          )) : null}
          {id === 'projects' ? r.projects.map((p, i) => (
            <div key={i} className="rs-item">
              <div className="rs-row"><span><b>{p.name}</b>{p.tech ? ` | ${p.tech}` : ''}{p.link ? ` | ${p.link}` : ''}</span><span className="rs-dates">{p.dates}</span></div>
              <ul>{lines(p.bullets).map((x, k) => <li key={k}>{x}</li>)}</ul>
            </div>
          )) : null}
          {id === 'education' ? r.education.map((e, i) => (
            <div key={i} className="rs-item">
              <div className="rs-row"><span><b>{e.degree}</b>{e.school ? `, ${e.school}` : ''}{e.location ? `, ${e.location}` : ''}</span><span className="rs-dates">{e.dates}</span></div>
              {e.details.trim() ? <p>{e.details}</p> : null}
            </div>
          )) : null}
          {id === 'extras' ? <ul>{r.extras.filter(g => g.items.trim()).map((g, i) => <li key={i}>{g.label ? <b>{g.label}: </b> : null}{g.items}</li>)}</ul> : null}
        </section>
      ))}
    </article>
  );
}

// ---------- editor ----------

function Text({ label, value, onChange, placeholder, area, rows = 3, hint }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; area?: boolean; rows?: number; hint?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      {area ? <textarea rows={rows} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} />
        : <input type="text" value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} />}
      {hint ? <span className="hint">{hint}</span> : null}
    </label>
  );
}

function ListEditor<T>({ items, onChange, blank, addLabel, render, title }: {
  items: T[]; onChange: (v: T[]) => void; blank: T; addLabel: string; title: (t: T, i: number) => string;
  render: (t: T, set: (patch: Partial<T>) => void) => ReactNode;
}) {
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div className="stack" style={{ gap: 10 }}>
      {items.map((t, i) => (
        <div key={i} className="rb-entry">
          <div className="row between wrap" style={{ gap: 6 }}>
            <b className="small">{title(t, i)}</b>
            <span className="row" style={{ gap: 4 }}>
              <button type="button" className="btn ghost sm" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
              <button type="button" className="btn ghost sm" aria-label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)}>↓</button>
              <button type="button" className="btn ghost sm" aria-label="Remove" onClick={() => onChange(items.filter((_, k) => k !== i))}><ITrash width={14} height={14} /></button>
            </span>
          </div>
          {render(t, patch => onChange(items.map((x, k) => (k === i ? { ...x, ...patch } : x))))}
        </div>
      ))}
      <button type="button" className="btn ghost sm" style={{ alignSelf: 'flex-start' }} onClick={() => onChange([...items, { ...blank }])}>+ {addLabel}</button>
    </div>
  );
}

function Editor({ r, set }: { r: Resume; set: (patch: Partial<Resume>) => void }) {
  const moveSection = (id: SectionId, d: number) => {
    const i = r.order.indexOf(id);
    const j = i + d;
    if (j < 0 || j >= r.order.length) return;
    const next = [...r.order];
    [next[i], next[j]] = [next[j], next[i]];
    set({ order: next });
  };
  const bulletsHint = 'One bullet per line. Start with a verb and add a number.';

  const blocks: Record<SectionId, ReactNode> = {
    summary: <Text label="Summary" area rows={4} value={r.summary} onChange={v => set({ summary: v })} placeholder="2–3 lines: who you are, your strongest skills and what you want next." />,
    skills: (
      <ListEditor<Group> items={r.skills} onChange={v => set({ skills: v })} blank={{ label: '', items: '' }} addLabel="Add skill group" title={(g, i) => g.label || `Group ${i + 1}`}
        render={(g, s) => <div className="rb-two"><Text label="Group" value={g.label} onChange={v => s({ label: v })} placeholder="Languages" /><Text label="Skills" value={g.items} onChange={v => s({ items: v })} placeholder="Java, Python, SQL" /></div>} />
    ),
    experience: (
      <>
        <Text label="Section title" value={r.experienceTitle} onChange={v => set({ experienceTitle: v })} placeholder="Experience" />
        <ListEditor<Job> items={r.experience} onChange={v => set({ experience: v })} blank={{ title: '', org: '', location: '', dates: '', bullets: '' }} addLabel="Add role" title={(j, i) => j.title || `Role ${i + 1}`}
          render={(j, s) => (<>
            <div className="rb-two">
              <Text label="Title" value={j.title} onChange={v => s({ title: v })} placeholder="Software Engineer" />
              <Text label="Company" value={j.org} onChange={v => s({ org: v })} />
              <Text label="Location" value={j.location} onChange={v => s({ location: v })} placeholder="City or Remote" />
              <Text label="Dates" value={j.dates} onChange={v => s({ dates: v })} placeholder="Jan 2024 – Present" />
            </div>
            <Text label="Bullets" area rows={4} value={j.bullets} onChange={v => s({ bullets: v })} hint={bulletsHint} />
          </>)} />
      </>
    ),
    projects: (
      <ListEditor<Project> items={r.projects} onChange={v => set({ projects: v })} blank={{ name: '', tech: '', link: '', dates: '', bullets: '' }} addLabel="Add project" title={(p, i) => p.name || `Project ${i + 1}`}
        render={(p, s) => (<>
          <div className="rb-two">
            <Text label="Name" value={p.name} onChange={v => s({ name: v })} />
            <Text label="Tech" value={p.tech} onChange={v => s({ tech: v })} placeholder="React, Node.js" />
            <Text label="Link" value={p.link} onChange={v => s({ link: v })} placeholder="github.com/you/project" />
            <Text label="Dates" value={p.dates} onChange={v => s({ dates: v })} placeholder="2025" />
          </div>
          <Text label="Bullets" area rows={3} value={p.bullets} onChange={v => s({ bullets: v })} hint={bulletsHint} />
        </>)} />
    ),
    education: (
      <ListEditor<School> items={r.education} onChange={v => set({ education: v })} blank={{ degree: '', school: '', location: '', dates: '', details: '' }} addLabel="Add education" title={(e, i) => e.degree || `Education ${i + 1}`}
        render={(e, s) => (<>
          <div className="rb-two">
            <Text label="Degree" value={e.degree} onChange={v => s({ degree: v })} placeholder="B.Tech in Computer Science" />
            <Text label="School" value={e.school} onChange={v => s({ school: v })} />
            <Text label="Location" value={e.location} onChange={v => s({ location: v })} />
            <Text label="Dates" value={e.dates} onChange={v => s({ dates: v })} placeholder="2022 – 2026" />
          </div>
          <Text label="Details" value={e.details} onChange={v => s({ details: v })} placeholder="CGPA, relevant coursework, honours" />
        </>)} />
    ),
    extras: (
      <>
        <Text label="Section title" value={r.extrasTitle} onChange={v => set({ extrasTitle: v })} placeholder="Achievements, Certifications…" />
        <ListEditor<Group> items={r.extras} onChange={v => set({ extras: v })} blank={{ label: '', items: '' }} addLabel="Add line" title={(_, i) => `Line ${i + 1}`}
          render={(g, s) => <Text label="Text" value={g.items} onChange={v => s({ items: v })} placeholder="Rated Expert on Codeforces" />} />
      </>
    ),
  };

  return (
    <div className="stack rb-editor">
      <details className="card rb-block" open>
        <summary>Header</summary>
        <div className="rb-two">
          <Text label="Full name" value={r.name} onChange={v => set({ name: v })} />
          <Text label="Headline" value={r.headline} onChange={v => set({ headline: v })} placeholder="Software Engineer" />
          <Text label="Email" value={r.email} onChange={v => set({ email: v })} />
          <Text label="Phone" value={r.phone} onChange={v => set({ phone: v })} />
          <Text label="Location" value={r.location} onChange={v => set({ location: v })} placeholder="City, Country" />
        </div>
        <Text label="Links" area rows={2} value={r.links} onChange={v => set({ links: v })} hint="One per line, for example github.com/you" />
      </details>
      {r.order.map((id, i) => (
        <details key={id} className="card rb-block">
          <summary>
            {id === 'experience' ? r.experienceTitle || 'Experience' : id === 'extras' ? r.extrasTitle || 'Extras' : SECTION_TITLES[id]}
            <span className="rb-order" onClick={e => e.preventDefault()}>
              <button type="button" className="btn ghost sm" aria-label="Move section up" disabled={i === 0} onClick={() => moveSection(id, -1)}>↑</button>
              <button type="button" className="btn ghost sm" aria-label="Move section down" disabled={i === r.order.length - 1} onClick={() => moveSection(id, 1)}>↓</button>
            </span>
          </summary>
          <div className="stack" style={{ gap: 10 }}>{blocks[id]}</div>
        </details>
      ))}
    </div>
  );
}

// ---------- checklist ----------

function Checklist() {
  const [ticks, setTicks, loaded] = usePersisted<Record<string, boolean>>('resume-checklist', {});
  const done = CHECKLIST.reduce((n, g) => n + g.items.filter(x => ticks[x.id]).length, 0);
  return (
    <div className="stack">
      <div className="card row between wrap">
        <div style={{ flex: 1, minWidth: 200 }}>
          <b>{loaded ? done : 0} of {CHECK_TOTAL} done</b>
          <div className="bar" style={{ marginTop: 8 }}><span style={{ width: `${(done / CHECK_TOTAL) * 100}%` }} /></div>
        </div>
        <button className="btn ghost sm" disabled={!done} onClick={() => { if (confirm('Clear all ticks?')) setTicks({}); }}>Clear ticks</button>
      </div>
      <p className="muted small" style={{ margin: 0 }}>Your ticks are saved in this browser.</p>
      {CHECKLIST.map(g => (
        <section key={g.title} className="card">
          <h3>{g.title}</h3>
          <div className="stack" style={{ gap: 8 }}>
            {g.items.map(x => (
              <label key={x.id} className="rb-check">
                <input type="checkbox" className="check" checked={!!ticks[x.id]} onChange={e => setTicks(t => ({ ...t, [x.id]: e.target.checked }))} />
                <span>{x.text}</span>
              </label>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

// ---------- page ----------

export function ResumeBuilder() {
  const [r, setR, loaded] = usePersisted<Resume>('resume', cloneTemplate(TEMPLATES[0].id));
  const [tab, setTab] = useState<Tab>('build');
  const [view, setView] = useState<'edit' | 'preview'>('edit');
  const [copied, setCopied] = useState('');
  const set = (patch: Partial<Resume>) => setR(prev => ({ ...prev, ...patch }));

  const pick = (id: string) => {
    if (id === r.template) return;
    if (!confirm('Load this template? It replaces what is in the builder now. Copy your text out first if you want to keep it.')) return;
    setR(cloneTemplate(id));
  };
  const copy = async (md: boolean) => {
    try { await navigator.clipboard.writeText(resumeText(r, md)); setCopied(md ? 'Markdown copied' : 'Text copied'); }
    catch { setCopied('Copy failed'); }
    setTimeout(() => setCopied(''), 2000);
  };
  const print = () => {
    const prev = document.title;
    document.title = `${(r.name || 'Resume').trim().replace(/\s+/g, '-')}-Resume`;
    window.print();
    setTimeout(() => { document.title = prev; }, 500);
  };

  return (
    <div className="resume-page">
      <div className="seg rb-tabs no-print" role="tablist" aria-label="Resume tools">
        <button role="tab" aria-selected={tab === 'build'} aria-pressed={tab === 'build'} onClick={() => setTab('build')}>Build</button>
        <button role="tab" aria-selected={tab === 'checklist'} aria-pressed={tab === 'checklist'} onClick={() => setTab('checklist')}>Checklist</button>
        <button role="tab" aria-selected={tab === 'review'} aria-pressed={tab === 'review'} onClick={() => setTab('review')}>AI review</button>
      </div>

      {tab === 'checklist' ? <div className="no-print"><Checklist /></div> : null}
      {tab === 'review' ? <div className="no-print"><ResumeReview text={resumeText(r, false)} /></div> : null}

      {tab === 'build' ? (
        !loaded ? <div className="skeleton" style={{ height: 400 }} /> : (
          <>
            <div className="card rb-toolbar no-print">
              <label className="field" style={{ flex: '1 1 220px' }}>
                <span>Template</span>
                <select value={TEMPLATES.some(t => t.id === r.template) ? r.template : ''} onChange={e => pick(e.target.value)}>
                  {!TEMPLATES.some(t => t.id === r.template) ? <option value="">Your own</option> : null}
                  {TEMPLATES.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
                <span className="hint">{TEMPLATES.find(t => t.id === r.template)?.who ?? 'Edited from a template.'}</span>
              </label>
              <div className="row wrap" style={{ gap: 8 }}>
                <button className="btn primary" onClick={print}><IPrinter width={15} height={15} aria-hidden="true" /> Print / Save as PDF</button>
                <button className="btn ghost sm" onClick={() => copy(false)}>Copy as text</button>
                <button className="btn ghost sm" onClick={() => copy(true)}>Copy as Markdown</button>
                {copied ? <span className="small" role="status">{copied}</span> : null}
              </div>
            </div>
            <p className="muted small no-print">Saved in this browser as you type. Sample names and companies are made up: replace every line with your own. In the print dialog choose &quot;Save as PDF&quot; and turn off headers and footers.</p>
            <div className="seg rb-view no-print" aria-label="Show">
              <button aria-pressed={view === 'edit'} onClick={() => setView('edit')}>Edit</button>
              <button aria-pressed={view === 'preview'} onClick={() => setView('preview')}>Preview</button>
            </div>
            <div className={`rb-layout view-${view}`}>
              <div className="rb-edit-col no-print"><Editor r={r} set={set} /></div>
              <div className="rb-preview-col"><Sheet r={r} /></div>
            </div>
          </>
        )
      ) : null}
    </div>
  );
}
