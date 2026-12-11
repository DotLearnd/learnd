---
title: Prefix sums and the hash map trick
summary: Precompute running totals once, answer any range sum in O(1), and combine them with a hash map to count subarrays with a given sum or XOR.
level: intermediate
minutes: 11
problems: subarray-sum-equals-k, largest-subarray-with-0-sum, count-subarrays-with-xor-k, product-of-array-except-self, longest-subarray-with-sum-k-positives, binary-subarrays-with-sum
---
A **prefix sum** array stores, at each position, the total of everything before it. Once you have it, the sum of any range is one subtraction.

```python
from itertools import accumulate

nums = [3, 1, 4, 1, 5, 9]
pre = [0] + list(accumulate(nums))     # pre[i] = sum of nums[:i]
assert pre == [0, 3, 4, 8, 9, 14, 23]

def range_sum(i, j):                   # sum of nums[i..j], both ends included
    return pre[j + 1] - pre[i]

assert range_sum(2, 4) == 4 + 1 + 5
```

```cpp
vector<int> buildPrefix(const vector<int>& nums) {
    vector<int> pre(nums.size() + 1, 0);   // pre[i] = sum of nums[0..i-1]
    for (size_t i = 0; i < nums.size(); i++) pre[i + 1] = pre[i] + nums[i];
    return pre;
}

int rangeSum(const vector<int>& pre, int i, int j) {   // sum of nums[i..j], both ends included
    return pre[j + 1] - pre[i];
}
```

```java
class Solution {
    public int[] buildPrefix(int[] nums) {
        int[] pre = new int[nums.length + 1];   // pre[i] = sum of nums[0..i-1]
        for (int i = 0; i < nums.length; i++) pre[i + 1] = pre[i] + nums[i];
        return pre;
    }

    public int rangeSum(int[] pre, int i, int j) {   // sum of nums[i..j], both ends included
        return pre[j + 1] - pre[i];
    }
}
```

```javascript
const nums = [3, 1, 4, 1, 5, 9];
const pre = [0];                       // pre[i] = sum of nums[0..i-1]
for (const x of nums) pre.push(pre[pre.length - 1] + x);
console.assert(JSON.stringify(pre) === JSON.stringify([0, 3, 4, 8, 9, 14, 23]));

function rangeSum(i, j) {              // sum of nums[i..j], both ends included
  return pre[j + 1] - pre[i];
}

console.assert(rangeSum(2, 4) === 4 + 1 + 5);
```

:::viz prefix-sum

The extra 0 at the front is deliberate. It makes a range that starts at index 0 work with the same formula, with no special case. (Python's `itertools.accumulate` and C++'s `std::partial_sum` build the running totals for you; in Java and JavaScript a plain loop is the usual way.)

Building the array costs O(n) once; every query after that is O(1).

## The key move: turning a range into a lookup

"How many subarrays sum to k?" sounds like it needs every start and end. Rewrite the condition with prefix sums:

> **Key idea**: `sum(nums[i..j]) == k` is the same as `pre[j+1] - pre[i] == k`, which is the same as `pre[i] == pre[j+1] - k`.

So as you walk forward computing the running sum, the number of good subarrays ending here equals **how many earlier prefix sums were equal to `running - k`**. Keep those counts in a hash map (`dict` in Python, `unordered_map` in C++, `HashMap` in Java, `Map` in JavaScript).

```python
from collections import defaultdict

def subarray_sum(nums, k):
    seen = defaultdict(int)
    seen[0] = 1            # the empty prefix, so subarrays starting at index 0 count
    running = count = 0
    for x in nums:
        running += x
        count += seen[running - k]
        seen[running] += 1
    return count

assert subarray_sum([1, 1, 1], 2) == 2
assert subarray_sum([1, 2, 3], 3) == 2      # [1, 2] and [3]
assert subarray_sum([1, -1, 0], 0) == 3     # negatives and zeros work too
```

```cpp
int subarraySum(vector<int>& nums, int k) {
    unordered_map<int, int> seen;
    seen[0] = 1;           // the empty prefix, so subarrays starting at index 0 count
    int running = 0, count = 0;
    for (int x : nums) {
        running += x;
        auto it = seen.find(running - k);
        if (it != seen.end()) count += it->second;
        seen[running]++;
    }
    return count;
}
```

