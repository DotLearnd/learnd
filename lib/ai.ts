'use client';
// Bring-your-own-key AI for the mock interview and resume review.
// The key is kept only in this browser's localStorage and is sent only to the provider the
// learner picked (Anthropic, or an OpenAI-compatible endpoint). It never goes to Supabase or
// to LearnD. Both providers are called straight from the browser with streaming.

export type ProviderKind = 'anthropic' | 'openai';

export interface AiConfig {
  provider: ProviderKind;
  apiKey: string;
  model: string;
  /** OpenAI-compatible only, e.g. https://api.openai.com/v1 */
  baseUrl: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const STORE = 'learnd:ai';

export const ANTHROPIC_MODELS = [
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5 (recommended)' },
  { id: 'claude-opus-5-5', label: 'Claude Opus 5.5 (most capable, costs more)' },
  { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5 (fastest, cheapest)' },
];
export const DEFAULT_ANTHROPIC_MODEL = 'claude-sonnet-5-5';

/** Base URLs of popular OpenAI-compatible APIs. The model name comes from the provider's docs. */
export const OPENAI_PRESETS = [
  { id: 'openai', label: 'OpenAI', baseUrl: 'https://api.openai.com/v1', keyHint: 'sk-…' },
  { id: 'openrouter', label: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1', keyHint: 'sk-or-…' },
  { id: 'groq', label: 'Groq', baseUrl: 'https://api.groq.com/openai/v1', keyHint: 'gsk_…' },
  { id: 'gemini', label: 'Google Gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', keyHint: 'AIza…' },
  { id: 'custom', label: 'Other (any OpenAI-compatible API)', baseUrl: '', keyHint: '' },
];

export const emptyConfig = (): AiConfig => ({ provider: 'anthropic', apiKey: '', model: DEFAULT_ANTHROPIC_MODEL, baseUrl: OPENAI_PRESETS[0].baseUrl });

export function loadAiConfig(): AiConfig {
  try {
    const raw = localStorage.getItem(STORE);
    if (!raw) return emptyConfig();
    const c = JSON.parse(raw) as Partial<AiConfig>;
    return { ...emptyConfig(), ...c };
  } catch {
    return emptyConfig();
  }
}

export function saveAiConfig(c: AiConfig) {
  try { localStorage.setItem(STORE, JSON.stringify(c)); } catch { /* storage blocked: the key lives only for this visit */ }
}

export function forgetAiConfig() {
  try { localStorage.removeItem(STORE); } catch {}
}

export function configProblem(c: AiConfig): string | null {
  if (!c.apiKey.trim()) return 'Paste your API key first.';
  if (!c.model.trim()) return 'Choose or type a model name.';
  if (c.provider === 'openai') {
    if (!/^https:\/\/[^\s]+$/i.test(c.baseUrl.trim())) return 'The base URL must start with https://';
  }
  return null;
}

export class AiError extends Error {
  constructor(message: string, public status?: number) { super(message); }
}

// Models this app knows accept effort settings and server-side refusal fallbacks.
const KNOWN_CLAUDE = new Set(['claude-sonnet-5-5', 'claude-opus-5-5', 'claude-haiku-5-5']);
const FALLBACK_OK = new Set(['claude-sonnet-5-5', 'claude-opus-5-5']);

export interface StreamOptions {
  config: AiConfig;
  system: string;
  messages: ChatMessage[];
  /** Called with each new piece of text as it arrives. */
  onText: (chunk: string) => void;
  signal?: AbortSignal;
  /** 'low' for quick chat turns, 'high' for careful feedback. Only sent to models known to accept it. */
  effort?: 'low' | 'medium' | 'high';
}

/** Streams a reply and resolves with the full text. */
export async function streamChat(o: StreamOptions): Promise<string> {
  const bad = configProblem(o.config);
  if (bad) throw new AiError(bad);
  return o.config.provider === 'anthropic' ? streamAnthropic(o) : streamOpenAI(o);
}

/** Reads a server-sent-events body and calls onEvent with each event's data. */
async function readSse(res: Response, onEvent: (data: string) => void) {
  if (!res.body) throw new AiError('The provider sent no data.');
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true }).replace(/\r\n/g, '\n');
    let i: number;
    while ((i = buf.indexOf('\n\n')) >= 0) {
      const block = buf.slice(0, i);
      buf = buf.slice(i + 2);
      const data = block.split('\n').filter(l => l.startsWith('data:')).map(l => l.slice(5).replace(/^ /, '')).join('\n');
      if (data) onEvent(data);
    }
  }
  if (buf.trim()) {
    const data = buf.split('\n').filter(l => l.startsWith('data:')).map(l => l.slice(5).replace(/^ /, '')).join('\n');
    if (data) onEvent(data);
  }
}

