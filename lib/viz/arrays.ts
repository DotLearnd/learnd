// Visualizers built on arrays, tables and the call stack.
import type { Frame, VizDef, CellState, ArrayPanel } from './types';
import { parts, nums, int, states, fill } from './helpers';

const arr = (cells: (string | number)[], extra: Partial<ArrayPanel> = {}): ArrayPanel => ({ kind: 'array', cells, indices: true, ...extra });

export const binarySearch: VizDef = {
  id: 'binary-search',
  title: 'Binary search',
  inputLabel: 'Sorted numbers | target',
  defaultInput: '2 5 8 12 16 23 38 56 72 91 | 23',
  run(input) {
    const [a, b] = parts(input);
    const xs = nums(a, { maxLen: 16 });
    if (xs.some((x, i) => i && xs[i - 1] > x)) throw new Error('The numbers must be sorted from small to large.');
    const target = int(b ?? '', 'the target');
    const frames: Frame[] = [];
    let lo = 0, hi = xs.length - 1;
    const view = (note: string, mid: number | null, found = false): Frame => ({
      note,
      panels: [
        arr(xs, {
          states: states(xs.length, i => (found && i === mid ? 'found' : i === mid ? 'active' : i < lo || i > hi ? 'dim' : 'window')),
          pointers: [
            { name: 'lo', index: lo, tone: 'blue' as const },
            { name: 'hi', index: hi, tone: 'blue' as const },
            ...(mid !== null ? [{ name: 'mid', index: mid, tone: 'gold' as const }] : []),
          ].filter(p => p.index >= 0 && p.index < xs.length),
        }),
        { kind: 'vars', vars: { target, lo, hi, ...(mid !== null ? { mid, 'nums[mid]': xs[mid] } : {}) } },
      ],
    });
    frames.push(view(`Search for ${target}. The whole array is the search range: lo = 0, hi = ${hi}.`, null));
    while (lo <= hi) {
      const mid = lo + Math.floor((hi - lo) / 2);
      frames.push(view(`mid = ${lo} + (${hi} - ${lo}) // 2 = ${mid}. Compare nums[mid] = ${xs[mid]} with ${target}.`, mid));
      if (xs[mid] === target) {
        frames.push(view(`Found ${target} at index ${mid} after ${frames.length - 1} checks.`, mid, true));
        return frames;
      }
      if (xs[mid] < target) {
        frames.push(view(`${xs[mid]} < ${target}, so the target can only be to the right. Move lo to mid + 1 = ${mid + 1}.`, mid));
        lo = mid + 1;
      } else {
        frames.push(view(`${xs[mid]} > ${target}, so the target can only be to the left. Move hi to mid - 1 = ${mid - 1}.`, mid));
        hi = mid - 1;
      }
    }
    frames.push(view(`lo (${lo}) passed hi (${hi}): the range is empty, so ${target} is not in the array.`, null));
    return frames;
  },
};

export const twoPointers: VizDef = {
  id: 'two-pointers',
  title: 'Two pointers: pair with a target sum',
  inputLabel: 'Sorted numbers | target',
  defaultInput: '1 3 4 6 8 11 15 | 14',
  run(input) {
    const [a, b] = parts(input);
    const xs = nums(a, { maxLen: 14, minLen: 2 });
    if (xs.some((x, i) => i && xs[i - 1] > x)) throw new Error('The numbers must be sorted from small to large.');
    const target = int(b ?? '', 'the target', -9999, 9999);
    const frames: Frame[] = [];
    let l = 0, r = xs.length - 1;
    const view = (note: string, found = false): Frame => ({
      note,
      panels: [
        arr(xs, {
          states: states(xs.length, i => (i === l || i === r ? (found ? 'found' : 'active') : i < l || i > r ? 'dim' : 'normal')),
          pointers: [{ name: 'left', index: l, tone: 'blue' }, { name: 'right', index: r, tone: 'gold' }],
        }),
        { kind: 'vars', vars: { target, sum: l < r ? xs[l] + xs[r] : '-' } },
      ],
    });
    frames.push(view(`Start with left at the smallest and right at the largest number.`));
    while (l < r) {
      const s = xs[l] + xs[r];
      if (s === target) {
        frames.push(view(`${xs[l]} + ${xs[r]} = ${target}. Found the pair at indices ${l} and ${r}.`, true));
        return frames;
      }
      if (s < target) {
        frames.push(view(`${xs[l]} + ${xs[r]} = ${s} is too small. Even the largest partner is not enough for ${xs[l]}, so move left right.`));
        l++;
      } else {
        frames.push(view(`${xs[l]} + ${xs[r]} = ${s} is too big. Even the smallest partner is too much for ${xs[r]}, so move right left.`));
        r--;
      }
    }
    frames.push(view(`The pointers met. No pair adds up to ${target}.`));
    return frames;
  },
};

