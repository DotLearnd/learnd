---
title: Hashing and counting
summary: The single most useful trick in easy and medium problems, using a hash map or hash set to remember what you have seen, with the four patterns it comes in.
level: beginner
minutes: 10
problems: contains-duplicate, valid-anagram, majority-element, longest-consecutive-sequence, group-anagrams, isomorphic-strings
---
A large share of interview problems become easy once you allow yourself a hash map or a hash set. The question to ask is: **"would this be simple if I could instantly know whether I had seen something before, or how many times?"** If yes, hashing is your tool.

## Why it works

A hash set or hash map (`set`/`dict` in Python, `unordered_set`/`unordered_map` in C++, `HashSet`/`HashMap` in Java, `Set`/`Map` in JavaScript) hashes each key to find its slot directly, so checking membership is O(1) on average instead of the O(n) a scan through an array costs. You trade O(n) extra memory for a big drop in time.

## Pattern 1: have I seen this before?

Keep a set of everything seen so far. Each new item checks the set first.

```python
def contains_duplicate(nums):
    seen = set()
    for x in nums:
        if x in seen:
            return True
        seen.add(x)
    return False

assert contains_duplicate([1, 2, 3, 1]) is True
assert contains_duplicate([1, 2, 3]) is False
```

```cpp
bool containsDuplicate(vector<int>& nums) {
    unordered_set<int> seen;
    for (int x : nums) {
        if (seen.count(x)) {
            return true;
        }
        seen.insert(x);
    }
    return false;
}
```

```java
class Solution {
    public boolean containsDuplicate(int[] nums) {
        Set<Integer> seen = new HashSet<>();
        for (int x : nums) {
            if (seen.contains(x)) {
                return true;
            }
            seen.add(x);
        }
        return false;
    }
}
```

```javascript
function containsDuplicate(nums) {
  const seen = new Set();
  for (const x of nums) {
    if (seen.has(x)) {
      return true;
    }
    seen.add(x);
  }
  return false;
}

console.assert(containsDuplicate([1, 2, 3, 1]) === true);
console.assert(containsDuplicate([1, 2, 3]) === false);
```

Two sum from the first article is this pattern with a map, where the value stored is the index.

## Pattern 2: count everything

When the answer depends on how often things appear, count first, then reason about the counts. Python's `collections.Counter` counts a whole sequence in one call; in the other languages a three-line helper does the same job.

```python
from collections import Counter

def is_anagram(s, t):
    return len(s) == len(t) and Counter(s) == Counter(t)

assert is_anagram("anagram", "nagaram")
assert not is_anagram("rat", "car")
```

```cpp
unordered_map<char, int> countChars(const string& s) {
    unordered_map<char, int> freq;
    for (char c : s) freq[c]++;
    return freq;
}

bool isAnagram(const string& s, const string& t) {
    return s.size() == t.size() && countChars(s) == countChars(t);
}
```

```java
class Solution {
    private Map<Character, Integer> countChars(String s) {
        Map<Character, Integer> freq = new HashMap<>();
        for (char c : s.toCharArray()) freq.merge(c, 1, Integer::sum);
        return freq;
    }

    public boolean isAnagram(String s, String t) {
        return s.length() == t.length() && countChars(s).equals(countChars(t));
    }
}
```

```javascript
function countChars(s) {
  const freq = new Map();
  for (const c of s) freq.set(c, (freq.get(c) ?? 0) + 1);
  return freq;
}

function isAnagram(s, t) {
  if (s.length !== t.length) return false;
  const a = countChars(s), b = countChars(t);
  if (a.size !== b.size) return false;
  for (const [c, n] of a) {
    if (b.get(c) !== n) return false;   // a Map has no built-in equality check
  }
  return true;
}

console.assert(isAnagram("anagram", "nagaram"));
console.assert(!isAnagram("rat", "car"));
```

:::viz hash-count

For lowercase letters only, an array of 26 counts does the same job with less overhead: increase `counts[c - 'a']` for each character (in Python `ord(c) - ord("a")`, in JavaScript `s.charCodeAt(i) - 97`).

