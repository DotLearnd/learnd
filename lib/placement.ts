// The placement quiz. Twelve questions are picked from a pool of eighteen, six per tier.
// It starts on a medium question; a right answer makes the next one harder, a wrong one
// easier. Harder questions are worth more, and the weighted score sets where the DSA path
// starts. Everything before the start stays open as optional review.
import type { Level } from './dsa';

/** 1 = easy, 2 = medium, 3 = hard. */
export type Tier = 1 | 2 | 3;
export type Topic = 'dsa' | 'complexity' | 'python' | 'cs' | 'design';
export type Kind = 'scenario' | 'output' | 'bug' | 'complexity' | 'visual';

/** A small picture drawn above the options. `alt` is read out by screen readers. */
export type Visual =
  | { type: 'array'; values: number[]; alt: string }
  | { type: 'stack'; values: number[]; alt: string }
  | { type: 'tree'; root: TreeNode; alt: string };

export interface TreeNode { v: number; l?: TreeNode; r?: TreeNode }

export interface PlacementQuestion {
  id: string;
  tier: Tier;
  topic: Topic;
  kind: Kind;
  q: string;
  /** Python shown in a code block. */
  code?: string;
  visual?: Visual;
  options: string[];
  /** Show the options in the code font (program output, Big-O). */
  mono?: boolean;
  answer: number;
  why: string;
}

/** Questions asked in one run. */
export const QUIZ_LENGTH = 12;
/** Points for a right answer at each tier. */
export const WEIGHT: Record<Tier, number> = { 1: 1, 2: 2, 3: 3 };
export const START_TIER: Tier = 2;

export const TIER_LABEL: Record<Tier, string> = { 1: 'Warm-up', 2: 'Core', 3: 'Stretch' };
export const KIND_LABEL: Record<Kind, string> = {
  scenario: 'Real-world call',
  output: 'Predict the output',
  bug: 'Spot the bug',
  complexity: 'How fast is it?',
  visual: 'Read the picture',
};
export const TOPIC_LABEL: Record<Topic, string> = {
  dsa: 'Data structures and algorithms',
  complexity: 'Reading running time',
  python: 'Python and code reading',
  cs: 'CS fundamentals (OS, databases, networks)',
  design: 'System design thinking',
};
/** One line for a topic the learner did well in, and one for a topic to work on. */
export const TOPIC_NOTE: Record<Topic, { strong: string; gap: string }> = {
  dsa: { strong: 'You pick the right structure for the job.', gap: 'Stacks, binary search and trees all have their own steps in your path, so this grows fast.' },
  complexity: { strong: 'You can tell how code scales just by reading it.', gap: 'Say the Big-O out loud for every problem you solve; it becomes a habit within a week.' },
  python: { strong: 'You read code carefully and catch the edge cases.', gap: 'Guess the output of small snippets before running them; aliasing and default values trip up many people.' },
  cs: { strong: 'Your OS, database and networking basics are solid.', gap: 'Add the OS, DBMS or networks subject to your plan in Settings when you have time.' },
  design: { strong: 'You think about where the load really goes.', gap: 'Caching and indexing are the first tools in any design round; add the system design subject when you are ready.' },
};