export const slidingWindow: VizDef = {
  id: 'sliding-window',
  title: 'Sliding window: longest substring without repeats',
  inputLabel: 'A word or string (up to 16 characters)',
  defaultInput: 'abcabcbb',
  run(input) {
    const s = input.trim();
    if (!s) throw new Error('Type a few characters.');
    if (s.length > 16) throw new Error('Keep it to 16 characters or fewer so it fits on screen.');
    const chars = [...s];
    const frames: Frame[] = [];
    const seen = new Set<string>();
    let left = 0, best = 0, bestL = 0;
    const view = (note: string, right: number, st?: (i: number) => CellState): Frame => ({
      note,
      panels: [
        arr(chars, {
          states: states(chars.length, st || (i => (i >= left && i <= right ? 'window' : 'normal'))),
          pointers: [{ name: 'left', index: left, tone: 'blue' }, ...(right >= 0 ? [{ name: 'right', index: right, tone: 'gold' as const }] : [])],
        }),
        { kind: 'chips', label: 'In the window', items: [...seen].map(t => ({ text: t })), empty: 'empty' },
        { kind: 'vars', vars: { 'window length': right >= left ? right - left + 1 : 0, best } },
      ],
    });
    frames.push(view('The window [left, right] always holds characters with no repeats. Grow it from the right.', -1));
    for (let right = 0; right < chars.length; right++) {
      const c = chars[right];
      while (seen.has(c)) {
        frames.push(view(`"${c}" is already in the window. Remove "${chars[left]}" from the left and move left on.`, right - 1, i => (i === left ? 'bad' : i > left && i < right ? 'window' : i === right ? 'compare' : 'normal')));
        seen.delete(chars[left]);
        left++;
      }
      seen.add(c);
      if (right - left + 1 > best) { best = right - left + 1; bestL = left; }
      frames.push(view(`Add "${c}". The window "${chars.slice(left, right + 1).join('')}" has length ${right - left + 1}. Best so far: ${best}.`, right));
    }
    frames.push(view(`Done. The longest window without repeats is "${chars.slice(bestL, bestL + best).join('')}", length ${best}.`, bestL + best - 1, i => (i >= bestL && i < bestL + best ? 'found' : 'dim')));
    return frames;
  },
};

export const kadane: VizDef = {
  id: 'kadane',
  title: "Kadane's algorithm: maximum subarray sum",
  inputLabel: 'Numbers (negatives allowed)',
  defaultInput: '-2 1 -3 4 -1 2 1 -5 4',
  run(input) {
    const xs = nums(input, { maxLen: 14, min: -99, max: 99 });
    const frames: Frame[] = [];
    let cur = xs[0], best = xs[0], start = 0, bs = 0, be = 0;
    const view = (note: string, i: number, done = false): Frame => ({
      note,
      panels: [
        arr(xs, {
          states: states(xs.length, k => (done ? (k >= bs && k <= be ? 'found' : 'dim') : k >= start && k <= i ? 'window' : k >= bs && k <= be ? 'compare' : 'normal')),
          pointers: done ? [] : [{ name: 'i', index: i, tone: 'gold' }],
        }),
        { kind: 'vars', vars: { 'current sum': cur, 'best sum': best, 'best range': `[${bs}..${be}]` } },
      ],
    });
    frames.push(view(`Start: the current run and the best run are just nums[0] = ${xs[0]}.`, 0));
    for (let i = 1; i < xs.length; i++) {
      if (cur + xs[i] < xs[i]) {
        const old = cur;
        cur = xs[i];
        start = i;
        frames.push(view(`Carrying ${old} would only hurt: ${old} + ${xs[i]} < ${xs[i]}. Start a new run at index ${i}.`, i));
      } else {
        cur += xs[i];
        frames.push(view(`Extend the run with ${xs[i]}: current sum is now ${cur}.`, i));
      }
      if (cur > best) {
        best = cur; bs = start; be = i;
        frames.push(view(`${cur} beats the best so far. Best is now ${best} for indices ${bs} to ${be}.`, i));
      }
    }
    frames.push(view(`Done in one pass. The maximum subarray sum is ${best}.`, xs.length - 1, true));
    return frames;
  },
};

