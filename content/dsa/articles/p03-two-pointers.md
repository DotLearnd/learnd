---
title: Two pointers
summary: Walk a sorted array from both ends, or with a slow and a fast pointer, and replace an O(n²) search over pairs with one O(n) pass.
level: beginner
minutes: 12
problems: two-sum-ii-input-array-is-sorted, 3sum, 4sum, container-with-most-water, remove-duplicates-from-sorted-array, move-zeroes, trapping-rain-water, valid-palindrome
---
Two pointers means keeping two indices into the same sequence and moving them according to a rule, so that together they visit each element once. It shows up in two main shapes.

## Shape 1: from both ends, on sorted data

**Problem.** In a sorted array, find two numbers that add up to a target.

Put `left` at the start and `right` at the end and look at their sum:

- Too small? The only way to grow it is to move `left` right.
- Too big? The only way to shrink it is to move `right` left.
- Equal? Done.

```python
def two_sum_sorted(nums, target):
    left, right = 0, len(nums) - 1
    while left < right:
        s = nums[left] + nums[right]
        if s == target:
            return [left, right]
        if s < target:
            left += 1
        else:
            right -= 1
    return []

assert two_sum_sorted([2, 7, 11, 15], 9) == [0, 1]
```

```cpp
vector<int> twoSumSorted(vector<int>& nums, int target) {
    int left = 0, right = (int)nums.size() - 1;
    while (left < right) {
        int s = nums[left] + nums[right];
        if (s == target) return {left, right};
        if (s < target) {
            left++;
        } else {
            right--;
        }
    }
    return {};
}
```

```java
class Solution {
    public int[] twoSumSorted(int[] nums, int target) {
        int left = 0, right = nums.length - 1;
        while (left < right) {
            int s = nums[left] + nums[right];
            if (s == target) return new int[]{left, right};
            if (s < target) {
                left++;
            } else {
                right--;
            }
        }
        return new int[0];
    }
}
```

```javascript
function twoSumSorted(nums, target) {
  let left = 0, right = nums.length - 1;
  while (left < right) {
    const s = nums[left] + nums[right];
    if (s === target) return [left, right];
    if (s < target) {
      left++;
    } else {
      right--;
    }
  }
  return [];
}

console.assert(JSON.stringify(twoSumSorted([2, 7, 11, 15], 9)) === JSON.stringify([0, 1]));
```

:::viz two-pointers

### Why it never misses the answer

When the sum is too small, could `nums[left]` still be part of the answer with some other partner? Its biggest possible partner is `nums[right]`, and even that is too small. So `nums[left]` is useless and we can safely drop it. The same argument works in the other direction. Each step throws away one element that cannot be in any answer, which is why one pass is enough.

> **Interview tip**: Being able to give this "why it is safe to move" argument is what separates a memorised solution from an understood one. Interviewers often ask for it.

## 3Sum: fix one, then two-pointer the rest

Find all unique triplets that sum to zero. Sort first, then for each `i`, run two pointers on the part to its right looking for `-nums[i]`. The hard part is skipping duplicates so each triplet appears once.

```python
def three_sum(nums):
    nums.sort()
    out = []
    for i in range(len(nums) - 2):
        if i > 0 and nums[i] == nums[i - 1]:
            continue                          # same first number as last time
        if nums[i] > 0:
            break                             # three positives cannot sum to 0
        lo, hi = i + 1, len(nums) - 1
        while lo < hi:
            s = nums[i] + nums[lo] + nums[hi]
            if s < 0:
                lo += 1
            elif s > 0:
                hi -= 1
            else:
                out.append([nums[i], nums[lo], nums[hi]])
                lo += 1
                hi -= 1
                while lo < hi and nums[lo] == nums[lo - 1]:
                    lo += 1                   # skip repeated second numbers
    return out

assert three_sum([-1, 0, 1, 2, -1, -4]) == [[-1, -1, 2], [-1, 0, 1]]
assert three_sum([0, 0, 0, 0]) == [[0, 0, 0]]
```

```cpp
vector<vector<int>> threeSum(vector<int>& nums) {
    sort(nums.begin(), nums.end());
    vector<vector<int>> out;
    for (int i = 0; i + 2 < (int)nums.size(); i++) {
        if (i > 0 && nums[i] == nums[i - 1])
            continue;                         // same first number as last time
        if (nums[i] > 0)
            break;                            // three positives cannot sum to 0
        int lo = i + 1, hi = (int)nums.size() - 1;
        while (lo < hi) {
            int s = nums[i] + nums[lo] + nums[hi];
            if (s < 0) {
                lo++;
            } else if (s > 0) {
                hi--;
            } else {
                out.push_back({nums[i], nums[lo], nums[hi]});
                lo++;
                hi--;
                while (lo < hi && nums[lo] == nums[lo - 1])
                    lo++;                     // skip repeated second numbers
            }
        }
    }
    return out;
}
```

