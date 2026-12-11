---
title: Bit manipulation
summary: The six operators, the handful of tricks interviews reuse, XOR for finding the odd one out, counting bits, and subsets as bitmasks.
level: intermediate
minutes: 13
problems: bitwise-operators-and-tricks, power-of-two, number-of-1-bits, counting-bits, reverse-bits, minimum-bit-flips-to-convert-number, single-number, single-number-ii, single-number-iii, bitwise-and-of-numbers-range, xor-of-numbers-in-a-range-l-to-r, subsets, count-subarrays-with-xor-k
---
Every integer is a row of bits, and the bitwise operators work on all of them at once. Bit problems look like magic until you know about eight tricks. After that, most of them are one or two lines.

## The operators

| Operator | Name | What it does |
| --- | --- | --- |
| `a & b` | AND | 1 where both are 1 |
| `a \| b` | OR | 1 where either is 1 |
| `a ^ b` | XOR | 1 where they differ |
| `~a` | NOT | flips every bit, so `~a == -a - 1` |
| `a << k` | left shift | multiplies by 2 to the k |
| `a >> k` | right shift | floor-divides by 2 to the k |

To see the bits: `bin(x)` in Python, `bitset<8>(x).to_string()` in C++, `Integer.toBinaryString(x)` in Java, `x.toString(2)` in JavaScript. To count the ones: `x.bit_count()` (Python 3.10+), `__builtin_popcount(x)` in C++ (or `std::popcount` in C++20), `Integer.bitCount(x)` in Java. JavaScript has no built-in, so you write the loop shown further down.

```python
assert bin(13) == "0b1101"
assert 13 & 6 == 4 and 13 | 6 == 15 and 13 ^ 6 == 11
assert 13 << 1 == 26 and 13 >> 1 == 6
assert ~13 == -14
```

```cpp
void operatorsDemo() {
    assert(bitset<4>(13).to_string() == "1101");
    assert((13 & 6) == 4 && (13 | 6) == 15 && (13 ^ 6) == 11);
    assert((13 << 1) == 26 && (13 >> 1) == 6);
    assert(~13 == -14);
}
```

```java
class Solution {
    // Java checks assert statements only when run with java -ea
    void operatorsDemo() {
        assert Integer.toBinaryString(13).equals("1101");
        assert (13 & 6) == 4 && (13 | 6) == 15 && (13 ^ 6) == 11;
        assert (13 << 1) == 26 && (13 >> 1) == 6;
        assert ~13 == -14;
    }
}
```

```javascript
console.assert((13).toString(2) === "1101");
console.assert((13 & 6) === 4 && (13 | 6) === 15 && (13 ^ 6) === 11);
console.assert(13 << 1 === 26 && 13 >> 1 === 6);
console.assert(~13 === -14);
```

> **Note**: In C++, Java and JavaScript, `&`, `|` and `^` bind more loosely than `==`, so `13 & 6 == 4` means `13 & (6 == 4)`. Python is the other way round. Always put brackets around a bitwise expression before comparing it, and your code reads the same in every language.

> **Note on width**: Python integers have no fixed width, so negative numbers behave as if they had infinitely many leading ones; when a problem says "32-bit", mask with `& 0xFFFFFFFF`. C++ `int` and Java `int` are 32 bits (use `long long` or `long` for 64). JavaScript numbers are 64-bit floats, but every bitwise operator first turns them into 32-bit signed integers, so `1 << 31` is negative there. Java and JavaScript have `>>>` for a right shift that fills with zeros; in C++ shift an `unsigned` value to get that.

## The tricks worth memorising

```python
def get_bit(x, i):   return (x >> i) & 1
def set_bit(x, i):   return x | (1 << i)
def clear_bit(x, i): return x & ~(1 << i)
def flip_bit(x, i):  return x ^ (1 << i)

x = 0b1010
assert get_bit(x, 1) == 1 and get_bit(x, 0) == 0
assert set_bit(x, 0) == 0b1011
assert clear_bit(x, 3) == 0b0010
assert flip_bit(x, 2) == 0b1110

# x & (x - 1) clears the lowest set bit
assert 0b1011000 & (0b1011000 - 1) == 0b1010000
# x & -x keeps only the lowest set bit
assert 0b1011000 & -0b1011000 == 0b1000

def is_power_of_two(n):
    return n > 0 and n & (n - 1) == 0

assert is_power_of_two(64) and not is_power_of_two(96)
```

```cpp
int getBit(int x, int i)   { return (x >> i) & 1; }
int setBit(int x, int i)   { return x | (1 << i); }
int clearBit(int x, int i) { return x & ~(1 << i); }
int flipBit(int x, int i)  { return x ^ (1 << i); }

// x & (x - 1) clears the lowest set bit:  0b1011000 -> 0b1010000
// x & -x keeps only the lowest set bit:    0b1011000 -> 0b0001000

bool isPowerOfTwo(int n) {
    return n > 0 && (n & (n - 1)) == 0;
}
```

