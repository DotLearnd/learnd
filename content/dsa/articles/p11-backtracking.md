---
title: Backtracking
summary: Build a solution one choice at a time, undo the choice when you return, and prune branches that cannot work. Subsets, permutations, combination sum and N-Queens in one template.
level: intermediate
minutes: 16
problems: subsets, subsets-ii, permutations, combination-sum, combination-sum-ii, generate-parentheses, palindrome-partitioning, word-search, n-queens, sudoku-solver
---
Backtracking is depth-first search over **choices**. You build a candidate answer step by step; at each step you try every option, go deeper, and when you come back you undo the option so the next one starts from a clean state. It is how you list all subsets, permutations and arrangements, and how you solve puzzles like N-Queens and Sudoku.

## The template

The shape is the same in every language, so here it is as pseudocode:

```text
backtrack(state):
    if state is a complete answer:
        save a COPY of state            (state keeps changing after this)
        return
    for each choice available from state:
        if the choice is not allowed:   (pruning)
            skip it
        add the choice to state         (choose)
        backtrack(state)                (explore)
        remove the choice from state    (un-choose)
```

Choose, explore, un-choose. Every problem below fills in what "complete", "choices" and "allowed" mean.

## Subsets: choose where to start

Each call saves the current partial set as an answer, then tries to extend it with each element **after** the last one used. Starting from `start` keeps elements in index order, so `[1, 2]` and `[2, 1]` are not both produced.

```python
def subsets(nums):
    out, cur = [], []
    def go(start):
        out.append(cur[:])
        for i in range(start, len(nums)):
            cur.append(nums[i])
            go(i + 1)
            cur.pop()
    go(0)
    return out

assert sorted(subsets([1, 2, 3])) == sorted([[], [1], [1, 2], [1, 2, 3], [1, 3], [2], [2, 3], [3]])
```

```cpp
vector<vector<int>> subsets(const vector<int>& nums) {
    vector<vector<int>> out;
    vector<int> cur;
    function<void(int)> go = [&](int start) {
        out.push_back(cur);                  // push_back stores a copy
        for (int i = start; i < (int)nums.size(); i++) {
            cur.push_back(nums[i]);
            go(i + 1);
            cur.pop_back();
        }
    };
    go(0);
    return out;
}
```

```java
class Solution {
    List<List<Integer>> subsets(int[] nums) {
        List<List<Integer>> out = new ArrayList<>();
        go(nums, 0, new ArrayList<>(), out);
        return out;
    }
    private void go(int[] nums, int start, List<Integer> cur, List<List<Integer>> out) {
        out.add(new ArrayList<>(cur));
        for (int i = start; i < nums.length; i++) {
            cur.add(nums[i]);
            go(nums, i + 1, cur, out);
            cur.remove(cur.size() - 1);
        }
    }
}
```

```javascript
function subsets(nums) {
    const out = [], cur = [];
    function go(start) {
        out.push([...cur]);
        for (let i = start; i < nums.length; i++) {
            cur.push(nums[i]);
            go(i + 1);
            cur.pop();
        }
    }
    go(0);
    return out;
}

// for the checks: do two lists hold the same items, in any order?
const sameItems = (a, b) =>
    JSON.stringify(a.map(x => JSON.stringify(x)).sort()) ===
    JSON.stringify(b.map(x => JSON.stringify(x)).sort());

console.assert(sameItems(subsets([1, 2, 3]), [[], [1], [1, 2], [1, 2, 3], [1, 3], [2], [2, 3], [3]]));
```

:::viz subsets-backtracking

### Skipping duplicates

With repeated values (`[1, 2, 2]`), sort first, and at each level **skip a value equal to the one before it at the same level**. The check `i > start` is what limits the skip to the same level; going deeper with the second 2 is still allowed.

```python
def subsets_with_dup(nums):
    nums.sort()
    out, cur = [], []
    def go(start):
        out.append(cur[:])
        for i in range(start, len(nums)):
            if i > start and nums[i] == nums[i - 1]:
                continue
            cur.append(nums[i])
            go(i + 1)
            cur.pop()
    go(0)
    return out

assert sorted(subsets_with_dup([1, 2, 2])) == [[], [1], [1, 2], [1, 2, 2], [2], [2, 2]]
```

