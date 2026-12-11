// Visualizers for linked lists, trees, heaps, tries, union-find, grids and graphs.
import type { Frame, VizDef, CellState, GraphNode } from './types';
import { parts, nums, int, states, layoutForest, buildBinaryTree, binaryTreeNodes, type BNode } from './helpers';

export const reverseLinkedList: VizDef = {
  id: 'reverse-linked-list',
  title: 'Reverse a linked list in place',
  inputLabel: 'List values (2 to 7)',
  defaultInput: '1 2 3 4 5',
  run(input) {
    const vals = nums(input, { minLen: 2, maxLen: 7, min: -99, max: 99, name: 'values' });
    const next: (number | null)[] = vals.map((_, i) => (i + 1 < vals.length ? i + 1 : null));
    const frames: Frame[] = [];
    let prev: number | null = null;
    let curr: number | null = 0;
    const view = (note: string, nxt: number | null = null): Frame => ({
      note,
      panels: [{
        kind: 'list',
        nodes: vals,
        next: [...next],
        states: states(vals.length, i => (i === curr ? 'active' : prev !== null && i <= prev ? 'done' : 'normal')),
        pointers: [{ name: 'prev', index: prev, tone: 'blue' }, { name: 'curr', index: curr, tone: 'gold' }, { name: 'next', index: nxt, tone: 'green' }],
      }],
    });
    frames.push(view('Three pointers: prev (starts at null), curr (the head) and next (saved before we break a link).'));
    while (curr !== null) {
      const nxt: number | null = next[curr];
      frames.push(view(`Save next = ${nxt === null ? 'null' : vals[nxt]} so we do not lose the rest of the list.`, nxt));
      next[curr] = prev;
      frames.push(view(`Point ${vals[curr]}.next back to ${prev === null ? 'null' : vals[prev]}.`, nxt));
      prev = curr;
      curr = nxt;
      frames.push(view(`Step forward: prev = ${vals[prev]}, curr = ${curr === null ? 'null' : vals[curr]}.`, nxt));
    }
    frames.push(view(`curr is null, so we are done. The new head is prev = ${vals[prev!]}. O(n) time, O(1) extra space.`));
    return frames;
  },
};

const DEFAULT_TREE = '8 4 12 2 6 10 14 1 3 null 7';

function treeView(root: BNode | undefined, stateOf: (n: BNode) => CellState | undefined, label?: string) {
  const { nodes, edges } = binaryTreeNodes(root, stateOf);
  return { kind: 'graph' as const, label, nodes, edges };
}

function parseTree(input: string) {
  const tokens = input.trim().split(/[\s,]+/).filter(Boolean);
  if (tokens.length > 15) throw new Error('Keep the tree to 15 entries or fewer.');
  const root = buildBinaryTree(tokens);
  if (!root) throw new Error('Give at least a root value.');
  return root;
}

export const treeInorder: VizDef = {
  id: 'tree-inorder',
  title: 'Inorder traversal (left, node, right)',
  inputLabel: 'Tree in level order (use null for gaps)',
  defaultInput: DEFAULT_TREE,
  run(input) {
    const root = parseTree(input);
    const frames: Frame[] = [];
    const visited = new Set<string>();
    const path = new Set<string>();
    const out: string[] = [];
    let active: string | null = null;
    const view = (note: string): Frame => ({
      note,
      panels: [
        treeView(root, n => (n.id === active ? 'active' : visited.has(n.id) ? 'done' : path.has(n.id) ? 'window' : 'normal')),
        { kind: 'chips', label: 'Output', items: out.map(t => ({ text: t, state: 'found' })), empty: 'nothing yet' },
      ],
    });
    const walk = (n: BNode | undefined) => {
      if (!n) return;
      path.add(n.id);
      active = n.id;
      frames.push(view(`At ${n.val}: go left first${n.left ? ` to ${n.left.val}` : ' (nothing there)'}.`));
      walk(n.left);
      active = n.id;
      visited.add(n.id);
      out.push(String(n.val));
      frames.push(view(`Left side of ${n.val} is done. Visit ${n.val}, then go right${n.right ? ` to ${n.right.val}` : ' (nothing there)'}.`));
      walk(n.right);
      path.delete(n.id);
    };
    walk(root);
    active = null;
    frames.push(view(`Inorder: ${out.join(', ')}. In a binary search tree this is sorted order.`));
    return frames;
  },
};