```java
class Solution {
    int getBit(int x, int i)   { return (x >> i) & 1; }
    int setBit(int x, int i)   { return x | (1 << i); }
    int clearBit(int x, int i) { return x & ~(1 << i); }
    int flipBit(int x, int i)  { return x ^ (1 << i); }

    // x & (x - 1) clears the lowest set bit:  0b1011000 -> 0b1010000
    // x & -x keeps only the lowest set bit:    0b1011000 -> 0b0001000

    boolean isPowerOfTwo(int n) {
        return n > 0 && (n & (n - 1)) == 0;
    }
}
```

```javascript
const getBit = (x, i) => (x >> i) & 1;
const setBit = (x, i) => x | (1 << i);
const clearBit = (x, i) => x & ~(1 << i);
const flipBit = (x, i) => x ^ (1 << i);

const x = 0b1010;
console.assert(getBit(x, 1) === 1 && getBit(x, 0) === 0);
console.assert(setBit(x, 0) === 0b1011);
console.assert(clearBit(x, 3) === 0b0010);
console.assert(flipBit(x, 2) === 0b1110);

// x & (x - 1) clears the lowest set bit
console.assert((0b1011000 & (0b1011000 - 1)) === 0b1010000);
// x & -x keeps only the lowest set bit
console.assert((0b1011000 & -0b1011000) === 0b1000);

function isPowerOfTwo(n) {
  return n > 0 && (n & (n - 1)) === 0;
}

console.assert(isPowerOfTwo(64) && !isPowerOfTwo(96));
```

**Why `x & (x - 1)` works:** subtracting 1 turns the lowest 1 into 0 and every 0 below it into 1. AND with the original keeps everything above and zeroes the rest. A power of two has exactly one set bit, so this leaves zero.

**Why `x & -x` works:** in two's complement, `-x` is `~x + 1`. Flipping every bit and adding one carries up to exactly the lowest set bit of `x`, so that bit is the only one `x` and `-x` share.

## Counting bits