```cpp
vector<vector<int>> subsets_with_dup(vector<int> nums) {
    sort(nums.begin(), nums.end());
    vector<vector<int>> out;
    vector<int> cur;
    function<void(int)> go = [&](int start) {
        out.push_back(cur);
        for (int i = start; i < (int)nums.size(); i++) {
            if (i > start && nums[i] == nums[i - 1])
                continue;
            cur.push_back(nums[i]);
            go(i + 1);
            cur.pop_back();
        }
    };
    go(0);
    return out;
}
```

```java
class Solution {
    List<List<Integer>> subsetsWithDup(int[] nums) {
        Arrays.sort(nums);
        List<List<Integer>> out = new ArrayList<>();
        go(nums, 0, new ArrayList<>(), out);
        return out;
    }
    private void go(int[] nums, int start, List<Integer> cur, List<List<Integer>> out) {
        out.add(new ArrayList<>(cur));
        for (int i = start; i < nums.length; i++) {
            if (i > start && nums[i] == nums[i - 1])
                continue;
            cur.add(nums[i]);
            go(nums, i + 1, cur, out);
            cur.remove(cur.size() - 1);
        }
    }
}
```

```javascript
function subsetsWithDup(nums) {
    nums.sort((a, b) => a - b);
    const out = [], cur = [];
    function go(start) {
        out.push([...cur]);
        for (let i = start; i < nums.length; i++) {
            if (i > start && nums[i] === nums[i - 1])
                continue;
            cur.push(nums[i]);
            go(i + 1);
            cur.pop();
        }
    }
    go(0);
    return out;
}

console.assert(sameItems(subsetsWithDup([1, 2, 2]), [[], [1], [1, 2], [1, 2, 2], [2], [2, 2]]));
```

In JavaScript, always pass a comparator to `sort` for numbers: the default compares them as strings, so `[10, 9]` would stay in that order. The same line removes duplicate answers in combination sum II and permutations II.

## Combination sum: reuse allowed, prune early

Find all combinations that sum to a target, where each number may be used many times. Pass `i` (not `i + 1`) to allow reuse, and stop a branch as soon as a number is bigger than what remains. Sorting lets you `break` instead of `continue`, because every later number is bigger still.

```python
def combination_sum(candidates, target):
    candidates.sort()
    out, cur = [], []
    def go(start, remain):
        if remain == 0:
            out.append(cur[:])
            return
        for i in range(start, len(candidates)):
            if candidates[i] > remain:
                break                        # sorted: nothing after this fits either
            cur.append(candidates[i])
            go(i, remain - candidates[i])    # i again: reuse allowed
            cur.pop()
    go(0, target)
    return out

assert combination_sum([2, 3, 6, 7], 7) == [[2, 2, 3], [7]]
```

```cpp
vector<vector<int>> combination_sum(vector<int> candidates, int target) {
    sort(candidates.begin(), candidates.end());
    vector<vector<int>> out;
    vector<int> cur;
    function<void(int, int)> go = [&](int start, int remain) {
        if (remain == 0) {
            out.push_back(cur);
            return;
        }
        for (int i = start; i < (int)candidates.size(); i++) {
            if (candidates[i] > remain)
                break;                       // sorted: nothing after this fits either
            cur.push_back(candidates[i]);
            go(i, remain - candidates[i]);   // i again: reuse allowed
            cur.pop_back();
        }
    };
    go(0, target);
    return out;
}
```

```java
class Solution {
    List<List<Integer>> combinationSum(int[] candidates, int target) {
        Arrays.sort(candidates);
        List<List<Integer>> out = new ArrayList<>();
        go(candidates, 0, target, new ArrayList<>(), out);
        return out;
    }
    private void go(int[] candidates, int start, int remain, List<Integer> cur, List<List<Integer>> out) {
        if (remain == 0) {
            out.add(new ArrayList<>(cur));
            return;
        }
        for (int i = start; i < candidates.length; i++) {
            if (candidates[i] > remain)
                break;                       // sorted: nothing after this fits either
            cur.add(candidates[i]);
            go(candidates, i, remain - candidates[i], cur, out);   // i again: reuse allowed
            cur.remove(cur.size() - 1);
        }
    }
}
```