export const prefixSum: VizDef = {
  id: 'prefix-sum',
  title: 'Prefix sums: any range sum in O(1)',
  inputLabel: 'Numbers | range left right',
  defaultInput: '3 1 4 1 5 9 2 6 | 2 5',
  run(input) {
    const [a, b] = parts(input);
    const xs = nums(a, { maxLen: 12, min: -99, max: 99 });
    const [L, R] = nums(b ?? '', { minLen: 2, maxLen: 2, name: 'range bounds', min: 0, max: xs.length - 1 });
    if (L > R) throw new Error('The left bound must not be after the right bound.');
    const pre: (number | string)[] = Array(xs.length + 1).fill('');
    pre[0] = 0;
    const frames: Frame[] = [];
    const view = (note: string, st: CellState[], pst: CellState[], ptr: number | null = null): Frame => ({
      note,
      panels: [
        arr(xs, { label: 'nums', states: st, pointers: ptr !== null ? [{ name: 'i', index: ptr, tone: 'gold' }] : [] }),
        arr(pre, { label: 'prefix (prefix[i] = sum of the first i numbers)', states: pst }),
      ],
    });
    frames.push(view('prefix[0] = 0: the sum of no numbers.', fill(xs.length), states(pre.length, i => (i === 0 ? 'active' : 'normal'))));
    for (let i = 0; i < xs.length; i++) {
      pre[i + 1] = (pre[i] as number) + xs[i];
      frames.push(view(`prefix[${i + 1}] = prefix[${i}] + nums[${i}] = ${pre[i]} + ${xs[i]} = ${pre[i + 1]}.`, states(xs.length, k => (k === i ? 'active' : 'normal')), states(pre.length, k => (k === i + 1 ? 'active' : k === i ? 'compare' : 'normal')), i));
    }
    const ans = (pre[R + 1] as number) - (pre[L] as number);
    frames.push(view(`Sum of nums[${L}..${R}] = prefix[${R + 1}] - prefix[${L}] = ${pre[R + 1]} - ${pre[L]} = ${ans}. One subtraction, no loop.`, states(xs.length, k => (k >= L && k <= R ? 'found' : 'dim')), states(pre.length, k => (k === R + 1 || k === L ? 'found' : 'normal'))));
    return frames;
  },
};

export const insertionSort: VizDef = {
  id: 'insertion-sort',
  title: 'Insertion sort',
  inputLabel: 'Numbers to sort',
  defaultInput: '5 2 9 1 5 6',
  run(input) {
    const xs = nums(input, { maxLen: 12, min: -99, max: 99 });
    const frames: Frame[] = [];
    const view = (note: string, sortedUpTo: number, i: number | null, j: number | null, key?: number): Frame => ({
      note,
      panels: [
        arr([...xs], {
          states: states(xs.length, k => (k === j ? 'active' : k < sortedUpTo ? 'done' : 'normal')),
          pointers: [...(i !== null ? [{ name: 'i', index: i, tone: 'blue' as const }] : []), ...(j !== null ? [{ name: 'j', index: j, tone: 'gold' as const }] : [])],
        }),
        { kind: 'vars', vars: key !== undefined ? { key } : { 'sorted part': `0..${sortedUpTo - 1}` } },
      ],
    });
    frames.push(view('The first element alone is a sorted part. Insert every next element into it.', 1, null, null));
    for (let i = 1; i < xs.length; i++) {
      const key = xs[i];
      let j = i - 1;
      frames.push(view(`Take key = ${key} from index ${i}.`, i, i, i, key));
      while (j >= 0 && xs[j] > key) {
        xs[j + 1] = xs[j];
        frames.push(view(`${xs[j]} > ${key}: shift ${xs[j]} one place right.`, i + 1, i, j, key));
        j--;
      }
      xs[j + 1] = key;
      frames.push(view(`Place ${key} at index ${j + 1}. The first ${i + 1} elements are now sorted.`, i + 1, i, j + 1, key));
    }
    frames.push(view('Sorted.', xs.length, null, null));
    return frames;
  },
};