export const treeLevelOrder: VizDef = {
  id: 'tree-level-order',
  title: 'Level order traversal with a queue (BFS)',
  inputLabel: 'Tree in level order (use null for gaps)',
  defaultInput: DEFAULT_TREE,
  run(input) {
    const root = parseTree(input);
    const frames: Frame[] = [];
    const visited = new Set<string>();
    let queue: BNode[] = [root];
    let current = new Set<string>();
    const levels: number[][] = [];
    const view = (note: string): Frame => ({
      note,
      panels: [
        treeView(root, n => (current.has(n.id) ? 'active' : visited.has(n.id) ? 'done' : queue.some(q => q.id === n.id) ? 'window' : 'normal')),
        { kind: 'chips', label: 'Queue', items: queue.map(q => ({ text: String(q.val) })), empty: 'empty' },
        { kind: 'chips', label: 'Levels', items: levels.map(l => ({ text: `[${l.join(', ')}]`, state: 'found' })), empty: 'none yet' },
      ],
    });
    frames.push(view('Put the root in a queue. Each round takes exactly the nodes of one level.'));
    while (queue.length) {
      const size = queue.length;
      const level: BNode[] = queue.slice(0, size);
      current = new Set(level.map(n => n.id));
      frames.push(view(`The queue holds ${size} node${size > 1 ? 's' : ''}: that is one whole level.`));
      const nextQ: BNode[] = [];
      for (const n of level) {
        visited.add(n.id);
        if (n.left) nextQ.push(n.left);
        if (n.right) nextQ.push(n.right);
      }
      levels.push(level.map(n => n.val));
      queue = nextQ;
      current = new Set();
      frames.push(view(`Record level [${level.map(n => n.val).join(', ')}] and queue its children${nextQ.length ? `: ${nextQ.map(n => n.val).join(', ')}` : ' (none)'}.`));
    }
    frames.push(view(`Done: ${levels.length} levels. Every node enters and leaves the queue once: O(n).`));
    return frames;
  },
};

export const bstSearch: VizDef = {
  id: 'bst-search',
  title: 'Search in a binary search tree',
  inputLabel: 'Values to insert | value to find',
  defaultInput: '50 30 70 20 40 60 80 35 45 65 | 45',
  run(input) {
    const [a, b] = parts(input);
    const vals = nums(a, { maxLen: 13, min: -99, max: 999, name: 'values' });
    const target = int(b ?? '', 'the value to find', -99, 999);
    let id = 0;
    let root: BNode | undefined;
    for (const v of vals) {
      const node: BNode = { id: 'n' + id++, val: v };
      if (!root) { root = node; continue; }
      let cur = root;
      for (;;) {
        if (v === cur.val) break;
        const side = v < cur.val ? 'left' : 'right';
        if (!cur[side]) { cur[side] = node; break; }
        cur = cur[side]!;
      }
    }
    const frames: Frame[] = [];
    const seen = new Set<string>();
    let at: string | null = null;
    let found = false;
    const view = (note: string): Frame => ({ note, panels: [treeView(root, n => (n.id === at ? (found ? 'found' : 'active') : seen.has(n.id) ? 'window' : 'normal')), { kind: 'vars', vars: { target, checked: seen.size } }] });
    frames.push(view(`Every value on the left of a node is smaller, every value on the right is bigger. Look for ${target}.`));
    let cur = root;
    while (cur) {
      at = cur.id;
      seen.add(cur.id);
      if (cur.val === target) {
        found = true;
        frames.push(view(`Found ${target} after checking ${seen.size} nodes: O(height), not O(n).`));
        return frames;
      }
      const goLeft = target < cur.val;
      frames.push(view(`${target} ${goLeft ? '<' : '>'} ${cur.val}, so it can only be in the ${goLeft ? 'left' : 'right'} subtree. Ignore the other half.`));
      cur = goLeft ? cur.left : cur.right;
    }
    at = null;
    frames.push(view(`Fell off the tree: ${target} is not in it.`));
    return frames;
  },
};

