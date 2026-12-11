---
title: Dynamic programming: from recursion to a table
summary: A four-step recipe that turns a slow recursive solution into a fast one, worked through 1D, grid, knapsack and two-string problems.
level: advanced
minutes: 18
problems: climbing-stairs, house-robber, unique-paths, minimum-path-sum, coin-change, partition-equal-subset-sum, 0-1-knapsack, longest-common-subsequence, edit-distance, longest-increasing-subsequence
---
Dynamic programming (DP) has a scary reputation, but it is one idea: **if a recursive solution solves the same subproblem many times, remember each answer and reuse it.** The skill is not memorising tables; it is finding the right recursive question to ask.

## The recipe

1. **Define the state.** What does `f(...)` mean, in words? For example, "`f(i)` is the most money you can rob from houses `i` onwards".
2. **Write the choices.** At state `i`, what can you do, and which smaller states does each choice lead to?
3. **Base cases.** The states you can answer directly.
4. **Add memory.** Cache the recursion (top-down), or fill a table from the base cases up (bottom-up).

## Warm-up: climbing stairs

You can climb 1 or 2 steps at a time. How many ways are there to reach step n?

- State: `ways(i)` is the number of ways to reach step i.
- Choices: the last move was 1 step (from i-1) or 2 steps (from i-2), so `ways(i) = ways(i-1) + ways(i-2)`.
- Base: `ways(0) = 1`, `ways(1) = 1`.

```python
from functools import lru_cache

def climb_stairs(n):
    @lru_cache(maxsize=None)
    def ways(i):
        if i <= 1:
            return 1
        return ways(i - 1) + ways(i - 2)
    return ways(n)

assert climb_stairs(5) == 8
```

```cpp
int climb_stairs(int n) {
    vector<int> memo(n + 1, -1);            // -1 means "not solved yet"
    function<int(int)> ways = [&](int i) {
        if (i <= 1)
            return 1;
        if (memo[i] == -1)
            memo[i] = ways(i - 1) + ways(i - 2);
        return memo[i];
    };
    return ways(n);
}
```

```java
class Solution {
    int climbStairs(int n) {
        int[] memo = new int[n + 1];
        Arrays.fill(memo, -1);              // -1 means "not solved yet"
        return ways(n, memo);
    }
    private int ways(int i, int[] memo) {
        if (i <= 1)
            return 1;
        if (memo[i] == -1)
            memo[i] = ways(i - 1, memo) + ways(i - 2, memo);
        return memo[i];
    }
}
```

```javascript
function climbStairs(n) {
    const memo = new Array(n + 1).fill(-1); // -1 means "not solved yet"
    function ways(i) {
        if (i <= 1)
            return 1;
        if (memo[i] === -1)
            memo[i] = ways(i - 1) + ways(i - 2);
        return memo[i];
    }
    return ways(n);
}

console.assert(climbStairs(5) === 8);
```

In Python, the `@lru_cache` decorator (or `@functools.cache`) does the remembering for you. In the other languages, keep a memo array where -1 means "not solved yet". Without the memory this is the exponential Fibonacci recursion; with it, each state is solved once: O(n).

## Top-down vs. bottom-up

The cached recursion is **top-down**: easy to write straight from the recurrence. **Bottom-up** fills an array in an order where every state's dependencies are already filled. It avoids deep recursion and often lets you keep only the last few values.

```python
def rob(nums):
    # best(i) = max(skip house i: best(i-1), take it: best(i-2) + nums[i])
    prev2 = prev1 = 0
    for x in nums:
        prev2, prev1 = prev1, max(prev1, prev2 + x)
    return prev1

assert rob([2, 7, 9, 3, 1]) == 12
```

```cpp
int rob(const vector<int>& nums) {
    // best(i) = max(skip house i: best(i-1), take it: best(i-2) + nums[i])
    int prev2 = 0, prev1 = 0;
    for (int x : nums) {
        int cur = max(prev1, prev2 + x);
        prev2 = prev1;
        prev1 = cur;
    }
    return prev1;
}
```

```java
class Solution {
    int rob(int[] nums) {
        // best(i) = max(skip house i: best(i-1), take it: best(i-2) + nums[i])
        int prev2 = 0, prev1 = 0;
        for (int x : nums) {
            int cur = Math.max(prev1, prev2 + x);
            prev2 = prev1;
            prev1 = cur;
        }
        return prev1;
    }
}
```

```javascript
function rob(nums) {
    // best(i) = max(skip house i: best(i-1), take it: best(i-2) + nums[i])
    let prev2 = 0, prev1 = 0;
    for (const x of nums) {
        [prev2, prev1] = [prev1, Math.max(prev1, prev2 + x)];
    }
    return prev1;
}

console.assert(rob([2, 7, 9, 3, 1]) === 12);
```