export const mergeSort: VizDef = {
  id: 'merge-sort',
  title: 'Merge sort',
  inputLabel: 'Numbers to sort',
  defaultInput: '38 27 43 3 9 82 10',
  run(input) {
    const xs = nums(input, { maxLen: 12, min: -99, max: 99 });
    const frames: Frame[] = [];
    const view = (note: string, lo: number, mid: number, hi: number, merged: (number | string)[] = []): Frame => ({
      note,
      panels: [
        arr([...xs], { states: states(xs.length, k => (k < lo || k > hi ? 'dim' : k <= mid ? 'window' : 'compare')) }),
        ...(merged.length ? [{ kind: 'chips' as const, label: 'Merged so far', items: merged.map(m => ({ text: String(m), state: 'found' as CellState })) }] : []),
      ],
    });
    frames.push(view('Split the array in halves until each part has one element, then merge sorted parts back together.', 0, xs.length - 1, xs.length - 1));
    const sort = (lo: number, hi: number) => {
      if (lo >= hi) return;
      const mid = Math.floor((lo + hi) / 2);
      sort(lo, mid);
      sort(mid + 1, hi);
      const left = xs.slice(lo, mid + 1), right = xs.slice(mid + 1, hi + 1);
      frames.push(view(`Merge [${left.join(', ')}] and [${right.join(', ')}]. Both halves are already sorted.`, lo, mid, hi));
      const out: number[] = [];
      let i = 0, j = 0;
      while (i < left.length && j < right.length) out.push(left[i] <= right[j] ? left[i++] : right[j++]);
      out.push(...left.slice(i), ...right.slice(j));
      for (let k = 0; k < out.length; k++) xs[lo + k] = out[k];
      frames.push(view(`Repeatedly take the smaller front element: [${out.join(', ')}].`, lo, hi, hi, out));
    };
    sort(0, xs.length - 1);
    frames.push({ note: 'Sorted in O(n log n): log n levels of splitting, O(n) work to merge each level.', panels: [arr([...xs], { states: fill(xs.length, 'found') })] });
    return frames;
  },
};

export const hashCount: VizDef = {
  id: 'hash-count',
  title: 'Counting with a hash map',
  inputLabel: 'A word (up to 16 letters)',
  defaultInput: 'mississippi',
  run(input) {
    const s = input.trim();
    if (!s) throw new Error('Type a word.');
    if (s.length > 16) throw new Error('Keep it to 16 characters or fewer.');
    const chars = [...s];
    const count = new Map<string, number>();
    const frames: Frame[] = [];
    const view = (note: string, i: number | null, hot?: string): Frame => ({
      note,
      panels: [
        arr(chars, { states: states(chars.length, k => (k === i ? 'active' : i !== null && k < i ? 'done' : 'normal')), pointers: i !== null ? [{ name: 'i', index: i, tone: 'gold' }] : [] }),
        { kind: 'chips', label: 'count (hash map)', items: [...count].map(([k, v]) => ({ text: `${k}: ${v}`, state: k === hot ? 'active' : 'normal' })), empty: 'empty' },
      ],
    });
    frames.push(view('Walk the string once. For each character, add 1 to its count. Each update is O(1) on average.', null));
    chars.forEach((c, i) => {
      const had = count.has(c);
      count.set(c, (count.get(c) || 0) + 1);
      frames.push(view(had ? `"${c}" is already a key: its count goes up to ${count.get(c)}.` : `"${c}" is new: add it with count 1.`, i, c));
    });
    const top = [...count].sort((a, b) => b[1] - a[1])[0];
    frames.push(view(`Done in O(n). Most frequent: "${top[0]}" (${top[1]} times).`, null, top[0]));
    return frames;
  },
};

export const recursionCallStack: VizDef = {
  id: 'recursion-call-stack',
  title: 'Recursion and the call stack: factorial(n)',
  inputLabel: 'n (0 to 8)',
  defaultInput: '5',
  run(input) {
    const n = int(input.trim(), 'n', 0, 8);
    const frames: Frame[] = [];
    const stack: string[] = [];
    const view = (note: string): Frame => ({ note, panels: [{ kind: 'stack', label: 'Call stack (top is running)', items: [...stack].reverse() }] });
    const fact = (k: number): number => {
      stack.push(`factorial(${k})`);
      if (k <= 1) {
        frames.push(view(`factorial(${k}) hits the base case and returns 1.`));
        stack.pop();
        return 1;
      }
      frames.push(view(`factorial(${k}) needs factorial(${k - 1}) first, so it waits and a new call goes on the stack.`));
      const r = fact(k - 1);
      stack[stack.length - 1] = `factorial(${k}) = ${k} × ${r}`;
      frames.push(view(`factorial(${k - 1}) returned ${r}, so factorial(${k}) returns ${k} × ${r} = ${k * r}.`));
      stack.pop();
      return k * r;
    };
    const result = fact(n);
    frames.push(view(`The stack is empty again. factorial(${n}) = ${result}. The stack grew to ${Math.max(1, n)} calls: O(n) space.`));
    return frames;
  },
};