## Pattern 3: group by a signature

Map each item to a **key that is equal for items that belong together**, and group by that key. For anagrams, the sorted letters are a good key: "eat", "tea" and "ate" all become "aet".

```python
from collections import defaultdict

def group_anagrams(words):
    groups = defaultdict(list)
    for w in words:
        groups["".join(sorted(w))].append(w)
    return list(groups.values())

out = group_anagrams(["eat", "tea", "tan", "ate", "nat", "bat"])
assert sorted(sorted(g) for g in out) == [["ate", "eat", "tea"], ["bat"], ["nat", "tan"]]
```

```cpp
vector<vector<string>> groupAnagrams(vector<string>& words) {
    unordered_map<string, vector<string>> groups;
    for (const string& w : words) {
        string key = w;
        sort(key.begin(), key.end());
        groups[key].push_back(w);
    }
    vector<vector<string>> out;
    for (auto& [key, g] : groups) out.push_back(g);
    return out;
}
```

```java
class Solution {
    public List<List<String>> groupAnagrams(String[] words) {
        Map<String, List<String>> groups = new HashMap<>();
        for (String w : words) {
            char[] chars = w.toCharArray();
            Arrays.sort(chars);
            groups.computeIfAbsent(new String(chars), k -> new ArrayList<>()).add(w);
        }
        return new ArrayList<>(groups.values());
    }
}
```

```javascript
function groupAnagrams(words) {
  const groups = new Map();
  for (const w of words) {
    const key = [...w].sort().join("");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(w);
  }
  return [...groups.values()];
}

const out = groupAnagrams(["eat", "tea", "tan", "ate", "nat", "bat"]);
const norm = out.map((g) => [...g].sort()).sort();
console.assert(JSON.stringify(norm) === JSON.stringify([["ate", "eat", "tea"], ["bat"], ["nat", "tan"]]));
```

Choosing the signature is the creative part. Notice that every version turns the sorted letters into a *string*: strings compare by value as keys in all four languages, while a list or array key would fail or compare by identity in some of them. A count of the 26 letters, turned into a string like `"1#0#0#..."`, avoids the sort and works in O(length) per word.

## Pattern 4: a two-way mapping

Some problems need a consistent mapping between two things, like "isomorphic strings", where each character of `s` must always map to the same character of `t`, *and* no two characters may map to the same one. Use two maps, one for each direction.

```python
def is_isomorphic(s, t):
    if len(s) != len(t):
        return False
    a_to_b, b_to_a = {}, {}
    for a, b in zip(s, t):
        if a_to_b.setdefault(a, b) != b or b_to_a.setdefault(b, a) != a:
            return False
    return True

assert is_isomorphic("egg", "add")
assert not is_isomorphic("foo", "bar")
assert not is_isomorphic("badc", "baba")   # needs the second dict
```

```cpp
bool isIsomorphic(const string& s, const string& t) {
    if (s.size() != t.size()) {
        return false;
    }
    unordered_map<char, char> aToB, bToA;
    for (size_t i = 0; i < s.size(); i++) {
        char a = s[i], b = t[i];
        aToB.emplace(a, b);                  // only stored the first time a is seen
        bToA.emplace(b, a);
        if (aToB[a] != b || bToA[b] != a) {
            return false;
        }
    }
    return true;
}
```

```java
class Solution {
    public boolean isIsomorphic(String s, String t) {
        if (s.length() != t.length()) {
            return false;
        }
        Map<Character, Character> aToB = new HashMap<>(), bToA = new HashMap<>();
        for (int i = 0; i < s.length(); i++) {
            char a = s.charAt(i), b = t.charAt(i);
            aToB.putIfAbsent(a, b);              // only stored the first time a is seen
            bToA.putIfAbsent(b, a);
            if (aToB.get(a) != b || bToA.get(b) != a) {
                return false;
            }
        }
        return true;
    }
}
```

