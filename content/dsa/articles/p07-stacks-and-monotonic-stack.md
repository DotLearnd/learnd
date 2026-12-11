---
title: Stacks and the monotonic stack
summary: When the most recent unfinished thing is what matters, use a stack; when you need the next greater or smaller element, keep that stack sorted.
level: intermediate
minutes: 14
problems: valid-parentheses, min-stack, evaluate-reverse-polish-notation, next-greater-element-i, daily-temperatures, online-stock-span, largest-rectangle-in-histogram, sum-of-subarray-minimums, remove-k-digits, asteroid-collision
---
A stack is last in, first out. Every language gives you one with O(1) push, pop and peek:

| Language | Stack | Push | Pop | Peek |
|---|---|---|---|---|
| Python | `list` | `append(x)` | `pop()` | `s[-1]` |
| C++ | `vector` (or `stack`) | `push_back(x)` | `pop_back()` | `back()` |
| Java | `ArrayDeque` | `push(x)` | `pop()` | `peek()` |
| JavaScript | `Array` | `push(x)` | `pop()` | `s.at(-1)` |

In Java, prefer `ArrayDeque` over the old `Stack` class, which is synchronised and slower.

Reach for a stack when **the most recently opened thing is the next one that must be closed or resolved**: brackets, function calls, undo history, expressions.

## Matching brackets

Push each opening bracket. Each closing bracket must match the top of the stack.

```python
def is_valid(s):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for ch in s:
        if ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
        else:
            stack.append(ch)
    return not stack            # anything left open is an error

assert is_valid("([]{})")
assert not is_valid("(]")
assert not is_valid("((")
```

```cpp
bool is_valid(const string& s) {
    unordered_map<char, char> pairs = {{')', '('}, {']', '['}, {'}', '{'}};
    vector<char> stack;
    for (char ch : s) {
        if (pairs.count(ch)) {
            if (stack.empty() || stack.back() != pairs[ch])
                return false;
            stack.pop_back();
        } else {
            stack.push_back(ch);
        }
    }
    return stack.empty();       // anything left open is an error
}
```

```java
class Solution {
    boolean isValid(String s) {
        Map<Character, Character> pairs = Map.of(')', '(', ']', '[', '}', '{');
        Deque<Character> stack = new ArrayDeque<>();
        for (char ch : s.toCharArray()) {
            if (pairs.containsKey(ch)) {
                if (stack.isEmpty() || !stack.pop().equals(pairs.get(ch)))
                    return false;
            } else {
                stack.push(ch);
            }
        }
        return stack.isEmpty();     // anything left open is an error
    }
}
```

```javascript
function isValid(s) {
    const pairs = { ")": "(", "]": "[", "}": "{" };
    const stack = [];
    for (const ch of s) {
        if (ch in pairs) {
            if (stack.length === 0 || stack.pop() !== pairs[ch])
                return false;
        } else {
            stack.push(ch);
        }
    }
    return stack.length === 0;  // anything left open is an error
}

console.assert(isValid("([]{})"));
console.assert(!isValid("(]"));
console.assert(!isValid("(("));
```

## A stack that knows its minimum

To return the minimum in O(1), store with each item the minimum of the stack *at the time it was pushed*. Popping then automatically restores the old minimum.

```python
class MinStack:
    def __init__(self):
        self.s = []                     # (value, min so far)
    def push(self, x):
        self.s.append((x, min(x, self.s[-1][1]) if self.s else x))
    def pop(self):
        self.s.pop()
    def top(self):
        return self.s[-1][0]
    def getMin(self):
        return self.s[-1][1]

m = MinStack()
for x in (5, 2, 7):
    m.push(x)
assert m.getMin() == 2
m.pop(); m.pop()
assert m.getMin() == 5
```

```cpp
class MinStack {
    vector<pair<int, int>> s;           // (value, min so far)
public:
    void push(int x) {
        s.push_back({x, s.empty() ? x : min(x, s.back().second)});
    }
    void pop() { s.pop_back(); }
    int top() { return s.back().first; }
    int getMin() { return s.back().second; }
};
```

```java
class MinStack {
    private final Deque<int[]> s = new ArrayDeque<>();   // {value, min so far}
    public void push(int x) {
        s.push(new int[]{x, s.isEmpty() ? x : Math.min(x, s.peek()[1])});
    }
    public void pop() { s.pop(); }
    public int top() { return s.peek()[0]; }
    public int getMin() { return s.peek()[1]; }
}
```

