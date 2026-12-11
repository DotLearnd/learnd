import type { VizDef } from './types';
import * as A from './arrays';
import * as S from './structures';

const ALL: VizDef[] = [...Object.values(A), ...Object.values(S)].filter((v): v is VizDef => !!v && typeof v === 'object' && 'run' in v);

export const VIZ: Record<string, VizDef> = Object.fromEntries(ALL.map(v => [v.id, v]));

export function getViz(id: string): VizDef | undefined {
  return VIZ[id];
}