```java
class Solution {
    public List<List<Integer>> threeSum(int[] nums) {
        Arrays.sort(nums);
        List<List<Integer>> out = new ArrayList<>();
        for (int i = 0; i + 2 < nums.length; i++) {
            if (i > 0 && nums[i] == nums[i - 1])
                continue;                         // same first number as last time
            if (nums[i] > 0)
                break;                            // three positives cannot sum to 0
            int lo = i + 1, hi = nums.length - 1;
            while (lo < hi) {
                int s = nums[i] + nums[lo] + nums[hi];
                if (s < 0) {
                    lo++;
                } else if (s > 0) {
                    hi--;
                } else {
                    out.add(List.of(nums[i], nums[lo], nums[hi]));
                    lo++;
                    hi--;
                    while (lo < hi && nums[lo] == nums[lo - 1])
                        lo++;                     // skip repeated second numbers
                }
            }
        }
        return out;
    }
}
```

```javascript
function threeSum(nums) {
  nums.sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < nums.length - 2; i++) {
    if (i > 0 && nums[i] === nums[i - 1])
      continue;                         // same first number as last time
    if (nums[i] > 0)
      break;                            // three positives cannot sum to 0
    let lo = i + 1, hi = nums.length - 1;
    while (lo < hi) {
      const s = nums[i] + nums[lo] + nums[hi];
      if (s < 0) {
        lo++;
      } else if (s > 0) {
        hi--;
      } else {
        out.push([nums[i], nums[lo], nums[hi]]);
        lo++;
        hi--;
        while (lo < hi && nums[lo] === nums[lo - 1])
          lo++;                         // skip repeated second numbers
      }
    }
  }
  return out;
}

console.assert(JSON.stringify(threeSum([-1, 0, 1, 2, -1, -4])) === JSON.stringify([[-1, -1, 2], [-1, 0, 1]]));
console.assert(JSON.stringify(threeSum([0, 0, 0, 0])) === JSON.stringify([[0, 0, 0]]));
```

> **Common mistake**: In JavaScript, `nums.sort()` with no comparator sorts numbers as strings, so `[10, 9, -1]` becomes `[-1, 10, 9]`. Always pass `(a, b) => a - b`.

That is O(n²): n choices of `i`, each with an O(n) scan. 4Sum adds one more outer loop, O(n³). (In 4Sum the sums can exceed the 32-bit range, so use `long` in C++ and Java.)

## Container with most water

Pick two lines to hold the most water: width times the shorter height. Start with the widest pair. The shorter line limits the area, and moving the *taller* line inward can only make the width smaller without raising that limit. So always move the shorter one.

```python
def max_area(h):
    left, right, best = 0, len(h) - 1, 0
    while left < right:
        best = max(best, (right - left) * min(h[left], h[right]))
        if h[left] < h[right]:
            left += 1
        else:
            right -= 1
    return best

assert max_area([1, 8, 6, 2, 5, 4, 8, 3, 7]) == 49
```

```cpp
int maxArea(vector<int>& h) {
    int left = 0, right = (int)h.size() - 1, best = 0;
    while (left < right) {
        best = max(best, (right - left) * min(h[left], h[right]));
        if (h[left] < h[right]) {
            left++;
        } else {
            right--;
        }
    }
    return best;
}
```

```java
class Solution {
    public int maxArea(int[] h) {
        int left = 0, right = h.length - 1, best = 0;
        while (left < right) {
            best = Math.max(best, (right - left) * Math.min(h[left], h[right]));
            if (h[left] < h[right]) {
                left++;
            } else {
                right--;
            }
        }
        return best;
    }
}
```

```javascript
function maxArea(h) {
  let left = 0, right = h.length - 1, best = 0;
  while (left < right) {
    best = Math.max(best, (right - left) * Math.min(h[left], h[right]));
    if (h[left] < h[right]) {
      left++;
    } else {
      right--;
    }
  }
  return best;
}

console.assert(maxArea([1, 8, 6, 2, 5, 4, 8, 3, 7]) === 49);
```

## Shape 2: slow and fast, in the same direction

Here one pointer reads every element and the other marks where the next "kept" element should be written. It is how you edit an array in place.

```python
def remove_duplicates(nums):
    """Sorted input. Keep one copy of each value at the front, return how many."""
    if not nums:
        return 0
    write = 1
    for read in range(1, len(nums)):
        if nums[read] != nums[write - 1]:
            nums[write] = nums[read]
            write += 1
    return write

a = [0, 0, 1, 1, 1, 2, 2, 3]
k = remove_duplicates(a)
assert a[:k] == [0, 1, 2, 3]

def move_zeroes(nums):
    write = 0
    for read in range(len(nums)):
        if nums[read] != 0:
            nums[write], nums[read] = nums[read], nums[write]
            write += 1
    return nums

assert move_zeroes([0, 1, 0, 3, 12]) == [1, 3, 12, 0, 0]
```