```javascript
class MinStack {
    constructor() {
        this.s = [];                    // [value, min so far]
    }
    push(x) {
        this.s.push([x, this.s.length ? Math.min(x, this.s.at(-1)[1]) : x]);
    }
    pop() { this.s.pop(); }
    top() { return this.s.at(-1)[0]; }
    getMin() { return this.s.at(-1)[1]; }
}

const m = new MinStack();
for (const x of [5, 2, 7]) m.push(x);
console.assert(m.getMin() === 2);
m.pop(); m.pop();
console.assert(m.getMin() === 5);
```

## The monotonic stack

**Problem.** For each element, find the next element to its right that is greater. The brute force scans right from each element: O(n²).

Walk left to right and keep a stack of indices **still waiting** for their next greater element. Their values are in decreasing order from bottom to top (if a bigger one had come along, it would already have answered the smaller ones). When a new value arrives, it is the answer for every waiting element smaller than it. Pop those and record it.

```python
def next_greater(nums):
    ans = [-1] * len(nums)
    stack = []                              # indices, values decreasing
    for i, x in enumerate(nums):
        while stack and nums[stack[-1]] < x:
            ans[stack.pop()] = x
        stack.append(i)
    return ans

assert next_greater([2, 1, 2, 4, 3]) == [4, 2, 4, -1, -1]
```

```cpp
vector<int> next_greater(const vector<int>& nums) {
    vector<int> ans(nums.size(), -1);
    vector<int> stack;                      // indices, values decreasing
    for (int i = 0; i < (int)nums.size(); i++) {
        int x = nums[i];
        while (!stack.empty() && nums[stack.back()] < x) {
            ans[stack.back()] = x;
            stack.pop_back();
        }
        stack.push_back(i);
    }
    return ans;
}
```

```java
class Solution {
    int[] nextGreater(int[] nums) {
        int[] ans = new int[nums.length];
        Arrays.fill(ans, -1);
        Deque<Integer> stack = new ArrayDeque<>();   // indices, values decreasing
        for (int i = 0; i < nums.length; i++) {
            int x = nums[i];
            while (!stack.isEmpty() && nums[stack.peek()] < x) {
                ans[stack.pop()] = x;
            }
            stack.push(i);
        }
        return ans;
    }
}
```

```javascript
function nextGreater(nums) {
    const ans = new Array(nums.length).fill(-1);
    const stack = [];                       // indices, values decreasing
    for (let i = 0; i < nums.length; i++) {
        const x = nums[i];
        while (stack.length && nums[stack.at(-1)] < x) {
            ans[stack.pop()] = x;
        }
        stack.push(i);
    }
    return ans;
}

console.assert(JSON.stringify(nextGreater([2, 1, 2, 4, 3])) === "[4,2,4,-1,-1]");
```

:::viz monotonic-stack

Each index is pushed once and popped at most once, so the whole thing is O(n), despite the `while` inside the `for`.

> **Key idea**: "Next greater" uses a decreasing stack and pops while the new value is bigger. "Next smaller" uses an increasing stack and pops while the new value is smaller. "Previous greater or smaller" is the same with the scan run from right to left, or by reading the stack top before pushing.

### Variations

- **Daily temperatures**: store the distance `i - j` instead of the value.
- **Circular array** (next greater element II): loop over the indices twice, using `i % n`, and push only during the first pass.
- **Stock span**: the span is the distance to the previous greater price, so keep a decreasing stack of `(price, span)` pairs and add up the spans you pop.

## Largest rectangle in a histogram

Every bar could be the shortest bar of the best rectangle. If it is, the rectangle stretches left and right until it hits a shorter bar. So for every bar we need the previous smaller and the next smaller bar, and one increasing stack gives both. When a bar is popped, the bar that pops it is its next smaller, and the bar below it on the stack is its previous smaller.

```python
def largest_rectangle(heights):
    stack = []                       # indices, heights increasing
    best = 0
    for i, h in enumerate(heights + [0]):      # the 0 pops everything at the end
        while stack and heights[stack[-1]] > h:
            height = heights[stack.pop()]
            left = stack[-1] if stack else -1   # previous smaller bar
            best = max(best, height * (i - left - 1))
        stack.append(i)
    return best

assert largest_rectangle([2, 1, 5, 6, 2, 3]) == 10
assert largest_rectangle([2, 4]) == 4
```

```cpp
int largest_rectangle(const vector<int>& heights) {
    int n = heights.size();
    vector<int> stack;               // indices, heights increasing
    int best = 0;
    for (int i = 0; i <= n; i++) {
        int h = i < n ? heights[i] : 0;        // the 0 pops everything at the end
        while (!stack.empty() && heights[stack.back()] > h) {
            int height = heights[stack.back()];
            stack.pop_back();
            int left = stack.empty() ? -1 : stack.back();   // previous smaller bar
            best = max(best, height * (i - left - 1));
        }
        stack.push_back(i);
    }
    return best;
}
```

