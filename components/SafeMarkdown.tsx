'use client';
// Renders Markdown in the browser (admin-made articles, AI feedback) without letting any
// HTML through: raw HTML is shown as text, links must be http(s), mailto or in-site, and
// images must be https.
import { useMemo } from 'react';
import { Marked, type Tokens } from 'marked';
import hljs from 'highlight.js/lib/core';
import python from 'highlight.js/lib/languages/python';
import cpp from 'highlight.js/lib/languages/cpp';
import java from 'highlight.js/lib/languages/java';
import javascript from 'highlight.js/lib/languages/javascript';
import sql from 'highlight.js/lib/languages/sql';

hljs.registerLanguage('python', python);
hljs.registerLanguage('cpp', cpp);
hljs.registerLanguage('java', java);
hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('sql', sql);

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const safeHref = (h: string) => /^(https?:\/\/|mailto:|\/(?!\/)|#)/i.test(h.trim());

const md = new Marked({ gfm: true });
md.use({
  renderer: {
    html({ text }: Tokens.HTML | Tokens.Tag) {
      return esc(text);
    },
    link(this: any, { href, title, tokens }: Tokens.Link) {
      const inner = this.parser.parseInline(tokens);
      if (!safeHref(href)) return inner;
      const ext = /^https?:\/\//i.test(href);
      return `<a href="${esc(href)}"${title ? ` title="${esc(title)}"` : ''}${ext ? ' target="_blank" rel="noopener noreferrer nofollow"' : ''}>${inner}</a>`;
    },
    image({ href, title, text }: Tokens.Image) {
      if (!/^https:\/\//i.test(href)) return esc(text);
      return `<img src="${esc(href)}" alt="${esc(text)}"${title ? ` title="${esc(title)}"` : ''} loading="lazy" referrerpolicy="no-referrer">`;
    },
    code({ text, lang }: Tokens.Code) {
      const l = (lang || '').trim().split(/\s+/)[0];
      const body = l && hljs.getLanguage(l) ? hljs.highlight(text, { language: l }).value : esc(text);
      return `<pre class="code single"><code class="hljs">${body}</code></pre>\n`;
    },
    table(this: any, token: Tokens.Table) {
      const cell = (c: Tokens.TableCell, tag: string) => `<${tag}>${this.parser.parseInline(c.tokens)}</${tag}>`;
      const head = token.header.map(c => cell(c, 'th')).join('');
      const body = token.rows.map(r => `<tr>${r.map(c => cell(c, 'td')).join('')}</tr>`).join('');
      return `<div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>\n`;
    },
  },
});

export function renderSafeMarkdown(src: string): string {
  try {
    return md.parse(src || '', { async: false }) as string;
  } catch {
    return `<p>${esc(src || '')}</p>`;
  }
}

export function SafeMarkdown({ text, className = 'prose' }: { text: string; className?: string }) {
  const html = useMemo(() => renderSafeMarkdown(text), [text]);
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