export const monotonicStack: VizDef = {
  id: 'monotonic-stack',
  title: 'Monotonic stack: next greater element',
  inputLabel: 'Numbers',
  defaultInput: '2 7 3 5 4 6 8',
  run(input) {
    const xs = nums(input, { maxLen: 12, min: -99, max: 99 });
    const res: (number | string)[] = xs.map(() => '?');
    const stack: number[] = [];
    const frames: Frame[] = [];
    const view = (note: string, i: number | null, hot?: number): Frame => ({
      note,
      panels: [
        arr(xs, { label: 'nums', states: states(xs.length, k => (k === i ? 'active' : k === hot ? 'found' : stack.includes(k) ? 'window' : 'normal')), pointers: i !== null ? [{ name: 'i', index: i, tone: 'gold' }] : [] }),
        { kind: 'stack', label: 'Stack of indices still waiting', items: [...stack].reverse().map(k => `${k} (${xs[k]})`), hint: 'values decrease from bottom to top' },
        arr(res, { label: 'answer: next greater element' }),
      ],
    });
    frames.push(view('Keep indices whose next greater element is not known yet. Their values decrease from bottom to top.', null));
    xs.forEach((x, i) => {
      while (stack.length && xs[stack[stack.length - 1]] < x) {
        const k = stack.pop()!;
        res[k] = x;
        frames.push(view(`${x} is greater than ${xs[k]} on top of the stack, so it is the answer for index ${k}. Pop it.`, i, k));
      }
      stack.push(i);
      frames.push(view(`Push index ${i} (${x}). It waits for something bigger.`, i));
    });
    stack.forEach(k => (res[k] = -1));
    frames.push(view('Indices left on the stack have no greater element to the right: -1. Each index was pushed and popped once, so this is O(n).', null));
    return frames;
  },
};

export const dpCoinChange: VizDef = {
  id: 'dp-coin-change',
  title: 'DP table: fewest coins',
  inputLabel: 'Coins | amount (up to 15)',
  defaultInput: '1 3 4 | 6',
  run(input) {
    const [a, b] = parts(input);
    const coins = nums(a, { min: 1, max: 15, maxLen: 5, name: 'coins' });
    const amount = int(b ?? '', 'the amount', 1, 15);
    const INF = Infinity;
    const dp: number[] = Array(amount + 1).fill(INF);
    dp[0] = 0;
    const show = () => dp.map(v => (v === INF ? '∞' : v));
    const frames: Frame[] = [];
    const headers = Array.from({ length: amount + 1 }, (_, i) => String(i));
    const view = (note: string, cur: number | null, from: number[] = []): Frame => ({
      note,
      panels: [
        { kind: 'grid', label: 'dp[x] = fewest coins that make x', colHeaders: headers, rowHeaders: ['dp'], cells: [show().map((v, i) => ({ text: String(v), state: i === cur ? 'active' : from.includes(i) ? 'compare' : dp[i] !== INF && cur !== null && i < cur ? 'done' : 'normal' }))] },
        { kind: 'vars', vars: { coins: coins.join(', '), amount } },
      ],
    });
    frames.push(view('dp[0] = 0: no coins make 0. Everything else starts as ∞ (not reachable yet).', 0));
    for (let x = 1; x <= amount; x++) {
      const from = coins.filter(c => c <= x).map(c => x - c);
      for (const c of coins) if (c <= x && dp[x - c] + 1 < dp[x]) dp[x] = dp[x - c] + 1;
      const tries = coins.filter(c => c <= x).map(c => `dp[${x - c}] + 1`).join(', ');
      frames.push(view(tries ? `dp[${x}] = min(${tries}) = ${dp[x] === INF ? '∞' : dp[x]}.` : `No coin is small enough for ${x}.`, x, from));
    }
    frames.push(view(dp[amount] === INF ? `Amount ${amount} cannot be made with these coins.` : `Answer: dp[${amount}] = ${dp[amount]} coins. Greedy (largest coin first) is not always right; the table is.`, amount));
    return frames;
  },
};

