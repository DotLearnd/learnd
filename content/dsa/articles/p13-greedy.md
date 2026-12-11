---
title: Greedy algorithms and how to trust them
summary: When taking the best-looking step every time gives the best answer, how to argue it, and the classic greedy problems on the sheet.
level: intermediate
minutes: 13
problems: assign-cookies, fractional-knapsack, n-meetings-in-one-room, minimum-platforms, job-sequencing-problem, jump-game, jump-game-ii, gas-station, valid-parenthesis-string, candy, minimum-coins-greedy, non-overlapping-intervals
---
A greedy algorithm makes the choice that looks best **right now** and never goes back. It is fast and short to write. The hard part is not the code but knowing whether the shortcut is safe, because many problems look greedy and are not.

## When greedy works

Greedy is correct when two things hold:

- **Greedy choice:** some best answer starts with the choice you are about to make.
- **Optimal substructure:** after that choice, what is left is a smaller copy of the same problem.

You usually show the first one with an **exchange argument**: take any best answer that does not start with your choice, swap one of its pieces for yours, and show it gets no worse. If that swap always works, greedy is safe.

> **Interview tip**: Say the exchange argument out loud, even in two sentences. "If an optimal schedule picks a meeting that ends later than the earliest-ending one, I can swap them and nothing overlaps." That is what separates a guess from a solution.

## Sort first, then sweep

Most greedy problems are "sort by the right key, then walk once". Picking the key is the whole problem.

**Assign cookies.** Each child needs a cookie at least as big as their greed. Give the smallest cookie that satisfies the least greedy child, so bigger cookies stay free for greedier children.

```python
def assign_cookies(greed, sizes):
    greed, sizes = sorted(greed), sorted(sizes)
    child = 0
    for s in sizes:
        if child < len(greed) and s >= greed[child]:
            child += 1
    return child

assert assign_cookies([1, 2, 3], [1, 1]) == 1
assert assign_cookies([1, 2], [1, 2, 3]) == 2
```

```cpp
int assignCookies(vector<int> greed, vector<int> sizes) {
    sort(greed.begin(), greed.end());
    sort(sizes.begin(), sizes.end());
    int child = 0;
    for (int s : sizes) {
        if (child < (int)greed.size() && s >= greed[child]) {
            child++;
        }
    }
    return child;
}
```

```java
class Solution {
    int assignCookies(int[] greed, int[] sizes) {
        Arrays.sort(greed);
        Arrays.sort(sizes);
        int child = 0;
        for (int s : sizes) {
            if (child < greed.length && s >= greed[child]) {
                child++;
            }
        }
        return child;
    }
}
```

```javascript
function assignCookies(greed, sizes) {
  greed = [...greed].sort((a, b) => a - b);
  sizes = [...sizes].sort((a, b) => a - b);
  let child = 0;
  for (const s of sizes) {
    if (child < greed.length && s >= greed[child]) {
      child++;
    }
  }
  return child;
}

console.assert(assignCookies([1, 2, 3], [1, 1]) === 1);
console.assert(assignCookies([1, 2], [1, 2, 3]) === 2);
```

> **Note**: JavaScript's `sort()` compares as strings by default, so always pass `(a, b) => a - b` for numbers.

**Most meetings in one room.** Sort by **end** time and take every meeting that starts after the last one you took ended. Ending early leaves the most room for the rest.

```python
def max_meetings(start, end):
    meetings = sorted(zip(start, end), key=lambda m: m[1])
    count, free_at = 0, float("-inf")
    for s, e in meetings:
        if s > free_at:
            count += 1
            free_at = e
    return count

assert max_meetings([1, 3, 0, 5, 8, 5], [2, 4, 6, 7, 9, 9]) == 4
```

```cpp
int maxMeetings(vector<int>& start, vector<int>& end) {
    vector<pair<int, int>> meetings;  // (end, start), so sorting uses end first
    for (int i = 0; i < (int)start.size(); i++) {
        meetings.push_back({end[i], start[i]});
    }
    sort(meetings.begin(), meetings.end());
    int count = 0;
    long long freeAt = LLONG_MIN;
    for (auto& [e, s] : meetings) {
        if (s > freeAt) {
            count++;
            freeAt = e;
        }
    }
    return count;
}
```

```java
class Solution {
    int maxMeetings(int[] start, int[] end) {
        int n = start.length;
        int[][] meetings = new int[n][];
        for (int i = 0; i < n; i++) {
            meetings[i] = new int[] {start[i], end[i]};
        }
        Arrays.sort(meetings, (a, b) -> Integer.compare(a[1], b[1]));
        int count = 0;
        long freeAt = Long.MIN_VALUE;
        for (int[] m : meetings) {
            if (m[0] > freeAt) {
                count++;
                freeAt = m[1];
            }
        }
        return count;
    }
}
```

