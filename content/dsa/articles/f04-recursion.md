---
title: Recursion without the headache
summary: How to write a recursive function by trusting it, what the call stack is doing underneath, and how to tell when recursion is the wrong tool.
level: beginner
minutes: 11
problems: sum-of-first-n-numbers-using-recursion, reverse-an-array-using-recursion, fibonacci-number, pow-x-n, subsets
---
A recursive function is a function that solves a problem by calling itself on a smaller version of the same problem. That is the whole idea. What makes it feel hard is trying to trace every call in your head. You do not need to. You need three things and one act of trust.

## The three parts

1. **Base case.** The smallest input, answered directly without recursion. Without it the function never stops.
2. **Smaller problem.** A way to shrink the input so it moves towards the base case.
3. **Combine.** How to build the answer for the full input from the answer to the smaller one.

```python
def total(n):
    """1 + 2 + ... + n"""
    if n == 0:              # base case
        return 0
    return n + total(n - 1)  # smaller problem, then combine

assert total(5) == 15
```

```cpp
// 1 + 2 + ... + n
int total(int n) {
    if (n == 0) {            // base case
        return 0;
    }
    return n + total(n - 1);  // smaller problem, then combine
}
```

```java
class Solution {
    // 1 + 2 + ... + n
    public int total(int n) {
        if (n == 0) {            // base case
            return 0;
        }
        return n + total(n - 1);  // smaller problem, then combine
    }
}
```

```javascript
// 1 + 2 + ... + n
function total(n) {
  if (n === 0) {            // base case
    return 0;
  }
  return n + total(n - 1);  // smaller problem, then combine
}

console.assert(total(5) === 15);
```

## The act of trust

When you write `total(n - 1)`, **assume it already works** and returns the right answer for `n - 1`. Then ask only: "given that, how do I get the answer for n?" Here, add n. Done.

This is the same reasoning as proof by induction. If the base case is right, and each step is right assuming the smaller case is right, the whole thing is right. You never trace more than one level.

## What the computer actually does

Each call gets its own **frame** on the call stack, holding its own copy of `n`. Factorial is the classic example to watch:

```python
def factorial(n):
    if n <= 1:                   # base case
        return 1
    return n * factorial(n - 1)  # wait for the smaller answer, then multiply

assert factorial(4) == 24
```

```cpp
long long factorial(int n) {
    if (n <= 1) {                // base case
        return 1;
    }
    return n * factorial(n - 1);  // wait for the smaller answer, then multiply
}
```

```java
class Solution {
    public long factorial(int n) {
        if (n <= 1) {                // base case
            return 1;
        }
        return n * factorial(n - 1);  // wait for the smaller answer, then multiply
    }
}
```

```javascript
function factorial(n) {
  if (n <= 1) {                // base case
    return 1;
  }
  return n * factorial(n - 1);  // wait for the smaller answer, then multiply
}

console.assert(factorial(4) === 24);
```

:::viz recursion-call-stack

`factorial(4)` waits for `factorial(3)`, which waits for `factorial(2)`, which waits for `factorial(1)`. That last one is the base case and answers 1 straight away. Then the answers come back up the stack: 1, 2, 6, 24.

That has two consequences:

- **Space.** A recursion that goes d levels deep uses O(d) memory for the waiting frames, even if it creates no arrays.
- **Depth limit.** Python stops at about 1000 levels by default with `RecursionError` (you can raise it with `sys.setrecursionlimit`). C++, Java and JavaScript are limited by the size of the stack, usually somewhere in the thousands to tens of thousands of frames, and fail with a crash, a `StackOverflowError` or a `RangeError` respectively. For very deep inputs, rewrite the recursion as a loop.

## Two shapes of recursion

**Linear recursion** makes one call per level, like `total`. It usually has an easy loop equivalent.

**Branching recursion** makes several calls per level, and the number of calls can explode. Fibonacci written directly makes two calls per level:

