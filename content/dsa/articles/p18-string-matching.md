---
title: String matching and palindromes
summary: Finding a pattern in a text without O(n·m) work, with Rabin-Karp hashing, the KMP prefix function and the Z-function, plus expand-around-centre for palindromes.
level: advanced
minutes: 15
problems: find-the-index-of-the-first-occurrence-in-a-string-kmp, repeated-string-match-rabin-karp, shortest-palindrome, minimum-characters-to-add-at-front-to-make-a-palindrome, longest-palindromic-substring, palindromic-substrings, longest-common-prefix, valid-palindrome, count-and-say
---
Finding a pattern of length m in a text of length n by trying every start costs O(n·m). On "aaaa…ab" inside "aaaa…a" that really happens. The three ideas here bring it down to O(n + m), and they come back in palindrome problems too.

## The plain way, and why it is slow

```python
def naive_find(text, pat):
    for i in range(len(text) - len(pat) + 1):
        if text[i:i + len(pat)] == pat:
            return i
    return -1

assert naive_find("sadbutsad", "sad") == 0
assert naive_find("leetcode", "leeto") == -1
```

```cpp
int naiveFind(const string& text, const string& pat) {
    for (int i = 0; i + (int)pat.size() <= (int)text.size(); i++) {
        if (text.compare(i, pat.size(), pat) == 0) {
            return i;
        }
    }
    return -1;
}
```

```java
class Solution {
    int naiveFind(String text, String pat) {
        for (int i = 0; i + pat.length() <= text.length(); i++) {
            if (text.startsWith(pat, i)) {
                return i;
            }
        }
        return -1;
    }
}
```

```javascript
function naiveFind(text, pat) {
  for (let i = 0; i + pat.length <= text.length; i++) {
    if (text.startsWith(pat, i)) {
      return i;
    }
  }
  return -1;
}

console.assert(naiveFind("sadbutsad", "sad") === 0);
console.assert(naiveFind("leetcode", "leeto") === -1);
```

In real code, the built-in search is the right answer: `text.find(pat)` in Python, `text.find(pat)` in C++ (it returns `string::npos` when there is no match), and `text.indexOf(pat)` in Java and JavaScript. Interviews ask for the ideas below because they show you can avoid re-reading characters.

## Rabin-Karp: compare hashes, not strings

Give every window of length m a number (a rolling hash). Moving the window one step changes the hash in O(1): remove the leftmost character's share, shift, add the new character. Only when the hashes match do you compare the strings themselves, to rule out a collision.

```python
def rabin_karp(text, pat, base=256, mod=1_000_000_007):
    n, m = len(text), len(pat)
    if m > n:
        return -1
    high = pow(base, m - 1, mod)
    hp = ht = 0
    for i in range(m):
        hp = (hp * base + ord(pat[i])) % mod
        ht = (ht * base + ord(text[i])) % mod
    for i in range(n - m + 1):
        if hp == ht and text[i:i + m] == pat:
            return i
        if i + m < n:
            ht = ((ht - ord(text[i]) * high) * base + ord(text[i + m])) % mod
    return -1

assert rabin_karp("hello world", "world") == 6
assert rabin_karp("aaaaab", "aab") == 3
```

```cpp
int rabinKarp(const string& text, const string& pat, long long base = 256, long long mod = 1'000'000'007) {
    int n = text.size(), m = pat.size();
    if (m > n) {
        return -1;
    }
    long long high = 1;  // base^(m-1) % mod
    for (int i = 0; i < m - 1; i++) high = high * base % mod;
    long long hp = 0, ht = 0;
    for (int i = 0; i < m; i++) {
        hp = (hp * base + pat[i]) % mod;
        ht = (ht * base + text[i]) % mod;
    }
    for (int i = 0; i <= n - m; i++) {
        if (hp == ht && text.compare(i, m, pat) == 0) {
            return i;
        }
        if (i + m < n) {
            // add mod before multiplying so the value never goes negative
            ht = ((ht - text[i] * high % mod + mod) % mod * base + text[i + m]) % mod;
        }
    }
    return -1;
}
```

