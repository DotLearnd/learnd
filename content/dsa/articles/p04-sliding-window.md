---
title: Sliding window
summary: A template for "longest or shortest subarray or substring such that..." problems, where a window grows on the right and shrinks on the left.
level: intermediate
minutes: 14
problems: longest-substring-without-repeating-characters, minimum-size-subarray-sum, max-consecutive-ones-iii, fruit-into-baskets, longest-repeating-character-replacement, permutation-in-string, minimum-window-substring, subarrays-with-k-different-integers
---
A sliding window is two pointers that both move in the same direction and mark a **contiguous range**. The right pointer adds elements; the left pointer removes them. Because each pointer only moves forward, the whole scan is O(n), even though it considers every useful subarray.

Use it when a problem asks for the **longest, shortest or count of subarrays (or substrings)** that satisfy a condition, and the condition behaves well as the window changes: adding an element can only make it "more broken", and removing one can only make it "less broken".

## The template

```python
def longest_window(items):
    """Length of the longest valid window. Fill in steps 1 and 2 for your problem."""
    left = 0
    best = 0
    state = {}                       # whatever you need to judge the window
    for right, x in enumerate(items):
        # 1. add items[right] to the state
        # 2. while the window is invalid, remove items[left] and move left
        # 3. the window [left, right] is valid: update the answer
        best = max(best, right - left + 1)
    return best
```

```cpp
// Length of the longest valid window. Fill in steps 1 and 2 for your problem.
int longestWindow(const vector<int>& items) {
    int left = 0;
    int best = 0;
    unordered_map<int, int> state;   // whatever you need to judge the window
    for (int right = 0; right < (int)items.size(); right++) {
        // 1. add items[right] to the state
        // 2. while the window is invalid, remove items[left] and move left
        // 3. the window [left, right] is valid: update the answer
        best = max(best, right - left + 1);
    }
    return best;
}
```

```java
class Solution {
    // Length of the longest valid window. Fill in steps 1 and 2 for your problem.
    public int longestWindow(int[] items) {
        int left = 0;
        int best = 0;
        Map<Integer, Integer> state = new HashMap<>();   // whatever you need to judge the window
        for (int right = 0; right < items.length; right++) {
            // 1. add items[right] to the state
            // 2. while the window is invalid, remove items[left] and move left
            // 3. the window [left, right] is valid: update the answer
            best = Math.max(best, right - left + 1);
        }
        return best;
    }
}
```

```javascript
// Length of the longest valid window. Fill in steps 1 and 2 for your problem.
function longestWindow(items) {
  let left = 0;
  let best = 0;
  const state = new Map();         // whatever you need to judge the window
  for (let right = 0; right < items.length; right++) {
    // 1. add items[right] to the state
    // 2. while the window is invalid, remove items[left] and move left
    // 3. the window [left, right] is valid: update the answer
    best = Math.max(best, right - left + 1);
  }
  return best;
}
```

Almost every sliding window solution is this loop with steps 1 and 2 filled in. The `left` pointer never moves backwards, so across the whole run it moves at most n times. That is why the inner `while` does not make the algorithm O(n²).

## Fixed size vs. variable size

**Fixed size k.** Add the new element, drop the one that falls out (`items[right - k]`), and record the answer once the window has k elements. Used for "maximum sum of any k consecutive elements" and "find all anagrams of p in s".

**Variable size.** The window grows until it breaks the rule, then shrinks from the left until it is valid again. Used for "longest substring with...", "shortest subarray with sum at least...".

## Example: longest substring without repeating characters

State: the last index where each character appeared. When the new character was already seen *inside* the window, jump `left` past its previous position.

```python
def length_of_longest_substring(s):
    last = {}
    left = best = 0
    for right, ch in enumerate(s):
        if ch in last and last[ch] >= left:
            left = last[ch] + 1
        last[ch] = right
        best = max(best, right - left + 1)
    return best

assert length_of_longest_substring("abcabcbb") == 3
assert length_of_longest_substring("bbbbb") == 1
assert length_of_longest_substring("abba") == 2
```

