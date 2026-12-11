---
title: Time and space complexity, without the fear
summary: What Big-O actually measures, how to read it off your code in under a minute, and how to use input limits to guess the expected solution.
level: beginner
minutes: 9
problems: count-digits-in-a-number, count-primes-sieve-of-eratosthenes, pow-x-n
---
Big-O notation answers one question: **as the input grows, how fast does the work grow?** It does not tell you the exact running time. It tells you the shape of the curve, which is what decides whether your code finishes in a second or in a week.

## Counting steps, then dropping detail

Take this function:

```python
def total(nums):
    s = 0                 # 1 step
    for x in nums:        # runs n times
        s += x            # 1 step each time
    return s              # 1 step
```

```cpp
long long total(vector<int>& nums) {
    long long s = 0;      // 1 step
    for (int x : nums) {  // runs n times
        s += x;           // 1 step each time
    }
    return s;             // 1 step
}
```

```java
class Solution {
    public long total(int[] nums) {
        long s = 0;           // 1 step
        for (int x : nums) {  // runs n times
            s += x;           // 1 step each time
        }
        return s;             // 1 step
    }
}
```

```javascript
function total(nums) {
  let s = 0;              // 1 step
  for (const x of nums) { // runs n times
    s += x;               // 1 step each time
  }
  return s;               // 1 step
}
```

It does about `n + 2` steps. Big-O keeps only the part that matters when n is huge and drops constant factors, so this is **O(n)**. Doubling the input doubles the work.

Two rules do almost all the work:

1. **Drop constants.** `3n + 7` is O(n). `n/2` is O(n).
2. **Keep the biggest term.** `n² + 100n` is O(n²), because for large n the `n²` swamps everything else.

## The common classes

| Big-O | Name | Typical code | n = 10⁶ feels like |
|---|---|---|---|
| O(1) | constant | hash map lookup, `a[i]` | instant |
| O(log n) | logarithmic | binary search, halving n | instant (about 20 steps) |
| O(n) | linear | one loop over the input | fast |
| O(n log n) | linearithmic | a library sort, merge sort | fast |
| O(n²) | quadratic | a loop inside a loop | far too slow |
| O(2ⁿ) | exponential | trying every subset | hopeless past n of about 25 |
| O(n!) | factorial | trying every ordering | hopeless past n of about 11 |

## Reading Big-O off your code

Look at loops and how far each one runs.

- A loop over the input: O(n).
- A loop inside a loop, both over the input: O(n²).
- Two loops one *after* the other: O(n) + O(n) = O(n).
- A loop where the counter doubles or halves each time: O(log n).

```python
def count_digits(n):
    count = 0
    while n > 0:
        n //= 10          # n shrinks ten times each round
        count += 1
    return max(count, 1)

assert count_digits(12345) == 5
```

```cpp
int countDigits(long long n) {
    int count = 0;
    while (n > 0) {
        n /= 10;          // n shrinks ten times each round
        count++;
    }
    return max(count, 1);
}
```

```java
class Solution {
    public int countDigits(long n) {
        int count = 0;
        while (n > 0) {
            n /= 10;          // n shrinks ten times each round
            count++;
        }
        return Math.max(count, 1);
    }
}
```

```javascript
function countDigits(n) {
  let count = 0;
  while (n > 0) {
    n = Math.floor(n / 10); // n shrinks ten times each round
    count++;
  }
  return Math.max(count, 1);
}

console.assert(countDigits(12345) === 5);
```

`n` loses a digit each round, so the loop runs once per digit: O(log₁₀ n), usually written O(log n).

> **Common mistake**: Forgetting hidden loops. Searching a list (`x in my_list`, `find(v.begin(), v.end(), x)`, `list.contains(x)`, `arr.includes(x)`) is a loop, O(n). Removing the first element (`my_list.pop(0)`, `v.erase(v.begin())`, `arrayList.remove(0)`, `arr.shift()`) shifts every other element, O(n). Building a string with `s = s + "a"` inside a loop copies the whole string each time in all four languages. One innocent line can turn O(n) into O(n²).

## Space complexity

Space complexity counts the **extra** memory your algorithm uses as n grows, not counting the input itself.

- A few variables: O(1).
- A hash map or array that can hold every element: O(n).
- Recursion uses space too: each call waiting on the call stack holds a frame. A recursion that goes n levels deep is O(n) space even if it creates no arrays.

## Best, average and worst case

Interviewers almost always mean the **worst case** unless they say otherwise. Two exceptions are worth knowing:

- Hash map and hash set operations (`dict`/`set`, `unordered_map`/`unordered_set`, `HashMap`/`HashSet`, `Map`/`Set`) are O(1) on *average*. The worst case is worse, when many keys land in the same slot, but with ordinary data that essentially never happens, so we say O(1).
- Appending to a dynamic array (`list.append`, `vector::push_back`, `ArrayList.add`, `Array.prototype.push`) is O(1) *amortised*: now and then the array grows its storage and copies everything, but spread over many appends the cost per append is constant.

## Use the input limits to guess the solution

This is the most useful trick in this article. A rough rule of thumb for simple operations per second: about **10⁸ in C++**, a little less in Java and JavaScript, and about **10⁷ in Python**. Compare that with the limit in the problem:

| Largest n | Aim for |
|---|---|
| up to 10 to 12 | O(n!) or O(2ⁿ · n): try everything |
| up to about 25 | O(2ⁿ): subsets, backtracking |
| up to about 500 | O(n³) |
| up to about 5,000 | O(n²) |
| up to about 10⁶ | O(n log n) or O(n) |
| bigger, like 10⁹ or 10¹⁸ | O(log n) or O(1): maths or binary search |

The table is tuned so the expected solution passes in any of the four languages. So if a problem says `n <= 10^5`, an O(n²) idea is wrong before you write a line, even in C++. That saves you from coding a solution you will have to throw away.

## A worked comparison: counting primes

Count primes below n. The direct way checks each number by trial division up to its square root, which is about O(n√n). The sieve of Eratosthenes instead crosses out multiples of each prime, which costs about O(n log log n), almost linear.

```python
def count_primes(n):
    if n < 3:
        return 0
    is_prime = [True] * n
    is_prime[0] = is_prime[1] = False
    p = 2
    while p * p < n:
        if is_prime[p]:
            # every smaller multiple of p was already crossed out by a smaller prime
            is_prime[p * p::p] = [False] * len(range(p * p, n, p))
        p += 1
    return sum(is_prime)

assert count_primes(10) == 4       # 2, 3, 5, 7
assert count_primes(0) == 0
```

```cpp
int countPrimes(int n) {
    if (n < 3) return 0;
    vector<bool> isPrime(n, true);
    isPrime[0] = isPrime[1] = false;
    long long p = 2;
    while (p * p < n) {
        if (isPrime[p]) {
            // every smaller multiple of p was already crossed out by a smaller prime
            for (long long m = p * p; m < n; m += p) isPrime[m] = false;
        }
        p++;
    }
    return count(isPrime.begin(), isPrime.end(), true);
}
```

```java
class Solution {
    public int countPrimes(int n) {
        if (n < 3) return 0;
        boolean[] isPrime = new boolean[n];
        Arrays.fill(isPrime, true);
        isPrime[0] = isPrime[1] = false;
        long p = 2;
        while (p * p < n) {
            if (isPrime[(int) p]) {
                // every smaller multiple of p was already crossed out by a smaller prime
                for (long m = p * p; m < n; m += p) isPrime[(int) m] = false;
            }
            p++;
        }
        int count = 0;
        for (boolean b : isPrime) if (b) count++;
        return count;
    }
}
```

```javascript
function countPrimes(n) {
  if (n < 3) return 0;
  const isPrime = new Array(n).fill(true);
  isPrime[0] = isPrime[1] = false;
  let p = 2;
  while (p * p < n) {
    if (isPrime[p]) {
      // every smaller multiple of p was already crossed out by a smaller prime
      for (let m = p * p; m < n; m += p) isPrime[m] = false;
    }
    p++;
  }
  return isPrime.filter(Boolean).length;
}

console.assert(countPrimes(10) === 4);  // 2, 3, 5, 7
console.assert(countPrimes(0) === 0);
```

For n = 5,000,000 the trial-division version is slow; the sieve finishes in well under a second in C++ or Java and in about a second in Python. Same answer, different growth.

## Saying it in an interview

State both costs and what drives them: "This is O(n log n) time because of the sort, and O(n) extra space for the hash map." If you can trade one for the other, say so; that shows you understand the choice rather than just the code.

## Keep learning

- [Video search: Big-O notation explained](https://www.youtube.com/results?search_query=big+o+notation+explained): a few different teachers walking through the same ideas, pick the one that clicks.
- [Sieve of Eratosthenes on cp-algorithms](https://cp-algorithms.com/algebra/sieve-of-eratosthenes.html): the sieve in depth, including why it runs in O(n log log n) and faster variants.
- [C++ containers library on cppreference](https://en.cppreference.com/w/cpp/container): every standard container with the complexity of each operation spelled out, a habit worth copying in any language.