```java
class Solution {
    public int subarraySum(int[] nums, int k) {
        Map<Integer, Integer> seen = new HashMap<>();
        seen.put(0, 1);        // the empty prefix, so subarrays starting at index 0 count
        int running = 0, count = 0;
        for (int x : nums) {
            running += x;
            count += seen.getOrDefault(running - k, 0);
            seen.merge(running, 1, Integer::sum);
        }
        return count;
    }
}
```

```javascript
function subarraySum(nums, k) {
  const seen = new Map();
  seen.set(0, 1);        // the empty prefix, so subarrays starting at index 0 count
  let running = 0, count = 0;
  for (const x of nums) {
    running += x;
    count += seen.get(running - k) ?? 0;
    seen.set(running, (seen.get(running) ?? 0) + 1);
  }
  return count;
}

console.assert(subarraySum([1, 1, 1], 2) === 2);
console.assert(subarraySum([1, 2, 3], 3) === 2);      // [1, 2] and [3]
console.assert(subarraySum([1, -1, 0], 0) === 3);     // negatives and zeros work too
```

That is O(n) time and O(n) space, and it works with negative numbers, which is exactly where the sliding window approach breaks.

> **Common mistake**: Forgetting `seen[0] = 1`. Without it, any subarray that starts at index 0 is missed.

Notice the order inside the loop: look up `running - k` **before** adding `running` to the map. Doing it the other way round would let a subarray of length zero count when k is 0.

## Variations on the same idea

**Longest subarray with sum 0 (or k).** Instead of counting, store the **first** index where each prefix sum appeared. When the same prefix sum shows up again at index j, the elements between sum to zero, and the length is the distance. Store only the first occurrence, because the earliest start gives the longest subarray.

```python
def longest_zero_sum(nums):
    first = {0: -1}
    running = best = 0
    for j, x in enumerate(nums):
        running += x
        if running in first:
            best = max(best, j - first[running])
        else:
            first[running] = j
    return best

assert longest_zero_sum([15, -2, 2, -8, 1, 7, 10, 23]) == 5   # [-2, 2, -8, 1, 7]
```

```cpp
int longestZeroSum(vector<int>& nums) {
    unordered_map<int, int> first{{0, -1}};
    int running = 0, best = 0;
    for (int j = 0; j < (int)nums.size(); j++) {
        running += nums[j];
        auto it = first.find(running);
        if (it != first.end()) {
            best = max(best, j - it->second);
        } else {
            first[running] = j;
        }
    }
    return best;
}
```

```java
class Solution {
    public int longestZeroSum(int[] nums) {
        Map<Integer, Integer> first = new HashMap<>();
        first.put(0, -1);
        int running = 0, best = 0;
        for (int j = 0; j < nums.length; j++) {
            running += nums[j];
            if (first.containsKey(running)) {
                best = Math.max(best, j - first.get(running));
            } else {
                first.put(running, j);
            }
        }
        return best;
    }
}
```

```javascript
function longestZeroSum(nums) {
  const first = new Map([[0, -1]]);
  let running = 0, best = 0;
  nums.forEach((x, j) => {
    running += x;
    if (first.has(running)) {
      best = Math.max(best, j - first.get(running));
    } else {
      first.set(running, j);
    }
  });
  return best;
}

console.assert(longestZeroSum([15, -2, 2, -8, 1, 7, 10, 23]) === 5);   // [-2, 2, -8, 1, 7]
```

For "longest subarray with sum k", look up `running - k` instead of `running`, and still store only first occurrences.

**Count subarrays with XOR equal to k.** XOR has the same "undo" property as subtraction: `x ^ y ^ y == x`. So the prefix XOR of a range is `px[j+1] ^ px[i]`, and the subarray-sum code works with `^` in place of `+` and `-`:

```python
def count_xor(nums, k):
    seen = defaultdict(int)
    seen[0] = 1
    px = count = 0
    for x in nums:
        px ^= x
        count += seen[px ^ k]
        seen[px] += 1
    return count

assert count_xor([4, 2, 2, 6, 4], 6) == 4
```

```cpp
int countXor(vector<int>& nums, int k) {
    unordered_map<int, int> seen;
    seen[0] = 1;
    int px = 0, count = 0;
    for (int x : nums) {
        px ^= x;
        auto it = seen.find(px ^ k);
        if (it != seen.end()) count += it->second;
        seen[px]++;
    }
    return count;
}
```