```javascript
function maxMeetings(start, end) {
  const meetings = start.map((s, i) => [s, end[i]]).sort((a, b) => a[1] - b[1]);
  let count = 0;
  let freeAt = -Infinity;
  for (const [s, e] of meetings) {
    if (s > freeAt) {
      count++;
      freeAt = e;
    }
  }
  return count;
}

console.assert(maxMeetings([1, 3, 0, 5, 8, 5], [2, 4, 6, 7, 9, 9]) === 4);
```

:::viz interval-scheduling

> **Common mistake**: Sorting meetings by start time or by length. A long meeting that starts first can block three short ones. End time is the key that the exchange argument supports.

**Non-overlapping intervals** is the same idea from the other side: the fewest intervals to remove equals the total minus the most you can keep, sorted by end. (Check whether touching intervals count as overlapping in your problem; that decides `>` versus `>=`.)

## Counting overlaps with two sorted lists

**Minimum platforms.** Sort arrivals and departures separately and walk them like a merge. An arrival at or before the next departure needs one more platform; otherwise a train leaves and frees one.

```python
def min_platforms(arr, dep):
    arr, dep = sorted(arr), sorted(dep)
    i = j = cur = best = 0
    while i < len(arr):
        if arr[i] <= dep[j]:
            cur += 1
            i += 1
        else:
            cur -= 1
            j += 1
        best = max(best, cur)
    return best

assert min_platforms([900, 940, 950, 1100, 1500, 1800],
                     [910, 1200, 1120, 1130, 1900, 2000]) == 3
```

```cpp
int minPlatforms(vector<int> arr, vector<int> dep) {
    sort(arr.begin(), arr.end());
    sort(dep.begin(), dep.end());
    int i = 0, j = 0, cur = 0, best = 0;
    while (i < (int)arr.size()) {
        if (arr[i] <= dep[j]) {
            cur++;
            i++;
        } else {
            cur--;
            j++;
        }
        best = max(best, cur);
    }
    return best;
}
```

```java
class Solution {
    int minPlatforms(int[] arr, int[] dep) {
        arr = arr.clone();
        dep = dep.clone();
        Arrays.sort(arr);
        Arrays.sort(dep);
        int i = 0, j = 0, cur = 0, best = 0;
        while (i < arr.length) {
            if (arr[i] <= dep[j]) {
                cur++;
                i++;
            } else {
                cur--;
                j++;
            }
            best = Math.max(best, cur);
        }
        return best;
    }
}
```

```javascript
function minPlatforms(arr, dep) {
  arr = [...arr].sort((a, b) => a - b);
  dep = [...dep].sort((a, b) => a - b);
  let i = 0, j = 0, cur = 0, best = 0;
  while (i < arr.length) {
    if (arr[i] <= dep[j]) {
      cur++;
      i++;
    } else {
      cur--;
      j++;
    }
    best = Math.max(best, cur);
  }
  return best;
}

console.assert(minPlatforms([900, 940, 950, 1100, 1500, 1800],
                            [910, 1200, 1120, 1130, 1900, 2000]) === 3);
```

## Reach as far as you can

**Jump game.** Keep the farthest index you can reach. If you ever stand past it, you are stuck.

```python
def can_jump(nums):
    reach = 0
    for i, step in enumerate(nums):
        if i > reach:
            return False
        reach = max(reach, i + step)
    return True

assert can_jump([2, 3, 1, 1, 4]) is True
assert can_jump([3, 2, 1, 0, 4]) is False
```

```cpp
bool canJump(vector<int>& nums) {
    int reach = 0;
    for (int i = 0; i < (int)nums.size(); i++) {
        if (i > reach) {
            return false;
        }
        reach = max(reach, i + nums[i]);
    }
    return true;
}
```

```java
class Solution {
    boolean canJump(int[] nums) {
        int reach = 0;
        for (int i = 0; i < nums.length; i++) {
            if (i > reach) {
                return false;
            }
            reach = Math.max(reach, i + nums[i]);
        }
        return true;
    }
}
```

```javascript
function canJump(nums) {
  let reach = 0;
  for (let i = 0; i < nums.length; i++) {
    if (i > reach) {
      return false;
    }
    reach = Math.max(reach, i + nums[i]);
  }
  return true;
}

console.assert(canJump([2, 3, 1, 1, 4]) === true);
console.assert(canJump([3, 2, 1, 0, 4]) === false);
```

**Jump game II** asks for the fewest jumps. Think of it as BFS by levels: everything reachable with one jump is level 1, and so on. Track where the current level ends and the farthest the next level reaches.