House robber needs only the last two answers, so it runs in O(1) space. That last step, shrinking the table to the rows you still need, is called **space optimisation**, and interviewers often ask for it as a follow-up. Note the update order: both new values are computed from the old ones, which Python and JavaScript do with one tuple or array assignment and C++ and Java do with a temporary `cur`.

## Grid DP

**Unique paths.** Moving only right or down, how many paths cross an m by n grid? Each cell is reached from the cell above it or the cell to its left, so its count is the sum of those two.

```python
def unique_paths(m, n):
    row = [1] * n                      # the top row: one way to reach each cell
    for _ in range(1, m):
        for c in range(1, n):
            row[c] += row[c - 1]       # above (old row[c]) + left (row[c-1])
    return row[-1]

assert unique_paths(3, 7) == 28
```

```cpp
int unique_paths(int m, int n) {
    vector<int> row(n, 1);             // the top row: one way to reach each cell
    for (int r = 1; r < m; r++)
        for (int c = 1; c < n; c++)
            row[c] += row[c - 1];      // above (old row[c]) + left (row[c-1])
    return row[n - 1];
}
```

```java
class Solution {
    int uniquePaths(int m, int n) {
        int[] row = new int[n];
        Arrays.fill(row, 1);           // the top row: one way to reach each cell
        for (int r = 1; r < m; r++)
            for (int c = 1; c < n; c++)
                row[c] += row[c - 1];  // above (old row[c]) + left (row[c-1])
        return row[n - 1];
    }
}
```

```javascript
function uniquePaths(m, n) {
    const row = new Array(n).fill(1);  // the top row: one way to reach each cell
    for (let r = 1; r < m; r++)
        for (let c = 1; c < n; c++)
            row[c] += row[c - 1];      // above (old row[c]) + left (row[c-1])
    return row[n - 1];
}

console.assert(uniquePaths(3, 7) === 28);
```

:::viz dp-grid-paths

The code keeps one row instead of the full m by n table: before the update, `row[c]` still holds the value from the row above. Minimum path sum, paths with obstacles and the triangle problem are the same shape with `min` and costs instead of counts.

## Subsets and knapsack

"Can some subset of the numbers sum to target?" State: `can(i, t)`, using numbers from index i on, can we make t? Choices: take `nums[i]` or skip it.

Bottom-up, the classic trick is a one-dimensional table indexed by the sum, filled **from high sums to low** so each number is used at most once. Partition equal subset sum is this question with the target set to half the total:

```python
def can_partition(nums):
    total = sum(nums)
    if total % 2:
        return False
    target = total // 2
    can = [True] + [False] * target    # can[t]: some subset so far sums to t
    for x in nums:
        for t in range(target, x - 1, -1):     # backwards: x used at most once
            can[t] = can[t] or can[t - x]
    return can[target]

assert can_partition([1, 5, 11, 5])
assert not can_partition([1, 2, 3, 5])
```

```cpp
bool can_partition(const vector<int>& nums) {
    int total = accumulate(nums.begin(), nums.end(), 0);
    if (total % 2)
        return false;
    int target = total / 2;
    vector<bool> can(target + 1, false);       // can[t]: some subset so far sums to t
    can[0] = true;
    for (int x : nums)
        for (int t = target; t >= x; t--)      // backwards: x used at most once
            can[t] = can[t] || can[t - x];
    return can[target];
}
```

```java
class Solution {
    boolean canPartition(int[] nums) {
        int total = Arrays.stream(nums).sum();
        if (total % 2 != 0)
            return false;
        int target = total / 2;
        boolean[] can = new boolean[target + 1];   // can[t]: some subset so far sums to t
        can[0] = true;
        for (int x : nums)
            for (int t = target; t >= x; t--)      // backwards: x used at most once
                can[t] = can[t] || can[t - x];
        return can[target];
    }
}
```

```javascript
function canPartition(nums) {
    const total = nums.reduce((a, b) => a + b, 0);
    if (total % 2)
        return false;
    const target = total / 2;
    const can = new Array(target + 1).fill(false);  // can[t]: some subset so far sums to t
    can[0] = true;
    for (const x of nums)
        for (let t = target; t >= x; t--)           // backwards: x used at most once
            can[t] = can[t] || can[t - x];
    return can[target];
}

console.assert(canPartition([1, 5, 11, 5]));
console.assert(!canPartition([1, 2, 3, 5]));
```

> **Key idea**: Loop sums backwards when each item can be used **once** (0/1 knapsack). Loop forwards when items can be reused (unbounded knapsack, coin change).

Coin change is the reuse case: the fewest coins that make each amount, built up from amount 0.