```cpp
int lengthOfLongestSubstring(const string& s) {
    unordered_map<char, int> last;
    int left = 0, best = 0;
    for (int right = 0; right < (int)s.size(); right++) {
        char ch = s[right];
        auto it = last.find(ch);
        if (it != last.end() && it->second >= left)
            left = it->second + 1;
        last[ch] = right;
        best = max(best, right - left + 1);
    }
    return best;
}
```

```java
class Solution {
    public int lengthOfLongestSubstring(String s) {
        Map<Character, Integer> last = new HashMap<>();
        int left = 0, best = 0;
        for (int right = 0; right < s.length(); right++) {
            char ch = s.charAt(right);
            if (last.containsKey(ch) && last.get(ch) >= left)
                left = last.get(ch) + 1;
            last.put(ch, right);
            best = Math.max(best, right - left + 1);
        }
        return best;
    }
}
```

```javascript
function lengthOfLongestSubstring(s) {
  const last = new Map();
  let left = 0, best = 0;
  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    if (last.has(ch) && last.get(ch) >= left)
      left = last.get(ch) + 1;
    last.set(ch, right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}

console.assert(lengthOfLongestSubstring("abcabcbb") === 3);
console.assert(lengthOfLongestSubstring("bbbbb") === 1);
console.assert(lengthOfLongestSubstring("abba") === 2);
```

:::viz sliding-window

The `last[ch] >= left` check matters: in "abba", when the second "a" arrives, its earlier position is already outside the window, and jumping back there would be wrong.

## Example: shortest subarray with sum at least target

Here the window is valid while the sum is big enough, and we want it as small as possible, so we shrink *while it is valid* and record the answer inside the shrinking loop.

```python
def min_subarray_len(target, nums):
    left = total = 0
    best = float("inf")
    for right, x in enumerate(nums):
        total += x
        while total >= target:
            best = min(best, right - left + 1)
            total -= nums[left]
            left += 1
    return 0 if best == float("inf") else best

assert min_subarray_len(7, [2, 3, 1, 2, 4, 3]) == 2   # [4, 3]
```

```cpp
int minSubarrayLen(int target, vector<int>& nums) {
    int left = 0, total = 0;
    int best = INT_MAX;
    for (int right = 0; right < (int)nums.size(); right++) {
        total += nums[right];
        while (total >= target) {
            best = min(best, right - left + 1);
            total -= nums[left];
            left++;
        }
    }
    return best == INT_MAX ? 0 : best;
}
```

```java
class Solution {
    public int minSubarrayLen(int target, int[] nums) {
        int left = 0, total = 0;
        int best = Integer.MAX_VALUE;
        for (int right = 0; right < nums.length; right++) {
            total += nums[right];
            while (total >= target) {
                best = Math.min(best, right - left + 1);
                total -= nums[left];
                left++;
            }
        }
        return best == Integer.MAX_VALUE ? 0 : best;
    }
}
```

```javascript
function minSubarrayLen(target, nums) {
  let left = 0, total = 0;
  let best = Infinity;
  for (let right = 0; right < nums.length; right++) {
    total += nums[right];
    while (total >= target) {
      best = Math.min(best, right - left + 1);
      total -= nums[left];
      left++;
    }
  }
  return best === Infinity ? 0 : best;
}

console.assert(minSubarrayLen(7, [2, 3, 1, 2, 4, 3]) === 2);   // [4, 3]
```

> **Warning**: This only works because all numbers are positive, so adding grows the sum and removing shrinks it. With negative numbers, use prefix sums and a hash map instead.

## Example: at most k changes

"Longest run of 1s if you may flip at most k zeros" becomes: the longest window containing at most k zeros. Count zeros in the window; shrink while there are more than k.

```python
def longest_ones(nums, k):
    left = zeros = best = 0
    for right, x in enumerate(nums):
        zeros += x == 0
        while zeros > k:
            zeros -= nums[left] == 0
            left += 1
        best = max(best, right - left + 1)
    return best

assert longest_ones([1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0], 2) == 6
```

