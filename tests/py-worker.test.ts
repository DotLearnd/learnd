// The page side of the Python runner (lib/py-client.ts) talking to the real worker script
// (public/py-worker.js). Pyodide itself is replaced by python3 (see tests/py-worker-shim.cjs),
// so this checks the message protocol, Stop, the time limit and load failures.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { Worker as NodeWorker } from 'node:worker_threads';
import { join } from 'node:path';
import { pyRunner, PYODIDE_URL } from '../lib/py-client';
import { cleanTraceback } from '../lib/py-runner';

const PY = ['python3', 'python'].find(cmd => spawnSync(cmd, ['--version']).status === 0);
const skip = PY ? false : 'python3 is not installed';
const settings = { failLoad: false };
const made: NodeWorker[] = [];

class WorkerAdapter {
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onerror: ((e: { message: string; preventDefault(): void }) => void) | null = null;
  private w: NodeWorker;
  constructor(public url: string) {
    this.w = new NodeWorker(join(__dirname, 'py-worker-shim.cjs'), {
      workerData: { script: join(__dirname, '..', 'public', 'py-worker.js'), python: PY, failLoad: settings.failLoad },
    });
    this.w.on('message', data => this.onmessage?.({ data }));
    this.w.on('error', (e: Error) => this.onerror?.({ message: e.message, preventDefault() {} }));
    made.push(this.w);
  }
  postMessage(m: unknown) {
    this.w.postMessage(m);
  }
  terminate() {
    void this.w.terminate();
  }
}
(globalThis as any).Worker = WorkerAdapter;

test('the Pyodide address is a pinned version on jsDelivr', () => {
  assert.match(PYODIDE_URL, /^https:\/\/cdn\.jsdelivr\.net\/pyodide\/v\d+\.\d+\.\d+\/full\/$/);
});

test('a run goes loading → running → done, and Python stays loaded for the next run', { skip }, async () => {
  const phases: string[] = [];
  let streamed = '';
  const o = await pyRunner().run('print(sum(range(5)))\nx = 3', { mode: 'run' }, { onPhase: p => phases.push(p), onOutput: (_k, t) => (streamed += t) });
  assert.equal(o.kind, 'done');
  if (o.kind !== 'done') return;
  assert.equal(o.result.stdout, '10\n');
  assert.equal(streamed, '10\n');
  assert.deepEqual(phases, ['loading', 'loading', 'running', 'idle']);
  assert.ok(pyRunner().isLoaded);
  const before = made.length;
  const again = await pyRunner().run('print(input())', { mode: 'run', stdin: 'echo' });
  assert.equal(again.kind === 'done' && again.result.stdout, 'echo\necho\n');
  assert.equal(made.length, before, 'the same worker is reused');
});

test('errors come back as results, not failures', { skip }, async () => {
  const o = await pyRunner().run('a = [1]\nprint(a[3])', { mode: 'run' });
  assert.equal(o.kind, 'done');
  if (o.kind !== 'done') return;
  const e = cleanTraceback(o.result.error!);
  assert.equal(e.type, 'IndexError');
  assert.equal(e.line, 2);
});

test('Stop ends a running program at once', { skip }, async () => {
  await pyRunner().run('pass', { mode: 'run' }); // make sure Python is loaded
  const started = Date.now();
  let asked = false;
  const p = pyRunner().run('import time\ntime.sleep(3)', { mode: 'run' }, {
    onPhase: ph => {
      if (ph === 'running' && !asked) {
        asked = true;
        setTimeout(() => pyRunner().stop(), 100);
      }
    },
  });
  const o = await p;
  assert.equal(o.kind, 'stopped');
  assert.ok(Date.now() - started < 2000, 'stopped without waiting for the program');
  assert.equal(pyRunner().isLoaded, false, 'the worker was ended, so Python loads again next time');
});

test('the time limit stops an endless program', { skip }, async () => {
  const o = await pyRunner().run('while True:\n    pass', { mode: 'run' }, { limitMs: 400 });
  assert.equal(o.kind, 'timeout');
  const next = await pyRunner().run('print("fresh")', { mode: 'run' });
  assert.equal(next.kind === 'done' && next.result.stdout, 'fresh\n', 'a new worker runs the next program');
});

test('a failed download is reported as a loading failure', { skip }, async () => {
  pyRunner().stop();
  // Start from a fresh worker that cannot load Python.
  await pyRunner().run('import time\ntime.sleep(2)', { mode: 'run' }, { onPhase: ph => { if (ph === 'running') pyRunner().stop(); } });
  settings.failLoad = true;
  try {
    const o = await pyRunner().run('print(1)', { mode: 'run' });
    assert.equal(o.kind, 'failed');
    if (o.kind === 'failed') {
      assert.equal(o.loading, true);
      assert.match(o.error, /could not load/);
    }
  } finally {
    settings.failLoad = false;
  }
  const ok = await pyRunner().run('print(2)', { mode: 'run' });
  assert.equal(ok.kind, 'done', 'the next run tries again with a new worker');
});

test.after(async () => {
  await Promise.all(made.map(w => w.terminate()));
});
