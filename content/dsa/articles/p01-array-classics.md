---
title: Array classics: Kadane, Dutch flag and the majority vote
summary: Three one-pass array algorithms that each keep a tiny amount of state, and the way of thinking that produces them.
level: intermediate
minutes: 11
problems: maximum-subarray-kadane, sort-colors, majority-element, majority-element-ii, best-time-to-buy-and-sell-stock, maximum-product-subarray, next-permutation
---
Some array problems have a brute force over every subarray or every pair, and a clever answer that walks the array once while carrying a few variables. The trick in each case is the same question: **"what is the least I need to remember about the part I have already seen?"**

## Kadane's algorithm: maximum subarray sum

Find the largest sum of a contiguous subarray. The brute force tries every start and end: O(n²).

Walk left to right instead and keep `cur`, the best sum of a subarray that **ends at the current position**. At each new number you have exactly two options: extend the previous subarray, or start fresh here. Extending only helps if `cur` is positive.

```python
def max_subarray(nums):
    best = cur = nums[0]
    for x in nums[1:]:
        cur = max(x, cur + x)      # extend, or start again at x
        best = max(best, cur)
    return best

assert max_subarray([-2, 1, -3, 4, -1, 2, 1, -5, 4]) == 6   # [4, -1, 2, 1]
assert max_subarray([-3, -1, -2]) == -1                      # all negative still works
```

```cpp
int maxSubarray(vector<int>& nums) {
    int best = nums[0], cur = nums[0];
    for (size_t i = 1; i < nums.size(); i++) {
        int x = nums[i];
        cur = max(x, cur + x);      // extend, or start again at x
        best = max(best, cur);
    }
    return best;
}
```

```java
class Solution {
    public int maxSubarray(int[] nums) {
        int best = nums[0], cur = nums[0];
        for (int i = 1; i < nums.length; i++) {
            int x = nums[i];
            cur = Math.max(x, cur + x);      // extend, or start again at x
            best = Math.max(best, cur);
        }
        return best;
    }
}
```

```javascript
function maxSubarray(nums) {
  let best = nums[0], cur = nums[0];
  for (const x of nums.slice(1)) {
    cur = Math.max(x, cur + x);      // extend, or start again at x
    best = Math.max(best, cur);
  }
  return best;
}

console.assert(maxSubarray([-2, 1, -3, 4, -1, 2, 1, -5, 4]) === 6);   // [4, -1, 2, 1]
console.assert(maxSubarray([-3, -1, -2]) === -1);                      // all negative still works
```

:::viz kadane

> **Common mistake**: Starting `best` at 0. Then an all-negative array wrongly returns 0, because the empty subarray is not allowed. Start from the first element.

To return the subarray itself, remember the index where the current run started, and copy it into the answer whenever `best` improves.

### The same idea, other problems

"Best time to buy and sell stock" is Kadane in disguise: walk the prices, remember the lowest price so far, and at each day check the profit of selling today. "Maximum product subarray" needs one twist: a negative number can turn the smallest product into the largest, so carry **both** the max and the min product ending here.

```python
def max_profit(prices):
    lowest, best = float("inf"), 0
    for p in prices:
        lowest = min(lowest, p)
        best = max(best, p - lowest)
    return best

assert max_profit([7, 1, 5, 3, 6, 4]) == 5
```

```cpp
int maxProfit(vector<int>& prices) {
    int lowest = INT_MAX, best = 0;
    for (int p : prices) {
        lowest = min(lowest, p);
        best = max(best, p - lowest);
    }
    return best;
}
```

```java
class Solution {
    public int maxProfit(int[] prices) {
        int lowest = Integer.MAX_VALUE, best = 0;
        for (int p : prices) {
            lowest = Math.min(lowest, p);
            best = Math.max(best, p - lowest);
        }
        return best;
    }
}
```

```javascript
function maxProfit(prices) {
  let lowest = Infinity, best = 0;
  for (const p of prices) {
    lowest = Math.min(lowest, p);
    best = Math.max(best, p - lowest);
  }
  return best;
}

console.assert(maxProfit([7, 1, 5, 3, 6, 4]) === 5);
```