```python
def fib_slow(n):
    if n < 2:
        return n
    return fib_slow(n - 1) + fib_slow(n - 2)
```

```cpp
long long fibSlow(int n) {
    if (n < 2) {
        return n;
    }
    return fibSlow(n - 1) + fibSlow(n - 2);
}
```

```java
class Solution {
    public long fibSlow(int n) {
        if (n < 2) {
            return n;
        }
        return fibSlow(n - 1) + fibSlow(n - 2);
    }
}
```

```javascript
function fibSlow(n) {
  if (n < 2) {
    return n;
  }
  return fibSlow(n - 1) + fibSlow(n - 2);
}
```

`fib_slow(40)` makes over 300 million calls, because it computes `fib_slow(38)` twice, `fib_slow(37)` three times, and so on. The fix is to remember answers you have already computed, which is called **memoisation**. In Python a decorator does it for you; in the other languages you keep a hash map from `n` to its answer.

```python
from functools import lru_cache

@lru_cache(maxsize=None)    # remember every answer
def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)

assert fib(80) == 23416728348467685
```

```cpp
unordered_map<int, long long> memo;    // remember every answer

long long fib(int n) {
    if (n < 2) {
        return n;
    }
    if (memo.count(n)) return memo[n];
    return memo[n] = fib(n - 1) + fib(n - 2);
}
```

```java
class Solution {
    private final Map<Integer, Long> memo = new HashMap<>();  // remember every answer

    public long fib(int n) {
        if (n < 2) {
            return n;
        }
        if (memo.containsKey(n)) return memo.get(n);
        long ans = fib(n - 1) + fib(n - 2);
        memo.put(n, ans);
        return ans;
    }
}
```

```javascript
const memo = new Map();     // remember every answer

// BigInt (the n suffix), because fib(80) is larger than 2^53 and a Number would lose digits
function fib(n) {
  if (n < 2) {
    return BigInt(n);
  }
  if (memo.has(n)) return memo.get(n);
  const ans = fib(n - 1) + fib(n - 2);
  memo.set(n, ans);
  return ans;
}

console.assert(fib(80) === 23416728348467685n);
```

Now each value is computed once: O(n). That idea is the doorway to dynamic programming.

## Recursion that halves: fast power

Some recursions shrink the input by half, not by one, and that makes them very fast. To compute xⁿ, notice that xⁿ = (x^(n/2))² when n is even.

```python
def power(x, n):
    if n == 0:
        return 1.0
    if n < 0:
        return 1 / power(x, -n)
    half = power(x, n // 2)          # compute once, use twice
    return half * half if n % 2 == 0 else half * half * x

assert power(2.0, 10) == 1024.0
assert abs(power(2.0, -2) - 0.25) < 1e-12
```

```cpp
double power(double x, long long n) {  // long long, so -n cannot overflow when n is INT_MIN
    if (n == 0) {
        return 1.0;
    }
    if (n < 0) {
        return 1 / power(x, -n);
    }
    double half = power(x, n / 2);     // compute once, use twice
    return n % 2 == 0 ? half * half : half * half * x;
}
```

```java
class Solution {
    public double power(double x, long n) {  // long, so -n cannot overflow when n is Integer.MIN_VALUE
        if (n == 0) {
            return 1.0;
        }
        if (n < 0) {
            return 1 / power(x, -n);
        }
        double half = power(x, n / 2);       // compute once, use twice
        return n % 2 == 0 ? half * half : half * half * x;
    }
}
```

```javascript
function power(x, n) {
  if (n === 0) {
    return 1.0;
  }
  if (n < 0) {
    return 1 / power(x, -n);
  }
  const half = power(x, Math.floor(n / 2));  // compute once, use twice
  return n % 2 === 0 ? half * half : half * half * x;
}

console.assert(power(2.0, 10) === 1024.0);
console.assert(Math.abs(power(2.0, -2) - 0.25) < 1e-12);
```

