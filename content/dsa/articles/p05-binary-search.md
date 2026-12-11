---
title: Binary search, and binary search on the answer
summary: One safe template for searching sorted data, then the bigger idea of searching over possible answers when "is x enough?" is easy to check.
level: intermediate
minutes: 13
problems: binary-search, search-insert-position, find-first-and-last-position-of-element-in-sorted-array, search-in-rotated-sorted-array, find-minimum-in-rotated-sorted-array, koko-eating-bananas, capacity-to-ship-packages-within-d-days, aggressive-cows, split-array-largest-sum
---
Binary search halves the search space at every step, so it needs only about 20 steps for a million items and about 60 for 10¹⁸. Most bugs come from the edges: off-by-one indices and loops that never end. The cure is to use **one template** and think in terms of a yes/no question.

## Think "first true"

Instead of "find x", phrase every search as: **"there is a condition that is false, false, ..., false, true, true, ..., true. Find the first true."** For "where does x go in a sorted list", the condition is `a[i] >= x`.

```python
def first_true(lo, hi, cond):
    """Smallest value in [lo, hi] where cond is True, or hi + 1 if none.
    cond must be False...False True...True over the range."""
    while lo <= hi:
        mid = (lo + hi) // 2
        if cond(mid):
            hi = mid - 1      # mid might be the answer; look left for an earlier one
        else:
            lo = mid + 1      # mid is too early
    return lo

a = [1, 3, 5, 5, 5, 8]
assert first_true(0, len(a) - 1, lambda i: a[i] >= 5) == 2    # first 5 (lower bound)
assert first_true(0, len(a) - 1, lambda i: a[i] > 5) == 5     # first after the 5s
assert first_true(0, len(a) - 1, lambda i: a[i] >= 9) == 6    # not found: len(a)
```

```cpp
// Smallest value in [lo, hi] where cond is true, or hi + 1 if none.
// cond must be false...false true...true over the range.
int firstTrue(int lo, int hi, function<bool(int)> cond) {
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (cond(mid)) {
            hi = mid - 1;     // mid might be the answer; look left for an earlier one
        } else {
            lo = mid + 1;     // mid is too early
        }
    }
    return lo;
}
```

```java
class Solution {
    // Smallest value in [lo, hi] where cond is true, or hi + 1 if none.
    // cond must be false...false true...true over the range.
    public static int firstTrue(int lo, int hi, java.util.function.IntPredicate cond) {
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if (cond.test(mid)) {
                hi = mid - 1;     // mid might be the answer; look left for an earlier one
            } else {
                lo = mid + 1;     // mid is too early
            }
        }
        return lo;
    }
}
```

```javascript
// Smallest value in [lo, hi] where cond is true, or hi + 1 if none.
// cond must be false...false true...true over the range.
function firstTrue(lo, hi, cond) {
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (cond(mid)) {
      hi = mid - 1;     // mid might be the answer; look left for an earlier one
    } else {
      lo = mid + 1;     // mid is too early
    }
  }
  return lo;
}

const a = [1, 3, 5, 5, 5, 8];
console.assert(firstTrue(0, a.length - 1, (i) => a[i] >= 5) === 2);    // first 5 (lower bound)
console.assert(firstTrue(0, a.length - 1, (i) => a[i] > 5) === 5);     // first after the 5s
console.assert(firstTrue(0, a.length - 1, (i) => a[i] >= 9) === 6);    // not found: a.length
```

:::viz binary-search

When the loop ends, `lo` is the first true position. With these two calls you get the first and last position of any value: the 5s run from index 2 to index 5 - 1 = 4. To check whether a value is present at all, test that the lower bound is inside the array and holds that value.

This is exactly what Python's `bisect_left` and `bisect_right` compute, and what C++'s `lower_bound` and `upper_bound` return. Java's `Arrays.binarySearch` and JavaScript have no lower-bound helper (Java's finds *some* match, not necessarily the first), so in those languages you write the loop yourself.

> **Tip**: In Python, `(lo + hi) // 2` cannot overflow, and JavaScript numbers are exact up to 2⁵³. In Java or C++, `lo + hi` can overflow a 32-bit int, so write `lo + (hi - lo) / 2`. Interviewers sometimes ask why.

## Rotated sorted arrays

A sorted array rotated at some point, like `[4, 5, 6, 7, 0, 1, 2]`, is no longer sorted, but **one half around any mid is always sorted**. Check which half, then check whether the target lies inside that sorted half.