```cpp
int longestOnes(vector<int>& nums, int k) {
    int left = 0, zeros = 0, best = 0;
    for (int right = 0; right < (int)nums.size(); right++) {
        zeros += (nums[right] == 0);
        while (zeros > k) {
            zeros -= (nums[left] == 0);
            left++;
        }
        best = max(best, right - left + 1);
    }
    return best;
}
```

```java
class Solution {
    public int longestOnes(int[] nums, int k) {
        int left = 0, zeros = 0, best = 0;
        for (int right = 0; right < nums.length; right++) {
            if (nums[right] == 0) zeros++;
            while (zeros > k) {
                if (nums[left] == 0) zeros--;
                left++;
            }
            best = Math.max(best, right - left + 1);
        }
        return best;
    }
}
```

```javascript
function longestOnes(nums, k) {
  let left = 0, zeros = 0, best = 0;
  for (let right = 0; right < nums.length; right++) {
    if (nums[right] === 0) zeros++;
    while (zeros > k) {
      if (nums[left] === 0) zeros--;
      left++;
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}

console.assert(longestOnes([1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0], 2) === 6);
```

"Fruit into baskets" (at most 2 distinct values) and "longest repeating character replacement" (window length minus the most common count must be at most k) are the same shape with a different state.

## Counting windows: the "at most" trick

"Count subarrays with **exactly** k distinct integers" is awkward, because a window with exactly k can become invalid in both directions. Counting "at most k" is easy, since for each `right`, every window from `left` to `right` is valid, which adds `right - left + 1` windows. Then:

> **Key idea**: exactly(k) = atMost(k) - atMost(k - 1).

```python
from collections import defaultdict

def at_most(nums, k):
    count = defaultdict(int)
    left = total = 0
    for right, x in enumerate(nums):
        count[x] += 1
        while len(count) > k:
            count[nums[left]] -= 1
            if count[nums[left]] == 0:
                del count[nums[left]]
            left += 1
        total += right - left + 1
    return total

def subarrays_with_k_distinct(nums, k):
    return at_most(nums, k) - at_most(nums, k - 1)

assert subarrays_with_k_distinct([1, 2, 1, 2, 3], 2) == 7
```

```cpp
int atMost(vector<int>& nums, int k) {
    unordered_map<int, int> count;
    int left = 0, total = 0;
    for (int right = 0; right < (int)nums.size(); right++) {
        count[nums[right]]++;
        while ((int)count.size() > k) {
            if (--count[nums[left]] == 0)
                count.erase(nums[left]);
            left++;
        }
        total += right - left + 1;
    }
    return total;
}

int subarraysWithKDistinct(vector<int>& nums, int k) {
    return atMost(nums, k) - atMost(nums, k - 1);
}
```

```java
class Solution {
    public int atMost(int[] nums, int k) {
        Map<Integer, Integer> count = new HashMap<>();
        int left = 0, total = 0;
        for (int right = 0; right < nums.length; right++) {
            count.merge(nums[right], 1, Integer::sum);
            while (count.size() > k) {
                count.merge(nums[left], -1, Integer::sum);
                if (count.get(nums[left]) == 0)
                    count.remove(nums[left]);
                left++;
            }
            total += right - left + 1;
        }
        return total;
    }

    public int subarraysWithKDistinct(int[] nums, int k) {
        return atMost(nums, k) - atMost(nums, k - 1);
    }
}
```

```javascript
function atMost(nums, k) {
  const count = new Map();
  let left = 0, total = 0;
  for (let right = 0; right < nums.length; right++) {
    count.set(nums[right], (count.get(nums[right]) ?? 0) + 1);
    while (count.size > k) {
      count.set(nums[left], count.get(nums[left]) - 1);
      if (count.get(nums[left]) === 0)
        count.delete(nums[left]);
      left++;
    }
    total += right - left + 1;
  }
  return total;
}

function subarraysWithKDistinct(nums, k) {
  return atMost(nums, k) - atMost(nums, k - 1);
}

console.assert(subarraysWithKDistinct([1, 2, 1, 2, 3], 2) === 7);
```

Deleting keys whose count drops to 0 is what keeps "number of keys" equal to "number of distinct values in the window". The same trick solves "binary subarrays with sum", "count number of nice subarrays" and other "exactly" counting problems.

