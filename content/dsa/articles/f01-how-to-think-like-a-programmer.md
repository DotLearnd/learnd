---
title: How to think like a programmer
summary: A repeatable six-step routine for turning a problem statement into working code, with one problem worked from start to finish.
level: beginner
minutes: 8
problems: two-sum, missing-number, max-consecutive-ones
---
Most people who get stuck on coding problems are not missing knowledge. They are missing a routine. They read the statement, stare at it, and wait for the answer to arrive. When it does not, they open the solution.

Good problem solvers do something different. They follow the same small set of steps every time, so that even on a problem they have never seen, they always know what to do next. This article gives you that routine and then walks through it on a real problem.

## The routine in one picture

| Step | What you do | What you have at the end |
|---|---|---|
| 1. Restate | Say the problem in your own words | One sentence you understand |
| 2. Examples | Work 2 or 3 small inputs by hand | Inputs and outputs you trust |
| 3. Brute force | Find any correct method, however slow | A baseline and its cost |
| 4. Improve | Find the waste in the brute force and remove it | A faster idea |
| 5. Code | Write it cleanly, in small pieces | A function |
| 6. Test | Run your examples and the edge cases | Confidence |

You will not always need every step. But when you are stuck, the answer is almost always "go back one step".

## Step 1: restate the problem

Read the statement twice. Then close it and write one sentence that says what goes in and what comes out. If you cannot, you do not understand it yet, and no amount of coding will fix that.

While you restate, collect the facts that change the method:

- How big can the input be? A list of 10 items and a list of 100,000 items need different ideas.
- Is the input sorted? Can values be negative? Can there be duplicates?
- What should happen when there is no answer? Return -1, an empty list, throw an error?

> **Interview tip**: In an interview, say your restatement out loud and ask the interviewer to confirm it. It costs ten seconds and it catches the most expensive mistake there is: solving the wrong problem.

## Step 2: work examples by hand

Take a tiny input and solve it yourself, slowly, with pen and paper. Watch what your own brain does. Very often the method you use by hand *is* the algorithm, or close to it.

Pick examples on purpose:

1. A normal case.
2. A tiny case: empty input, one element.
3. A tricky case: duplicates, negatives, all values the same.

## Step 3: get a brute force

A brute force is any method that is obviously correct. It is usually "try every possibility". Do not skip it, for three reasons:

- It proves you understand the problem.
- It gives you something to compare a faster solution against.
- In an interview, a working slow solution scores more than a broken fast one.

Always say its cost: "Two nested loops, so O(n²) time and O(1) extra space."

## Step 4: find the waste

Now look at the brute force and ask: *what work is it repeating?* Most improvements come from one of a handful of moves.

| If the brute force... | Try... |
|---|---|
| searches a list again and again | a hash set or hash map for O(1) lookups |
| recomputes sums of ranges | prefix sums |
| checks every pair in a sorted list | two pointers |
| looks at every window of a list | a sliding window |
| tries every answer from 1 to a big number | binary search on the answer |
| solves the same subproblem many times | memoisation (dynamic programming) |

The rest of these articles teach those moves one at a time.

## Step 5: write the code

Write the code only once you can explain the method in plain words. Then:

- Use names that say what things are: `seen`, `left`, `best`, not `a`, `b`, `x`.
- Handle the edge cases you found in step 2 at the top.
- Keep functions short. If a block needs a comment to explain it, it may want to be its own function.

## Step 6: test like a sceptic

Run the examples from step 2. Then try to break your code: empty input, one element, all equal, the largest values allowed. When a test fails, do not guess. Print the values in the loop and find the first line where reality differs from what you expected.

> **Common mistake**: Changing code at random until the test passes. If you cannot say *why* a fix works, you have not fixed the bug, you have hidden it.

## A full example: two sum

**Problem.** Given a list of numbers and a target, return the positions of two different numbers that add up to the target.

**Restate.** "Find i and j, with i not equal to j, such that `nums[i] + nums[j] == target`." Questions to ask: is there always an answer (yes, here), can I use the same element twice (no), does order matter (no).

**Examples.** `nums = [2, 7, 11, 15], target = 9` gives `[0, 1]`. `nums = [3, 3], target = 6` gives `[0, 1]`, which tells us duplicates matter.

**Brute force.** Try every pair.