```python
def search_rotated(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[lo] <= nums[mid]:                 # left half is sorted
            if nums[lo] <= target < nums[mid]:
                hi = mid - 1
            else:
                lo = mid + 1
        else:                                     # right half is sorted
            if nums[mid] < target <= nums[hi]:
                lo = mid + 1
            else:
                hi = mid - 1
    return -1

assert search_rotated([4, 5, 6, 7, 0, 1, 2], 0) == 4
assert search_rotated([4, 5, 6, 7, 0, 1, 2], 3) == -1
```

```cpp
int searchRotated(vector<int>& nums, int target) {
    int lo = 0, hi = (int)nums.size() - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (nums[mid] == target) return mid;
        if (nums[lo] <= nums[mid]) {              // left half is sorted
            if (nums[lo] <= target && target < nums[mid])
                hi = mid - 1;
            else
                lo = mid + 1;
        } else {                                  // right half is sorted
            if (nums[mid] < target && target <= nums[hi])
                lo = mid + 1;
            else
                hi = mid - 1;
        }
    }
    return -1;
}
```

```java
class Solution {
    public int searchRotated(int[] nums, int target) {
        int lo = 0, hi = nums.length - 1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if (nums[mid] == target) return mid;
            if (nums[lo] <= nums[mid]) {              // left half is sorted
                if (nums[lo] <= target && target < nums[mid])
                    hi = mid - 1;
                else
                    lo = mid + 1;
            } else {                                  // right half is sorted
                if (nums[mid] < target && target <= nums[hi])
                    lo = mid + 1;
                else
                    hi = mid - 1;
            }
        }
        return -1;
    }
}
```

```javascript
function searchRotated(nums, target) {
  let lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (nums[mid] === target) return mid;
    if (nums[lo] <= nums[mid]) {              // left half is sorted
      if (nums[lo] <= target && target < nums[mid])
        hi = mid - 1;
      else
        lo = mid + 1;
    } else {                                  // right half is sorted
      if (nums[mid] < target && target <= nums[hi])
        lo = mid + 1;
      else
        hi = mid - 1;
    }
  }
  return -1;
}

console.assert(searchRotated([4, 5, 6, 7, 0, 1, 2], 0) === 4);
console.assert(searchRotated([4, 5, 6, 7, 0, 1, 2], 3) === -1);
```

Finding the minimum of a rotated array is a "first true" search too: the condition is `nums[i] <= nums[last]`, where `last` is the final index. Every element of the rotated-in tail satisfies it, and none of the front part does.

## The big idea: binary search on the answer

Many problems ask for "the minimum X such that something is possible" or "the maximum X such that...". If you can write a function `possible(x)` and it is **monotonic**, meaning once it becomes true it stays true for every larger x, you can binary search over x itself, not over an array.

**Problem (Koko eating bananas).** Piles of bananas, h hours. Each hour Koko eats up to `k` bananas from one pile. Find the smallest `k` that finishes in time.

- `possible(k)`: total hours, the sum of `ceil(p / k)` over all piles, is at most h.
- Bigger k never needs more hours, so it is monotonic.
- The answer lies between 1 and `max(piles)`.

```python
def min_eating_speed(piles, h):
    def possible(k):
        return sum((p + k - 1) // k for p in piles) <= h   # ceiling division
    return first_true(1, max(piles), possible)

assert min_eating_speed([3, 6, 7, 11], 8) == 4
assert min_eating_speed([30, 11, 23, 4, 20], 5) == 30
```

```cpp
int minEatingSpeed(vector<int>& piles, int h) {
    auto possible = [&](int k) {
        long long hours = 0;
        for (int p : piles) hours += (p + (long long)k - 1) / k;   // ceiling division
        return hours <= h;
    };
    return firstTrue(1, *max_element(piles.begin(), piles.end()), possible);
}
```

```java
class Solution {
    public int minEatingSpeed(int[] piles, int h) {
        java.util.function.IntPredicate possible = k -> {
            long hours = 0;
            for (int p : piles) hours += (p + (long) k - 1) / k;   // ceiling division
            return hours <= h;
        };
        return firstTrue(1, Arrays.stream(piles).max().getAsInt(), possible);
    }
}
```

