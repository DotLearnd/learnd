'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useStore } from './Store';
import { SafeMarkdown } from './SafeMarkdown';
import { Quiz } from './Quiz';
import { MODULES, moduleById } from '@/lib/catalog';
import {
  adminListContent, checkContent, contentSlug, deleteContent, friendlyError, saveContent,
  type ContentDraft, type ContentItem, type ContentLevel, type QuizQuestion,
} from '@/lib/community';

const blankQ = (): QuizQuestion => ({ q: '', options: ['', '', '', ''], answer: 0, why: '' });
const blankDraft = (): ContentDraft => ({ module_id: 'dsa', slug: '', title: '', summary: '', level: 'beginner', body: '## Introduction\n\nWrite in Markdown. Use **bold**, `code`, lists and tables.\n', quiz: [], published: false });
const LEVELS: ContentLevel[] = ['beginner', 'intermediate', 'advanced'];

function QuizEditor({ quiz, onChange }: { quiz: QuizQuestion[]; onChange: (q: QuizQuestion[]) => void }) {
  const set = (i: number, patch: Partial<QuizQuestion>) => onChange(quiz.map((q, k) => (k === i ? { ...q, ...patch } : q)));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= quiz.length) return;
    const next = [...quiz];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div className="stack">
      {quiz.map((q, i) => (
        <fieldset key={i} className="quiz-edit">
          <legend className="small">Question {i + 1}</legend>
          <textarea rows={2} placeholder="The question" value={q.q} onChange={e => set(i, { q: e.target.value })} />
          <div className="stack" style={{ gap: 6, marginTop: 8 }}>
            {q.options.map((o, k) => (
              <label key={k} className="row" style={{ gap: 8 }}>
                <input type="radio" name={`ans-${i}`} checked={q.answer === k} onChange={() => set(i, { answer: k })} aria-label={`Answer ${String.fromCharCode(65 + k)} is right`} />
                <span className="option-key">{String.fromCharCode(65 + k)}</span>
                <input type="text" placeholder={`Answer ${String.fromCharCode(65 + k)}`} value={o} onChange={e => set(i, { options: q.options.map((x, m) => (m === k ? e.target.value : x)) })} />
              </label>
            ))}
          </div>
          <span className="tiny faint">Tick the circle next to the right answer.</span>
          <textarea rows={2} placeholder="Why the right answer is right (shown after answering)" value={q.why} onChange={e => set(i, { why: e.target.value })} style={{ marginTop: 8 }} />
          <div className="row" style={{ gap: 6, marginTop: 8 }}>
            <button type="button" className="btn sm ghost" onClick={() => move(i, -1)} disabled={i === 0}>Move up</button>
            <button type="button" className="btn sm ghost" onClick={() => move(i, 1)} disabled={i === quiz.length - 1}>Move down</button>
            <button type="button" className="btn sm ghost danger-text" onClick={() => onChange(quiz.filter((_, k) => k !== i))}>Remove</button>
          </div>
        </fieldset>
      ))}
      <button type="button" className="btn sm" onClick={() => onChange([...quiz, blankQ()])}>+ Add question</button>
    </div>
  );
}