```java
class Solution {
    int largestRectangle(int[] heights) {
        int n = heights.length;
        Deque<Integer> stack = new ArrayDeque<>();   // indices, heights increasing
        int best = 0;
        for (int i = 0; i <= n; i++) {
            int h = i < n ? heights[i] : 0;        // the 0 pops everything at the end
            while (!stack.isEmpty() && heights[stack.peek()] > h) {
                int height = heights[stack.pop()];
                int left = stack.isEmpty() ? -1 : stack.peek();   // previous smaller bar
                best = Math.max(best, height * (i - left - 1));
            }
            stack.push(i);
        }
        return best;
    }
}
```

```javascript
function largestRectangle(heights) {
    const n = heights.length;
    const stack = [];                // indices, heights increasing
    let best = 0;
    for (let i = 0; i <= n; i++) {
        const h = i < n ? heights[i] : 0;      // the 0 pops everything at the end
        while (stack.length && heights[stack.at(-1)] > h) {
            const height = heights[stack.pop()];
            const left = stack.length ? stack.at(-1) : -1;   // previous smaller bar
            best = Math.max(best, height * (i - left - 1));
        }
        stack.push(i);
    }
    return best;
}

console.assert(largestRectangle([2, 1, 5, 6, 2, 3]) === 10);
console.assert(largestRectangle([2, 4]) === 4);
```

"Maximal rectangle" in a 0/1 grid runs this once per row, treating each row as the base of a histogram of column heights.

## Contribution counting: sum of subarray minimums

Sum the minimum of every subarray. Instead of looking at subarrays one by one, ask for each element: **in how many subarrays is it the minimum?** If there are `L` choices for the left end (up to the previous smaller element) and `R` choices for the right end (up to the next smaller), it contributes `value * L * R`.

```python
def sum_subarray_mins(arr):
    n = len(arr)
    left, right = [0] * n, [0] * n
    stack = []
    for i in range(n):                      # previous strictly smaller
        while stack and arr[stack[-1]] >= arr[i]:
            stack.pop()
        left[i] = i - (stack[-1] if stack else -1)
        stack.append(i)
    stack = []
    for i in range(n - 1, -1, -1):          # next smaller or equal
        while stack and arr[stack[-1]] > arr[i]:
            stack.pop()
        right[i] = (stack[-1] if stack else n) - i
        stack.append(i)
    return sum(a * l * r for a, l, r in zip(arr, left, right)) % (10**9 + 7)

assert sum_subarray_mins([3, 1, 2, 4]) == 17
```

```cpp
int sum_subarray_mins(const vector<int>& arr) {
    const long long MOD = 1'000'000'007;
    int n = arr.size();
    vector<long long> left(n), right(n);
    vector<int> stack;
    for (int i = 0; i < n; i++) {           // previous strictly smaller
        while (!stack.empty() && arr[stack.back()] >= arr[i])
            stack.pop_back();
        left[i] = i - (stack.empty() ? -1 : stack.back());
        stack.push_back(i);
    }
    stack.clear();
    for (int i = n - 1; i >= 0; i--) {      // next smaller or equal
        while (!stack.empty() && arr[stack.back()] > arr[i])
            stack.pop_back();
        right[i] = (stack.empty() ? n : stack.back()) - i;
        stack.push_back(i);
    }
    long long total = 0;
    for (int i = 0; i < n; i++)
        total = (total + arr[i] * left[i] % MOD * right[i]) % MOD;
    return total;
}
```

```java
class Solution {
    int sumSubarrayMins(int[] arr) {
        final long MOD = 1_000_000_007;
        int n = arr.length;
        long[] left = new long[n], right = new long[n];
        Deque<Integer> stack = new ArrayDeque<>();
        for (int i = 0; i < n; i++) {           // previous strictly smaller
            while (!stack.isEmpty() && arr[stack.peek()] >= arr[i])
                stack.pop();
            left[i] = i - (stack.isEmpty() ? -1 : stack.peek());
            stack.push(i);
        }
        stack.clear();
        for (int i = n - 1; i >= 0; i--) {      // next smaller or equal
            while (!stack.isEmpty() && arr[stack.peek()] > arr[i])
                stack.pop();
            right[i] = (stack.isEmpty() ? n : stack.peek()) - i;
            stack.push(i);
        }
        long total = 0;
        for (int i = 0; i < n; i++)
            total = (total + arr[i] * left[i] % MOD * right[i]) % MOD;
        return (int) total;
    }
}
```