export const heap: VizDef = {
  id: 'heap',
  title: 'Min-heap: push and pop',
  inputLabel: 'Operations: a number pushes it, "pop" removes the smallest',
  defaultInput: '5 3 8 1 9 pop 2 pop',
  run(input) {
    const ops = input.trim().split(/[\s,]+/).filter(Boolean);
    if (!ops.length) throw new Error('Give some numbers to push, and "pop".');
    if (ops.length > 14) throw new Error('Keep it to 14 operations or fewer.');
    const h: number[] = [];
    const frames: Frame[] = [];
    const popped: number[] = [];
    const view = (note: string, hot: number[] = []): Frame => {
      const roots = h.length ? ['0'] : [];
      const pos = layoutForest(roots, id => [2 * +id + 1, 2 * +id + 2].filter(k => k < h.length).map(String));
      return {
        note,
        panels: [
          { kind: 'graph', label: 'As a tree', height: 220, nodes: h.map((v, i) => ({ id: String(i), label: String(v), ...pos[String(i)], state: hot.includes(i) ? 'active' : i === 0 ? 'found' : 'normal' })), edges: h.map((_, i) => i).filter(i => i > 0).map(i => ({ from: String((i - 1) >> 1), to: String(i) })) },
          { kind: 'array', label: 'As an array (children of i are 2i+1 and 2i+2)', cells: [...h], indices: true, states: states(h.length, i => (hot.includes(i) ? 'active' : 'normal')) },
          { kind: 'chips', label: 'Popped', items: popped.map(p => ({ text: String(p), state: 'found' })), empty: 'nothing yet' },
        ],
      };
    };
    frames.push(view('A min-heap keeps every parent smaller than its children, so the smallest value is always at the top.'));
    for (const op of ops) {
      if (op.toLowerCase() === 'pop') {
        if (!h.length) { frames.push(view('The heap is empty: nothing to pop.')); continue; }
        const top = h[0];
        const last = h.pop()!;
        popped.push(top);
        if (!h.length) { frames.push(view(`Pop ${top}. The heap is now empty.`)); continue; }
        h[0] = last;
        frames.push(view(`Pop ${top}. Move the last value ${last} to the top, then sift it down.`, [0]));
        let i = 0;
        for (;;) {
          const l = 2 * i + 1, r = l + 1;
          let m = i;
          if (l < h.length && h[l] < h[m]) m = l;
          if (r < h.length && h[r] < h[m]) m = r;
          if (m === i) break;
          [h[i], h[m]] = [h[m], h[i]];
          frames.push(view(`${h[i]} is smaller than ${h[m]}: swap them.`, [i, m]));
          i = m;
        }
        frames.push(view('Heap order is restored. O(log n).'));
      } else {
        const v = Number(op);
        if (!Number.isInteger(v)) throw new Error(`"${op}" is not a number or "pop".`);
        h.push(v);
        let i = h.length - 1;
        frames.push(view(`Push ${v} at the end, then sift it up.`, [i]));
        while (i > 0 && h[(i - 1) >> 1] > h[i]) {
          const p = (i - 1) >> 1;
          [h[i], h[p]] = [h[p], h[i]];
          frames.push(view(`${h[p]} is smaller than its parent: swap.`, [p, i]));
          i = p;
        }
      }
    }
    frames.push(view(`Done. The smallest value ${h.length ? h[0] : '(none)'} sits at the top.`));
    return frames;
  },
};