function Editor({ initial, onSaved, onClose }: { initial: ContentDraft; onSaved: (c: ContentItem) => void; onClose: () => void }) {
  const { toast } = useStore();
  const [d, setD] = useState<ContentDraft>(initial);
  const [view, setView] = useState<'write' | 'preview' | 'quiz'>('write');
  const [slugTouched, setSlugTouched] = useState(!!initial.slug);
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<ContentDraft>) => setD(x => ({ ...x, ...patch }));
  const problem = checkContent(d);

  const save = async (publish?: boolean) => {
    const draft = publish === undefined ? d : { ...d, published: publish };
    const bad = checkContent(draft);
    if (bad) return toast(bad);
    setSaving(true);
    try {
      const saved = await saveContent(draft);
      setD({ ...saved });
      onSaved(saved);
      toast(saved.published ? 'Saved and published' : 'Saved as draft');
    } catch (e) { toast(friendlyError(e)); } finally { setSaving(false); }
  };

  return (
    <div className="card">
      <div className="row between wrap" style={{ marginBottom: 12 }}>
        <h3 style={{ margin: 0 }}>{d.id ? 'Edit' : 'New'} article{d.published ? <span className="badge green" style={{ marginLeft: 8 }}>Published</span> : <span className="badge" style={{ marginLeft: 8 }}>Draft</span>}</h3>
        <button className="btn sm ghost" onClick={onClose}>Close</button>
      </div>
      <div className="grid two">
        <label className="field"><span>Title</span>
          <input type="text" maxLength={160} value={d.title} onChange={e => set({ title: e.target.value, ...(slugTouched ? {} : { slug: contentSlug(e.target.value) }) })} />
        </label>
        <label className="field"><span>Short name (used in links and progress)</span>
          <input type="text" maxLength={80} value={d.slug} onChange={e => { setSlugTouched(true); set({ slug: contentSlug(e.target.value) }); }} />
        </label>
        <label className="field"><span>Subject</span>
          <select value={d.module_id} onChange={e => set({ module_id: e.target.value })}>{MODULES.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
        </label>
        <label className="field"><span>Level</span>
          <select value={d.level} onChange={e => set({ level: e.target.value as ContentLevel })}>{LEVELS.map(l => <option key={l} value={l}>{l}</option>)}</select>
        </label>
      </div>
      <label className="field" style={{ marginTop: 14 }}><span>Summary (one or two sentences)</span>
        <input type="text" maxLength={400} value={d.summary} onChange={e => set({ summary: e.target.value })} />
      </label>

      <div className="tabs" role="tablist" style={{ marginTop: 18 }}>
        <button role="tab" aria-selected={view === 'write'} onClick={() => setView('write')}>Write</button>
        <button role="tab" aria-selected={view === 'preview'} onClick={() => setView('preview')}>Preview</button>
        <button role="tab" aria-selected={view === 'quiz'} onClick={() => setView('quiz')}>Quiz ({d.quiz.length})</button>
      </div>
      <div style={{ marginTop: 12 }}>
        {view === 'write' && (
          <div className="md-split">
            <textarea className="md-input" rows={22} value={d.body} onChange={e => set({ body: e.target.value })} aria-label="Article body in Markdown" spellCheck />
            <div className="md-preview card" aria-label="Live preview"><SafeMarkdown text={d.body} /></div>
          </div>
        )}
        {view === 'preview' && (
          <div className="page narrow" style={{ padding: 0 }}>
            <h1>{d.title || 'Untitled'}</h1>
            {d.summary && <p className="lead muted">{d.summary}</p>}
            <SafeMarkdown text={d.body} />
            {d.quiz.length > 0 && !checkContent(d) && <div className="section"><Quiz questions={d.quiz} title="Preview" /></div>}
          </div>
        )}
        {view === 'quiz' && <QuizEditor quiz={d.quiz} onChange={quiz => set({ quiz })} />}
      </div>
      {problem && <p className="small form-error" style={{ marginTop: 12 }}>{problem}</p>}
      <div className="row wrap" style={{ gap: 8, marginTop: 16, justifyContent: 'flex-end' }}>
        {d.id && d.published && <Link className="btn sm ghost" href={`/learn-extra/?id=${d.id}`}>Open as a learner</Link>}
        <button className="btn" onClick={() => save()} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        {d.published
          ? <button className="btn" onClick={() => save(false)} disabled={saving}>Unpublish</button>
          : <button className="btn primary" onClick={() => save(true)} disabled={saving}>Publish</button>}
      </div>
    </div>
  );
}

/** Admin-made articles and quiz sets: list, create, edit, publish and unpublish. */
export function AdminContent() {
  const { toast } = useStore();
  const [items, setItems] = useState<ContentItem[] | null>(null);
  const [editing, setEditing] = useState<ContentDraft | null>(null);
  const [filter, setFilter] = useState('');
  useEffect(() => { adminListContent().then(setItems).catch(e => { toast(friendlyError(e)); setItems([]); }); }, []);

  const onSaved = (c: ContentItem) => setItems(cur => [c, ...(cur || []).filter(x => x.id !== c.id)]);
  const togglePublish = async (c: ContentItem) => {
    try { onSaved(await saveContent({ ...c, published: !c.published })); } catch (e) { toast(friendlyError(e)); }
  };
  const remove = async (c: ContentItem) => {
    if (!confirm(`Delete "${c.title}"? Learners' progress on it stays, but the article goes away.`)) return;
    try { await deleteContent(c.id); setItems(cur => (cur || []).filter(x => x.id !== c.id)); } catch (e) { toast(friendlyError(e)); }
  };

  if (editing) return <Editor key={editing.id || 'new'} initial={editing} onSaved={c => { onSaved(c); }} onClose={() => setEditing(null)} />;

  const shown = (items || []).filter(c => !filter || c.module_id === filter);
  return (
    <div>
      <div className="row between wrap" style={{ marginBottom: 14 }}>
        <p className="small muted" style={{ margin: 0, maxWidth: '60ch' }}>Articles and quizzes made here appear for learners on the subject&apos;s page as soon as you publish them. No code or deploy needed.</p>
        <button className="btn primary sm" onClick={() => setEditing(blankDraft())}>+ New article</button>
      </div>
      <div className="filters">
        <select aria-label="Filter by subject" value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="">All subjects</option>{MODULES.map(m => <option key={m.id} value={m.id}>{m.short}</option>)}
        </select>
      </div>
      {items === null ? <div className="skeleton" style={{ height: 160 }} /> : shown.length === 0 ? <div className="empty">No articles yet. Make the first one.</div> : (
        <div className="card table-wrap" style={{ padding: 0 }}>
          <table className="table">
            <thead><tr><th>Title</th><th>Subject</th><th>Quiz</th><th>Status</th><th /></tr></thead>
            <tbody>
              {shown.map(c => (
                <tr key={c.id}>
                  <td><button className="link-btn" onClick={() => setEditing(c)}>{c.title}</button><div className="tiny faint">{c.slug} · updated {new Date(c.updated_at).toLocaleDateString()}</div></td>
                  <td className="small">{moduleById(c.module_id)?.short || c.module_id}</td>
                  <td className="small">{c.quiz.length || '—'}</td>
                  <td>{c.published ? <span className="badge green">Published</span> : <span className="badge">Draft</span>}</td>
                  <td className="nowrap">
                    <button className="btn sm" onClick={() => togglePublish(c)}>{c.published ? 'Unpublish' : 'Publish'}</button>{' '}
                    <button className="btn sm ghost danger-text" onClick={() => remove(c)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
