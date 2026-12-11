// The placement quiz: 12 questions, four at each level. The score sets where the
// DSA path starts. Everything before the start stays open as optional review.
import type { Level } from './dsa';

export interface QuizQuestion {
  q: string;
  options: string[];
  answer: number;
  why: string;
  code?: string;
  level?: Level;
}

export const PLACEMENT: QuizQuestion[] = [
  {
    level: 'beginner',
    q: 'A loop runs once for every element of an array of n numbers and does constant work each time. How does its running time grow?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
    answer: 2,
    why: 'Constant work done n times is linear, O(n).',
  },
  {
    level: 'beginner',
    q: 'What does this print?',
    code: 'nums = [3, 1, 4, 1, 5]\ntotal = 0\nfor x in nums:\n    if x > 2:\n        total += x\nprint(total)',
    options: ['14', '12', '9', '5'],
    answer: 1,
    why: 'Only 3, 4 and 5 are greater than 2, and 3 + 4 + 5 = 12.',
  },
  {
    level: 'beginner',
    q: 'You need to check many times whether a value has been seen before. Which structure makes each check fastest on average?',
    options: ['A list you scan', 'A hash set', 'A sorted list you scan', 'A stack'],
    answer: 1,
    why: 'A hash set answers "have I seen this?" in O(1) on average.',
  },
  {
    level: 'beginner',
    q: 'Every recursive function needs...',
    options: ['A loop inside it', 'A global variable', 'A base case that stops the recursion', 'At least two parameters'],
    answer: 2,
    why: 'Without a base case the calls never stop and the call stack overflows.',
  },
  {
    level: 'intermediate',
    q: 'In a sorted array, you look for two numbers that add up to a target. Which approach is O(n) with O(1) extra space?',
    options: ['Check every pair', 'Two pointers from both ends', 'Sort it again first', 'Recursion on halves'],
    answer: 1,
    why: 'Move the left pointer up when the sum is too small and the right one down when it is too big.',
  },
  {
    level: 'intermediate',
    q: 'Binary search finds a value in a sorted array of one million elements in about how many steps?',
    options: ['20', '1,000', '500,000', '1,000,000'],
    answer: 0,
    why: 'Each step halves the range: log2(1,000,000) is about 20.',
  },
  {
    level: 'intermediate',
    q: 'Which traversal visits the keys of a binary search tree in sorted order?',
    options: ['Preorder', 'Postorder', 'Level order', 'Inorder'],
    answer: 3,
    why: 'Inorder visits left subtree, node, right subtree, which is ascending in a BST.',
  },
  {
    level: 'intermediate',
    q: 'To find the longest substring without repeating characters in O(n), you would use...',
    options: ['A sliding window with a set or map', 'Sorting the string', 'A min-heap', 'Dynamic programming over all substrings'],
    answer: 0,
    why: 'Grow the window on the right and shrink it from the left whenever a character repeats.',
  },
  {
    level: 'advanced',
    q: 'BFS on an unweighted graph is the right tool for...',
    options: ['A topological order with cycles', 'Shortest paths counted in edges', 'Minimum spanning tree', 'Shortest paths with negative weights'],
    answer: 1,
    why: 'BFS reaches every node first through the fewest edges.',
  },
  {
    level: 'advanced',
    q: 'Coin change (fewest coins for an amount) is usually solved with...',
    options: ['Always taking the largest coin', 'Dynamic programming over amounts', 'Binary search on coins', 'Two pointers'],
    answer: 1,
    why: 'Greedy fails for coins like [1, 3, 4] and amount 6. A DP table over amounts 0..target is correct.',
  },
  {
    level: 'advanced',
    q: 'You need the k largest numbers from a stream of n numbers, using little memory. Best choice?',
    options: ['Sort everything at the end', 'A min-heap that keeps k elements', 'A max-heap of all n elements', 'A hash map'],
    answer: 1,
    why: 'Keep a min-heap of size k and drop its smallest when it grows past k: O(n log k) time, O(k) memory.',
  },
  {
    level: 'advanced',
    q: 'Which structure answers "are these two nodes already connected?" quickly while edges keep being added?',
    options: ['Trie', 'Segment tree', 'Union-find (disjoint set union)', 'Monotonic stack'],
    answer: 2,
    why: 'Union-find with path compression and union by rank makes each query nearly O(1).',
  },
];

export function levelFromScore(score: number): Level {
  if (score >= 10) return 'advanced';
  if (score >= 6) return 'intermediate';
  return 'beginner';
}