```javascript
function isIsomorphic(s, t) {
  if (s.length !== t.length) {
    return false;
  }
  const aToB = new Map(), bToA = new Map();
  for (let i = 0; i < s.length; i++) {
    const a = s[i], b = t[i];
    if (!aToB.has(a)) aToB.set(a, b);    // only stored the first time a is seen
    if (!bToA.has(b)) bToA.set(b, a);
    if (aToB.get(a) !== b || bToA.get(b) !== a) {
      return false;
    }
  }
  return true;
}

console.assert(isIsomorphic("egg", "add"));
console.assert(!isIsomorphic("foo", "bar"));
console.assert(!isIsomorphic("badc", "baba"));  // needs the second map
```

> **Common mistake**: Checking only one direction. "badc" and "baba" pass a one-map check, because b→b, a→a, d→b, c→a are each consistent, but two letters of `s` map to the same letter of `t`.

## A step up: longest consecutive sequence

Given unsorted numbers, find the length of the longest run of consecutive integers. Sorting gives O(n log n). A set gives O(n), with one clever rule: **only start counting from a number that has no left neighbour**, so each run is walked once.

```python
def longest_consecutive(nums):
    s = set(nums)
    best = 0
    for x in s:
        if x - 1 not in s:             # x starts a run
            y = x
            while y + 1 in s:
                y += 1
            best = max(best, y - x + 1)
    return best

assert longest_consecutive([100, 4, 200, 1, 3, 2]) == 4
assert longest_consecutive([]) == 0
```

```cpp
int longestConsecutive(vector<int>& nums) {
    unordered_set<int> s(nums.begin(), nums.end());
    int best = 0;
    for (int x : s) {
        if (!s.count(x - 1)) {         // x starts a run
            int y = x;
            while (s.count(y + 1)) {
                y++;
            }
            best = max(best, y - x + 1);
        }
    }
    return best;
}
```

```java
class Solution {
    public int longestConsecutive(int[] nums) {
        Set<Integer> s = new HashSet<>();
        for (int x : nums) s.add(x);
        int best = 0;
        for (int x : s) {
            if (!s.contains(x - 1)) {      // x starts a run
                int y = x;
                while (s.contains(y + 1)) {
                    y++;
                }
                best = Math.max(best, y - x + 1);
            }
        }
        return best;
    }
}
```

```javascript
function longestConsecutive(nums) {
  const s = new Set(nums);
  let best = 0;
  for (const x of s) {
    if (!s.has(x - 1)) {            // x starts a run
      let y = x;
      while (s.has(y + 1)) {
        y++;
      }
      best = Math.max(best, y - x + 1);
    }
  }
  return best;
}

console.assert(longestConsecutive([100, 4, 200, 1, 3, 2]) === 4);
console.assert(longestConsecutive([]) === 0);
```

The inner `while` looks like a nested loop, but across the whole function each number is stepped over at most once, so the total is O(n). Counting work across the *whole* run like this is called amortised analysis, and it comes up again with sliding windows and monotonic stacks.

## When not to hash

- If the input is already sorted, two pointers or binary search often do the job in O(1) extra space.
- If you need order (smallest, largest, next bigger), a hash set will not help. Use sorting, a heap, binary search, or a sorted map (`map` in C++, `TreeMap` in Java).
- If memory is tight and the interviewer asks for O(1) space, look for an in-place trick, such as using the array's own indices as markers.

## Keep learning

- [VisuAlgo](https://visualgo.net/en): the hash table module animates how keys land in slots and what happens on a collision.
- [Group Anagrams on LeetCode](https://leetcode.com/problems/group-anagrams/): try the counting signature instead of sorting each word.
- [Longest Consecutive Sequence on LeetCode](https://leetcode.com/problems/longest-consecutive-sequence/): the "start only at the beginning of a run" trick from this article.
- [Video search: hash map interview patterns](https://www.youtube.com/results?search_query=hash+map+interview+patterns): more problems that fall to the same four patterns.
