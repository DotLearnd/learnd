// Step-by-step visualizer frames. A generator turns an input into a list of frames;
// the <Visualizer> component draws one frame at a time with smooth transitions.

export type CellState = 'normal' | 'active' | 'compare' | 'done' | 'dim' | 'found' | 'window' | 'bad' | 'wall' | 'path';

export interface Pointer {
  name: string;
  index: number;
  tone?: 'gold' | 'blue' | 'green' | 'red';
}

export interface ArrayPanel {
  kind: 'array';
  label?: string;
  cells: (string | number)[];
  states?: CellState[];
  pointers?: Pointer[];
  indices?: boolean;
}

export interface StackPanel {
  kind: 'stack';
  label: string;
  items: (string | number)[];
  hint?: string;
}

export interface ChipsPanel {
  kind: 'chips';
  label: string;
  items: { text: string; state?: CellState }[];
  empty?: string;
}

export interface ListPanel {
  kind: 'list';
  label?: string;
  nodes: (string | number)[];
  next: (number | null)[];
  states?: CellState[];
  pointers: { name: string; index: number | null; tone?: Pointer['tone'] }[];
}

export interface GraphNode {
  id: string;
  label: string;
  x: number; // 0..1
  y: number; // 0..1
  state?: CellState;
  sub?: string; // small text under the node
}

export interface GraphPanel {
  kind: 'graph';
  label?: string;
  nodes: GraphNode[];
  edges: { from: string; to: string; directed?: boolean; state?: CellState; label?: string }[];
  height?: number;
}

export interface GridPanel {
  kind: 'grid';
  label?: string;
  cells: { text?: string; state?: CellState }[][];
  colHeaders?: string[];
  rowHeaders?: string[];
}

export interface VarsPanel {
  kind: 'vars';
  vars: Record<string, string | number | boolean>;
}

export type Panel = ArrayPanel | StackPanel | ChipsPanel | ListPanel | GraphPanel | GridPanel | VarsPanel;

export interface Frame {
  note: string;
  panels: Panel[];
}

export interface VizDef {
  id: string;
  title: string;
  /** Shown above the input box; leave out for visualizers with a fixed example. */
  inputLabel?: string;
  defaultInput?: string;
  /** Throws an Error with a friendly message when the input cannot be used. */
  run: (input: string) => Frame[];
}