async function httpError(res: Response, provider: string): Promise<AiError> {
  let detail = '';
  try {
    const j = await res.json();
    detail = j?.error?.message || j?.message || (typeof j?.error === 'string' ? j.error : '');
  } catch { /* not JSON */ }
  const s = res.status;
  if (s === 401 || s === 403) return new AiError(`${provider} rejected the key (${s}). Check that you pasted the whole key and that it is active.${detail ? ` ${detail}` : ''}`, s);
  if (s === 404) return new AiError(`${provider} could not find that model or address (404).${detail ? ` ${detail}` : ''}`, s);
  if (s === 429) return new AiError(`${provider} says you are over your rate limit or out of credit (429). Wait a minute or check your billing.${detail ? ` ${detail}` : ''}`, s);
  if (s === 529 || s === 503) return new AiError(`${provider} is overloaded right now. Try again in a moment.`, s);
  return new AiError(`${provider} returned an error (${s}).${detail ? ` ${detail}` : ''}`, s);
}

function networkError(e: unknown, provider: string): never {
  if ((e as Error)?.name === 'AbortError') throw e;
  throw new AiError(`Could not reach ${provider}. Check your connection. Some providers do not allow calls straight from a browser; if this keeps happening, try another provider.`);
}

async function streamAnthropic(o: StreamOptions): Promise<string> {
  const model = o.config.model.trim();
  const known = KNOWN_CLAUDE.has(model);
  const body: Record<string, unknown> = {
    model,
    max_tokens: 64000,
    stream: true,
    system: o.system,
    messages: o.messages.map(m => ({ role: m.role, content: m.content })),
  };
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    'x-api-key': o.config.apiKey.trim(),
    'anthropic-version': '2026-10-21',
    // Lets the API answer a browser directly. Safe here because the key is the learner's own.
    'anthropic-dangerous-direct-browser-access': 'true',
  };
  if (known && o.effort) body.output_config = { effort: o.effort };
  if (FALLBACK_OK.has(model)) {
    // If the model declines a request, the API retries it on a suitable model in the same call.
    headers['anthropic-beta'] = 'server-side-fallback-2026-07-01';
    body.fallbacks = 'default';
  }

  let res: Response;
  try {
    res = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers, body: JSON.stringify(body), signal: o.signal });
  } catch (e) { networkError(e, 'Anthropic'); }
  if (!res!.ok) throw await httpError(res!, 'Anthropic');

  let text = '';
  let stop = '';
  let streamErr = '';
  await readSse(res!, data => {
    let ev: any;
    try { ev = JSON.parse(data); } catch { return; }
    if (ev.type === 'content_block_delta' && ev.delta?.type === 'text_delta') {
      text += ev.delta.text;
      o.onText(ev.delta.text);
    } else if (ev.type === 'message_delta' && ev.delta?.stop_reason) {
      stop = ev.delta.stop_reason;
    } else if (ev.type === 'error') {
      streamErr = ev.error?.message || 'The stream stopped with an error.';
    }
    // thinking blocks and fallback markers carry no text for the learner, so they are skipped
  });
  if (streamErr) throw new AiError(`Anthropic: ${streamErr}`);
  if (stop === 'refusal') throw new AiError('The model declined to answer this. Try rephrasing, or choose another model.');
  if (!text.trim() && stop === 'max_tokens') throw new AiError('The reply was cut off before any text. Try again.');
  return text;
}

async function streamOpenAI(o: StreamOptions): Promise<string> {
  const base = o.config.baseUrl.trim().replace(/\/+$/, '');
  const body = {
    model: o.config.model.trim(),
    stream: true,
    messages: [{ role: 'system', content: o.system }, ...o.messages.map(m => ({ role: m.role, content: m.content }))],
  };
  let res: Response;
  try {
    res = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${o.config.apiKey.trim()}` },
      body: JSON.stringify(body),
      signal: o.signal,
    });
  } catch (e) { networkError(e, 'your provider'); }
  if (!res!.ok) throw await httpError(res!, 'The provider');

  let text = '';
  let finish = '';
  await readSse(res!, data => {
    if (data.trim() === '[DONE]') return;
    let ev: any;
    try { ev = JSON.parse(data); } catch { return; }
    if (ev.error) throw new AiError(`The provider: ${ev.error.message || 'stream error'}`);
    const c = ev.choices?.[0];
    const piece = c?.delta?.content;
    if (typeof piece === 'string' && piece) {
      text += piece;
      o.onText(piece);
    }
    if (c?.finish_reason) finish = c.finish_reason;
  });
  if (!text.trim() && finish === 'content_filter') throw new AiError('The provider filtered this reply. Try rephrasing.');
  return text;
}