export const trie: VizDef = {
  id: 'trie',
  title: 'Trie: insert words, then search a prefix',
  inputLabel: 'Words | prefix to search',
  defaultInput: 'car cat cart dog do | ca',
  run(input) {
    const [a, b] = parts(input);
    const words = a.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length || words.some(w => !/^[a-z]{1,8}$/.test(w))) throw new Error('Use short lowercase words (letters only, up to 8 each).');
    if (words.length > 6) throw new Error('Keep it to 6 words or fewer.');
    const prefix = (b || '').toLowerCase();
    type T = { id: string; ch: string; kids: Map<string, T>; end: boolean };
    let ids = 0;
    const root: T = { id: 'r', ch: '·', kids: new Map(), end: false };
    const frames: Frame[] = [];
    const view = (note: string, hot: Set<string>, ok = false): Frame => {
      const all = new Map<string, T>();
      const collect = (t: T) => { all.set(t.id, t); t.kids.forEach(collect); };
      collect(root);
      const pos = layoutForest(['r'], id => [...all.get(id)!.kids.values()].map(k => k.id));
      const nodes: GraphNode[] = [...all.values()].map(t => ({ id: t.id, label: t.ch, ...pos[t.id], state: hot.has(t.id) ? (ok ? 'found' : 'active') : t.end ? 'done' : 'normal', sub: t.end ? 'end' : undefined }));
      const edges = [...all.values()].flatMap(t => [...t.kids.values()].map(k => ({ from: t.id, to: k.id })));
      return { note, panels: [{ kind: 'graph', height: 260, nodes, edges }] };
    };
    frames.push(view('A trie stores words letter by letter. Words that share a beginning share a path.', new Set(['r'])));
    for (const w of words) {
      let t = root;
      const hot = new Set(['r']);
      const made: string[] = [];
      for (const ch of w) {
        if (!t.kids.has(ch)) { t.kids.set(ch, { id: 't' + ids++, ch, kids: new Map(), end: false }); made.push(ch); }
        t = t.kids.get(ch)!;
        hot.add(t.id);
      }
      t.end = true;
      frames.push(view(`Insert "${w}": ${made.length ? `new nodes for ${made.map(c => `"${c}"`).join(', ')}` : 'every letter already exists'}; mark the last node as the end of a word.`, hot));
    }
    if (prefix) {
      let t: T | undefined = root;
      const hot = new Set(['r']);
      for (const ch of prefix) {
        t = t?.kids.get(ch);
        if (!t) break;
        hot.add(t.id);
      }
      if (!t) frames.push(view(`Search "${prefix}": the path breaks, so no word starts with it.`, hot));
      else {
        const found: string[] = [];
        const dfs = (n: T, s: string) => { if (n.end) found.push(s); n.kids.forEach((k, c) => dfs(k, s + c)); };
        dfs(t, prefix);
        frames.push(view(`Search "${prefix}": follow ${prefix.length} edges, O(length of the prefix). Words below: ${found.join(', ') || 'none'}.`, hot, true));
      }
    }
    return frames;
  },
};

export const unionFind: VizDef = {
  id: 'union-find',
  title: 'Union-find with union by rank and path compression',
  inputLabel: 'Unions as a-b (nodes 0 to 9)',
  defaultInput: '0-1 2-3 1-3 4-5 6-7 5-7 3-7 0-6',
  run(input) {
    const pairs = input.trim().split(/\s+/).filter(Boolean).map(t => {
      const m = /^(\d)-(\d)$/.exec(t);
      if (!m) throw new Error('Write each union as a-b with nodes 0 to 9, for example 2-5.');
      return [Number(m[1]), Number(m[2])] as const;
    });
    if (pairs.length > 10) throw new Error('Keep it to 10 unions or fewer.');
    const n = Math.max(8, ...pairs.flat().map(x => x + 1));
    const parent = Array.from({ length: n }, (_, i) => i);
    const rank = Array(n).fill(0);
    const frames: Frame[] = [];
    const view = (note: string, hot: number[] = []): Frame => {
      const kids = (id: string) => parent.map((p, i) => i).filter(i => parent[i] === +id && i !== +id).map(String);
      const roots = parent.map((p, i) => i).filter(i => parent[i] === i).map(String);
      const pos = layoutForest(roots, kids);
      return {
        note,
        panels: [
          { kind: 'graph', label: 'Forest (each tree is one group, arrows point to the parent)', height: 200, nodes: parent.map((_, i) => ({ id: String(i), label: String(i), ...pos[String(i)], state: hot.includes(i) ? 'active' : parent[i] === i ? 'found' : 'normal', sub: parent[i] === i ? `rank ${rank[i]}` : undefined })), edges: parent.map((p, i) => ({ from: String(i), to: String(p), directed: true })).filter(e => e.from !== e.to) },
          { kind: 'array', label: 'parent[]', cells: [...parent], indices: true, states: states(n, i => (hot.includes(i) ? 'active' : 'normal')) },
        ],
      };
    };
    const find = (x: number, trail: number[]): number => {
      trail.push(x);
      if (parent[x] !== x) parent[x] = find(parent[x], trail);
      return parent[x];
    };
    frames.push(view(`Start with ${n} groups of one: every node is its own parent.`));
    for (const [a, b] of pairs) {
      const ta: number[] = [], tb: number[] = [];
      const before = [...parent];
      const ra = find(a, ta), rb = find(b, tb);
      const compressed = parent.some((p, i) => p !== before[i]);
      frames.push(view(`find(${a}) = ${ra}, find(${b}) = ${rb}.${compressed ? ' Path compression pointed the nodes on the way straight at the root.' : ''}`, [...ta, ...tb]));
      if (ra === rb) { frames.push(view(`${a} and ${b} already share root ${ra}: nothing to do (in a graph, this edge would close a cycle).`, [ra])); continue; }
      let big = ra, small = rb;
      if (rank[ra] < rank[rb]) { big = rb; small = ra; }
      parent[small] = big;
      if (rank[ra] === rank[rb]) rank[big]++;
      frames.push(view(`Union: attach root ${small} under root ${big} (the taller tree stays the root, so trees stay flat).`, [small, big]));
    }
    const groups = new Set(parent.map((_, i) => find(i, []))).size;
    frames.push(view(`Done: ${groups} group${groups === 1 ? '' : 's'}. Each operation is nearly O(1) in practice.`));
    return frames;
  },
};