```java
class Solution {
    int rabinKarp(String text, String pat) {
        return rabinKarp(text, pat, 256, 1_000_000_007L);
    }

    int rabinKarp(String text, String pat, long base, long mod) {
        int n = text.length(), m = pat.length();
        if (m > n) {
            return -1;
        }
        long high = 1;  // base^(m-1) % mod
        for (int i = 0; i < m - 1; i++) high = high * base % mod;
        long hp = 0, ht = 0;
        for (int i = 0; i < m; i++) {
            hp = (hp * base + pat.charAt(i)) % mod;
            ht = (ht * base + text.charAt(i)) % mod;
        }
        for (int i = 0; i <= n - m; i++) {
            if (hp == ht && text.startsWith(pat, i)) {
                return i;
            }
            if (i + m < n) {
                // add mod before multiplying so the value never goes negative
                ht = ((ht - text.charAt(i) * high % mod + mod) % mod * base + text.charAt(i + m)) % mod;
            }
        }
        return -1;
    }
}
```

```javascript
function rabinKarp(text, pat, base = 256, mod = 1_000_000_007) {
  const n = text.length, m = pat.length;
  if (m > n) {
    return -1;
  }
  let high = 1; // base^(m-1) % mod
  for (let i = 0; i < m - 1; i++) high = (high * base) % mod;
  let hp = 0, ht = 0;
  for (let i = 0; i < m; i++) {
    hp = (hp * base + pat.charCodeAt(i)) % mod;
    ht = (ht * base + text.charCodeAt(i)) % mod;
  }
  for (let i = 0; i <= n - m; i++) {
    if (hp === ht && text.startsWith(pat, i)) {
      return i;
    }
    if (i + m < n) {
      // add mod before multiplying so the value never goes negative
      ht = ((((ht - text.charCodeAt(i) * high) % mod + mod) % mod) * base + text.charCodeAt(i + m)) % mod;
    }
  }
  return -1;
}

console.assert(rabinKarp("hello world", "world") === 6);
console.assert(rabinKarp("aaaaab", "aab") === 3);
```

> **Note**: Python's `%` always returns a non-negative result and its integers never overflow, which is why its version is shorter. In C++, Java and JavaScript, `%` keeps the sign of the left side, so add `mod` back before going on, and keep every intermediate product inside 64 bits (in JavaScript, inside 2 to the 53, where numbers are still exact).

**Repeated string match** asks how many copies of `a` you need before `b` is a substring. Repeat `a` until it is at least as long as `b`, then check that count and one more; any match must start inside the first copy.

## KMP: never step back in the text

The **prefix function** `pi[i]` is the length of the longest proper prefix of `s[:i+1]` that is also a suffix of it. When a match fails after matching j characters, `pi` tells you how many of them still match from a shorter start, so the text pointer never moves back.

```python
def prefix_function(s):
    pi = [0] * len(s)
    k = 0
    for i in range(1, len(s)):
        while k and s[i] != s[k]:
            k = pi[k - 1]
        if s[i] == s[k]:
            k += 1
        pi[i] = k
    return pi

assert prefix_function("aabaaab") == [0, 1, 0, 1, 2, 2, 3]

def kmp_find(text, pat):
    if not pat:
        return 0
    pi = prefix_function(pat)
    k = 0
    for i, ch in enumerate(text):
        while k and ch != pat[k]:
            k = pi[k - 1]
        if ch == pat[k]:
            k += 1
        if k == len(pat):
            return i - k + 1
    return -1

assert kmp_find("sadbutsad", "but") == 3
assert kmp_find("aaaaab", "aab") == 3
```

```cpp
vector<int> prefixFunction(const string& s) {
    vector<int> pi(s.size(), 0);
    int k = 0;
    for (int i = 1; i < (int)s.size(); i++) {
        while (k && s[i] != s[k]) {
            k = pi[k - 1];
        }
        if (s[i] == s[k]) {
            k++;
        }
        pi[i] = k;
    }
    return pi;
}

int kmpFind(const string& text, const string& pat) {
    if (pat.empty()) {
        return 0;
    }
    vector<int> pi = prefixFunction(pat);
    int k = 0;
    for (int i = 0; i < (int)text.size(); i++) {
        char ch = text[i];
        while (k && ch != pat[k]) {
            k = pi[k - 1];
        }
        if (ch == pat[k]) {
            k++;
        }
        if (k == (int)pat.size()) {
            return i - k + 1;
        }
    }
    return -1;
}
```