export const PLACEMENT: PlacementQuestion[] = [
  // ---------- tier 1: warm-up ----------
  {
    id: 'py-negative-index', tier: 1, topic: 'python', kind: 'output', mono: true,
    q: 'What does this print?',
    code: 'nums = [3, 1, 4, 1, 5]\nprint(nums[-2], len(nums))',
    options: ['1 5', '4 5', '5 5', '1 4'],
    answer: 0,
    why: 'nums[-2] counts from the end: the last item is 5, the one before it is 1. The list has 5 items.',
  },
  {
    id: 'cx-single-loop', tier: 1, topic: 'complexity', kind: 'complexity', mono: true,
    q: 'How does the running time of total() grow as the list gets longer?',
    code: 'def total(nums):\n    s = 0\n    for x in nums:\n        s += x\n    return s',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
    answer: 2,
    why: 'One pass with constant work per item is linear: twice the items, twice the time.',
  },
  {
    id: 'ds-back-button', tier: 1, topic: 'dsa', kind: 'scenario',
    q: "You're building a browser's Back button. Each page you open goes on top, and Back returns to the most recent one. What do you keep the pages in?",
    options: ['A queue', 'A stack', 'A hash map', 'A sorted array'],
    answer: 1,
    why: 'Last in, first out: the page you opened last is the first one Back returns to. That is a stack.',
  },
  {
    id: 'py-empty-average', tier: 1, topic: 'python', kind: 'bug',
    q: 'This works for most lists. What happens when the last line runs?',
    code: 'def average(nums):\n    total = 0\n    for x in nums:\n        total += x\n    return total / len(nums)\n\nprint(average([]))',
    options: ['It prints 0', 'It prints None', 'It raises ZeroDivisionError', 'It prints 0.0'],
    answer: 2,
    why: 'An empty list has length 0, so the function divides 0 by 0. Check for an empty list before dividing.',
  },
  {
    id: 'cs-lost-update', tier: 1, topic: 'cs', kind: 'scenario',
    q: 'Two requests read the same wallet balance of 100 at the same moment, each adds 10 and saves. The balance ends at 110 instead of 120. What is this called?',
    options: ['A deadlock', 'A race condition', 'A memory leak', 'A stack overflow'],
    answer: 1,
    why: 'Both read before either wrote, so one update overwrote the other. The result depends on timing: a race condition.',
  },
  {
    id: 'ds-stack-ops', tier: 1, topic: 'dsa', kind: 'visual', mono: true,
    q: 'Starting from the stack below, you run push(4), pop(), pop(), push(6). What does the stack hold now, bottom to top?',
    visual: { type: 'stack', values: [2, 9], alt: 'A stack holding 2 at the bottom and 9 on top.' },
    options: ['2, 6', '6, 2', '2, 9, 6', '9, 6'],
    answer: 0,
    why: 'push(4) gives 2, 9, 4. The two pops remove 4 and then 9. push(6) puts 6 on top of 2.',
  },

  // ---------- tier 2: core ----------
  {
    id: 'cs-slow-query', tier: 2, topic: 'cs', kind: 'scenario',
    q: 'Your orders page runs SELECT * FROM orders WHERE customer_id = ? on a table of one million rows, and every request takes seconds. What do you reach for first?',
    options: ['A bigger server with more RAM', 'An index on customer_id', 'Rewriting the query as a loop in the app', 'Splitting the table into one table per customer'],
    answer: 1,
    why: 'Without an index the database reads every row. A B-tree index on customer_id finds the matching rows in O(log n).',
  },
  {
    id: 'py-alias', tier: 2, topic: 'python', kind: 'output', mono: true,
    q: 'What does this print?',
    code: 'a = [1, 2, 3]\nb = a\nb.append(4)\nprint(len(a))',
    options: ['3', '4', '7', 'It raises an error'],
    answer: 1,
    why: 'b = a does not copy the list; both names point at the same list, so appending through b changes a too.',
  },
  {
    id: 'cx-doubling', tier: 2, topic: 'complexity', kind: 'complexity', mono: true,
    q: 'How many times does this loop run, in Big-O terms?',
    code: 'i = 1\nwhile i < n:\n    print(i)\n    i *= 2',
    options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(√n)'],
    answer: 1,
    why: 'i doubles each time (1, 2, 4, 8, ...), so it reaches n after about log₂ n steps.',
  },
  {
    id: 'ds-binary-search-mid', tier: 2, topic: 'dsa', kind: 'visual', mono: true,
    q: 'Binary search looks for 23 in this sorted array, with lo = 0, hi = 5 and mid = (lo + hi) // 2. Which value does it check first?',
    visual: { type: 'array', values: [4, 8, 15, 16, 23, 42], alt: 'A sorted array: index 0 holds 4, index 1 holds 8, index 2 holds 15, index 3 holds 16, index 4 holds 23, index 5 holds 42.' },
    options: ['15', '16', '23', '4'],
    answer: 0,
    why: '(0 + 5) // 2 is 2, and index 2 holds 15. Since 15 < 23, the search then moves to the right half.',
  },
  {
    id: 'cs-atomicity', tier: 2, topic: 'cs', kind: 'scenario',
    q: 'A transfer takes 500 out of one account and adds it to another. The server crashes after the first step. Which database guarantee makes sure the money does not just vanish?',
    options: ['Atomicity', 'Isolation', 'Durability', 'Normalisation'],
    answer: 0,
    why: 'Atomicity means a transaction happens completely or not at all, so the half-done withdrawal is rolled back.',
  },
  {
    id: 'ds-bst-insert', tier: 2, topic: 'dsa', kind: 'visual',
    q: 'You insert 7 into this binary search tree. Where does it go?',
    visual: {
      type: 'tree',
      root: { v: 8, l: { v: 3, l: { v: 1 }, r: { v: 6 } }, r: { v: 10, r: { v: 14 } } },
      alt: 'A binary search tree. 8 is the root. Its left child is 3 and its right child is 10. 3 has children 1 on the left and 6 on the right. 10 has a right child 14.',
    },
    options: ['Left child of 10', 'Right child of 6', 'Left child of 6', 'Right child of 3, replacing 6'],
    answer: 1,
    why: '7 < 8, so go left to 3. 7 > 3, so go right to 6. 7 > 6, and 6 has no right child, so 7 goes there.',
  },

  // ---------- tier 3: stretch ----------
  {
    id: 'sd-hot-links', tier: 3, topic: 'design', kind: 'scenario',
    q: 'Your URL shortener serves 50,000 redirects a second, mostly for a few hundred popular links, and the database is maxed out. What helps most?',
    options: ['A cache such as Redis in front of the database for hot links', 'Switching the short codes from numbers to UUIDs', 'Writing a visit log row before every redirect', 'Moving the database to a bigger single disk'],
    answer: 0,
    why: 'The same few keys are read over and over, so an in-memory cache answers most requests without touching the database.',
  },
  {
    id: 'py-mutable-default', tier: 3, topic: 'python', kind: 'output', mono: true,
    q: 'What does this print?',
    code: 'def add(item, bag=[]):\n    bag.append(item)\n    return bag\n\nadd(1)\nprint(add(2))',
    options: ['[2]', '[1, 2]', '[1]', 'It raises an error'],
    answer: 1,
    why: 'A default value is made once, when the function is defined, so every call shares the same list. Use bag=None and create the list inside.',
  },
  {
    id: 'cx-nested-halving', tier: 3, topic: 'complexity', kind: 'complexity', mono: true,
    q: 'What is the running time of this code?',
    code: 'for i in range(n):\n    j = i\n    while j > 0:\n        j //= 2',
    options: ['O(n)', 'O(n log n)', 'O(n²)', 'O(log n)'],
    answer: 1,
    why: 'The outer loop runs n times and the inner loop halves j, taking about log i steps. Together that is O(n log n).',
  },
  {
    id: 'ds-binary-search-bug', tier: 3, topic: 'dsa', kind: 'bug', mono: true,
    q: 'This binary search sometimes returns -1 for a value that is in the list, for example find([5], 5). Which one change fixes it?',
    code: 'def find(nums, target):\n    lo, hi = 0, len(nums) - 1\n    while lo < hi:\n        mid = (lo + hi) // 2\n        if nums[mid] == target:\n            return mid\n        if nums[mid] < target:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return -1',
    options: ['while lo <= hi:', 'mid = (lo + hi) // 2 + 1', 'lo = mid', 'hi = len(nums)'],
    answer: 0,
    why: 'hi is inclusive here, so one element is still left when lo == hi. Stopping at lo < hi never checks it.',
  },
  {
    id: 'ds-greedy-coins', tier: 3, topic: 'dsa', kind: 'scenario',
    q: 'Coins are 1, 3 and 4, and you must make 6 with as few coins as possible. Always taking the largest coin that fits uses how many coins, and what is the true minimum?',
    options: ['Greedy uses 3, the minimum is 2', 'Both are 2', 'Both are 3', 'Greedy uses 2, the minimum is 1'],
    answer: 0,
    why: 'Greedy takes 4 + 1 + 1 (three coins), but 3 + 3 needs only two. That is why coin change is solved with dynamic programming.',
  },
  {
    id: 'cs-udp-calls', tier: 3, topic: 'cs', kind: 'scenario',
    q: 'Video calling apps usually send audio and video over UDP rather than TCP. Why?',
    options: ['UDP encrypts data and TCP does not', 'A late packet is useless, so waiting for TCP to resend it only adds lag', 'UDP guarantees packets arrive in order', 'TCP cannot carry binary data'],
    answer: 1,
    why: 'TCP holds back everything after a lost packet until it is resent. For live media it is better to skip the gap and keep going.',
  },
];