const GRID = [
  'S..#....',
  '.#.#.##.',
  '.#...#..',
  '.####.#.',
  '......#E',
];

export const bfsGrid: VizDef = {
  id: 'bfs-grid',
  title: 'BFS: shortest path in a grid',
  run() {
    const R = GRID.length, C = GRID[0].length;
    const dist: (number | null)[][] = GRID.map(r => [...r].map(() => null));
    const prev: ([number, number] | null)[][] = GRID.map(r => [...r].map(() => null));
    const frames: Frame[] = [];
    let frontier: [number, number][] = [[0, 0]];
    dist[0][0] = 0;
    const onPath = new Set<string>();
    const view = (note: string, front = new Set<string>()): Frame => ({
      note,
      panels: [{
        kind: 'grid',
        label: 'S = start, E = end, dark = wall. Numbers are steps from S.',
        cells: GRID.map((row, i) => [...row].map((ch, j) => ({
          text: ch === '#' ? '' : ch === 'S' || ch === 'E' ? ch + (dist[i][j] !== null && ch === 'E' ? dist[i][j] : '') : dist[i][j] !== null ? String(dist[i][j]) : '',
          state: ch === '#' ? 'wall' : onPath.has(`${i},${j}`) ? 'path' : front.has(`${i},${j}`) ? 'active' : dist[i][j] !== null ? 'done' : 'normal',
        }))),
      }],
    });
    frames.push(view('Start at S with distance 0. BFS explores in rings: everything 1 step away, then 2 steps, and so on.', new Set(['0,0'])));
    let found = false;
    while (frontier.length && !found) {
      const next: [number, number][] = [];
      for (const [i, j] of frontier)
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const a = i + di, b = j + dj;
          if (a < 0 || b < 0 || a >= R || b >= C || GRID[a][b] === '#' || dist[a][b] !== null) continue;
          dist[a][b] = dist[i][j]! + 1;
          prev[a][b] = [i, j];
          next.push([a, b]);
          if (GRID[a][b] === 'E') found = true;
        }
      frontier = next;
      if (next.length) frames.push(view(`Ring ${dist[next[0][0]][next[0][1]]}: ${next.length} new cell${next.length > 1 ? 's' : ''} reached.`, new Set(next.map(([a, b]) => `${a},${b}`))));
    }
    const e: [number, number] = [R - 1, C - 1];
    if (dist[e[0]][e[1]] === null) { frames.push(view('E cannot be reached.')); return frames; }
    let cur: [number, number] | null = e;
    while (cur) { onPath.add(`${cur[0]},${cur[1]}`); cur = prev[cur[0]][cur[1]]; }
    frames.push(view(`Reached E in ${dist[e[0]][e[1]]} steps. The first time BFS reaches a cell is always by a shortest path. Follow the parents back to draw it.`));
    return frames;
  },
};