```java
class Solution {
    int[] prefixFunction(String s) {
        int[] pi = new int[s.length()];
        int k = 0;
        for (int i = 1; i < s.length(); i++) {
            while (k > 0 && s.charAt(i) != s.charAt(k)) {
                k = pi[k - 1];
            }
            if (s.charAt(i) == s.charAt(k)) {
                k++;
            }
            pi[i] = k;
        }
        return pi;
    }

    int kmpFind(String text, String pat) {
        if (pat.isEmpty()) {
            return 0;
        }
        int[] pi = prefixFunction(pat);
        int k = 0;
        for (int i = 0; i < text.length(); i++) {
            char ch = text.charAt(i);
            while (k > 0 && ch != pat.charAt(k)) {
                k = pi[k - 1];
            }
            if (ch == pat.charAt(k)) {
                k++;
            }
            if (k == pat.length()) {
                return i - k + 1;
            }
        }
        return -1;
    }
}
```

```javascript
function prefixFunction(s) {
  const pi = new Array(s.length).fill(0);
  let k = 0;
  for (let i = 1; i < s.length; i++) {
    while (k && s[i] !== s[k]) {
      k = pi[k - 1];
    }
    if (s[i] === s[k]) {
      k++;
    }
    pi[i] = k;
  }
  return pi;
}

console.assert(prefixFunction("aabaaab").join() === [0, 1, 0, 1, 2, 2, 3].join());

function kmpFind(text, pat) {
  if (!pat) {
    return 0;
  }
  const pi = prefixFunction(pat);
  let k = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    while (k && ch !== pat[k]) {
      k = pi[k - 1];
    }
    if (ch === pat[k]) {
      k++;
    }
    if (k === pat.length) {
      return i - k + 1;
    }
  }
  return -1;
}

console.assert(kmpFind("sadbutsad", "but") === 3);
console.assert(kmpFind("aaaaab", "aab") === 3);
```

Why is this O(n + m)? `k` goes up by at most one per character, and every step of the `while` loop makes it smaller, so the total number of steps back can never exceed the steps forward.

> **Tip**: A neat shortcut: compute the prefix function of `pat + "#" + text`. Wherever it equals `len(pat)`, the pattern ends there. The `#` must be a character that appears in neither string.

## Z-function

`z[i]` is the length of the longest common prefix of `s` and `s[i:]`. It keeps a window `[l, r)` of the rightmost match found so far and reuses it, which makes the whole array O(n). It solves the same problems as KMP and some people find it easier to picture.

```python
def z_function(s):
    n = len(s)
    z = [0] * n
    l = r = 0
    for i in range(1, n):
        if i < r:
            z[i] = min(r - i, z[i - l])
        while i + z[i] < n and s[z[i]] == s[i + z[i]]:
            z[i] += 1
        if i + z[i] > r:
            l, r = i, i + z[i]
    return z

assert z_function("aabxaab") == [0, 1, 0, 0, 3, 1, 0]
```

```cpp
vector<int> zFunction(const string& s) {
    int n = s.size();
    vector<int> z(n, 0);
    int l = 0, r = 0;
    for (int i = 1; i < n; i++) {
        if (i < r) {
            z[i] = min(r - i, z[i - l]);
        }
        while (i + z[i] < n && s[z[i]] == s[i + z[i]]) {
            z[i]++;
        }
        if (i + z[i] > r) {
            l = i;
            r = i + z[i];
        }
    }
    return z;
}
```

```java
class Solution {
    int[] zFunction(String s) {
        int n = s.length();
        int[] z = new int[n];
        int l = 0, r = 0;
        for (int i = 1; i < n; i++) {
            if (i < r) {
                z[i] = Math.min(r - i, z[i - l]);
            }
            while (i + z[i] < n && s.charAt(z[i]) == s.charAt(i + z[i])) {
                z[i]++;
            }
            if (i + z[i] > r) {
                l = i;
                r = i + z[i];
            }
        }
        return z;
    }
}
```

