'use client';
// Shows text people wrote exactly as typed: line breaks kept, https links clickable, no HTML.
import { linkify } from '@/lib/community';

export function PlainText({ text, className }: { text: string; className?: string }) {
  return (
    <div className={`plain-text ${className || ''}`}>
      {linkify(text).map((part, i) =>
        part.href ? <a key={i} href={part.href} target="_blank" rel="noopener noreferrer nofollow ugc">{part.text}</a> : <span key={i}>{part.text}</span>,
      )}
    </div>
  );
}