## Minimum window substring

The hardest common one: the shortest substring of `s` containing every character of `t` (with counts). Keep `need`, the counts still missing, and `missing`, how many characters are still needed in total. Grow until `missing` is 0, then shrink as far as you can while it stays 0, recording the best window.

In Python, `collections.Counter` gives the counts and returns 0 for absent keys. In C++ and Java a fixed array of 128 counters (one per ASCII character) is simpler and faster; in JavaScript a `Map` with a default of 0 works.

```python
from collections import Counter

def min_window(s, t):
    need = Counter(t)
    missing = len(t)
    left = 0
    start, end = 0, float("inf")
    for right, ch in enumerate(s):
        if need[ch] > 0:
            missing -= 1
        need[ch] -= 1
        while missing == 0:
            if right - left < end - start:
                start, end = left, right
            need[s[left]] += 1
            if need[s[left]] > 0:
                missing += 1
            left += 1
    return "" if end == float("inf") else s[start:end + 1]

assert min_window("ADOBECODEBANC", "ABC") == "BANC"
assert min_window("a", "aa") == ""
```

```cpp
string minWindow(const string& s, const string& t) {
    vector<int> need(128, 0);
    for (char c : t) need[c]++;
    int missing = t.size();
    int left = 0;
    int start = 0, end = INT_MAX;
    for (int right = 0; right < (int)s.size(); right++) {
        char ch = s[right];
        if (need[ch] > 0)
            missing--;
        need[ch]--;
        while (missing == 0) {
            if (right - left < end - start) {
                start = left;
                end = right;
            }
            need[s[left]]++;
            if (need[s[left]] > 0)
                missing++;
            left++;
        }
    }
    return end == INT_MAX ? "" : s.substr(start, end - start + 1);
}
```

```java
class Solution {
    public String minWindow(String s, String t) {
        int[] need = new int[128];
        for (char c : t.toCharArray()) need[c]++;
        int missing = t.length();
        int left = 0;
        int start = 0, end = Integer.MAX_VALUE;
        for (int right = 0; right < s.length(); right++) {
            char ch = s.charAt(right);
            if (need[ch] > 0)
                missing--;
            need[ch]--;
            while (missing == 0) {
                if (right - left < end - start) {
                    start = left;
                    end = right;
                }
                need[s.charAt(left)]++;
                if (need[s.charAt(left)] > 0)
                    missing++;
                left++;
            }
        }
        return end == Integer.MAX_VALUE ? "" : s.substring(start, end + 1);
    }
}
```

```javascript
function minWindow(s, t) {
  const need = new Map();
  for (const c of t) need.set(c, (need.get(c) ?? 0) + 1);
  let missing = t.length;
  let left = 0;
  let start = 0, end = Infinity;
  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    if ((need.get(ch) ?? 0) > 0)
      missing--;
    need.set(ch, (need.get(ch) ?? 0) - 1);
    while (missing === 0) {
      if (right - left < end - start) {
        start = left;
        end = right;
      }
      need.set(s[left], need.get(s[left]) + 1);
      if (need.get(s[left]) > 0)
        missing++;
      left++;
    }
  }
  return end === Infinity ? "" : s.slice(start, end + 1);
}

console.assert(minWindow("ADOBECODEBANC", "ABC") === "BANC");
console.assert(minWindow("a", "aa") === "");
```

Counts in `need` go negative for characters the window has extra of; that is fine and is what makes the shrinking check work.

## Keep learning

- [Longest Substring Without Repeating Characters on LeetCode](https://leetcode.com/problems/longest-substring-without-repeating-characters/): the classic variable-size window.
- [Minimum Window Substring on LeetCode](https://leetcode.com/problems/minimum-window-substring/): the hardest common window problem; trace `need` and `missing` on paper first.
- [Subarrays with K Different Integers on LeetCode](https://leetcode.com/problems/subarrays-with-k-different-integers/): practise the exactly = atMost(k) - atMost(k - 1) trick.
- [Video explanations of the sliding window technique](https://www.youtube.com/results?search_query=sliding+window+technique+explained): watch the two pointers move on real examples.
