---
title: The maths you actually need
summary: Digits, divisors, primes, GCD, modular arithmetic and a few counting facts, each with the short code you will reuse.
level: beginner
minutes: 11
problems: count-digits-in-a-number, reverse-integer, palindrome-number, armstrong-number, print-all-divisors-of-a-number, count-primes-sieve-of-eratosthenes, find-greatest-common-divisor-of-array
---
You do not need much maths for coding interviews, but you need a few pieces cold. They show up as warm-up questions and inside bigger problems.

## Pulling digits apart

`n % 10` gives the last digit and integer division by 10 drops it (`n // 10` in Python, `n / 10` on integers in C++ and Java, `Math.floor(n / 10)` in JavaScript). Loop until n is 0.

```python
def digits(n):
    n = abs(n)
    out = []
    while n:
        out.append(n % 10)
        n //= 10
    return out[::-1] or [0]

assert digits(4072) == [4, 0, 7, 2]
assert digits(0) == [0]

def reverse_number(n):
    sign = -1 if n < 0 else 1
    n, r = abs(n), 0
    while n:
        r = r * 10 + n % 10
        n //= 10
    return sign * r

assert reverse_number(-120) == -21
```

```cpp
vector<int> digits(long long n) {
    n = llabs(n);
    vector<int> out;
    while (n) {
        out.push_back(n % 10);
        n /= 10;
    }
    reverse(out.begin(), out.end());
    if (out.empty()) out.push_back(0);
    return out;
}

long long reverseNumber(long long n) {
    int sign = n < 0 ? -1 : 1;
    n = llabs(n);
    long long r = 0;
    while (n) {
        r = r * 10 + n % 10;
        n /= 10;
    }
    return sign * r;
}
```

```java
class Solution {
    public List<Integer> digits(long n) {
        n = Math.abs(n);
        List<Integer> out = new ArrayList<>();
        while (n != 0) {
            out.add((int) (n % 10));
            n /= 10;
        }
        Collections.reverse(out);
        if (out.isEmpty()) out.add(0);
        return out;
    }

    public long reverseNumber(long n) {
        int sign = n < 0 ? -1 : 1;
        n = Math.abs(n);
        long r = 0;
        while (n != 0) {
            r = r * 10 + n % 10;
            n /= 10;
        }
        return sign * r;
    }
}
```

```javascript
function digits(n) {
  n = Math.abs(n);
  const out = [];
  while (n) {
    out.push(n % 10);
    n = Math.floor(n / 10);
  }
  out.reverse();
  return out.length ? out : [0];
}

console.assert(JSON.stringify(digits(4072)) === "[4,0,7,2]");
console.assert(JSON.stringify(digits(0)) === "[0]");

function reverseNumber(n) {
  const sign = n < 0 ? -1 : 1;
  n = Math.abs(n);
  let r = 0;
  while (n) {
    r = r * 10 + (n % 10);
    n = Math.floor(n / 10);
  }
  return sign * r;
}

console.assert(reverseNumber(-120) === -21);
```

A number is a palindrome if it equals its own reverse. An Armstrong number equals the sum of its digits each raised to the number of digits (153 = 1³ + 5³ + 3³). Both are a few lines on top of the digit loop. Converting to a string (`str(n)`, `to_string(n)`, `String.valueOf(n)`, `String(n)`) is also fine, and interviewers usually accept it if you mention the arithmetic way.

> **Note**: Reversing can overflow. In C++ and Java, reverse into a 64-bit `long long` / `long` as above, then check the range. A problem like "Reverse Integer" asks you to return 0 when the result falls outside the 32-bit range from -2³¹ to 2³¹ - 1, so that check is needed in every language, Python and JavaScript included.

## Divisors in O(√n)

Divisors come in pairs: if `d` divides n, so does `n / d`, and one of the pair is at most √n. So loop only up to √n.

```python
def divisors(n):
    small, large = [], []
    d = 1
    while d * d <= n:
        if n % d == 0:
            small.append(d)
            if d != n // d:          # don't add the square root twice
                large.append(n // d)
        d += 1
    return small + large[::-1]

assert divisors(36) == [1, 2, 3, 4, 6, 9, 12, 18, 36]
```