```python
def min_jumps(nums):
    jumps = level_end = farthest = 0
    for i in range(len(nums) - 1):
        farthest = max(farthest, i + nums[i])
        if i == level_end:
            jumps += 1
            level_end = farthest
    return jumps

assert min_jumps([2, 3, 1, 1, 4]) == 2
assert min_jumps([0]) == 0
```

```cpp
int minJumps(vector<int>& nums) {
    int jumps = 0, levelEnd = 0, farthest = 0;
    for (int i = 0; i < (int)nums.size() - 1; i++) {
        farthest = max(farthest, i + nums[i]);
        if (i == levelEnd) {
            jumps++;
            levelEnd = farthest;
        }
    }
    return jumps;
}
```

```java
class Solution {
    int minJumps(int[] nums) {
        int jumps = 0, levelEnd = 0, farthest = 0;
        for (int i = 0; i < nums.length - 1; i++) {
            farthest = Math.max(farthest, i + nums[i]);
            if (i == levelEnd) {
                jumps++;
                levelEnd = farthest;
            }
        }
        return jumps;
    }
}
```

```javascript
function minJumps(nums) {
  let jumps = 0, levelEnd = 0, farthest = 0;
  for (let i = 0; i < nums.length - 1; i++) {
    farthest = Math.max(farthest, i + nums[i]);
    if (i === levelEnd) {
      jumps++;
      levelEnd = farthest;
    }
  }
  return jumps;
}

console.assert(minJumps([2, 3, 1, 1, 4]) === 2);
console.assert(minJumps([0]) === 0);
```

## A running balance

**Gas station.** If the total gas is less than the total cost, no start works. Otherwise, start at 0 and whenever your tank goes negative, the answer must be after that point, so restart from the next station.

Why is skipping safe? If you start at `start` and run dry at `i`, then every station between them reached `i` with a tank of at least zero on arrival, and still failed. Starting from any of them means arriving with less, so none of them can work either.

```python
def can_complete_circuit(gas, cost):
    if sum(gas) < sum(cost):
        return -1
    start = tank = 0
    for i, (g, c) in enumerate(zip(gas, cost)):
        tank += g - c
        if tank < 0:
            start, tank = i + 1, 0
    return start

assert can_complete_circuit([1, 2, 3, 4, 5], [3, 4, 5, 1, 2]) == 3
assert can_complete_circuit([2, 3, 4], [3, 4, 3]) == -1
```

```cpp
int canCompleteCircuit(vector<int>& gas, vector<int>& cost) {
    long long totalGas = accumulate(gas.begin(), gas.end(), 0LL);
    long long totalCost = accumulate(cost.begin(), cost.end(), 0LL);
    if (totalGas < totalCost) {
        return -1;
    }
    int start = 0, tank = 0;
    for (int i = 0; i < (int)gas.size(); i++) {
        tank += gas[i] - cost[i];
        if (tank < 0) {
            start = i + 1;
            tank = 0;
        }
    }
    return start;
}
```

```java
class Solution {
    int canCompleteCircuit(int[] gas, int[] cost) {
        long totalGas = 0, totalCost = 0;
        for (int g : gas) totalGas += g;
        for (int c : cost) totalCost += c;
        if (totalGas < totalCost) {
            return -1;
        }
        int start = 0, tank = 0;
        for (int i = 0; i < gas.length; i++) {
            tank += gas[i] - cost[i];
            if (tank < 0) {
                start = i + 1;
                tank = 0;
            }
        }
        return start;
    }
}
```

```javascript
function canCompleteCircuit(gas, cost) {
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  if (sum(gas) < sum(cost)) {
    return -1;
  }
  let start = 0, tank = 0;
  for (let i = 0; i < gas.length; i++) {
    tank += gas[i] - cost[i];
    if (tank < 0) {
      start = i + 1;
      tank = 0;
    }
  }
  return start;
}

console.assert(canCompleteCircuit([1, 2, 3, 4, 5], [3, 4, 5, 1, 2]) === 3);
console.assert(canCompleteCircuit([2, 3, 4], [3, 4, 3]) === -1);
```

## Two passes for two neighbours

**Candy.** Each child with a higher rating than a neighbour gets more candy than that neighbour. One left-to-right pass fixes the left neighbour, one right-to-left pass fixes the right neighbour, and taking the max keeps both.

```python
def candy(ratings):
    n = len(ratings)
    c = [1] * n
    for i in range(1, n):
        if ratings[i] > ratings[i - 1]:
            c[i] = c[i - 1] + 1
    for i in range(n - 2, -1, -1):
        if ratings[i] > ratings[i + 1]:
            c[i] = max(c[i], c[i + 1] + 1)
    return sum(c)

assert candy([1, 0, 2]) == 5
assert candy([1, 2, 2]) == 4
```

