// Python practice exercises, run and checked in the browser (see lib/py-runner.ts).
// Original problems tied to the DSA articles. Reference solutions live in
// lib/py-solutions.ts, which only the tests import, so they never reach the site.
import type { Compare, TestCase } from './py-runner';
import { POINTS, type Difficulty } from './dsa';

export interface PyExercise {
  id: string;
  title: string;
  topic: string;
  /** DSA article slug for "Learn the idea" (app/learn/dsa/[slug]). */
  article: string;
  difficulty: Extract<Difficulty, 'Easy' | 'Medium'>;
  /** The function the tests call. */
  fn: string;
  /** Plain text; `code` in backticks; blank lines split paragraphs. */
  prompt: string;
  starter: string;
  tests: TestCase[];
  hidden: TestCase[];
  compare?: Compare;
}

const t = (expected: unknown, ...args: unknown[]): TestCase => ({ args, expected });

export const PY_EXERCISES: PyExercise[] = [
  {
    id: 'pair-sum',
    title: 'Pair with target sum',
    topic: 'Two pointers',
    article: 'two-pointers',
    difficulty: 'Easy',
    fn: 'pair_with_sum',
    prompt:
      'You get a list of distinct integers `nums` sorted in increasing order and an integer `target`. Return the indexes `[i, j]` (with `i < j`) of two numbers that add up to `target`. If no such pair exists, return `[]`. When there are several pairs, return the one with the smallest `i`.\n\nAim for O(n) time and O(1) extra space: start one pointer at each end and move them towards each other.',
    starter:
      'def pair_with_sum(nums, target):\n    # Your code here\n    return []\n\n\nif __name__ == "__main__":\n    print(pair_with_sum([1, 2, 4, 7, 11], 9))  # expect [1, 3]\n',
    tests: [t([1, 3], [1, 2, 4, 7, 11], 9), t([0, 1], [2, 3], 5), t([], [1, 2, 3], 10), t([], [], 4), t([0, 4], [-3, 0, 1, 2, 5], 2)],
    hidden: [t([0, 1], [4, 6], 10), t([], [7], 7), t([1, 4], [-10, -4, 0, 3, 6, 9], 2)],
  },
  {
    id: 'clean-palindrome',
    title: 'Palindrome, ignoring punctuation',
    topic: 'Two pointers',
    article: 'string-matching',
    difficulty: 'Easy',
    fn: 'is_clean_palindrome',
    prompt:
      'Return `True` if the string `s` reads the same forwards and backwards when you ignore case and every character that is not a letter or a digit, otherwise `False`. An empty string counts as a palindrome.\n\nTry it without building a new string: skip unwanted characters with two pointers.',
    starter:
      'def is_clean_palindrome(s):\n    # Your code here\n    return False\n\n\nif __name__ == "__main__":\n    print(is_clean_palindrome("Never odd or even!"))  # expect True\n',
    tests: [t(true, 'Never odd or even!'), t(false, 'LearnD'), t(true, ''), t(true, 'A1b, B1a'), t(false, 'ab2a')],
    hidden: [t(true, '.,!'), t(true, 'Step on no pets'), t(false, 'race a car')],
  },
  {
    id: 'window-sum',
    title: 'Best sum of k in a row',
    topic: 'Sliding window',
    article: 'sliding-window',
    difficulty: 'Easy',
    fn: 'max_window_sum',
    prompt:
      'Given a list of integers `nums` and a whole number `k` (1 ≤ k ≤ len(nums)), return the largest sum of `k` consecutive numbers.\n\nAdding up every window again is O(n·k). Keep one running sum instead: add the number entering the window and subtract the one leaving it.',
    starter:
      'def max_window_sum(nums, k):\n    # Your code here\n    return 0\n\n\nif __name__ == "__main__":\n    print(max_window_sum([2, 1, 5, 1, 3, 2], 3))  # expect 9\n',
    tests: [t(9, [2, 1, 5, 1, 3, 2], 3), t(7, [7], 1), t(-3, [-5, -1, -2, -8], 2), t(10, [1, 2, 3, 4], 4)],
    hidden: [t(9, [4, -1, 6, 3, -9, 8, 0], 3), t(0, [0, 0, 0], 2), t(-1, [-4, -1, -7], 1)],
  },
  {
    id: 'longest-unique',
    title: 'Longest stretch without repeats',
    topic: 'Sliding window',
    article: 'sliding-window',
    difficulty: 'Medium',
    fn: 'longest_unique',
    prompt:
      'Return the length of the longest substring of `s` in which no character appears twice.\n\nGrow a window to the right; when the new character is already inside the window, move the left edge past its previous position. A dictionary of "last seen index" makes this O(n).',
    starter:
      'def longest_unique(s):\n    # Your code here\n    return 0\n\n\nif __name__ == "__main__":\n    print(longest_unique("abcabcbb"))  # expect 3\n',
    tests: [t(3, 'abcabcbb'), t(1, 'bbbb'), t(0, ''), t(3, 'pwwkew'), t(2, 'abba')],
    hidden: [t(5, 'dvdfxyd'), t(1, ' '), t(26, 'abcdefghijklmnopqrstuvwxyz'), t(3, 'tmmzu')],
  },
  {
    id: 'first-unique',
    title: 'First character that appears once',
    topic: 'Hashing',
    article: 'hashing-and-counting',
    difficulty: 'Easy',
    fn: 'first_unique',
    prompt:
      'Return the index of the first character in `s` that appears exactly once in the whole string, or `-1` if every character repeats.\n\nCount first (a dict or collections.Counter), then make a second pass to find the first count of 1.',
    starter:
      'def first_unique(s):\n    # Your code here\n    return -1\n\n\nif __name__ == "__main__":\n    print(first_unique("swiss"))  # expect 1\n',
    tests: [t(1, 'swiss'), t(-1, 'aabb'), t(0, 'z'), t(-1, ''), t(2, 'xxyzz')],
    hidden: [t(8, 'aabbccdde'), t(0, 'xcbacba'), t(-1, 'ababab')],
  },
  {
    id: 'anagram-groups',
    title: 'Group the anagrams',
    topic: 'Hashing',
    article: 'hashing-and-counting',
    difficulty: 'Medium',
    fn: 'group_anagrams',
    prompt:
      'Group the words in `words` so that words made of the same letters (anagrams) are in the same group. Return a list of groups, each a list of words. The order of groups and of words inside a group does not matter, and a word that appears twice stays twice.\n\nUse a dictionary whose key is something every anagram shares, such as the sorted letters.',
    starter:
      'def group_anagrams(words):\n    # Your code here\n    return []\n\n\nif __name__ == "__main__":\n    print(group_anagrams(["eat", "tea", "tan", "ate", "nat", "bat"]))\n',
    compare: 'groups',
    tests: [
      t([['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat']], ['eat', 'tea', 'tan', 'ate', 'nat', 'bat']),
      t([], []),
      t([['a']], ['a']),
      t([['ab', 'ba', 'ab'], ['c']], ['ab', 'ba', 'c', 'ab']),
    ],
    hidden: [t([['listen', 'silent', 'enlist'], ['google']], ['listen', 'google', 'silent', 'enlist']), t([[''], ['x']], ['', 'x'])],
  },
  {
    id: 'balanced-brackets',
    title: 'Balanced brackets',
    topic: 'Stack',
    article: 'stacks-and-monotonic-stack',
    difficulty: 'Easy',
    fn: 'is_balanced',
    prompt:
      'The string `s` may contain the brackets `()`, `[]` and `{}` and any other characters. Return `True` if every bracket is closed by the right kind, in the right order, otherwise `False`. Other characters are ignored.\n\nPush opening brackets on a stack; a closing bracket must match the top.',
    starter:
      'def is_balanced(s):\n    # Your code here\n    return False\n\n\nif __name__ == "__main__":\n    print(is_balanced("f(a[1]) { ok }"))  # expect True\n',
    tests: [t(true, 'f(a[1]) { ok }'), t(false, '(]'), t(true, ''), t(false, '(('), t(false, ')(')],
    hidden: [t(true, '{[()()]}'), t(false, '{[(])}'), t(false, ']')],
  },
  {
    id: 'next-warmer',
    title: 'Next bigger number to the right',
    topic: 'Stack',
    article: 'stacks-and-monotonic-stack',
    difficulty: 'Medium',
    fn: 'next_greater',
    prompt:
      'For each number in `nums`, find the first number to its right that is strictly bigger. Return a list of those numbers, using `-1` where there is none.\n\nA stack that holds indexes still waiting for their answer (a monotonic stack) solves this in one pass.',
    starter:
      'def next_greater(nums):\n    # Your code here\n    return []\n\n\nif __name__ == "__main__":\n    print(next_greater([2, 7, 3, 5, 4, 6, 8]))  # expect [7, 8, 5, 6, 6, 8, -1]\n',
    tests: [t([7, 8, 5, 6, 6, 8, -1], [2, 7, 3, 5, 4, 6, 8]), t([], []), t([-1, -1, -1], [3, 2, 1]), t([2, 3, -1], [1, 2, 3]), t([-1, -1], [5, 5])],
    hidden: [t([4, -1, 4, -1], [1, 4, 2, 4]), t([-1], [9]), t([3, 10, 10, -1], [1, 3, 2, 10])],
  },
  {
    id: 'first-position',
    title: 'First position of a value',
    topic: 'Binary search',
    article: 'binary-search',
    difficulty: 'Easy',
    fn: 'first_index',
    prompt:
      'The list `nums` is sorted in increasing order and may contain repeats. Return the index of the first occurrence of `target`, or `-1` if it is not there.\n\nUse binary search in O(log n): when you find the target, remember it and keep searching to the left.',
    starter:
      'def first_index(nums, target):\n    # Your code here\n    return -1\n\n\nif __name__ == "__main__":\n    print(first_index([1, 2, 2, 2, 5], 2))  # expect 1\n',
    tests: [t(1, [1, 2, 2, 2, 5], 2), t(-1, [1, 3, 5], 4), t(-1, [], 1), t(0, [7, 7, 7], 7), t(4, [1, 2, 3, 4, 5], 5)],
    hidden: [t(-1, [2, 4, 6], 1), t(-1, [2, 4, 6], 7), t(3, [0, 0, 0, 1, 1], 1)],
  },
  {
    id: 'flatten',
    title: 'Flatten nested lists',
    topic: 'Recursion',
    article: 'recursion',
    difficulty: 'Easy',
    fn: 'flatten',
    prompt:
      'A list may contain numbers and other lists, nested to any depth. Return one flat list with all the numbers in the same left-to-right order.\n\nThink recursively: a list flattens to the flattened pieces of its items, and a number flattens to itself.',
    starter:
      'def flatten(items):\n    # Your code here\n    return []\n\n\nif __name__ == "__main__":\n    print(flatten([1, [2, [3, 4]], 5]))  # expect [1, 2, 3, 4, 5]\n',
    tests: [t([1, 2, 3, 4, 5], [1, [2, [3, 4]], 5]), t([], []), t([], [[], [[]]]), t([1, 2, 3], [1, 2, 3])],
    hidden: [t([7], [[[[[7]]]]]), t([1, 2, 3, 4], [[1, 2], [3, [4]]])],
  },
  {
    id: 'merge-meetings',
    title: 'Merge overlapping meetings',
    topic: 'Sorting',
    article: 'sorting',
    difficulty: 'Medium',
    fn: 'merge_meetings',
    prompt:
      'Each meeting is `[start, end]` with `start <= end`. Merge every group of meetings that overlap or touch (one ends exactly when the next starts) and return the merged meetings sorted by start time.\n\nSort by start first; then each meeting either extends the last merged one or starts a new one.',
    starter:
      'def merge_meetings(meetings):\n    # Your code here\n    return []\n\n\nif __name__ == "__main__":\n    print(merge_meetings([[1, 3], [8, 10], [2, 6], [15, 18]]))  # expect [[1, 6], [8, 10], [15, 18]]\n',
    tests: [
      t([[1, 6], [8, 10], [15, 18]], [[1, 3], [8, 10], [2, 6], [15, 18]]),
      t([[1, 5]], [[1, 4], [4, 5]]),
      t([], []),
      t([[1, 10]], [[2, 3], [1, 10], [4, 5]]),
    ],
    hidden: [t([[0, 0], [1, 2]], [[1, 2], [0, 0]]), t([[1, 7]], [[5, 7], [1, 2], [2, 5]]), t([[3, 4]], [[3, 4]])],
  },
  {
    id: 'run-length',
    title: 'Squeeze repeated letters',
    topic: 'Strings',
    article: 'string-matching',
    difficulty: 'Easy',
    fn: 'squeeze',
    prompt:
      'Compress `s` by replacing each run of the same character with the character followed by the run length, leaving out the count when the run has length 1. For example `"aaabcc"` becomes `"a3bc2"`.\n\nWalk through the string once, counting how long the current run is. Join pieces with "".join(...) rather than adding strings in a loop.',
    starter:
      'def squeeze(s):\n    # Your code here\n    return s\n\n\nif __name__ == "__main__":\n    print(squeeze("aaabcc"))  # expect "a3bc2"\n',
    tests: [t('a3bc2', 'aaabcc'), t('', ''), t('xyz', 'xyz'), t('z12', 'zzzzzzzzzzzz')],
    hidden: [t('ab2a', 'abba'), t(' 2a', '  a'), t('a2b3a', 'aabbba')],
  },
];

export const pyKey = (id: string) => `py:${id}`;

export function pyExercise(id: string): PyExercise | undefined {
  return PY_EXERCISES.find(e => e.id === id);
}

/** Points for solving an exercise: the same as a practice problem of that difficulty. */
export function pyPoints(e: Pick<PyExercise, 'difficulty'>): number {
  return POINTS[e.difficulty];
}

/** Points for a done key such as "py:pair-sum" (0 when the key is unknown). */
export function pointsForPyKey(key: string): number {
  const e = key.startsWith('py:') ? pyExercise(key.slice(3)) : undefined;
  return e ? pyPoints(e) : 0;
}