That is O(log n) multiplications instead of n.

> **Common mistake**: Writing `power(x, n / 2) * power(x, n / 2)`. It looks the same, but it makes two calls per level, which brings the cost straight back to O(n). Store the half in a variable.

## Recursion that builds choices

The most important use of recursion in interviews is exploring choices: for each element, include it or leave it out. That is how you generate all subsets, and it is the base of backtracking.

```python
def subsets(nums):
    out, cur = [], []

    def go(i):
        if i == len(nums):          # every element has been decided
            out.append(cur[:])      # copy, because cur keeps changing
            return
        cur.append(nums[i])         # choice 1: take nums[i]
        go(i + 1)
        cur.pop()                   # undo the choice
        go(i + 1)                   # choice 2: skip nums[i]

    go(0)
    return out

assert sorted(subsets([1, 2])) == [[], [1], [1, 2], [2]]
```

```cpp
vector<vector<int>> subsets(vector<int>& nums) {
    vector<vector<int>> out;
    vector<int> cur;

    function<void(int)> go = [&](int i) {
        if (i == (int)nums.size()) {   // every element has been decided
            out.push_back(cur);        // copy, because cur keeps changing
            return;
        }
        cur.push_back(nums[i]);        // choice 1: take nums[i]
        go(i + 1);
        cur.pop_back();                // undo the choice
        go(i + 1);                     // choice 2: skip nums[i]
    };

    go(0);
    return out;
}
```

```java
class Solution {
    public List<List<Integer>> subsets(int[] nums) {
        List<List<Integer>> out = new ArrayList<>();
        go(0, nums, new ArrayList<>(), out);
        return out;
    }

    private void go(int i, int[] nums, List<Integer> cur, List<List<Integer>> out) {
        if (i == nums.length) {           // every element has been decided
            out.add(new ArrayList<>(cur)); // copy, because cur keeps changing
            return;
        }
        cur.add(nums[i]);                 // choice 1: take nums[i]
        go(i + 1, nums, cur, out);
        cur.remove(cur.size() - 1);       // undo the choice
        go(i + 1, nums, cur, out);        // choice 2: skip nums[i]
    }
}
```

```javascript
function subsets(nums) {
  const out = [], cur = [];

  function go(i) {
    if (i === nums.length) {    // every element has been decided
      out.push([...cur]);       // copy, because cur keeps changing
      return;
    }
    cur.push(nums[i]);          // choice 1: take nums[i]
    go(i + 1);
    cur.pop();                  // undo the choice
    go(i + 1);                  // choice 2: skip nums[i]
  }

  go(0);
  return out;
}

console.assert(JSON.stringify(subsets([1, 2])) === JSON.stringify([[1, 2], [1], [2], []]));
```

With n elements there are 2ⁿ subsets, so this is O(2ⁿ · n) including the copies, which is fine for n up to about 20.

## How to debug a recursive function

- Test the base case on its own first.
- Then test the next size up by hand: if `total(0)` is right, is `total(1)` right?
- Add a `depth` parameter and print `n` indented by `depth` spaces to see the shape of the calls.
- If you hit a stack overflow (`RecursionError`, `StackOverflowError`, `RangeError` or a crash), your input is not shrinking towards the base case, or the base case is missing a value (for example, you handle 0 but the input can be negative).

## Keep learning

- [VisuAlgo](https://visualgo.net/en): includes a recursion tree visualiser where you can type your own recursive function and watch the calls branch.
- [Binary exponentiation on cp-algorithms](https://cp-algorithms.com/algebra/binary-exp.html): the fast-power idea in depth, including the loop version and other uses.
- [Subsets on LeetCode](https://leetcode.com/problems/subsets/): practise the take-or-skip recursion from this article.
- [Video search: recursion explained with the call stack](https://www.youtube.com/results?search_query=recursion+explained+call+stack): see the frames pile up and unwind.