```javascript
function zFunction(s) {
  const n = s.length;
  const z = new Array(n).fill(0);
  let l = 0, r = 0;
  for (let i = 1; i < n; i++) {
    if (i < r) {
      z[i] = Math.min(r - i, z[i - l]);
    }
    while (i + z[i] < n && s[z[i]] === s[i + z[i]]) {
      z[i]++;
    }
    if (i + z[i] > r) {
      l = i;
      r = i + z[i];
    }
  }
  return z;
}

console.assert(zFunction("aabxaab").join() === [0, 1, 0, 0, 3, 1, 0].join());
```

## Shortest palindrome with the prefix function

**Shortest palindrome:** add the fewest characters at the front of `s` to make it a palindrome. You need the longest prefix of `s` that is already a palindrome. That prefix reads the same reversed, so it is the longest prefix of `s` that is also a suffix of `reversed(s)`, which the prefix function of `s + "#" + reversed(s)` gives in its last value.

```python
def shortest_palindrome(s):
    rev = s[::-1]
    keep = prefix_function(s + "#" + rev)[-1]
    return rev[:len(s) - keep] + s

assert shortest_palindrome("aacecaaa") == "aaacecaaa"
assert shortest_palindrome("abcd") == "dcbabcd"
```

```cpp
string shortestPalindrome(const string& s) {
    string rev(s.rbegin(), s.rend());
    int keep = prefixFunction(s + "#" + rev).back();
    return rev.substr(0, s.size() - keep) + s;
}
```

```java
class Solution {
    String shortestPalindrome(String s) {
        String rev = new StringBuilder(s).reverse().toString();
        int[] pi = prefixFunction(s + "#" + rev);
        int keep = pi[pi.length - 1];
        return rev.substring(0, s.length() - keep) + s;
    }
}
```

```javascript
function shortestPalindrome(s) {
  const rev = [...s].reverse().join("");
  const keep = prefixFunction(s + "#" + rev).at(-1);
  return rev.slice(0, s.length - keep) + s;
}

console.assert(shortestPalindrome("aacecaaa") === "aaacecaaa");
console.assert(shortestPalindrome("abcd") === "dcbabcd");
```

The "minimum characters to add at the front" problem is the same thing: the answer is `len(s) - keep`.

## Palindromes by expanding from the centre

Every palindrome has a centre: a character (odd length) or the gap between two characters (even length). There are 2n − 1 centres. Expand from each while the two ends match. That is O(n²) time and O(1) space, and it is the expected answer for the **longest palindromic substring** and for **counting palindromic substrings**.

```python
def expand(s, lo, hi):
    while lo >= 0 and hi < len(s) and s[lo] == s[hi]:
        lo -= 1
        hi += 1
    return lo + 1, hi          # the palindrome is s[lo+1:hi]

def longest_palindrome(s):
    best = (0, 0)
    for c in range(len(s)):
        for lo, hi in (expand(s, c, c), expand(s, c, c + 1)):
            if hi - lo > best[1] - best[0]:
                best = (lo, hi)
    return s[best[0]:best[1]]

def count_palindromes(s):
    total = 0
    for c in range(len(s)):
        for lo, hi in ((c, c), (c, c + 1)):
            while lo >= 0 and hi < len(s) and s[lo] == s[hi]:
                total += 1
                lo -= 1
                hi += 1
    return total

assert longest_palindrome("babad") in ("bab", "aba")
assert longest_palindrome("cbbd") == "bb"
assert count_palindromes("aaa") == 6
```