```python
def two_sum_brute(nums, target):
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):
            if nums[i] + nums[j] == target:
                return [i, j]
    return []

assert two_sum_brute([2, 7, 11, 15], 9) == [0, 1]
```

```cpp
vector<int> twoSumBrute(vector<int>& nums, int target) {
    int n = nums.size();
    for (int i = 0; i < n; i++) {
        for (int j = i + 1; j < n; j++) {
            if (nums[i] + nums[j] == target) {
                return {i, j};
            }
        }
    }
    return {};
}
```

```java
class Solution {
    public int[] twoSumBrute(int[] nums, int target) {
        int n = nums.length;
        for (int i = 0; i < n; i++) {
            for (int j = i + 1; j < n; j++) {
                if (nums[i] + nums[j] == target) {
                    return new int[]{i, j};
                }
            }
        }
        return new int[0];
    }
}
```

```javascript
function twoSumBrute(nums, target) {
  const n = nums.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (nums[i] + nums[j] === target) {
        return [i, j];
      }
    }
  }
  return [];
}

console.assert(JSON.stringify(twoSumBrute([2, 7, 11, 15], 9)) === "[0,1]");
```

That is O(n²) time. With 100,000 numbers it does about five billion checks.

**Find the waste.** For each `nums[j]`, the inner loop searches every earlier number for `target - nums[j]`. Searching a list again and again is exactly the waste a hash map removes (a `dict` in Python, `unordered_map` in C++, `HashMap` in Java, `Map` in JavaScript): remember each number's position as you go, and look the partner up in O(1).

```python
def two_sum(nums, target):
    seen = {}                      # value -> index where we saw it
    for j, x in enumerate(nums):
        need = target - x
        if need in seen:
            return [seen[need], j]
        seen[x] = j                # store after checking, so we never pair x with itself
    return []

assert two_sum([2, 7, 11, 15], 9) == [0, 1]
assert two_sum([3, 3], 6) == [0, 1]
assert two_sum([3, 2, 4], 6) == [1, 2]
```

```cpp
vector<int> twoSum(vector<int>& nums, int target) {
    unordered_map<int, int> seen;  // value -> index where we saw it
    for (int j = 0; j < (int)nums.size(); j++) {
        int x = nums[j];
        int need = target - x;
        if (seen.count(need)) {
            return {seen[need], j};
        }
        seen[x] = j;               // store after checking, so we never pair x with itself
    }
    return {};
}
```

```java
class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();  // value -> index where we saw it
        for (int j = 0; j < nums.length; j++) {
            int x = nums[j];
            int need = target - x;
            if (seen.containsKey(need)) {
                return new int[]{seen.get(need), j};
            }
            seen.put(x, j);        // store after checking, so we never pair x with itself
        }
        return new int[0];
    }
}
```

```javascript
function twoSum(nums, target) {
  const seen = new Map();          // value -> index where we saw it
  for (let j = 0; j < nums.length; j++) {
    const x = nums[j];
    const need = target - x;
    if (seen.has(need)) {
      return [seen.get(need), j];
    }
    seen.set(x, j);                // store after checking, so we never pair x with itself
  }
  return [];
}

console.assert(JSON.stringify(twoSum([2, 7, 11, 15], 9)) === "[0,1]");
console.assert(JSON.stringify(twoSum([3, 3], 6)) === "[0,1]");
console.assert(JSON.stringify(twoSum([3, 2, 4], 6)) === "[1,2]");
```

One pass, O(n) time, O(n) space. Notice the comment on the line that stores `x`: storing *after* checking is what makes `[3, 3]` work and stops a single `3` from pairing with itself when the target is 6. That detail came straight from the example we chose in step 2.

## What to practise

Use the routine on the easy problems below, even though you could probably guess the answers. The point is to make the steps automatic now, so they are there for you when a problem is hard.

## Keep learning

- [Two Sum on LeetCode](https://leetcode.com/problems/two-sum/): run the routine end to end on the problem from this article.
- [Missing Number on LeetCode](https://leetcode.com/problems/missing-number/): a good one to practise "find the waste" on; there are at least three different fast ideas.
- [NeetCode roadmap](https://neetcode.io/roadmap): a map of problem topics in a sensible order, once the routine feels natural.
- [Video search: how to approach coding interview problems](https://www.youtube.com/results?search_query=how+to+approach+coding+interview+problems): watch someone think out loud through the same steps.