## Dutch national flag: sort 0s, 1s and 2s in one pass

Sort an array that only contains 0, 1 and 2, in place, in one pass. Counting then rewriting takes two passes; the flag algorithm uses three pointers that split the array into four zones:

| Zone | Contents |
|---|---|
| `[0, low)` | all 0 |
| `[low, mid)` | all 1 |
| `[mid, high]` | not looked at yet |
| `(high, end]` | all 2 |

Look at `nums[mid]` and move it into its zone.

```python
def sort_colors(nums):
    low, mid, high = 0, 0, len(nums) - 1
    while mid <= high:
        if nums[mid] == 0:
            nums[low], nums[mid] = nums[mid], nums[low]
            low += 1
            mid += 1
        elif nums[mid] == 1:
            mid += 1
        else:
            nums[mid], nums[high] = nums[high], nums[mid]
            high -= 1          # do not move mid: the swapped-in value is unchecked
    return nums

assert sort_colors([2, 0, 2, 1, 1, 0]) == [0, 0, 1, 1, 2, 2]
```

```cpp
void sortColors(vector<int>& nums) {
    int low = 0, mid = 0, high = (int)nums.size() - 1;
    while (mid <= high) {
        if (nums[mid] == 0) {
            swap(nums[low], nums[mid]);
            low++;
            mid++;
        } else if (nums[mid] == 1) {
            mid++;
        } else {
            swap(nums[mid], nums[high]);
            high--;            // do not move mid: the swapped-in value is unchecked
        }
    }
}
```

```java
class Solution {
    public void sortColors(int[] nums) {
        int low = 0, mid = 0, high = nums.length - 1;
        while (mid <= high) {
            if (nums[mid] == 0) {
                int t = nums[low]; nums[low] = nums[mid]; nums[mid] = t;
                low++;
                mid++;
            } else if (nums[mid] == 1) {
                mid++;
            } else {
                int t = nums[mid]; nums[mid] = nums[high]; nums[high] = t;
                high--;            // do not move mid: the swapped-in value is unchecked
            }
        }
    }
}
```

```javascript
function sortColors(nums) {
  let low = 0, mid = 0, high = nums.length - 1;
  while (mid <= high) {
    if (nums[mid] === 0) {
      [nums[low], nums[mid]] = [nums[mid], nums[low]];
      low++;
      mid++;
    } else if (nums[mid] === 1) {
      mid++;
    } else {
      [nums[mid], nums[high]] = [nums[high], nums[mid]];
      high--;            // do not move mid: the swapped-in value is unchecked
    }
  }
  return nums;
}

console.assert(JSON.stringify(sortColors([2, 0, 2, 1, 1, 0])) === JSON.stringify([0, 0, 1, 1, 2, 2]));
```

The comment on the last branch is the whole difficulty of this problem. When you swap in the value at `low`, you already know what it is: it sits in the 1s zone (or `low == mid` and it is the 0 itself), so `mid` can move on. A value swapped in from `high` has not been examined yet, so `mid` must stay and look at it.

## Boyer-Moore voting: the majority element

Find the element that appears more than n/2 times, in O(1) extra space. Think of it as a fight: every pair of different elements cancels out. A true majority cannot be cancelled away completely, so it is the one left standing.

```python
def majority(nums):
    cand, count = None, 0
    for x in nums:
        if count == 0:
            cand = x
        count += 1 if x == cand else -1
    return cand

assert majority([2, 2, 1, 1, 1, 2, 2]) == 2
```

```cpp
int majority(vector<int>& nums) {
    int cand = 0, count = 0;
    for (int x : nums) {
        if (count == 0) cand = x;
        count += (x == cand) ? 1 : -1;
    }
    return cand;
}
```

```java
class Solution {
    public int majority(int[] nums) {
        int cand = 0, count = 0;
        for (int x : nums) {
            if (count == 0) cand = x;
            count += (x == cand) ? 1 : -1;
        }
        return cand;
    }
}
```

```javascript
function majority(nums) {
  let cand = null, count = 0;
  for (const x of nums) {
    if (count === 0) cand = x;
    count += x === cand ? 1 : -1;
  }
  return cand;
}

console.assert(majority([2, 2, 1, 1, 1, 2, 2]) === 2);
```