```python
def coin_change(coins, amount):
    INF = amount + 1
    best = [0] + [INF] * amount         # fewest coins to make each amount
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a:
                best[a] = min(best[a], best[a - c] + 1)
    return best[amount] if best[amount] < INF else -1

assert coin_change([1, 2, 5], 11) == 3       # 5 + 5 + 1
assert coin_change([2], 3) == -1
```

```cpp
int coin_change(const vector<int>& coins, int amount) {
    const int INF = amount + 1;
    vector<int> best(amount + 1, INF);  // fewest coins to make each amount
    best[0] = 0;
    for (int a = 1; a <= amount; a++)
        for (int c : coins)
            if (c <= a)
                best[a] = min(best[a], best[a - c] + 1);
    return best[amount] < INF ? best[amount] : -1;
}
```

```java
class Solution {
    int coinChange(int[] coins, int amount) {
        final int INF = amount + 1;
        int[] best = new int[amount + 1];   // fewest coins to make each amount
        Arrays.fill(best, INF);
        best[0] = 0;
        for (int a = 1; a <= amount; a++)
            for (int c : coins)
                if (c <= a)
                    best[a] = Math.min(best[a], best[a - c] + 1);
        return best[amount] < INF ? best[amount] : -1;
    }
}
```

```javascript
function coinChange(coins, amount) {
    const INF = amount + 1;
    const best = new Array(amount + 1).fill(INF);  // fewest coins to make each amount
    best[0] = 0;
    for (let a = 1; a <= amount; a++)
        for (const c of coins)
            if (c <= a)
                best[a] = Math.min(best[a], best[a - c] + 1);
    return best[amount] < INF ? best[amount] : -1;
}

console.assert(coinChange([1, 2, 5], 11) === 3);    // 5 + 5 + 1
console.assert(coinChange([2], 3) === -1);
```

:::viz dp-coin-change

`amount + 1` works as "infinity" because no answer can use more than `amount` coins (that would need coins of value 1 only).

## Two strings

When a problem compares two strings, the state is almost always `(i, j)`: "the answer for the first i characters of a and the first j characters of b". Compare the last characters and decide.

**Longest common subsequence.** If `a[i-1] == b[j-1]`, that character extends the LCS of the shorter prefixes. Otherwise, drop one character from either string and keep the better result.

```python
def lcs(a, b):
    m, n = len(a), len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return dp[m][n]

assert lcs("abcde", "ace") == 3
```

```cpp
int lcs(const string& a, const string& b) {
    int m = a.size(), n = b.size();
    vector<vector<int>> dp(m + 1, vector<int>(n + 1, 0));
    for (int i = 1; i <= m; i++)
        for (int j = 1; j <= n; j++) {
            if (a[i - 1] == b[j - 1])
                dp[i][j] = dp[i - 1][j - 1] + 1;
            else
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1]);
        }
    return dp[m][n];
}
```

```java
class Solution {
    int lcs(String a, String b) {
        int m = a.length(), n = b.length();
        int[][] dp = new int[m + 1][n + 1];
        for (int i = 1; i <= m; i++)
            for (int j = 1; j <= n; j++) {
                if (a.charAt(i - 1) == b.charAt(j - 1))
                    dp[i][j] = dp[i - 1][j - 1] + 1;
                else
                    dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
            }
        return dp[m][n];
    }
}
```

```javascript
function lcs(a, b) {
    const m = a.length, n = b.length;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 1; i <= m; i++)
        for (let j = 1; j <= n; j++) {
            if (a[i - 1] === b[j - 1])
                dp[i][j] = dp[i - 1][j - 1] + 1;
            else
                dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
        }
    return dp[m][n];
}

console.assert(lcs("abcde", "ace") === 3);
```

**Edit distance** adds the three operations: insert (`dp[i][j-1]`), delete (`dp[i-1][j]`) and replace (`dp[i-1][j-1]`), each plus 1, and a free move when the characters match.

```python
def edit_distance(a, b):
    m, n = len(a), len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1):
        dp[i][0] = i                  # delete everything
    for j in range(n + 1):
        dp[0][j] = j                  # insert everything
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1]
            else:
                dp[i][j] = 1 + min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])
    return dp[m][n]

assert edit_distance("horse", "ros") == 3
```

```cpp
int edit_distance(const string& a, const string& b) {
    int m = a.size(), n = b.size();
    vector<vector<int>> dp(m + 1, vector<int>(n + 1, 0));
    for (int i = 0; i <= m; i++)
        dp[i][0] = i;                 // delete everything
    for (int j = 0; j <= n; j++)
        dp[0][j] = j;                 // insert everything
    for (int i = 1; i <= m; i++)
        for (int j = 1; j <= n; j++) {
            if (a[i - 1] == b[j - 1])
                dp[i][j] = dp[i - 1][j - 1];
            else
                dp[i][j] = 1 + min({dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]});
        }
    return dp[m][n];
}
```