```cpp
int candy(vector<int>& ratings) {
    int n = ratings.size();
    vector<int> c(n, 1);
    for (int i = 1; i < n; i++) {
        if (ratings[i] > ratings[i - 1]) {
            c[i] = c[i - 1] + 1;
        }
    }
    for (int i = n - 2; i >= 0; i--) {
        if (ratings[i] > ratings[i + 1]) {
            c[i] = max(c[i], c[i + 1] + 1);
        }
    }
    return accumulate(c.begin(), c.end(), 0);
}
```

```java
class Solution {
    int candy(int[] ratings) {
        int n = ratings.length;
        int[] c = new int[n];
        Arrays.fill(c, 1);
        for (int i = 1; i < n; i++) {
            if (ratings[i] > ratings[i - 1]) {
                c[i] = c[i - 1] + 1;
            }
        }
        for (int i = n - 2; i >= 0; i--) {
            if (ratings[i] > ratings[i + 1]) {
                c[i] = Math.max(c[i], c[i + 1] + 1);
            }
        }
        return Arrays.stream(c).sum();
    }
}
```

```javascript
function candy(ratings) {
  const n = ratings.length;
  const c = new Array(n).fill(1);
  for (let i = 1; i < n; i++) {
    if (ratings[i] > ratings[i - 1]) {
      c[i] = c[i - 1] + 1;
    }
  }
  for (let i = n - 2; i >= 0; i--) {
    if (ratings[i] > ratings[i + 1]) {
      c[i] = Math.max(c[i], c[i + 1] + 1);
    }
  }
  return c.reduce((x, y) => x + y, 0);
}

console.assert(candy([1, 0, 2]) === 5);
console.assert(candy([1, 2, 2]) === 4);
```

## When greedy fails

Coin change is the classic trap. With coins 1, 5, 10, 25, taking the biggest coin first is optimal. With coins 1, 3, 4 and an amount of 6, greedy takes 4 + 1 + 1 (three coins) while 3 + 3 uses two.

```python
def greedy_coins(coins, amount):
    count = 0
    for c in sorted(coins, reverse=True):
        count += amount // c
        amount %= c
    return count

assert greedy_coins([1, 5, 10, 25], 63) == 6      # 25+25+10+1+1+1: optimal
assert greedy_coins([1, 3, 4], 6) == 3            # but 3+3 uses only 2
```

```cpp
int greedyCoins(vector<int> coins, int amount) {
    sort(coins.rbegin(), coins.rend());
    int count = 0;
    for (int c : coins) {
        count += amount / c;
        amount %= c;
    }
    return count;
}
```

```java
class Solution {
    int greedyCoins(int[] coins, int amount) {
        int[] sorted = coins.clone();
        Arrays.sort(sorted);
        int count = 0;
        for (int k = sorted.length - 1; k >= 0; k--) {  // biggest coin first
            int c = sorted[k];
            count += amount / c;
            amount %= c;
        }
        return count;
    }
}
```

```javascript
function greedyCoins(coins, amount) {
  let count = 0;
  for (const c of [...coins].sort((a, b) => b - a)) {
    count += Math.floor(amount / c);
    amount %= c;
  }
  return count;
}

console.assert(greedyCoins([1, 5, 10, 25], 63) === 6); // 25+25+10+1+1+1: optimal
console.assert(greedyCoins([1, 3, 4], 6) === 3);       // but 3+3 uses only 2
```

The same goes for the 0/1 knapsack: greedy by value per kilo is right only for the **fractional** knapsack, where you may take part of an item. When you cannot break items, use dynamic programming.

> **Key idea**: Before you code a greedy, try to break it with a tiny example. If two minutes of trying finds no counterexample and you can state the exchange argument, go ahead. If you find one, it is probably a DP problem.

## Checklist

- Which key do I sort by, and why does the exchange argument hold for it?
- Can I find a three-element counterexample?
- Is there a running total that tells me when to reset?
- Would two passes, one from each side, settle a "both neighbours" rule?

## Keep learning

- [Non-overlapping intervals on LeetCode](https://leetcode.com/problems/non-overlapping-intervals/): practise the sort-by-end idea on its own.
- [Gas station on LeetCode](https://leetcode.com/problems/gas-station/): try proving the restart rule before you code it.
- [Jump game II on LeetCode](https://leetcode.com/problems/jump-game-ii/): the BFS-by-levels view of a greedy.
- [Video search: greedy exchange argument proofs](https://www.youtube.com/results?search_query=greedy+algorithm+exchange+argument+proof): walkthroughs of how to argue a greedy is correct.