```javascript
function sumSubarrayMins(arr) {
    const MOD = 1_000_000_007n;
    const n = arr.length;
    const left = new Array(n).fill(0), right = new Array(n).fill(0);
    let stack = [];
    for (let i = 0; i < n; i++) {           // previous strictly smaller
        while (stack.length && arr[stack.at(-1)] >= arr[i])
            stack.pop();
        left[i] = i - (stack.length ? stack.at(-1) : -1);
        stack.push(i);
    }
    stack = [];
    for (let i = n - 1; i >= 0; i--) {      // next smaller or equal
        while (stack.length && arr[stack.at(-1)] > arr[i])
            stack.pop();
        right[i] = (stack.length ? stack.at(-1) : n) - i;
        stack.push(i);
    }
    let total = 0n;                         // BigInt: the products can pass 2^53
    for (let i = 0; i < n; i++)
        total = (total + BigInt(arr[i]) * BigInt(left[i]) * BigInt(right[i])) % MOD;
    return Number(total);
}

console.assert(sumSubarrayMins([3, 1, 2, 4]) === 17);
```

The products `value * L * R` can be large, so take the remainder as you go and use 64-bit integers (`long long`, `long`) in C++ and Java. In JavaScript a plain number is only exact up to 2^53, so the sum above uses `BigInt`.

> **Common mistake**: Using a strict comparison on both sides. With equal values, a subarray would then be counted once for each equal minimum. One side strict and the other non-strict breaks the tie, so each subarray is counted exactly once.

## Greedy with a stack: remove k digits

To make the smallest number after removing k digits, you want small digits as far left as possible. Walk the digits; while the previous kept digit is bigger than the current one and you still have removals left, drop it. That is an increasing monotonic stack used greedily.

```python
def remove_k_digits(num, k):
    stack = []
    for d in num:
        while k and stack and stack[-1] > d:
            stack.pop()
            k -= 1
        stack.append(d)
    stack = stack[:len(stack) - k]          # still have removals: drop from the end
    return "".join(stack).lstrip("0") or "0"

assert remove_k_digits("1432219", 3) == "1219"
assert remove_k_digits("10200", 1) == "200"
assert remove_k_digits("10", 2) == "0"
```

```cpp
string remove_k_digits(const string& num, int k) {
    string stack;
    for (char d : num) {
        while (k && !stack.empty() && stack.back() > d) {
            stack.pop_back();
            k--;
        }
        stack.push_back(d);
    }
    stack.resize(stack.size() - k);         // still have removals: drop from the end
    size_t first = stack.find_first_not_of('0');
    return first == string::npos ? "0" : stack.substr(first);
}
```

```java
class Solution {
    String removeKdigits(String num, int k) {
        StringBuilder stack = new StringBuilder();
        for (char d : num.toCharArray()) {
            while (k > 0 && stack.length() > 0 && stack.charAt(stack.length() - 1) > d) {
                stack.deleteCharAt(stack.length() - 1);
                k--;
            }
            stack.append(d);
        }
        stack.setLength(stack.length() - k);    // still have removals: drop from the end
        int first = 0;
        while (first < stack.length() && stack.charAt(first) == '0') first++;
        return first == stack.length() ? "0" : stack.substring(first);
    }
}
```

```javascript
function removeKDigits(num, k) {
    const stack = [];
    for (const d of num) {
        while (k && stack.length && stack.at(-1) > d) {
            stack.pop();
            k--;
        }
        stack.push(d);
    }
    stack.length -= k;                      // still have removals: drop from the end
    return stack.join("").replace(/^0+/, "") || "0";
}

console.assert(removeKDigits("1432219", 3) === "1219");
console.assert(removeKDigits("10200", 1) === "200");
console.assert(removeKDigits("10", 2) === "0");
```

Comparing digit characters directly works in every language because the characters "0" to "9" are in order.

## Keep learning

- [Daily temperatures on LeetCode](https://leetcode.com/problems/daily-temperatures/): the cleanest practice problem for a next-greater stack.
- [Largest rectangle in histogram on LeetCode](https://leetcode.com/problems/largest-rectangle-in-histogram/): the classic hard monotonic stack problem; try it without looking back.
- [Video walkthroughs of the monotonic stack](https://www.youtube.com/results?search_query=monotonic+stack+next+greater+element): watch the stack grow and shrink on real examples.
- [NeetCode roadmap](https://neetcode.io/roadmap): the Stack section lists more problems in a sensible order.