```cpp
// Sorted input. Keep one copy of each value at the front, return how many.
int removeDuplicates(vector<int>& nums) {
    if (nums.empty()) return 0;
    int write = 1;
    for (int read = 1; read < (int)nums.size(); read++) {
        if (nums[read] != nums[write - 1]) {
            nums[write] = nums[read];
            write++;
        }
    }
    return write;
}

void moveZeroes(vector<int>& nums) {
    int write = 0;
    for (int read = 0; read < (int)nums.size(); read++) {
        if (nums[read] != 0) {
            swap(nums[write], nums[read]);
            write++;
        }
    }
}
```

```java
class Solution {
    // Sorted input. Keep one copy of each value at the front, return how many.
    public int removeDuplicates(int[] nums) {
        if (nums.length == 0) return 0;
        int write = 1;
        for (int read = 1; read < nums.length; read++) {
            if (nums[read] != nums[write - 1]) {
                nums[write] = nums[read];
                write++;
            }
        }
        return write;
    }

    public void moveZeroes(int[] nums) {
        int write = 0;
        for (int read = 0; read < nums.length; read++) {
            if (nums[read] != 0) {
                int t = nums[write]; nums[write] = nums[read]; nums[read] = t;
                write++;
            }
        }
    }
}
```

```javascript
// Sorted input. Keep one copy of each value at the front, return how many.
function removeDuplicates(nums) {
  if (nums.length === 0) return 0;
  let write = 1;
  for (let read = 1; read < nums.length; read++) {
    if (nums[read] !== nums[write - 1]) {
      nums[write] = nums[read];
      write++;
    }
  }
  return write;
}

const a = [0, 0, 1, 1, 1, 2, 2, 3];
const k = removeDuplicates(a);
console.assert(JSON.stringify(a.slice(0, k)) === JSON.stringify([0, 1, 2, 3]));

function moveZeroes(nums) {
  let write = 0;
  for (let read = 0; read < nums.length; read++) {
    if (nums[read] !== 0) {
      [nums[write], nums[read]] = [nums[read], nums[write]];
      write++;
    }
  }
  return nums;
}

console.assert(JSON.stringify(moveZeroes([0, 1, 0, 3, 12])) === JSON.stringify([1, 3, 12, 0, 0]));
```

The invariant to keep in your head: everything before `write` is already the final answer for that part of the array. The linked-list version of this shape, where the fast pointer moves two steps for each one of the slow pointer, gets its own article.

## A harder one: trapping rain water

Water above a bar is limited by the smaller of the tallest bar to its left and the tallest to its right. With two pointers you can avoid storing both arrays: whichever side has the lower bar is the side whose answer is already decided (the other side is known to have something at least as tall), so process it and move inward.

```python
def trap(height):
    left, right = 0, len(height) - 1
    left_max = right_max = water = 0
    while left < right:
        if height[left] < height[right]:
            left_max = max(left_max, height[left])
            water += left_max - height[left]
            left += 1
        else:
            right_max = max(right_max, height[right])
            water += right_max - height[right]
            right -= 1
    return water

assert trap([0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]) == 6
```

```cpp
int trap(vector<int>& height) {
    int left = 0, right = (int)height.size() - 1;
    int leftMax = 0, rightMax = 0, water = 0;
    while (left < right) {
        if (height[left] < height[right]) {
            leftMax = max(leftMax, height[left]);
            water += leftMax - height[left];
            left++;
        } else {
            rightMax = max(rightMax, height[right]);
            water += rightMax - height[right];
            right--;
        }
    }
    return water;
}
```

```java
class Solution {
    public int trap(int[] height) {
        int left = 0, right = height.length - 1;
        int leftMax = 0, rightMax = 0, water = 0;
        while (left < right) {
            if (height[left] < height[right]) {
                leftMax = Math.max(leftMax, height[left]);
                water += leftMax - height[left];
                left++;
            } else {
                rightMax = Math.max(rightMax, height[right]);
                water += rightMax - height[right];
                right--;
            }
        }
        return water;
    }
}
```

```javascript
function trap(height) {
  let left = 0, right = height.length - 1;
  let leftMax = 0, rightMax = 0, water = 0;
  while (left < right) {
    if (height[left] < height[right]) {
      leftMax = Math.max(leftMax, height[left]);
      water += leftMax - height[left];
      left++;
    } else {
      rightMax = Math.max(rightMax, height[right]);
      water += rightMax - height[right];
      right--;
    }
  }
  return water;
}

console.assert(trap([0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]) === 6);
```

## How to spot two pointers

- The input is sorted, or sorting it does not lose anything you need.
- You are looking for a pair or triple with a target sum or difference.
- You need to modify an array in place with O(1) extra space.
- The question is about palindromes (compare from both ends).

## Keep learning

- [Two Sum II on LeetCode](https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/): the base problem; explain out loud why each move is safe.
- [3Sum on LeetCode](https://leetcode.com/problems/3sum/): the duplicate-skipping details are where most attempts go wrong.
- [Trapping Rain Water on LeetCode](https://leetcode.com/problems/trapping-rain-water/): solve it first with two helper arrays, then with two pointers.
- [NeetCode roadmap](https://neetcode.io/roadmap): its two-pointers section lists more practice problems in a sensible order.