```cpp
pair<int, int> expand(const string& s, int lo, int hi) {
    while (lo >= 0 && hi < (int)s.size() && s[lo] == s[hi]) {
        lo--;
        hi++;
    }
    return {lo + 1, hi};  // the palindrome is s[lo+1 .. hi), end excluded
}

string longestPalindrome(const string& s) {
    pair<int, int> best = {0, 0};
    for (int c = 0; c < (int)s.size(); c++) {
        for (auto [lo, hi] : {expand(s, c, c), expand(s, c, c + 1)}) {
            if (hi - lo > best.second - best.first) {
                best = {lo, hi};
            }
        }
    }
    return s.substr(best.first, best.second - best.first);
}

int countPalindromes(const string& s) {
    int total = 0;
    for (int c = 0; c < (int)s.size(); c++) {
        for (auto [lo, hi] : {pair<int, int>{c, c}, pair<int, int>{c, c + 1}}) {
            while (lo >= 0 && hi < (int)s.size() && s[lo] == s[hi]) {
                total++;
                lo--;
                hi++;
            }
        }
    }
    return total;
}
```

```java
class Solution {
    int[] expand(String s, int lo, int hi) {
        while (lo >= 0 && hi < s.length() && s.charAt(lo) == s.charAt(hi)) {
            lo--;
            hi++;
        }
        return new int[] {lo + 1, hi};  // the palindrome is s.substring(lo + 1, hi)
    }

    String longestPalindrome(String s) {
        int[] best = {0, 0};
        for (int c = 0; c < s.length(); c++) {
            for (int[] p : new int[][] {expand(s, c, c), expand(s, c, c + 1)}) {
                if (p[1] - p[0] > best[1] - best[0]) {
                    best = p;
                }
            }
        }
        return s.substring(best[0], best[1]);
    }

    int countPalindromes(String s) {
        int total = 0;
        for (int c = 0; c < s.length(); c++) {
            for (int[] start : new int[][] {{c, c}, {c, c + 1}}) {
                int lo = start[0], hi = start[1];
                while (lo >= 0 && hi < s.length() && s.charAt(lo) == s.charAt(hi)) {
                    total++;
                    lo--;
                    hi++;
                }
            }
        }
        return total;
    }
}
```

```javascript
function expand(s, lo, hi) {
  while (lo >= 0 && hi < s.length && s[lo] === s[hi]) {
    lo--;
    hi++;
  }
  return [lo + 1, hi]; // the palindrome is s.slice(lo + 1, hi)
}

function longestPalindrome(s) {
  let best = [0, 0];
  for (let c = 0; c < s.length; c++) {
    for (const [lo, hi] of [expand(s, c, c), expand(s, c, c + 1)]) {
      if (hi - lo > best[1] - best[0]) {
        best = [lo, hi];
      }
    }
  }
  return s.slice(best[0], best[1]);
}

function countPalindromes(s) {
  let total = 0;
  for (let c = 0; c < s.length; c++) {
    for (let [lo, hi] of [[c, c], [c, c + 1]]) {
      while (lo >= 0 && hi < s.length && s[lo] === s[hi]) {
        total++;
        lo--;
        hi++;
      }
    }
  }
  return total;
}

console.assert(["bab", "aba"].includes(longestPalindrome("babad")));
console.assert(longestPalindrome("cbbd") === "bb");
console.assert(countPalindromes("aaa") === 6);
```

> **Interview tip**: Mention that Manacher's algorithm does the longest palindrome in O(n), then write the centre expansion anyway. Interviewers rarely want Manacher written out.

## Checklist

- Would the built-in search (`find`, `indexOf`, `in`) be acceptable here? Ask.
- Do I need many comparisons of windows? Use a rolling hash.
- Is it "a prefix that is also a suffix"? Use the prefix function.
- Is it about palindromes? Expand from 2n − 1 centres.

## Keep learning

- [Prefix function and KMP on cp-algorithms](https://cp-algorithms.com/string/prefix-function.html): the full derivation, plus more uses of `pi`.
- [Z-function on cp-algorithms](https://cp-algorithms.com/string/z-function.html): how the `[l, r)` window keeps it linear.
- [Rabin-Karp on cp-algorithms](https://cp-algorithms.com/string/rabin-karp.html): rolling hashes and how to pick the base and modulus.
- [Longest palindromic substring on LeetCode](https://leetcode.com/problems/longest-palindromic-substring/): practise the centre expansion.