```java
class Solution {
    public int countXor(int[] nums, int k) {
        Map<Integer, Integer> seen = new HashMap<>();
        seen.put(0, 1);
        int px = 0, count = 0;
        for (int x : nums) {
            px ^= x;
            count += seen.getOrDefault(px ^ k, 0);
            seen.merge(px, 1, Integer::sum);
        }
        return count;
    }
}
```

```javascript
function countXor(nums, k) {
  const seen = new Map();
  seen.set(0, 1);
  let px = 0, count = 0;
  for (const x of nums) {
    px ^= x;
    count += seen.get(px ^ k) ?? 0;
    seen.set(px, (seen.get(px) ?? 0) + 1);
  }
  return count;
}

console.assert(countXor([4, 2, 2, 6, 4], 6) === 4);
```

**Product of array except self.** A prefix product from the left and a suffix product from the right, multiplied together, give each position the product of everything else, with no division.

```python
def product_except_self(nums):
    n = len(nums)
    out = [1] * n
    left = 1
    for i in range(n):
        out[i] = left
        left *= nums[i]
    right = 1
    for i in range(n - 1, -1, -1):
        out[i] *= right
        right *= nums[i]
    return out

assert product_except_self([1, 2, 3, 4]) == [24, 12, 8, 6]
```

```cpp
vector<int> productExceptSelf(vector<int>& nums) {
    int n = nums.size();
    vector<int> out(n, 1);
    int left = 1;
    for (int i = 0; i < n; i++) {
        out[i] = left;
        left *= nums[i];
    }
    int right = 1;
    for (int i = n - 1; i >= 0; i--) {
        out[i] *= right;
        right *= nums[i];
    }
    return out;
}
```

```java
class Solution {
    public int[] productExceptSelf(int[] nums) {
        int n = nums.length;
        int[] out = new int[n];
        int left = 1;
        for (int i = 0; i < n; i++) {
            out[i] = left;
            left *= nums[i];
        }
        int right = 1;
        for (int i = n - 1; i >= 0; i--) {
            out[i] *= right;
            right *= nums[i];
        }
        return out;
    }
}
```

```javascript
function productExceptSelf(nums) {
  const n = nums.length;
  const out = new Array(n).fill(1);
  let left = 1;
  for (let i = 0; i < n; i++) {
    out[i] = left;
    left *= nums[i];
  }
  let right = 1;
  for (let i = n - 1; i >= 0; i--) {
    out[i] *= right;
    right *= nums[i];
  }
  return out;
}

console.assert(JSON.stringify(productExceptSelf([1, 2, 3, 4])) === JSON.stringify([24, 12, 8, 6]));
```

## When to choose prefix sums over a sliding window

| Input | Question | Use |
|---|---|---|
| all positive | longest or shortest window with a sum condition | sliding window, O(1) space |
| any signs | count or find subarrays with an exact sum | prefix sum plus hash map |
| any | many range-sum queries on a fixed array | prefix sum array |

A sliding window needs the sum to grow when you extend and shrink when you drop, which only holds when every number is positive. Prefix sums do not care.

## 2D prefix sums

The same idea works on a grid. `P[r][c]` holds the sum of the rectangle from the top-left corner to `(r-1, c-1)`. Any rectangle's sum is then four lookups: `P[r2+1][c2+1] - P[r1][c2+1] - P[r2+1][c1] + P[r1][c1]`. The last term adds back the corner that was subtracted twice.

## Keep learning

- [Subarray Sum Equals K on LeetCode](https://leetcode.com/problems/subarray-sum-equals-k/): the core prefix-sum-plus-hash-map problem; try it with negative numbers in mind.
- [Product of Array Except Self on LeetCode](https://leetcode.com/problems/product-of-array-except-self/): prefix and suffix products without division.
- [Binary Subarrays With Sum on LeetCode](https://leetcode.com/problems/binary-subarrays-with-sum/): solve it with prefix sums here, and again with the sliding window "at most" trick.
- [Video explanations of prefix sums](https://www.youtube.com/results?search_query=prefix+sum+hash+map+subarray+sum+equals+k): see the running-total table filled in step by step.
