'use client';
// A light Python editor: a plain <textarea> over a highlight.js copy of the same text, with a
// line-number gutter and line marks (the debugger's current line, the line of an error).
// Tab indents (4 spaces), Shift+Tab dedents, Enter keeps the indentation (one level more after
// a ":"), Ctrl/Cmd+Enter runs. Press Esc and then Tab to move focus out of the editor.
import { forwardRef, useImperativeHandle, useMemo, useRef, type KeyboardEvent } from 'react';
import hljs from 'highlight.js/lib/core';
import python from 'highlight.js/lib/languages/python';

hljs.registerLanguage('python', python);

const INDENT = '    ';

export interface EditorHandle {
  focusLine: (line: number) => void;
}

interface Props {
  value: string;
  onChange: (v: string) => void;
  onRun?: () => void;
  /** The debugger's current line (1-based). */
  currentLine?: number | null;
  /** A line with an error (1-based). */
  errorLine?: number | null;
  label?: string;
  readOnly?: boolean;
  /** id of the text that explains the keys. */
  describedBy?: string;
}

/** Inserts text at the selection, keeping the browser's undo history where it can. */
function insert(ta: HTMLTextAreaElement, text: string, onChange: (v: string) => void) {
  ta.focus();
  let ok = false;
  try {
    ok = document.execCommand('insertText', false, text);
  } catch {
    ok = false;
  }
  if (!ok) {
    ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end');
    onChange(ta.value);
  }
}

export const CodeEditor = forwardRef<EditorHandle, Props>(function CodeEditor({ value, onChange, onRun, currentLine, errorLine, label = 'Python code', readOnly, describedBy }, ref) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const gutter = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const escaped = useRef(false);

  const lineCount = useMemo(() => value.split('\n').length, [value]);
  const html = useMemo(() => {
    try {
      return hljs.highlight(value, { language: 'python', ignoreIllegals: true }).value;
    } catch {
      return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }
  }, [value]);

  useImperativeHandle(ref, () => ({
    focusLine(line: number) {
      const el = ta.current;
      if (!el) return;
      const lines = el.value.split('\n');
      const n = Math.min(Math.max(1, line), lines.length);
      let pos = 0;
      for (let i = 0; i < n - 1; i++) pos += lines[i].length + 1;
      el.focus();
      el.setSelectionRange(pos, pos + lines[n - 1].length);
      const lh = parseFloat(getComputedStyle(el).lineHeight) || 22;
      el.scrollTop = Math.max(0, (n - 4) * lh);
    },
  }));

  const sync = () => {
    const el = ta.current;
    if (!el) return;
    if (gutter.current) gutter.current.scrollTop = el.scrollTop;
    if (layer.current) layer.current.style.transform = `translate(${-el.scrollLeft}px, ${-el.scrollTop}px)`;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onRun?.();
      return;
    }
    if (e.key === 'Escape') {
      escaped.current = true;
      return;
    }
    if (e.key === 'Tab') {
      if (escaped.current) {
        escaped.current = false;
        return; // let focus move on
      }
      e.preventDefault();
      const { selectionStart: s, selectionEnd: end, value: v } = el;
      const lineStart = v.lastIndexOf('\n', s - 1) + 1;
      const multi = v.slice(s, end).includes('\n');
      if (!multi && !e.shiftKey) {
        const col = s - lineStart;
        insert(el, ' '.repeat(4 - (col % 4)), onChange);
        return;
      }
      // Indent or dedent every selected line.
      const blockEnd = end > s && v[end - 1] === '\n' ? end - 1 : end;
      const lineEnd = v.indexOf('\n', blockEnd);
      const stop = lineEnd === -1 ? v.length : lineEnd;
      const block = v.slice(lineStart, stop);
      const lines = block.split('\n');
      const next = lines.map(l => (e.shiftKey ? l.replace(/^ {1,4}|^\t/, '') : INDENT + l)).join('\n');
      el.setSelectionRange(lineStart, stop);
      insert(el, next, onChange);
      el.setSelectionRange(lineStart, lineStart + next.length);
      return;
    }
    escaped.current = false;
    if (e.key === 'Enter' && !e.shiftKey && !e.altKey) {
      const { selectionStart: s, value: v } = el;
      const lineStart = v.lastIndexOf('\n', s - 1) + 1;
      const before = v.slice(lineStart, s);
      const indent = /^[ \t]*/.exec(before)![0];
      const extra = /:\s*(#.*)?$/.test(before) ? INDENT : '';
      e.preventDefault();
      insert(el, '\n' + indent + extra, onChange);
      return;
    }
    if (e.key === 'Backspace' && el.selectionStart === el.selectionEnd) {
      // Backspace in leading spaces removes back to the previous indent stop.
      const { selectionStart: s, value: v } = el;
      const lineStart = v.lastIndexOf('\n', s - 1) + 1;
      const before = v.slice(lineStart, s);
      if (before.length > 0 && /^ +$/.test(before)) {
        const remove = before.length % 4 || 4;
        e.preventDefault();
        el.setSelectionRange(s - remove, s);
        insert(el, '', onChange);
      }
    }
  };

  const mark = (line: number | null | undefined, cls: string) =>
    line && line >= 1 && line <= lineCount ? <div className={`py-mark ${cls}`} style={{ top: `calc(var(--py-pad) + ${line - 1} * var(--py-lh))` }} /> : null;

  return (
    <div className="py-editor">
      <div className="py-gutter" ref={gutter} aria-hidden="true">
        <div className="py-gutter-in">
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i} className={i + 1 === errorLine ? 'err' : i + 1 === currentLine ? 'cur' : undefined}>{i + 1}</div>
          ))}
        </div>
      </div>
      <div className="py-surface">
        <div className="py-layer" ref={layer} aria-hidden="true">
          {mark(currentLine, 'cur')}
          {mark(errorLine, 'err')}
          <pre className="py-hl"><code className="hljs" dangerouslySetInnerHTML={{ __html: html + '\n' }} /></pre>
        </div>
        <textarea
          ref={ta}
          className="py-input"
          value={value}
          onChange={e => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          onScroll={sync}
          onBlur={() => { escaped.current = false; }}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          wrap="off"
          readOnly={readOnly}
          aria-label={label}
          aria-describedby={describedBy}
        />
      </div>
    </div>
  );
});