// ---------- adaptive picking ----------

export interface PlacementAnswer { id: string; correct: boolean }

const BY_ID = new Map(PLACEMENT.map(q => [q.id, q]));

function lookup(id: string, pool: PlacementQuestion[]): PlacementQuestion | undefined {
  return pool === PLACEMENT ? BY_ID.get(id) : pool.find(q => q.id === id);
}

/** The tier the next question should come from: up one after a right answer, down one after a wrong one. */
export function targetTier(history: PlacementAnswer[], pool: PlacementQuestion[] = PLACEMENT): Tier {
  const last = history[history.length - 1];
  const q = last && lookup(last.id, pool);
  if (!last || !q) return START_TIER;
  return (last.correct ? Math.min(3, q.tier + 1) : Math.max(1, q.tier - 1)) as Tier;
}

/**
 * The next question, or null when the run is over. It comes from the target tier; when that
 * tier has nothing left, from the nearest tier (the harder one after a right answer, the easier
 * one after a wrong answer when two are equally near). Within a tier it avoids repeating the
 * topic of the last question when it can. The order is fixed, so a run can be replayed.
 */
export function pickNext(history: PlacementAnswer[], pool: PlacementQuestion[] = PLACEMENT, length = QUIZ_LENGTH): PlacementQuestion | null {
  if (history.length >= length) return null;
  const asked = new Set(history.map(h => h.id));
  const left = pool.filter(q => !asked.has(q.id));
  if (!left.length) return null;
  const target = targetTier(history, pool);
  const last = history[history.length - 1];
  const lastQ = last && lookup(last.id, pool);
  const lean = last?.correct === false ? -1 : 1;
  const tiers = ([1, 2, 3] as Tier[])
    .filter(t => left.some(q => q.tier === t))
    .sort((a, b) => Math.abs(a - target) - Math.abs(b - target) || (b - a) * lean);
  const inTier = left.filter(q => q.tier === tiers[0]);
  return inTier.find(q => !lastQ || q.topic !== lastQ.topic) || inTier[0];
}