This only works if a majority is guaranteed. If it might not exist, make a second pass to count `cand` and check that it really appears more than n/2 times.

For "elements that appear more than n/3 times", there can be at most two, so keep **two** candidates and two counters, and verify both at the end. The idea generalises: for more than n/k times, keep k - 1 candidates.

## Next permutation

Rearrange numbers into the next larger ordering, in place. It looks like a puzzle, but it follows from how counting works:

1. From the right, find the first index `i` with `nums[i] < nums[i + 1]`. Everything after `i` is in falling order, so it is already the largest it can be.
2. If there is no such `i`, the whole array is the last permutation: reverse it to get the first one.
3. Otherwise, from the right find the first `j` with `nums[j] > nums[i]`, swap them, then reverse everything after `i` so it becomes the smallest it can be.

```python
def next_permutation(nums):
    i = len(nums) - 2
    while i >= 0 and nums[i] >= nums[i + 1]:
        i -= 1
    if i >= 0:
        j = len(nums) - 1
        while nums[j] <= nums[i]:
            j -= 1
        nums[i], nums[j] = nums[j], nums[i]
    nums[i + 1:] = reversed(nums[i + 1:])
    return nums

assert next_permutation([1, 2, 3]) == [1, 3, 2]
assert next_permutation([3, 2, 1]) == [1, 2, 3]
assert next_permutation([1, 1, 5]) == [1, 5, 1]
```

```cpp
void nextPermutation(vector<int>& nums) {
    int i = (int)nums.size() - 2;
    while (i >= 0 && nums[i] >= nums[i + 1]) i--;
    if (i >= 0) {
        int j = (int)nums.size() - 1;
        while (nums[j] <= nums[i]) j--;
        swap(nums[i], nums[j]);
    }
    reverse(nums.begin() + i + 1, nums.end());
}
```

```java
class Solution {
    public void nextPermutation(int[] nums) {
        int i = nums.length - 2;
        while (i >= 0 && nums[i] >= nums[i + 1]) i--;
        if (i >= 0) {
            int j = nums.length - 1;
            while (nums[j] <= nums[i]) j--;
            int t = nums[i]; nums[i] = nums[j]; nums[j] = t;
        }
        // reverse nums[i + 1 ..]
        for (int a = i + 1, b = nums.length - 1; a < b; a++, b--) {
            int t = nums[a]; nums[a] = nums[b]; nums[b] = t;
        }
    }
}
```

```javascript
function nextPermutation(nums) {
  let i = nums.length - 2;
  while (i >= 0 && nums[i] >= nums[i + 1]) i--;
  if (i >= 0) {
    let j = nums.length - 1;
    while (nums[j] <= nums[i]) j--;
    [nums[i], nums[j]] = [nums[j], nums[i]];
  }
  // reverse nums[i + 1 ..]
  for (let a = i + 1, b = nums.length - 1; a < b; a++, b--) {
    [nums[a], nums[b]] = [nums[b], nums[a]];
  }
  return nums;
}

console.assert(JSON.stringify(nextPermutation([1, 2, 3])) === JSON.stringify([1, 3, 2]));
console.assert(JSON.stringify(nextPermutation([3, 2, 1])) === JSON.stringify([1, 2, 3]));
console.assert(JSON.stringify(nextPermutation([1, 1, 5])) === JSON.stringify([1, 5, 1]));
```

All four algorithms in this article run in O(n) time and O(1) extra space.

## Keep learning

- [Sort Colors on LeetCode](https://leetcode.com/problems/sort-colors/): practise the three-pointer partition until the "do not move mid" rule feels obvious.
- [Majority Element on LeetCode](https://leetcode.com/problems/majority-element/): try Boyer-Moore, then solve it again with a hash map and compare the space used.
- [Next Permutation on LeetCode](https://leetcode.com/problems/next-permutation/): a good test of whether you can rebuild the three steps from the idea alone.
- [Video explanations of Kadane's algorithm](https://www.youtube.com/results?search_query=kadane%27s+algorithm+maximum+subarray): watch the "extend or restart" decision traced on an example.