Clearing the lowest set bit until the number is zero counts the ones in as many steps as there are ones (Brian Kernighan's method).

```python
def count_ones(n):
    c = 0
    while n:
        n &= n - 1
        c += 1
    return c

assert count_ones(0b1011) == 3

def counting_bits(n):
    # ones(i) = ones(i >> 1) + last bit of i
    dp = [0] * (n + 1)
    for i in range(1, n + 1):
        dp[i] = dp[i >> 1] + (i & 1)
    return dp

assert counting_bits(5) == [0, 1, 1, 2, 1, 2]

def min_bit_flips(a, b):
    return count_ones(a ^ b)        # the bits that differ

assert min_bit_flips(10, 7) == 3
```

```cpp
int countOnes(unsigned n) {  // unsigned, so a negative input also ends
    int c = 0;
    while (n) {
        n &= n - 1;
        c++;
    }
    return c;
}

vector<int> countingBits(int n) {
    // ones(i) = ones(i >> 1) + last bit of i
    vector<int> dp(n + 1, 0);
    for (int i = 1; i <= n; i++) {
        dp[i] = dp[i >> 1] + (i & 1);
    }
    return dp;
}

int minBitFlips(int a, int b) {
    return countOnes(a ^ b);  // the bits that differ
}
```

```java
class Solution {
    int countOnes(int n) {
        int c = 0;
        while (n != 0) {
            n &= n - 1;
            c++;
        }
        return c;
    }

    int[] countingBits(int n) {
        // ones(i) = ones(i >> 1) + last bit of i
        int[] dp = new int[n + 1];
        for (int i = 1; i <= n; i++) {
            dp[i] = dp[i >> 1] + (i & 1);
        }
        return dp;
    }

    int minBitFlips(int a, int b) {
        return countOnes(a ^ b);  // the bits that differ
    }
}
```

```javascript
function countOnes(n) {
  let c = 0;
  while (n !== 0) {
    n &= n - 1;
    c++;
  }
  return c;
}

console.assert(countOnes(0b1011) === 3);

function countingBits(n) {
  // ones(i) = ones(i >> 1) + last bit of i
  const dp = new Array(n + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    dp[i] = dp[i >> 1] + (i & 1);
  }
  return dp;
}

console.assert(countingBits(5).join() === [0, 1, 1, 2, 1, 2].join());

function minBitFlips(a, b) {
  return countOnes(a ^ b); // the bits that differ
}

console.assert(minBitFlips(10, 7) === 3);
```

## XOR finds the odd one out

XOR has three properties that do all the work: `a ^ a == 0`, `a ^ 0 == a`, and order does not matter. So XOR-ing a list cancels every pair and leaves the item that appears once.

```python
from functools import reduce
from operator import xor

def single_number(nums):
    return reduce(xor, nums)

assert single_number([4, 1, 2, 1, 2]) == 4
```

```cpp
int singleNumber(const vector<int>& nums) {
    int result = 0;
    for (int x : nums) {
        result ^= x;
    }
    return result;
}
```

```java
class Solution {
    int singleNumber(int[] nums) {
        int result = 0;
        for (int x : nums) {
            result ^= x;
        }
        return result;
    }
}
```

```javascript
function singleNumber(nums) {
  return nums.reduce((a, b) => a ^ b, 0);
}

console.assert(singleNumber([4, 1, 2, 1, 2]) === 4);
```

**Two numbers appear once** (single number III). XOR everything to get `a ^ b`. It is not zero, so some bit differs between `a` and `b`. Split all numbers by that bit; each group then has one of them, and XOR-ing each group finds it.

```python
def two_singles(nums):
    both = reduce(xor, nums)
    low = both & -both
    a = 0
    for x in nums:
        if x & low:
            a ^= x
    return sorted([a, both ^ a])

assert two_singles([1, 2, 1, 3, 2, 5]) == [3, 5]
```

```cpp
vector<int> twoSingles(const vector<int>& nums) {
    int both = 0;
    for (int x : nums) both ^= x;
    unsigned low = both & -(unsigned)both;  // unsigned avoids overflow when both is INT_MIN
    int a = 0;
    for (int x : nums) {
        if (x & low) {
            a ^= x;
        }
    }
    vector<int> result = {a, both ^ a};
    sort(result.begin(), result.end());
    return result;
}
```

```java
class Solution {
    int[] twoSingles(int[] nums) {
        int both = 0;
        for (int x : nums) both ^= x;
        int low = both & -both;
        int a = 0;
        for (int x : nums) {
            if ((x & low) != 0) {
                a ^= x;
            }
        }
        int[] result = {a, both ^ a};
        Arrays.sort(result);
        return result;
    }
}
```

```javascript
function twoSingles(nums) {
  const both = nums.reduce((p, q) => p ^ q, 0);
  const low = both & -both;
  let a = 0;
  for (const x of nums) {
    if (x & low) {
      a ^= x;
    }
  }
  return [a, both ^ a].sort((p, q) => p - q);
}

console.assert(twoSingles([1, 2, 1, 3, 2, 5]).join() === [3, 5].join());
```

**Every number appears three times except one** (single number II). Count, for each bit position, how many numbers have it set. Where the count is not a multiple of 3, the single number has that bit.

```python
def single_among_triples(nums):
    result = 0
    for b in range(32):
        if sum((x >> b) & 1 for x in nums) % 3:
            result |= 1 << b
    if result >= 1 << 31:            # turn a 32-bit pattern back into a negative number
        result -= 1 << 32
    return result

assert single_among_triples([2, 2, 3, 2]) == 3
assert single_among_triples([-2, -2, 1, 1, 4, 1, 4, 4, -4, -2]) == -4
```

```cpp
int singleAmongTriples(const vector<int>& nums) {
    unsigned result = 0;  // build the 32-bit pattern unsigned, then read it as int
    for (int b = 0; b < 32; b++) {
        int ones = 0;
        for (int x : nums) ones += ((unsigned)x >> b) & 1;
        if (ones % 3) {
            result |= 1u << b;
        }
    }
    return (int)result;
}
```

```java
class Solution {
    int singleAmongTriples(int[] nums) {
        int result = 0;  // a Java int is already 32-bit two's complement, so bit 31 makes it negative
        for (int b = 0; b < 32; b++) {
            int ones = 0;
            for (int x : nums) ones += (x >> b) & 1;
            if (ones % 3 != 0) {
                result |= 1 << b;
            }
        }
        return result;
    }
}
```

```javascript
function singleAmongTriples(nums) {
  let result = 0; // bitwise ops are 32-bit in JS, so bit 31 makes it negative by itself
  for (let b = 0; b < 32; b++) {
    let ones = 0;
    for (const x of nums) ones += (x >> b) & 1;
    if (ones % 3) {
      result |= 1 << b;
    }
  }
  return result;
}

console.assert(singleAmongTriples([2, 2, 3, 2]) === 3);
console.assert(singleAmongTriples([-2, -2, 1, 1, 4, 1, 4, 4, -4, -2]) === -4);
```

Only Python needs the last correction step: its integers never overflow into the sign bit, so a set bit 31 has to be turned into a negative number by hand.

## XOR of a range

XOR from 0 to n follows a cycle of four, which gives O(1) answers. XOR from L to R is then `f(R) ^ f(L - 1)`, the same idea as prefix sums.

```python
def xor_upto(n):
    return [n, 1, n + 1, 0][n % 4]

def xor_range(l, r):
    return xor_upto(r) ^ xor_upto(l - 1)

assert xor_range(3, 9) == reduce(xor, range(3, 10))
assert all(xor_upto(n) == reduce(xor, range(n + 1)) for n in range(50))
```

```cpp
int xorUpto(int n) {
    if (n < 0) return 0;  // empty range; C++ % keeps the sign, so guard it
    int table[4] = {n, 1, n + 1, 0};
    return table[n % 4];
}

int xorRange(int l, int r) {
    return xorUpto(r) ^ xorUpto(l - 1);
}
```

```java
class Solution {
    int xorUpto(int n) {
        if (n < 0) return 0;  // empty range; Java % keeps the sign, so guard it
        int[] table = {n, 1, n + 1, 0};
        return table[n % 4];
    }

    int xorRange(int l, int r) {
        return xorUpto(r) ^ xorUpto(l - 1);
    }
}
```

```javascript
function xorUpto(n) {
  if (n < 0) return 0; // empty range; JS % keeps the sign, so guard it
  return [n, 1, n + 1, 0][n % 4];
}

function xorRange(l, r) {
  return xorUpto(r) ^ xorUpto(l - 1);
}

let slow = 0;
for (let v = 3; v <= 9; v++) slow ^= v;
console.assert(xorRange(3, 9) === slow);
let running = 0;
for (let n = 0; n < 50; n++) {
  running ^= n;
  console.assert(xorUpto(n) === running);
}
```

**Count subarrays with XOR k** uses the same prefix idea with a hash map: if the prefix XOR is `p`, every earlier prefix equal to `p ^ k` starts a subarray whose XOR is `k`.

## Subsets as bitmasks

A set of n items has 2 to the n subsets, and the numbers from 0 to 2^n − 1 list them all: bit i of the mask says whether item i is in.

```python
def subsets(items):
    n = len(items)
    return [[items[i] for i in range(n) if mask >> i & 1] for mask in range(1 << n)]

assert sorted(map(tuple, subsets([1, 2, 3]))) == sorted(
    [(), (1,), (2,), (3,), (1, 2), (1, 3), (2, 3), (1, 2, 3)])
```

```cpp
vector<vector<int>> subsets(const vector<int>& items) {
    int n = items.size();
    vector<vector<int>> result;
    for (int mask = 0; mask < (1 << n); mask++) {
        vector<int> subset;
        for (int i = 0; i < n; i++) {
            if (mask >> i & 1) {
                subset.push_back(items[i]);
            }
        }
        result.push_back(subset);
    }
    return result;
}
```

```java
class Solution {
    List<List<Integer>> subsets(int[] items) {
        int n = items.length;
        List<List<Integer>> result = new ArrayList<>();
        for (int mask = 0; mask < (1 << n); mask++) {
            List<Integer> subset = new ArrayList<>();
            for (int i = 0; i < n; i++) {
                if ((mask >> i & 1) == 1) {
                    subset.add(items[i]);
                }
            }
            result.add(subset);
        }
        return result;
    }
}
```

```javascript
function subsets(items) {
  const n = items.length;
  const result = [];
  for (let mask = 0; mask < (1 << n); mask++) {
    result.push(items.filter((_, i) => (mask >> i) & 1));
  }
  return result;
}

console.assert(subsets([1, 2, 3]).map((s) => s.join("")).sort().join(",") ===
  ["", "1", "2", "3", "12", "13", "23", "123"].sort().join(","));
```

> **Interview tip**: Bitmasks also make great DP states when n is small (up to about 20): "which cities have I visited" fits in one integer, and `dp[mask][last]` solves the travelling salesman problem in O(2^n · n²).

## Checklist

- Can XOR cancel the pairs for me?
- Is there a lowest-set-bit trick (`x & (x - 1)` or `x & -x`)?
- Should I look at each bit position separately and count?
- Is the input small enough for a bitmask over all subsets?
- In C++, Java or JavaScript: did I bracket the bitwise part before comparing, and is 32 bits enough?

## Keep learning

- [Bit manipulation on cp-algorithms](https://cp-algorithms.com/algebra/bit-manipulation.html): a deeper tour of the same tricks, with proofs.
- [Python's bitwise operations on integers](https://docs.python.org/3/library/stdtypes.html#bitwise-operations-on-integer-types): exact rules, including negative numbers.
- [Single number on LeetCode](https://leetcode.com/problems/single-number/): the XOR cancelling trick in its simplest form.
- [Counting bits on LeetCode](https://leetcode.com/problems/counting-bits/): the `dp[i >> 1]` recurrence.