```javascript
function combinationSum(candidates, target) {
    candidates.sort((a, b) => a - b);
    const out = [], cur = [];
    function go(start, remain) {
        if (remain === 0) {
            out.push([...cur]);
            return;
        }
        for (let i = start; i < candidates.length; i++) {
            if (candidates[i] > remain)
                break;                       // sorted: nothing after this fits either
            cur.push(candidates[i]);
            go(i, remain - candidates[i]);   // i again: reuse allowed
            cur.pop();
        }
    }
    go(0, target);
    return out;
}

console.assert(JSON.stringify(combinationSum([2, 3, 6, 7], 7)) === "[[2,2,3],[7]]");
```

## Permutations: track what is used

Order matters now, so every position can take any element not used yet. Keep a `used` array.

```python
def permutations(nums):
    out, cur, used = [], [], [False] * len(nums)
    def go():
        if len(cur) == len(nums):
            out.append(cur[:])
            return
        for i, x in enumerate(nums):
            if used[i]:
                continue
            used[i] = True
            cur.append(x)
            go()
            cur.pop()
            used[i] = False
    go()
    return out

assert len(permutations([1, 2, 3])) == 6
```

```cpp
vector<vector<int>> permutations(const vector<int>& nums) {
    vector<vector<int>> out;
    vector<int> cur;
    vector<bool> used(nums.size(), false);
    function<void()> go = [&]() {
        if (cur.size() == nums.size()) {
            out.push_back(cur);
            return;
        }
        for (int i = 0; i < (int)nums.size(); i++) {
            if (used[i])
                continue;
            used[i] = true;
            cur.push_back(nums[i]);
            go();
            cur.pop_back();
            used[i] = false;
        }
    };
    go();
    return out;
}
```

```java
class Solution {
    List<List<Integer>> permute(int[] nums) {
        List<List<Integer>> out = new ArrayList<>();
        go(nums, new boolean[nums.length], new ArrayList<>(), out);
        return out;
    }
    private void go(int[] nums, boolean[] used, List<Integer> cur, List<List<Integer>> out) {
        if (cur.size() == nums.length) {
            out.add(new ArrayList<>(cur));
            return;
        }
        for (int i = 0; i < nums.length; i++) {
            if (used[i])
                continue;
            used[i] = true;
            cur.add(nums[i]);
            go(nums, used, cur, out);
            cur.remove(cur.size() - 1);
            used[i] = false;
        }
    }
}
```

```javascript
function permutations(nums) {
    const out = [], cur = [], used = new Array(nums.length).fill(false);
    function go() {
        if (cur.length === nums.length) {
            out.push([...cur]);
            return;
        }
        for (let i = 0; i < nums.length; i++) {
            if (used[i])
                continue;
            used[i] = true;
            cur.push(nums[i]);
            go();
            cur.pop();
            used[i] = false;
        }
    }
    go();
    return out;
}

console.assert(permutations([1, 2, 3]).length === 6);
```

## Generating valid strings: parentheses

The choices are "(" or ")". Prune with the rules of validity: you can open while you have opens left, and close only if there is an unmatched open.

```python
def generate_parentheses(n):
    out = []
    def go(s, opened, closed):
        if len(s) == 2 * n:
            out.append(s)
            return
        if opened < n:
            go(s + "(", opened + 1, closed)
        if closed < opened:
            go(s + ")", opened, closed + 1)
    go("", 0, 0)
    return out

assert generate_parentheses(3) == ["((()))", "(()())", "(())()", "()(())", "()()()"]
```

```cpp
vector<string> generate_parentheses(int n) {
    vector<string> out;
    function<void(string, int, int)> go = [&](string s, int opened, int closed) {
        if ((int)s.size() == 2 * n) {
            out.push_back(s);
            return;
        }
        if (opened < n)
            go(s + "(", opened + 1, closed);
        if (closed < opened)
            go(s + ")", opened, closed + 1);
    };
    go("", 0, 0);
    return out;
}
```

```java
class Solution {
    List<String> generateParenthesis(int n) {
        List<String> out = new ArrayList<>();
        go("", 0, 0, n, out);
        return out;
    }
    private void go(String s, int opened, int closed, int n, List<String> out) {
        if (s.length() == 2 * n) {
            out.add(s);
            return;
        }
        if (opened < n)
            go(s + "(", opened + 1, closed, n, out);
        if (closed < opened)
            go(s + ")", opened, closed + 1, n, out);
    }
}
```