const COURSES = [
  { id: 'A', label: 'Intro', x: 0.08, y: 0.5 },
  { id: 'B', label: 'Arrays', x: 0.3, y: 0.2 },
  { id: 'C', label: 'Recur.', x: 0.3, y: 0.8 },
  { id: 'D', label: 'Trees', x: 0.55, y: 0.5 },
  { id: 'E', label: 'Graphs', x: 0.78, y: 0.25 },
  { id: 'F', label: 'DP', x: 0.78, y: 0.78 },
  { id: 'G', label: 'Mock', x: 0.95, y: 0.5 },
];
const PREREQ: [string, string][] = [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D'], ['D', 'E'], ['C', 'F'], ['E', 'G'], ['F', 'G']];

export const topoSort: VizDef = {
  id: 'topo-sort',
  title: "Topological sort with Kahn's algorithm",
  run() {
    const indeg: Record<string, number> = Object.fromEntries(COURSES.map(c => [c.id, 0]));
    PREREQ.forEach(([, b]) => indeg[b]++);
    const order: string[] = [];
    const done = new Set<string>();
    let queue = COURSES.filter(c => indeg[c.id] === 0).map(c => c.id);
    const frames: Frame[] = [];
    const name = (id: string) => COURSES.find(c => c.id === id)!.label;
    const view = (note: string, hot?: string): Frame => ({
      note,
      panels: [
        { kind: 'graph', label: 'Courses (arrow = must come before). The small number is the in-degree.', height: 230, nodes: COURSES.map(c => ({ ...c, state: c.id === hot ? 'active' : done.has(c.id) ? 'done' : queue.includes(c.id) ? 'window' : 'normal', sub: done.has(c.id) ? '✓' : `in ${indeg[c.id]}` })), edges: PREREQ.map(([a, b]) => ({ from: a, to: b, directed: true, state: done.has(a) ? 'dim' : 'normal' })) },
        { kind: 'chips', label: 'Queue (in-degree 0, ready to take)', items: queue.map(q => ({ text: name(q) })), empty: 'empty' },
        { kind: 'chips', label: 'Order', items: order.map(o => ({ text: name(o), state: 'found' })), empty: 'nothing yet' },
      ],
    });
    frames.push(view('Count incoming arrows (in-degree). Courses with none can be taken now, so they go in the queue.'));
    while (queue.length) {
      const id = queue[0];
      queue = queue.slice(1);
      done.add(id);
      order.push(id);
      const freed: string[] = [];
      PREREQ.filter(([a]) => a === id).forEach(([, b]) => { indeg[b]--; if (indeg[b] === 0) { queue.push(b); freed.push(name(b)); } });
      frames.push(view(`Take ${name(id)}. Remove its arrows${freed.length ? `: ${freed.join(' and ')} now ${freed.length > 1 ? 'have' : 'has'} no prerequisites left, so queue ${freed.length > 1 ? 'them' : 'it'}` : ''}.`, id));
    }
    frames.push(view(order.length === COURSES.length ? `A valid order: ${order.map(name).join(' → ')}. If some course never reached in-degree 0, there would be a cycle.` : 'Some courses were never freed: there is a cycle.'));
    return frames;
  },
};

export const subsetsBacktracking: VizDef = {
  id: 'subsets-backtracking',
  title: 'Backtracking: all subsets',
  inputLabel: 'Up to 3 distinct numbers',
  defaultInput: '1 2 3',
  run(input) {
    const xs = nums(input, { maxLen: 3, min: -9, max: 99 });
    if (new Set(xs).size !== xs.length) throw new Error('Use distinct numbers.');
    type N = { id: string; label: string; kids: string[]; leaf: boolean };
    const tree: Record<string, N> = {};
    let ids = 0;
    const frames: Frame[] = [];
    const out: string[] = [];
    const show = (note: string, hot: string[]): Frame => {
      const pos = layoutForest(['n0'], id => tree[id].kids);
      return {
        note,
        panels: [
          { kind: 'graph', height: 240, nodes: Object.values(tree).map(t => ({ id: t.id, label: t.label, ...pos[t.id], state: hot[hot.length - 1] === t.id ? 'active' : hot.includes(t.id) ? 'window' : t.leaf ? 'found' : 'done' })), edges: Object.values(tree).flatMap(t => t.kids.map(k => ({ from: t.id, to: k }))) },
          { kind: 'chips', label: 'Subsets found', items: out.map(o => ({ text: o, state: 'found' })), empty: 'none yet' },
        ],
      };
    };
    const rec = (i: number, cur: number[], parentId: string | null, path: string[], edge: string) => {
      const id = 'n' + ids++;
      tree[id] = { id, label: `[${cur.join(',')}]`, kids: [], leaf: i === xs.length };
      if (parentId) tree[parentId].kids.push(id);
      const p = [...path, id];
      if (i === xs.length) {
        out.push(`[${cur.join(', ')}]`);
        frames.push(show(`${edge} Every number is decided: record [${cur.join(', ')}] and go back up (backtrack).`, p));
        return;
      }
      frames.push(show(parentId ? `${edge} Now decide ${xs[i]}.` : `Decide each number in turn: take it or skip it. Start with ${xs[0]}.`, p));
      rec(i + 1, [...cur, xs[i]], id, p, `Take ${xs[i]}.`);
      rec(i + 1, cur, id, p, `Skip ${xs[i]}.`);
    };
    rec(0, [], null, [], '');
    frames.push(show(`All ${out.length} = 2^${xs.length} subsets found. Each level of the tree decides one number.`, []));
    return frames;
  },
};
