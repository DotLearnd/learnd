// Browser side of the Python runner: owns the Web Worker (public/py-worker.js), enforces the
// time limit, and stops a run by terminating the worker. One runner is shared by every page,
// so Python stays loaded while the learner moves between exercises.
import { buildProgram, parseResult, type ProgramOptions, type RunResult } from './py-runner';

export const PYODIDE_VERSION = '0.27.7';
export const PYODIDE_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
/** How long one run may take once Python is loaded. */
export const RUN_LIMIT_MS = 10_000;
/** How long the first download may take before we give up. */
export const LOAD_LIMIT_MS = 120_000;

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';

export type Phase = 'idle' | 'loading' | 'running';

export type Outcome =
  | { kind: 'done'; result: RunResult }
  | { kind: 'timeout' }
  | { kind: 'stopped' }
  | { kind: 'failed'; error: string; loading: boolean };

export interface RunHooks {
  onPhase?: (p: Phase) => void;
  onOutput?: (kind: 'out' | 'err', text: string) => void;
  /** Time limit for this run in ms (default RUN_LIMIT_MS). */
  limitMs?: number;
}

interface Pending {
  id: number;
  hooks: RunHooks;
  resolve: (o: Outcome) => void;
  timer: ReturnType<typeof setTimeout> | null;
}

class PyRunner {
  private worker: Worker | null = null;
  private loaded = false;
  private seq = 0;
  private pending: Pending | null = null;

  get isLoaded() {
    return this.loaded;
  }

  private spawn(): Worker {
    if (this.worker) return this.worker;
    const w = new Worker(`${BASE}/py-worker.js`);
    w.onmessage = e => this.onMessage(e.data);
    w.onerror = e => {
      e.preventDefault?.();
      this.finish({ kind: 'failed', error: e.message || 'The Python worker could not start.', loading: !this.loaded }, true);
    };
    this.worker = w;
    return w;
  }

  private kill() {
    this.worker?.terminate();
    this.worker = null;
    this.loaded = false;
  }

  private finish(o: Outcome, restart = false) {
    const p = this.pending;
    if (!p) return;
    if (p.timer) clearTimeout(p.timer);
    this.pending = null;
    if (restart) this.kill();
    p.hooks.onPhase?.('idle');
    p.resolve(o);
  }

  private arm(ms: number, onExpire: () => void) {
    const p = this.pending;
    if (!p) return;
    if (p.timer) clearTimeout(p.timer);
    p.timer = setTimeout(onExpire, ms);
  }

  private onMessage(m: any) {
    const p = this.pending;
    if (!p || !m || m.id !== p.id) return;
    switch (m.type) {
      case 'loading':
        p.hooks.onPhase?.('loading');
        this.arm(LOAD_LIMIT_MS, () => this.finish({ kind: 'failed', error: 'Python took too long to download.', loading: true }, true));
        break;
      case 'started':
        this.loaded = true;
        p.hooks.onPhase?.('running');
        // A stuck program can only be stopped by ending the worker (and loading Python again).
        this.arm(p.hooks.limitMs ?? RUN_LIMIT_MS, () => this.finish({ kind: 'timeout' }, true));
        break;
      case 'out':
        p.hooks.onOutput?.(m.kind === 'err' ? 'err' : 'out', String(m.text));
        break;
      case 'done':
        try {
          this.finish({ kind: 'done', result: parseResult(String(m.result)) });
        } catch {
          this.finish({ kind: 'failed', error: 'The run finished but its result could not be read.', loading: false });
        }
        break;
      case 'fatal':
        this.finish({ kind: 'failed', error: String(m.error), loading: !!m.loading }, !!m.loading || !this.loaded);
        break;
    }
  }

  run(code: string, opts: ProgramOptions, hooks: RunHooks = {}): Promise<Outcome> {
    if (this.pending) this.stop();
    const id = ++this.seq;
    return new Promise<Outcome>(resolve => {
      this.pending = { id, hooks, resolve, timer: null };
      hooks.onPhase?.(this.loaded ? 'running' : 'loading');
      if (this.pending?.id !== id) return; // stopped from inside onPhase
      let w: Worker;
      try {
        w = this.spawn();
      } catch (e) {
        this.finish({ kind: 'failed', error: e instanceof Error ? e.message : 'Web Workers are not available in this browser.', loading: true });
        return;
      }
      // Until the worker says "started", guard the download (or a worker that never answers).
      this.arm(LOAD_LIMIT_MS, () => this.finish({ kind: 'failed', error: 'Python took too long to start.', loading: true }, true));
      w.postMessage({ type: 'run', id, indexURL: PYODIDE_URL, src: buildProgram(code, opts), user: code });
    });
  }

  /** Ends the current run at once. Python has to load again for the next run. */
  stop() {
    if (!this.pending) return;
    this.finish({ kind: 'stopped' }, true);
  }
}

let runner: PyRunner | null = null;

export function pyRunner(): PyRunner {
  if (!runner) runner = new PyRunner();
  return runner;
}