export const dpGridPaths: VizDef = {
  id: 'dp-grid-paths',
  title: 'DP table: unique paths in a grid',
  inputLabel: 'rows columns (2 to 7)',
  defaultInput: '4 5',
  run(input) {
    const [r, c] = nums(input, { minLen: 2, maxLen: 2, min: 2, max: 7, name: 'sizes' });
    const dp: (number | string)[][] = Array.from({ length: r }, () => Array(c).fill(''));
    const frames: Frame[] = [];
    const view = (note: string, ci: number, cj: number): Frame => ({
      note,
      panels: [{
        kind: 'grid',
        label: 'dp[i][j] = number of ways to reach cell (i, j) moving only right or down',
        cells: dp.map((row, i) => row.map((v, j) => ({ text: String(v), state: i === ci && j === cj ? 'active' : (i === ci - 1 && j === cj) || (i === ci && j === cj - 1) ? 'compare' : v !== '' ? 'done' : 'normal' }))),
      }],
    });
    for (let i = 0; i < r; i++)
      for (let j = 0; j < c; j++) {
        if (i === 0 || j === 0) {
          dp[i][j] = 1;
          if (i + j <= 1 || (i === 0 && j === c - 1) || (j === 0 && i === r - 1))
            frames.push(view(i === 0 && j === 0 ? 'The start cell: 1 way (stand still).' : 'First row and first column: only 1 way each, a straight line.', i, j));
        } else {
          dp[i][j] = (dp[i - 1][j] as number) + (dp[i][j - 1] as number);
          frames.push(view(`dp[${i}][${j}] = from above + from the left = ${dp[i - 1][j]} + ${dp[i][j - 1]} = ${dp[i][j]}.`, i, j));
        }
      }
    frames.push(view(`Answer: ${dp[r - 1][c - 1]} paths. Each cell was filled once: O(rows × cols).`, r - 1, c - 1));
    return frames;
  },
};

export const intervalScheduling: VizDef = {
  id: 'interval-scheduling',
  title: 'Greedy: most meetings in one room',
  inputLabel: 'Meetings as start-end',
  defaultInput: '1-4 3-5 0-6 5-7 3-9 5-9 6-10 8-11 8-12 2-14',
  run(input) {
    const list = input.trim().split(/\s+/).map(t => {
      const m = /^(\d+)-(\d+)$/.exec(t);
      if (!m) throw new Error('Write each meeting as start-end, for example 1-4.');
      const s = Number(m[1]), e = Number(m[2]);
      if (e <= s || e > 20) throw new Error('Each meeting must end after it starts, at time 20 or earlier.');
      return { s, e };
    });
    if (list.length > 10) throw new Error('Keep it to 10 meetings or fewer.');
    const sorted = [...list].sort((a, b) => a.e - b.e);
    const T = Math.max(...sorted.map(m => m.e));
    const chosen: boolean[] = sorted.map(() => false);
    const rejected: boolean[] = sorted.map(() => false);
    const frames: Frame[] = [];
    const view = (note: string, cur: number | null, lastEnd: number): Frame => ({
      note,
      panels: [
        {
          kind: 'grid',
          label: 'Meetings sorted by end time (columns are hours)',
          colHeaders: Array.from({ length: T }, (_, i) => String(i)),
          rowHeaders: sorted.map(m => `${m.s}-${m.e}`),
          cells: sorted.map((m, k) => Array.from({ length: T }, (_, t) => ({
            state: t >= m.s && t < m.e ? (chosen[k] ? 'found' : rejected[k] ? 'bad' : k === cur ? 'active' : 'window') : t < lastEnd && k === cur ? 'dim' : 'normal',
          }))),
        },
        { kind: 'vars', vars: { 'last chosen end': lastEnd < 0 ? '-' : lastEnd, chosen: chosen.filter(Boolean).length } },
      ],
    });
    frames.push(view('Sort by end time. Picking the meeting that ends first leaves the most room for the rest.', null, -1));
    let lastEnd = -1;
    sorted.forEach((m, k) => {
      if (m.s >= lastEnd) {
        chosen[k] = true;
        frames.push(view(`${m.s}-${m.e} starts at or after ${lastEnd < 0 ? 'the beginning' : lastEnd}: take it.`, k, lastEnd));
        lastEnd = m.e;
      } else {
        rejected[k] = true;
        frames.push(view(`${m.s}-${m.e} starts before ${lastEnd}, so it overlaps the last chosen meeting: skip it.`, k, lastEnd));
      }
    });
    frames.push(view(`Done: ${chosen.filter(Boolean).length} meetings fit. Sorting is O(n log n), the scan is O(n).`, null, lastEnd));
    return frames;
  },
};
