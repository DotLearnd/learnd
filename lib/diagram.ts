// Parsers for the two animated diagram blocks that theory articles use.
//
// ```seq                                   ```flow
// title: TCP three-way handshake           title: Read path with a cache
// actors: Client, Server                   Client -> Load balancer -> App
// Client -> Server: SYN seq=100            App -> Cache: hit? return
// Server -> Client: SYN-ACK                App -> Database: on a miss
// Client --> Server: ACK (dashed reply)    note: Most reads never reach the database.
// Server -> Server: allocate buffers       ```
// note: The connection is open.
// ```
//
// A seq block plays one message per step. A flow block lays the nodes out left to
// right and lights up one edge per step, in the order the edges are written.

export interface SeqStep {
  from: string;
  to: string;
  label: string;
  dashed: boolean;
  note?: string;
}

export interface SeqDiagram {
  kind: 'seq';
  title: string;
  actors: string[];
  steps: SeqStep[];
  /** A note given before the first message, shown at the start. */
  intro?: string;
}

export interface FlowEdge {
  from: string;
  to: string;
  label: string;
  note?: string;
}

export interface FlowDiagram {
  kind: 'flow';
  title: string;
  nodes: { name: string; col: number; row: number }[];
  cols: number;
  rows: number;
  edges: FlowEdge[];
  intro?: string;
}

const ARROW = /^(.+?)\s*(-->|->)\s*(.+?)\s*(?::\s*(.*))?$/;

export function parseSeq(src: string): SeqDiagram {
  let title = '';
  let actors: string[] = [];
  const steps: SeqStep[] = [];
  let intro: string | undefined;
  for (const raw of src.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const kv = /^(title|actors|note)\s*:\s*(.*)$/i.exec(line);
    if (kv) {
      const k = kv[1].toLowerCase();
      if (k === 'title') title = kv[2];
      else if (k === 'actors') actors = kv[2].split(',').map(s => s.trim()).filter(Boolean);
      else if (steps.length) steps[steps.length - 1].note = kv[2];
      else intro = kv[2];
      continue;
    }
    const m = ARROW.exec(line);
    if (!m) throw new Error(`seq: cannot read line "${line}"`);
    const [, from, arrow, to, label] = m;
    for (const a of [from, to]) if (!actors.includes(a)) actors.push(a);
    steps.push({ from, to, label: (label || '').trim(), dashed: arrow === '-->' });
  }
  if (!steps.length) throw new Error('seq: no messages');
  if (actors.length > 6) throw new Error('seq: at most 6 actors');
  return { kind: 'seq', title, actors, steps, intro };
}

export function parseFlow(src: string): FlowDiagram {
  let title = '';
  let intro: string | undefined;
  const edges: FlowEdge[] = [];
  const order: string[] = [];
  const add = (n: string) => { if (!order.includes(n)) order.push(n); };
  for (const raw of src.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const kv = /^(title|note|nodes)\s*:\s*(.*)$/i.exec(line);
    if (kv) {
      const k = kv[1].toLowerCase();
      if (k === 'title') title = kv[2];
      else if (k === 'nodes') kv[2].split(',').map(s => s.trim()).filter(Boolean).forEach(add);
      else if (edges.length) edges[edges.length - 1].note = kv[2];
      else intro = kv[2];
      continue;
    }
    // A chain: A -> B -> C: label (the label belongs to the last hop).
    const colon = line.indexOf(':');
    const chainPart = colon >= 0 ? line.slice(0, colon) : line;
    const label = colon >= 0 ? line.slice(colon + 1).trim() : '';
    const names = chainPart.split(/\s*-{1,2}>\s*/).map(s => s.trim());
    if (names.length < 2 || names.some(n => !n)) throw new Error(`flow: cannot read line "${line}"`);
    names.forEach(add);
    for (let i = 0; i < names.length - 1; i++) edges.push({ from: names[i], to: names[i + 1], label: i === names.length - 2 ? label : '' });
  }
  if (!edges.length) throw new Error('flow: no edges');
  if (order.length > 12) throw new Error('flow: at most 12 nodes');
  // Layered layout: a node's column is the longest path to it. Edges that would close a
  // cycle (replies such as Cache -> App) are left out of the layout, so they point back.
  const dag: FlowEdge[] = [];
  for (const e of edges) if (e.from !== e.to && !reaches(dag, e.to, e.from)) dag.push(e);
  const col: Record<string, number> = {};
  for (const n of order) col[n] = 0;
  for (let pass = 0; pass <= order.length; pass++) {
    let changed = false;
    for (const e of dag) if (col[e.to] < col[e.from] + 1) { col[e.to] = col[e.from] + 1; changed = true; }
    if (!changed) break;
  }
  const cols = Math.max(...Object.values(col)) + 1;
  const perCol: Record<number, number> = {};
  const nodes = order.map(name => {
    const c = col[name];
    const row = perCol[c] = (perCol[c] ?? -1) + 1;
    return { name, col: c, row };
  });
  const rows = Math.max(...nodes.map(n => n.row)) + 1;
  return { kind: 'flow', title, nodes, cols, rows, edges, intro };
}

function reaches(edges: FlowEdge[], from: string, to: string): boolean {
  const seen = new Set<string>();
  const stack = [from];
  while (stack.length) {
    const n = stack.pop()!;
    if (n === to) return true;
    if (seen.has(n)) continue;
    seen.add(n);
    for (const e of edges) if (e.from === n) stack.push(e.to);
  }
  return false;
}