```java
class Solution {
    int editDistance(String a, String b) {
        int m = a.length(), n = b.length();
        int[][] dp = new int[m + 1][n + 1];
        for (int i = 0; i <= m; i++)
            dp[i][0] = i;                 // delete everything
        for (int j = 0; j <= n; j++)
            dp[0][j] = j;                 // insert everything
        for (int i = 1; i <= m; i++)
            for (int j = 1; j <= n; j++) {
                if (a.charAt(i - 1) == b.charAt(j - 1))
                    dp[i][j] = dp[i - 1][j - 1];
                else
                    dp[i][j] = 1 + Math.min(dp[i - 1][j], Math.min(dp[i][j - 1], dp[i - 1][j - 1]));
            }
        return dp[m][n];
    }
}
```

```javascript
function editDistance(a, b) {
    const m = a.length, n = b.length;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++)
        dp[i][0] = i;                 // delete everything
    for (let j = 0; j <= n; j++)
        dp[0][j] = j;                 // insert everything
    for (let i = 1; i <= m; i++)
        for (let j = 1; j <= n; j++) {
            if (a[i - 1] === b[j - 1])
                dp[i][j] = dp[i - 1][j - 1];
            else
                dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
        }
    return dp[m][n];
}

console.assert(editDistance("horse", "ros") === 3);
```

The extra row and column for the empty prefix remove every special case, the same way a dummy head does for linked lists.

## Longest increasing subsequence

The O(n²) DP: `lis(i)` is the length of the longest increasing subsequence ending at i, built by extending any earlier, smaller element. There is also an O(n log n) method worth knowing: keep `tails[k]`, the smallest possible last value of an increasing subsequence of length k+1, and place each number with binary search (Python `bisect_left`, C++ `lower_bound`; in Java and JavaScript write the short search yourself).

```python
from bisect import bisect_left

def length_of_lis(nums):
    tails = []
    for x in nums:
        i = bisect_left(tails, x)
        if i == len(tails):
            tails.append(x)
        else:
            tails[i] = x            # a smaller ending for a run of length i+1
    return len(tails)

assert length_of_lis([10, 9, 2, 5, 3, 7, 101, 18]) == 4
```

```cpp
int length_of_lis(const vector<int>& nums) {
    vector<int> tails;
    for (int x : nums) {
        int i = lower_bound(tails.begin(), tails.end(), x) - tails.begin();
        if (i == (int)tails.size())
            tails.push_back(x);
        else
            tails[i] = x;           // a smaller ending for a run of length i+1
    }
    return tails.size();
}
```

```java
class Solution {
    int lengthOfLIS(int[] nums) {
        List<Integer> tails = new ArrayList<>();
        for (int x : nums) {
            int lo = 0, hi = tails.size();      // first index with tails[i] >= x
            while (lo < hi) {
                int mid = (lo + hi) / 2;
                if (tails.get(mid) < x) lo = mid + 1;
                else hi = mid;
            }
            int i = lo;
            if (i == tails.size())
                tails.add(x);
            else
                tails.set(i, x);    // a smaller ending for a run of length i+1
        }
        return tails.size();
    }
}
```

```javascript
function lengthOfLIS(nums) {
    const tails = [];
    for (const x of nums) {
        let lo = 0, hi = tails.length;      // first index with tails[i] >= x
        while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (tails[mid] < x) lo = mid + 1;
            else hi = mid;
        }
        const i = lo;
        if (i === tails.length)
            tails.push(x);
        else
            tails[i] = x;           // a smaller ending for a run of length i+1
    }
    return tails.length;
}

console.assert(lengthOfLIS([10, 9, 2, 5, 3, 7, 101, 18]) === 4);
```

`tails` is always sorted, which is what makes the binary search valid. It is not itself an increasing subsequence of the input; only its length is meaningful.

## How to recognise a DP problem

- It asks for a count, a minimum, a maximum, or a yes/no over many possible choices.
- A greedy choice fails on a small counterexample.
- The brute-force recursion calls itself on overlapping arguments.

The cost of a DP is (number of states) times (work per state). LCS has m·n states and O(1) work each: O(m·n).

## Keep learning

- [Introduction to dynamic programming on cp-algorithms](https://cp-algorithms.com/dynamic_programming/intro-to-dp.html): memoisation versus tabulation, with worked examples.
- [Longest increasing subsequence on cp-algorithms](https://cp-algorithms.com/sequences/longest_increasing_subsequence.html): both the O(n²) and the O(n log n) methods, and how to rebuild the sequence.
- [Coin change on LeetCode](https://leetcode.com/problems/coin-change/): the standard check that you can write a 1D table from scratch.
- [Video lessons on dynamic programming patterns](https://www.youtube.com/results?search_query=dynamic+programming+patterns+for+coding+interviews): watch tables being filled step by step.