```javascript
function minEatingSpeed(piles, h) {
  const possible = (k) => {
    let hours = 0;
    for (const p of piles) hours += Math.ceil(p / k);   // ceiling division
    return hours <= h;
  };
  return firstTrue(1, Math.max(...piles), possible);
}

console.assert(minEatingSpeed([3, 6, 7, 11], 8) === 4);
console.assert(minEatingSpeed([30, 11, 23, 4, 20], 5) === 30);
```

The C++ and Java versions add up the hours in a 64-bit `long`, because with many large piles and a small k the total can pass the 32-bit limit.

The cost is O(n log M), where M is the size of the answer range. A linear scan over every speed would be O(n · M).

### The same skeleton, again and again

| Problem | Search over | possible(x) |
|---|---|---|
| Ship packages in D days | ship capacity | greedy fill: days needed ≤ D |
| Split array largest sum | the largest allowed part sum | greedy split: parts needed ≤ k |
| Book allocation | pages per student | same as split array |
| Aggressive cows | minimum gap between cows | greedy place: can place ≥ c cows |
| Smallest divisor given a threshold | the divisor | sum of ceilings ≤ threshold |

For "maximise the minimum" problems like aggressive cows, the condition is true, true, ..., false, so search for the **last true**: that is `first_true(...)` on the negated condition, minus one.

```python
def aggressive_cows(stalls, cows):
    stalls.sort()
    def can_place(gap):
        count, last = 1, stalls[0]
        for s in stalls[1:]:
            if s - last >= gap:
                count, last = count + 1, s
        return count >= cows
    # can_place is True...True False...False; find the first False, step back one
    return first_true(1, stalls[-1] - stalls[0], lambda g: not can_place(g)) - 1

assert aggressive_cows([1, 2, 4, 8, 9], 3) == 3
```

```cpp
int aggressiveCows(vector<int>& stalls, int cows) {
    sort(stalls.begin(), stalls.end());
    auto canPlace = [&](int gap) {
        int count = 1, last = stalls[0];
        for (size_t i = 1; i < stalls.size(); i++) {
            if (stalls[i] - last >= gap) {
                count++;
                last = stalls[i];
            }
        }
        return count >= cows;
    };
    // canPlace is true...true false...false; find the first false, step back one
    return firstTrue(1, stalls.back() - stalls[0], [&](int g) { return !canPlace(g); }) - 1;
}
```

```java
class Solution {
    public int aggressiveCows(int[] stalls, int cows) {
        Arrays.sort(stalls);
        java.util.function.IntPredicate canPlace = gap -> {
            int count = 1, last = stalls[0];
            for (int i = 1; i < stalls.length; i++) {
                if (stalls[i] - last >= gap) {
                    count++;
                    last = stalls[i];
                }
            }
            return count >= cows;
        };
        // canPlace is true...true false...false; find the first false, step back one
        return firstTrue(1, stalls[stalls.length - 1] - stalls[0], g -> !canPlace.test(g)) - 1;
    }
}
```

```javascript
function aggressiveCows(stalls, cows) {
  stalls.sort((x, y) => x - y);
  const canPlace = (gap) => {
    let count = 1, last = stalls[0];
    for (const s of stalls.slice(1)) {
      if (s - last >= gap) {
        count++;
        last = s;
      }
    }
    return count >= cows;
  };
  // canPlace is true...true false...false; find the first false, step back one
  return firstTrue(1, stalls[stalls.length - 1] - stalls[0], (g) => !canPlace(g)) - 1;
}

console.assert(aggressiveCows([1, 2, 4, 8, 9], 3) === 3);
```

## How to recognise it

- The input limits are huge (like 10⁹) but the check for one candidate is quick.
- The question says "minimum possible maximum" or "maximum possible minimum".
- You can answer "is x enough?" much more easily than "what is the best x?".

## Keep learning

- [Binary search on cp-algorithms](https://cp-algorithms.com/num_methods/binary_search.html): a careful write-up of the lower-bound view and searching on the answer.
- [Koko Eating Bananas on LeetCode](https://leetcode.com/problems/koko-eating-bananas/): the standard first "binary search on the answer" problem.
- [Search in Rotated Sorted Array on LeetCode](https://leetcode.com/problems/search-in-rotated-sorted-array/): practise deciding which half is sorted.
- [std::lower_bound on cppreference](https://en.cppreference.com/w/cpp/algorithm/lower_bound): the library version of "first true" in C++; Python's is in the [bisect module docs](https://docs.python.org/3/library/bisect.html).