// ---------- scoring ----------

function pointsFor(history: PlacementAnswer[], pool: PlacementQuestion[] = PLACEMENT): number {
  return history.reduce((sum, h) => {
    const q = lookup(h.id, pool);
    return sum + (h.correct && q ? WEIGHT[q.tier] : 0);
  }, 0);
}

/** Plays a whole run where `answer(q, i)` says whether question i is answered right. */
export function simulate(answer: (q: PlacementQuestion, i: number) => boolean, pool: PlacementQuestion[] = PLACEMENT, length = QUIZ_LENGTH): { history: PlacementAnswer[]; asked: PlacementQuestion[] } {
  const history: PlacementAnswer[] = [];
  const asked: PlacementQuestion[] = [];
  for (let q = pickNext(history, pool, length); q; q = pickNext(history, pool, length)) {
    asked.push(q);
    history.push({ id: q.id, correct: answer(q, asked.length - 1) });
  }
  return { history, asked };
}

/** Points for a perfect run: the most anyone can score. */
export const MAX_POINTS = pointsFor(simulate(() => true).history);

/** Level for a weighted score out of 100. */
export function levelFromPercent(percent: number): Level {
  if (percent >= 70) return 'advanced';
  if (percent >= 35) return 'intermediate';
  return 'beginner';
}

export interface TopicResult { topic: Topic; right: number; total: number }

export interface PlacementResult {
  /** Questions answered right, and how many were asked. */
  right: number;
  asked: number;
  points: number;
  maxPoints: number;
  /** Weighted score, 0 to 100. This is what the profile stores as placementScore. */
  percent: number;
  level: Level;
  strengths: TopicResult[];
  gaps: TopicResult[];
}

export function scorePlacement(history: PlacementAnswer[], pool: PlacementQuestion[] = PLACEMENT, maxPoints = MAX_POINTS): PlacementResult {
  const points = pointsFor(history, pool);
  const percent = maxPoints ? Math.min(100, Math.round((points / maxPoints) * 100)) : 0;
  const byTopic = new Map<Topic, TopicResult>();
  for (const h of history) {
    const q = lookup(h.id, pool);
    if (!q) continue;
    const t = byTopic.get(q.topic) || { topic: q.topic, right: 0, total: 0 };
    t.total++;
    if (h.correct) t.right++;
    byTopic.set(q.topic, t);
  }
  const topics = [...byTopic.values()];
  const ratio = (t: TopicResult) => t.right / t.total;
  const strengths = topics.filter(t => ratio(t) >= 2 / 3).sort((a, b) => ratio(b) - ratio(a) || b.total - a.total).slice(0, 2);
  const gaps = topics.filter(t => ratio(t) < 0.5).sort((a, b) => ratio(a) - ratio(b) || b.total - a.total).slice(0, 2);
  return {
    right: history.filter(h => h.correct).length,
    asked: history.length,
    points,
    maxPoints,
    percent,
    level: levelFromPercent(percent),
    strengths,
    gaps,
  };
}
