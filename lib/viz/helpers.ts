import type { CellState, GraphNode } from './types';

export function parts(input: string): string[] {
  return input.split('|').map(s => s.trim());
}

export function nums(text: string, opts: { min?: number; max?: number; minLen?: number; maxLen?: number; name?: string } = {}): number[] {
  const name = opts.name || 'numbers';
  const list = text.split(/[\s,]+/).filter(Boolean).map(Number);
  if (list.some(n => !Number.isFinite(n) || !Number.isInteger(n))) throw new Error(`Use whole ${name} separated by spaces.`);
  if (list.length < (opts.minLen ?? 1)) throw new Error(`Give at least ${opts.minLen ?? 1} ${name}.`);
  if (list.length > (opts.maxLen ?? 14)) throw new Error(`Keep it to ${opts.maxLen ?? 14} ${name} or fewer so it fits on screen.`);
  if (opts.min !== undefined && list.some(n => n < opts.min!)) throw new Error(`${cap(name)} must be at least ${opts.min}.`);
  if (opts.max !== undefined && list.some(n => n > opts.max!)) throw new Error(`${cap(name)} must be at most ${opts.max}.`);
  return list;
}

export function int(text: string, name: string, min = -999, max = 999): number {
  const n = Number(text);
  if (!text || !Number.isInteger(n)) throw new Error(`Give a whole number for ${name}.`);
  if (n < min || n > max) throw new Error(`${cap(name)} must be between ${min} and ${max}.`);
  return n;
}

function cap(s: string) {
  return s[0].toUpperCase() + s.slice(1);
}

export function fill(n: number, s: CellState = 'normal'): CellState[] {
  return Array.from({ length: n }, () => s);
}

export function states(n: number, f: (i: number) => CellState): CellState[] {
  return Array.from({ length: n }, (_, i) => f(i));
}

/** Lays out a forest: leaves get even spacing, parents sit over their children. */
export function layoutForest(roots: string[], children: (id: string) => string[]): Record<string, { x: number; y: number }> {
  const pos: Record<string, { x: number; y: number }> = {};
  let leaf = 0;
  let maxDepth = 0;
  const walk = (id: string, depth: number): number => {
    maxDepth = Math.max(maxDepth, depth);
    const kids = children(id);
    let x: number;
    if (!kids.length) x = leaf++;
    else {
      const xs = kids.map(k => walk(k, depth + 1));
      x = (xs[0] + xs[xs.length - 1]) / 2;
    }
    pos[id] = { x, y: depth };
    return x;
  };
  roots.forEach(r => walk(r, 0));
  const w = Math.max(1, leaf - 1);
  for (const id of Object.keys(pos)) {
    pos[id] = {
      x: leaf <= 1 ? 0.5 : 0.06 + (pos[id].x / w) * 0.88,
      y: maxDepth === 0 ? 0.5 : 0.1 + (pos[id].y / maxDepth) * 0.8,
    };
  }
  return pos;
}

/** Binary tree helpers for level-order input such as "4 2 6 1 3 null 7". */
export interface BNode { id: string; val: number; left?: BNode; right?: BNode }

export function buildBinaryTree(tokens: string[]): BNode | undefined {
  if (!tokens.length || tokens[0] === 'null') return undefined;
  let id = 0;
  const mk = (t: string): BNode => {
    const v = Number(t);
    if (!Number.isInteger(v)) throw new Error('Use whole numbers or null for the tree, in level order.');
    return { id: 'n' + id++, val: v };
  };
  const root = mk(tokens[0]);
  const q = [root];
  let i = 1;
  while (q.length && i < tokens.length) {
    const node = q.shift()!;
    for (const side of ['left', 'right'] as const) {
      if (i >= tokens.length) break;
      const t = tokens[i++];
      if (t !== 'null') {
        node[side] = mk(t);
        q.push(node[side]!);
      }
    }
  }
  return root;
}

export function binaryTreeNodes(root: BNode | undefined, stateOf: (n: BNode) => CellState | undefined): { nodes: GraphNode[]; edges: { from: string; to: string }[] } {
  if (!root) return { nodes: [], edges: [] };
  // Inorder position for x keeps left children left of their parent.
  const order: BNode[] = [];
  const depth: Record<string, number> = {};
  let maxD = 0;
  const walk = (n: BNode | undefined, d: number) => {
    if (!n) return;
    walk(n.left, d + 1);
    order.push(n);
    depth[n.id] = d;
    maxD = Math.max(maxD, d);
    walk(n.right, d + 1);
  };
  walk(root, 0);
  const nodes: GraphNode[] = order.map((n, i) => ({
    id: n.id,
    label: String(n.val),
    x: order.length === 1 ? 0.5 : 0.06 + (i / (order.length - 1)) * 0.88,
    y: maxD === 0 ? 0.5 : 0.12 + (depth[n.id] / maxD) * 0.76,
    state: stateOf(n),
  }));
  const edges: { from: string; to: string }[] = [];
  for (const n of order) {
    if (n.left) edges.push({ from: n.id, to: n.left.id });
    if (n.right) edges.push({ from: n.id, to: n.right.id });
  }
  return { nodes, edges };
}