```cpp
vector<long long> divisors(long long n) {
    vector<long long> small, large;
    long long d = 1;
    while (d * d <= n) {
        if (n % d == 0) {
            small.push_back(d);
            if (d != n / d) {        // don't add the square root twice
                large.push_back(n / d);
            }
        }
        d++;
    }
    small.insert(small.end(), large.rbegin(), large.rend());
    return small;
}
```

```java
class Solution {
    public List<Long> divisors(long n) {
        List<Long> small = new ArrayList<>(), large = new ArrayList<>();
        long d = 1;
        while (d * d <= n) {
            if (n % d == 0) {
                small.add(d);
                if (d != n / d) {        // don't add the square root twice
                    large.add(n / d);
                }
            }
            d++;
        }
        Collections.reverse(large);
        small.addAll(large);
        return small;
    }
}
```

```javascript
function divisors(n) {
  const small = [], large = [];
  let d = 1;
  while (d * d <= n) {
    if (n % d === 0) {
      small.push(d);
      if (d !== n / d) {         // don't add the square root twice
        large.push(n / d);
      }
    }
    d++;
  }
  return small.concat(large.reverse());
}

console.assert(JSON.stringify(divisors(36)) === "[1,2,3,4,6,9,12,18,36]");
```

The same idea tests primality: n > 1 is prime if no d from 2 to √n divides it.

## Many primes at once: the sieve

To find all primes below n, cross out multiples instead of testing each number. The time-complexity article shows the code; the key facts are that it runs in about O(n log log n) and that you can start crossing out from `p * p`.

## GCD and LCM

Euclid's algorithm: `gcd(a, b) = gcd(b, a % b)`, ending when b is 0. It takes O(log min(a, b)) steps. Python has it built in as `math.gcd` (and `math.lcm` since 3.9); C++17 has `std::gcd` and `std::lcm`; Java and JavaScript have nothing for plain integers, so you write the four-line loop yourself.

```python
import math
from functools import reduce

def gcd(a, b):
    while b:
        a, b = b, a % b
    return a

assert gcd(48, 18) == 6 == math.gcd(48, 18)
assert reduce(math.gcd, [12, 18, 24]) == 6        # gcd of a whole list
assert 4 * 6 // math.gcd(4, 6) == 12              # lcm(a, b) = a*b / gcd(a, b)
```

```cpp
// named euclid so it does not clash with std::gcd
long long euclid(long long a, long long b) {
    while (b) {
        long long r = a % b;
        a = b;
        b = r;
    }
    return a;
}

void gcdDemo() {
    assert(euclid(48, 18) == 6 && gcd(48, 18) == 6);  // std::gcd, C++17
    int g = 0;
    for (int x : {12, 18, 24}) g = gcd(g, x);          // gcd of a whole list; gcd(0, x) == x
    assert(g == 6);
    assert(lcm(4, 6) == 12);                           // std::lcm, C++17
}
```

```java
class MathDemo {
    static long gcd(long a, long b) {
        while (b != 0) {
            long r = a % b;
            a = b;
            b = r;
        }
        return a;
    }

    static void gcdDemo() {
        assert gcd(48, 18) == 6;
        long g = 0;
        for (long x : new long[]{12, 18, 24}) g = gcd(g, x);  // gcd of a whole list; gcd(0, x) == x
        assert g == 6;
        assert 4 / gcd(4, 6) * 6 == 12;                       // lcm(a, b) = a / gcd(a, b) * b
    }
}
```

```javascript
function gcd(a, b) {
  while (b) {
    [a, b] = [b, a % b];
  }
  return a;
}

console.assert(gcd(48, 18) === 6);
console.assert([12, 18, 24].reduce(gcd) === 6);   // gcd of a whole list
console.assert((4 / gcd(4, 6)) * 6 === 12);       // lcm(a, b) = a / gcd(a, b) * b
```

> **Interview tip**: For the LCM in C++ or Java, divide before you multiply: `a / gcd(a, b) * b`. Computing `a * b` first can overflow even when the LCM itself fits.

## Modular arithmetic

When answers grow huge, problems ask for the result modulo 10⁹ + 7. Apply the modulo after every addition and multiplication; the rules allow it:

- `(a + b) % m == ((a % m) + (b % m)) % m`
- `(a * b) % m == ((a % m) * (b % m)) % m`

Two language traps:

- **Negative results.** Python's `%` always returns a non-negative result for a positive modulus, so `(a - b) % m` is safe. In C++, Java and JavaScript, `%` keeps the sign of the left side, so write `((a - b) % m + m) % m`.
- **Overflow in the product.** Two numbers below 10⁹ + 7 multiply to about 10¹⁸. That fits in a 64-bit `long long` / `long` but not in an `int`, and it is far beyond what a JavaScript `Number` holds exactly (2⁵³), so use `BigInt` there.

For powers, use fast exponentiation, which runs in O(log exp). Python has it built in as the three-argument `pow(base, exp, mod)`, and `pow(a, -1, m)` (Python 3.8 and later) gives a modular inverse. In the other languages you write `modPow` yourself, and for a prime modulus m the inverse of a is `modPow(a, m - 2, m)`, by Fermat's little theorem.

```python
MOD = 10**9 + 7
assert pow(2, 10, MOD) == 1024
assert (3 * pow(3, -1, MOD)) % MOD == 1
```

```cpp
const long long MOD = 1e9 + 7;

long long modPow(long long base, long long exp, long long mod) {
    long long result = 1;
    base %= mod;
    while (exp > 0) {
        if (exp & 1) result = result * base % mod;   // this bit of exp is set
        base = base * base % mod;
        exp >>= 1;
    }
    return result;
}
```

```java
class Solution {
    static final long MOD = 1_000_000_007L;

    public long modPow(long base, long exp, long mod) {
        long result = 1;
        base %= mod;
        while (exp > 0) {
            if ((exp & 1) == 1) result = result * base % mod;   // this bit of exp is set
            base = base * base % mod;
            exp >>= 1;
        }
        return result;
    }
}
```

```javascript
const MOD = 1_000_000_007n;   // BigInt, so products near 10^18 stay exact

function modPow(base, exp, mod) {
  let result = 1n;
  base %= mod;
  while (exp > 0n) {
    if (exp & 1n) result = (result * base) % mod;  // this bit of exp is set
    base = (base * base) % mod;
    exp >>= 1n;
  }
  return result;
}

console.assert(modPow(2n, 10n, MOD) === 1024n);
console.assert((3n * modPow(3n, MOD - 2n, MOD)) % MOD === 1n);
```

## Counting facts worth knowing

| Fact | Value | Where it shows up |
|---|---|---|
| Subsets of n items | 2ⁿ | subsets, bitmask brute force |
| Orderings of n items | n! | permutations |
| Ways to choose k of n | n! / (k! (n-k)!) | combinations, grid paths (Python has `math.comb`) |
| 1 + 2 + ... + n | n(n+1)/2 | missing number, sums of ranges |
| Pairs among n items | n(n-1)/2 | why "every pair" is O(n²) |
| Halvings to reach 1 | about log₂ n | why binary search is fast |

The sum formula gives a neat O(1)-space answer to "find the missing number in 0..n": subtract the actual sum from `n * (n + 1) / 2`.

```python
def missing_number(nums):
    n = len(nums)
    return n * (n + 1) // 2 - sum(nums)

assert missing_number([3, 0, 1]) == 2
```

```cpp
int missingNumber(vector<int>& nums) {
    long long n = nums.size();
    return n * (n + 1) / 2 - accumulate(nums.begin(), nums.end(), 0LL);
}
```

```java
class Solution {
    public int missingNumber(int[] nums) {
        long n = nums.length;
        long sum = 0;
        for (int x : nums) sum += x;
        return (int) (n * (n + 1) / 2 - sum);
    }
}
```

```javascript
function missingNumber(nums) {
  const n = nums.length;
  return (n * (n + 1)) / 2 - nums.reduce((a, b) => a + b, 0);
}

console.assert(missingNumber([3, 0, 1]) === 2);
```

In C++ and Java the sum is kept in a 64-bit integer, because `n * (n + 1)` overflows an `int` once n passes about 46,000.

## Keep learning

- [Euclidean algorithm on cp-algorithms](https://cp-algorithms.com/algebra/euclid-algorithm.html): why Euclid's algorithm works and how fast it is.
- [Binary exponentiation on cp-algorithms](https://cp-algorithms.com/algebra/binary-exp.html): the idea behind `modPow`, with more applications.
- [Reverse Integer on LeetCode](https://leetcode.com/problems/reverse-integer/): the digit loop plus the 32-bit range check from the note above.
- [Video search: modular arithmetic for programmers](https://www.youtube.com/results?search_query=modular+arithmetic+for+competitive+programming): a gentle visual introduction to working modulo m.