```javascript
function generateParentheses(n) {
    const out = [];
    function go(s, opened, closed) {
        if (s.length === 2 * n) {
            out.push(s);
            return;
        }
        if (opened < n)
            go(s + "(", opened + 1, closed);
        if (closed < opened)
            go(s + ")", opened, closed + 1);
    }
    go("", 0, 0);
    return out;
}

console.assert(JSON.stringify(generateParentheses(3)) ===
    JSON.stringify(["((()))", "(()())", "(())()", "()(())", "()()()"]));
```

Building a new string with `s + "("` means there is nothing to undo, because each call gets its own copy. That is fine for short strings.

## Placement puzzles: N-Queens

Place one queen per row. For each row, try every column that is not attacked. Keep sets for the used columns and both diagonals: cells on the same "\\" diagonal share `r - c`, and cells on the same "/" diagonal share `r + c`. That makes each check O(1).

```python
def solve_n_queens(n):
    cols, diag1, diag2 = set(), set(), set()
    board = [["."] * n for _ in range(n)]
    out = []
    def go(r):
        if r == n:
            out.append(["".join(row) for row in board])
            return
        for c in range(n):
            if c in cols or r - c in diag1 or r + c in diag2:
                continue
            cols.add(c); diag1.add(r - c); diag2.add(r + c); board[r][c] = "Q"
            go(r + 1)
            cols.remove(c); diag1.remove(r - c); diag2.remove(r + c); board[r][c] = "."
    go(0)
    return out

assert len(solve_n_queens(4)) == 2
assert len(solve_n_queens(8)) == 92
```

```cpp
vector<vector<string>> solve_n_queens(int n) {
    unordered_set<int> cols, diag1, diag2;
    vector<string> board(n, string(n, '.'));
    vector<vector<string>> out;
    function<void(int)> go = [&](int r) {
        if (r == n) {
            out.push_back(board);
            return;
        }
        for (int c = 0; c < n; c++) {
            if (cols.count(c) || diag1.count(r - c) || diag2.count(r + c))
                continue;
            cols.insert(c); diag1.insert(r - c); diag2.insert(r + c); board[r][c] = 'Q';
            go(r + 1);
            cols.erase(c); diag1.erase(r - c); diag2.erase(r + c); board[r][c] = '.';
        }
    };
    go(0);
    return out;
}
```

```java
class Solution {
    private final Set<Integer> cols = new HashSet<>(), diag1 = new HashSet<>(), diag2 = new HashSet<>();

    List<List<String>> solveNQueens(int n) {
        char[][] board = new char[n][n];
        for (char[] row : board)
            Arrays.fill(row, '.');
        List<List<String>> out = new ArrayList<>();
        go(0, n, board, out);
        return out;
    }
    private void go(int r, int n, char[][] board, List<List<String>> out) {
        if (r == n) {
            List<String> rows = new ArrayList<>();
            for (char[] row : board)
                rows.add(new String(row));
            out.add(rows);
            return;
        }
        for (int c = 0; c < n; c++) {
            if (cols.contains(c) || diag1.contains(r - c) || diag2.contains(r + c))
                continue;
            cols.add(c); diag1.add(r - c); diag2.add(r + c); board[r][c] = 'Q';
            go(r + 1, n, board, out);
            cols.remove(c); diag1.remove(r - c); diag2.remove(r + c); board[r][c] = '.';
        }
    }
}
```

```javascript
function solveNQueens(n) {
    const cols = new Set(), diag1 = new Set(), diag2 = new Set();
    const board = Array.from({ length: n }, () => new Array(n).fill("."));
    const out = [];
    function go(r) {
        if (r === n) {
            out.push(board.map(row => row.join("")));
            return;
        }
        for (let c = 0; c < n; c++) {
            if (cols.has(c) || diag1.has(r - c) || diag2.has(r + c))
                continue;
            cols.add(c); diag1.add(r - c); diag2.add(r + c); board[r][c] = "Q";
            go(r + 1);
            cols.delete(c); diag1.delete(r - c); diag2.delete(r + c); board[r][c] = ".";
        }
    }
    go(0);
    return out;
}

console.assert(solveNQueens(4).length === 2);
console.assert(solveNQueens(8).length === 92);
```

## Searching a grid: word search

DFS from each cell, matching one letter per step. Mark the cell as used while you are inside it (here by replacing it with "#") and restore it on the way back, so other paths can use it.

```python
def exist(board, word):
    rows, cols = len(board), len(board[0])
    def go(r, c, k):
        if k == len(word):
            return True
        if not (0 <= r < rows and 0 <= c < cols) or board[r][c] != word[k]:
            return False
        board[r][c] = "#"
        found = any(go(r + dr, c + dc, k + 1) for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        board[r][c] = word[k]
        return found
    return any(go(r, c, 0) for r in range(rows) for c in range(cols))

grid = [list("ABCE"), list("SFCS"), list("ADEE")]
assert exist(grid, "ABCCED") and not exist(grid, "ABCB")
```

```cpp
bool exist(vector<vector<char>>& board, const string& word) {
    int rows = board.size(), cols = board[0].size();
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    function<bool(int, int, int)> go = [&](int r, int c, int k) {
        if (k == (int)word.size())
            return true;
        if (!(0 <= r && r < rows && 0 <= c && c < cols) || board[r][c] != word[k])
            return false;
        board[r][c] = '#';
        bool found = false;
        for (auto& d : dirs)
            if (go(r + d[0], c + d[1], k + 1)) {
                found = true;
                break;
            }
        board[r][c] = word[k];
        return found;
    };
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++)
            if (go(r, c, 0))
                return true;
    return false;
}
```

```java
class Solution {
    private static final int[][] DIRS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    boolean exist(char[][] board, String word) {
        for (int r = 0; r < board.length; r++)
            for (int c = 0; c < board[0].length; c++)
                if (go(board, word, r, c, 0))
                    return true;
        return false;
    }
    private boolean go(char[][] board, String word, int r, int c, int k) {
        if (k == word.length())
            return true;
        if (r < 0 || r >= board.length || c < 0 || c >= board[0].length || board[r][c] != word.charAt(k))
            return false;
        board[r][c] = '#';
        boolean found = false;
        for (int[] d : DIRS)
            if (go(board, word, r + d[0], c + d[1], k + 1)) {
                found = true;
                break;
            }
        board[r][c] = word.charAt(k);
        return found;
    }
}
```

```javascript
function exist(board, word) {
    const rows = board.length, cols = board[0].length;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    function go(r, c, k) {
        if (k === word.length)
            return true;
        if (!(0 <= r && r < rows && 0 <= c && c < cols) || board[r][c] !== word[k])
            return false;
        board[r][c] = "#";
        const found = dirs.some(([dr, dc]) => go(r + dr, c + dc, k + 1));
        board[r][c] = word[k];
        return found;
    }
    for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++)
            if (go(r, c, 0))
                return true;
    return false;
}

const grid = ["ABCE", "SFCS", "ADEE"].map(row => row.split(""));
console.assert(exist(grid, "ABCCED") && !exist(grid, "ABCB"));
```

Each version stops trying directions as soon as one succeeds (Python's `any`, JavaScript's `some`, and the `break` in C++ and Java), and the cell is restored before returning either way.

## Costs and pruning

Backtracking is exponential by nature: 2ⁿ subsets, n! permutations. That is acceptable because these problems keep n small (usually 20 or less). What makes a backtracking solution fast enough is **pruning**: rejecting a partial answer as early as possible. Sorting so you can `break`, checking validity before recursing, and keeping O(1) lookup sets are the usual ways.

> **Common mistake**: Saving the working list itself instead of a copy. In Python, append `cur[:]`, not `cur`; in Java, add `new ArrayList<>(cur)`; in JavaScript, push `[...cur]`. Otherwise every saved answer is the same list, which ends up empty after all the pops. (C++ `push_back(cur)` already stores a copy.)

## Keep learning

- [Subsets on LeetCode](https://leetcode.com/problems/subsets/): the base pattern; then try subsets II to practise skipping duplicates.
- [N-Queens on LeetCode](https://leetcode.com/problems/n-queens/): a classic placement puzzle where pruning makes all the difference.
- [NeetCode roadmap](https://neetcode.io/roadmap): the Backtracking section orders the common problems from easy to hard.
- [Video walkthroughs of backtracking](https://www.youtube.com/results?search_query=backtracking+subsets+permutations+explained): see the decision tree drawn as the recursion runs.
