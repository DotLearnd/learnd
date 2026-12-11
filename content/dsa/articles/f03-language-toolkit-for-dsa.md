---
title: Your language toolkit for DSA
summary: The built-in containers and standard-library calls you will use in almost every problem, in Python, C++, Java and JavaScript, what each operation costs, and the traps that quietly make code slow.
level: beginner
minutes: 14
problems: contains-duplicate, valid-anagram, top-k-frequent-elements, kth-largest-element-in-an-array
---
Every mainstream language gives you most data structures for free. The skill is knowing which one to reach for and what each operation costs. This article is a working reference for the four languages used on this site: read it once now, then come back to the tables when you need them.

## The map: same idea, four names

| You need | Python | C++ | Java | JavaScript |
|---|---|---|---|---|
| Dynamic array | `list` | `vector<int>` | `ArrayList<Integer>` (or `int[]` if fixed size) | `Array` |
| Hash map | `dict` | `unordered_map<K, V>` | `HashMap<K, V>` | `Map` |
| Hash set | `set` | `unordered_set<T>` | `HashSet<T>` | `Set` |
| Sorted map / set | none built in | `map`, `set` | `TreeMap`, `TreeSet` | none built in |
| Queue / deque | `collections.deque` | `deque`, `queue` | `ArrayDeque` | array plus a head index |
| Stack | `list` (`append`/`pop`) | `vector` or `stack` | `ArrayDeque` (`push`/`pop`) | `Array` (`push`/`pop`) |
| Priority queue | `heapq` (min-heap) | `priority_queue` (max-heap) | `PriorityQueue` (min-heap) | none built in |
| Build a string | list + `"".join` | `string` with `+=` | `StringBuilder` | array + `join` |
| Binary search | `bisect` | `lower_bound`, `upper_bound` | write your own (see below) | write your own |

A note for Java: `Stack` and `LinkedList` still exist, but `ArrayDeque` is faster for both stacks and queues and is what most people use today.

## Dynamic arrays

A dynamic array stores items side by side in memory, so reading element `i` is instant. Changing the *end* is cheap; changing the *front or middle* means shifting everything after it.

| Operation | Python `list` | C++ `vector` | Java `ArrayList` | JS `Array` | Cost |
|---|---|---|---|---|---|
| read / write index i | `a[i]` | `a[i]` | `get(i)`, `set(i, x)` | `a[i]` | O(1) |
| add / remove at end | `append`, `pop()` | `push_back`, `pop_back` | `add(x)`, `remove(size()-1)` | `push`, `pop` | O(1) amortised |
| add / remove at front | `insert(0, x)`, `pop(0)` | `insert(begin(), x)`, `erase(begin())` | `add(0, x)`, `remove(0)` | `unshift`, `shift` | O(n) |
| search for a value | `x in a`, `index` | `find(...)` | `contains`, `indexOf` | `includes`, `indexOf` | O(n) |
| copy a slice | `a[i:j]` | `vector(a.begin()+i, a.begin()+j)` | `subList(i, j)` is a view, copy with `new ArrayList<>(...)` | `slice(i, j)` | O(j - i) |
| sort | `sort()`, `sorted()` | `sort(...)` | `Collections.sort` / `list.sort` | `sort(comparator)` | O(n log n) |

> **Common mistake**: Using a dynamic array as a queue by removing from the front (`pop(0)`, `erase(begin())`, `remove(0)`, `shift()`). Each call shifts the whole array, so a BFS over a million nodes becomes O(n²). Use a real deque, or in JavaScript a head index.

In Java, `ArrayList<Integer>` stores boxed objects, which is slower and uses more memory than `int[]`. When the size is known up front, prefer a plain `int[]`. Also remember that `list.remove(i)` on a `List<Integer>` removes by *index*; to remove the value 5 write `list.remove(Integer.valueOf(5))`.

## Hash maps and hash sets

A hash map stores key-value pairs and a hash set stores unique keys. Both hash each key to find its slot directly, so lookups, inserts and deletes are O(1) on average.

| Operation | Python | C++ | Java | JavaScript |
|---|---|---|---|---|
| insert / update | `d[k] = v` | `m[k] = v` | `m.put(k, v)` | `m.set(k, v)` |
| read with default | `d.get(k, 0)` | `m.count(k) ? m[k] : 0` | `m.getOrDefault(k, 0)` | `m.get(k) ?? 0` |
| contains key | `k in d` | `m.count(k)` | `m.containsKey(k)` | `m.has(k)` |
| delete | `del d[k]` | `m.erase(k)` | `m.remove(k)` | `m.delete(k)` |
| count one more | `d[k] = d.get(k, 0) + 1` or `Counter` | `m[k]++` | `m.merge(k, 1, Integer::sum)` | `m.set(k, (m.get(k) ?? 0) + 1)` |
| size | `len(d)` | `m.size()` | `m.size()` | `m.size` |

Keys need a sensible notion of equality. The rules differ, and this is where bugs hide:

- **Python**: keys must be hashable. Numbers, strings and tuples work; lists and dicts do not, so convert a list to a tuple first.
- **C++**: `unordered_map` knows how to hash numbers and strings, but not `vector` or `pair`. Use a `string` key, or `map` (which only needs `<`).
- **Java**: `String`, `Integer` and `List` keys compare by value. Arrays like `int[]` compare by *identity*, so two equal arrays are different keys. Convert to a `String` or a `List`.
- **JavaScript**: `Map` compares objects and arrays by identity too. Build a string key, such as `arr.join(",")`. Also avoid plain objects (`{}`) as maps for arbitrary keys: their keys are always strings, and inherited names like `"constructor"` can surprise you.

Here are the two jobs you will do most often: grouping items by a key, and counting.

```python
from collections import Counter, defaultdict

words = ["eat", "tea", "tan", "ate", "nat", "bat"]

groups = defaultdict(list)            # missing keys start as []
for w in words:
    groups[tuple(sorted(w))].append(w)
assert sorted(map(sorted, groups.values())) == [["ate", "eat", "tea"], ["bat"], ["nat", "tan"]]

freq = Counter("mississippi")         # counts every character in one line
assert freq["s"] == 4 and freq["p"] == 2
```

```cpp
void hashDemo() {
    vector<string> words = {"eat", "tea", "tan", "ate", "nat", "bat"};

    unordered_map<string, vector<string>> groups;  // missing keys start as {}
    for (const string& w : words) {
        string key = w;
        sort(key.begin(), key.end());              // a string key is hashable; a vector key is not
        groups[key].push_back(w);
    }
    assert(groups.size() == 3 && groups["aet"].size() == 3);

    unordered_map<char, int> freq;                 // missing keys start at 0
    for (char c : string("mississippi")) freq[c]++;
    assert(freq['s'] == 4 && freq['p'] == 2);
}
```

```java
class Toolkit {
    static void hashDemo() {
        String[] words = {"eat", "tea", "tan", "ate", "nat", "bat"};

        Map<String, List<String>> groups = new HashMap<>();
        for (String w : words) {
            char[] chars = w.toCharArray();
            Arrays.sort(chars);
            String key = new String(chars);                              // a String key compares by value; a char[] would not
            groups.computeIfAbsent(key, k -> new ArrayList<>()).add(w);  // missing keys start as []
        }
        assert groups.size() == 3 && groups.get("aet").size() == 3;

        Map<Character, Integer> freq = new HashMap<>();
        for (char c : "mississippi".toCharArray()) freq.merge(c, 1, Integer::sum);  // missing keys start at 0
        assert freq.get('s') == 4 && freq.get('p') == 2;
    }
}
```

```javascript
const words = ["eat", "tea", "tan", "ate", "nat", "bat"];

const groups = new Map();
for (const w of words) {
  const key = [...w].sort().join("");          // a string key compares by value; an array would not
  if (!groups.has(key)) groups.set(key, []);   // missing keys start as []
  groups.get(key).push(w);
}
console.assert(groups.size === 3 && groups.get("aet").length === 3);

const freq = new Map();
for (const c of "mississippi") freq.set(c, (freq.get(c) ?? 0) + 1);  // missing keys start at 0
console.assert(freq.get("s") === 4 && freq.get("p") === 2);
```

Iteration order: Python `dict` and JavaScript `Map` remember insertion order; C++ `unordered_map` and Java `HashMap` do not promise any order. Never rely on hash map order for a sorted answer.

### Sorted maps and sets

C++ `map`/`set` and Java `TreeMap`/`TreeSet` keep keys in sorted order using a balanced tree. Every operation costs O(log n) instead of O(1), but you get extra powers: the smallest and largest key, and "the first key at least x" (`lower_bound` in C++, `ceilingKey`/`floorKey` in Java). Python and JavaScript have nothing built in; there you usually sort once and use binary search, or reach for a heap.

## Queues and deques

A deque (double-ended queue) adds and removes at both ends in O(1). It is the right tool for BFS and for sliding windows that add on one side and drop from the other.

```python
from collections import deque

q = deque([1, 2, 3])
q.append(4)          # right end
q.appendleft(0)      # left end
assert q.popleft() == 0 and q.pop() == 4
assert list(q) == [1, 2, 3]
```

```cpp
void dequeDemo() {
    deque<int> q = {1, 2, 3};
    q.push_back(4);      // right end
    q.push_front(0);     // left end
    int left = q.front(); q.pop_front();
    int right = q.back(); q.pop_back();
    assert(left == 0 && right == 4);
    assert((q == deque<int>{1, 2, 3}));
}
```

```java
class Toolkit {
    static void dequeDemo() {
        Deque<Integer> q = new ArrayDeque<>(List.of(1, 2, 3));
        q.offerLast(4);      // right end
        q.offerFirst(0);     // left end
        assert q.pollFirst() == 0 && q.pollLast() == 4;
        assert new ArrayList<>(q).equals(List.of(1, 2, 3));
    }
}
```

```javascript
// No built-in deque: push and pop are O(1) at the right end, but unshift and shift are O(n).
const q = [1, 2, 3];
q.push(4);           // right end
q.unshift(0);        // left end, O(n): fine for small arrays only
console.assert(q.shift() === 0 && q.pop() === 4);
console.assert(JSON.stringify(q) === "[1,2,3]");

// For a BFS queue, never shift: keep a head index, so each removal is O(1).
const queue = [1, 2, 3];
let head = 0;
const first = queue[head++];
console.assert(first === 1 && queue.length - head === 2);
```

Indexing the middle of a deque is O(1) in C++ but O(n) in Python, and Java's `ArrayDeque` has no indexing at all, so use a deque for its ends only.

## Heaps: the priority queue

A heap always gives you the smallest (or largest) item quickly. The defaults differ between languages, which is a classic source of bugs.

| Operation | Python `heapq` | C++ `priority_queue` | Java `PriorityQueue` | Cost |
|---|---|---|---|---|
| default order | min-heap | **max-heap** | min-heap | |
| push | `heappush(h, x)` | `pq.push(x)` | `pq.offer(x)` | O(log n) |
| pop the top | `heappop(h)` | `pq.pop()` (returns nothing; read `top()` first) | `pq.poll()` | O(log n) |
| peek the top | `h[0]` | `pq.top()` | `pq.peek()` | O(1) |
| build from n items | `heapify(list)` | constructor from a range | `new PriorityQueue<>(collection)` | O(n) |
| flip the order | push `-x` or `(-priority, item)` | `priority_queue<int, vector<int>, greater<int>>` for a min-heap | `new PriorityQueue<>(Collections.reverseOrder())` for a max-heap | |

JavaScript has no heap in the language. LeetCode's JavaScript environment preloads a priority-queue library (`MinPriorityQueue`, `MaxPriorityQueue`), but in a general interview you may be asked to write one. It is about thirty lines, shown below.

The classic use is keeping the k largest items seen so far: a min-heap of size k, whose top is the k-th largest.

```python
import heapq

def kth_largest(nums, k):
    h = []
    for x in nums:
        heapq.heappush(h, x)
        if len(h) > k:          # keep only the k largest seen so far
            heapq.heappop(h)
    return h[0]

assert kth_largest([3, 2, 1, 5, 6, 4], 2) == 5
```

```cpp
int kthLargest(vector<int>& nums, int k) {
    priority_queue<int, vector<int>, greater<int>> h;  // min-heap; plain priority_queue<int> is a max-heap
    for (int x : nums) {
        h.push(x);
        if ((int)h.size() > k) {   // keep only the k largest seen so far
            h.pop();
        }
    }
    return h.top();
}
```

```java
class Solution {
    public int kthLargest(int[] nums, int k) {
        PriorityQueue<Integer> h = new PriorityQueue<>();  // min-heap by default
        for (int x : nums) {
            h.offer(x);
            if (h.size() > k) {        // keep only the k largest seen so far
                h.poll();
            }
        }
        return h.peek();
    }
}
```

```javascript
class MinHeap {
  constructor() { this.a = []; }
  size() { return this.a.length; }
  peek() { return this.a[0]; }
  push(x) {
    const a = this.a;
    a.push(x);
    let i = a.length - 1;
    while (i > 0) {                     // sift up while smaller than the parent
      const p = (i - 1) >> 1;
      if (a[p] <= a[i]) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop() {
    const a = this.a;
    const top = a[0];
    const last = a.pop();
    if (a.length > 0) {
      a[0] = last;
      let i = 0;
      while (true) {                    // sift down towards the smaller child
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < a.length && a[l] < a[m]) m = l;
        if (r < a.length && a[r] < a[m]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
}

function kthLargest(nums, k) {
  const h = new MinHeap();
  for (const x of nums) {
    h.push(x);
    if (h.size() > k) {       // keep only the k largest seen so far
      h.pop();
    }
  }
  return h.peek();
}

console.assert(kthLargest([3, 2, 1, 5, 6, 4], 2) === 5);
```

> **Common mistake**: Writing a Java max-heap comparator as `(a, b) -> b - a`. If the values can be large or negative, the subtraction can overflow and give the wrong sign. Use `Collections.reverseOrder()` or `(a, b) -> Integer.compare(b, a)`.

## Binary search on a sorted array

You want two answers again and again: the first index where `x` could be inserted to keep the array sorted (the first element `>= x`), and the index just after any elements equal to `x` (the first element `> x`). Python calls these `bisect_left` and `bisect_right`; C++ calls them `lower_bound` and `upper_bound`. Both run in O(log n).

Java's `Arrays.binarySearch` and `Collections.binarySearch` return *some* matching index when there are duplicates, not the first one, and an odd negative number when the value is missing. For interview problems it is usually clearer to write the two small helpers yourself, as in the Java and JavaScript versions below.

```python
from bisect import bisect_left, bisect_right

a = [1, 2, 4, 4, 4, 7]
assert bisect_left(a, 4) == 2 and bisect_right(a, 4) == 5   # 4 appears 3 times
assert bisect_left(a, 5) == 5                               # where 5 would go
```

```cpp
void bisectDemo() {
    vector<int> a = {1, 2, 4, 4, 4, 7};
    int lo = lower_bound(a.begin(), a.end(), 4) - a.begin();   // first index with a[i] >= 4
    int hi = upper_bound(a.begin(), a.end(), 4) - a.begin();   // first index with a[i] > 4
    assert(lo == 2 && hi == 5);                                 // 4 appears 3 times
    assert(lower_bound(a.begin(), a.end(), 5) - a.begin() == 5);  // where 5 would go
}
```

```java
class Toolkit {
    static int lowerBound(int[] a, int x) {   // first index with a[i] >= x
        int lo = 0, hi = a.length;
        while (lo < hi) {
            int mid = (lo + hi) >>> 1;
            if (a[mid] < x) lo = mid + 1; else hi = mid;
        }
        return lo;
    }

    static int upperBound(int[] a, int x) {   // first index with a[i] > x
        int lo = 0, hi = a.length;
        while (lo < hi) {
            int mid = (lo + hi) >>> 1;
            if (a[mid] <= x) lo = mid + 1; else hi = mid;
        }
        return lo;
    }

    static void bisectDemo() {
        int[] a = {1, 2, 4, 4, 4, 7};
        assert lowerBound(a, 4) == 2 && upperBound(a, 4) == 5;   // 4 appears 3 times
        assert lowerBound(a, 5) == 5;                            // where 5 would go
    }
}
```

```javascript
function lowerBound(a, x) {   // first index with a[i] >= x
  let lo = 0, hi = a.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (a[mid] < x) lo = mid + 1; else hi = mid;
  }
  return lo;
}

function upperBound(a, x) {   // first index with a[i] > x
  let lo = 0, hi = a.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (a[mid] <= x) lo = mid + 1; else hi = mid;
  }
  return lo;
}

const a = [1, 2, 4, 4, 4, 7];
console.assert(lowerBound(a, 4) === 2 && upperBound(a, 4) === 5);  // 4 appears 3 times
console.assert(lowerBound(a, 5) === 5);                            // where 5 would go
```

## Strings

Strings are immutable in Python, Java and JavaScript: every "change" builds a new string. Building one piece by piece with `s = s + piece` in a loop can cost O(n²). In C++ a `string` is mutable, and `s += piece` appends in amortised O(1), but `s = s + piece` still makes a copy each time.

```python
parts = []
for i in range(5):
    parts.append(str(i))
assert "".join(parts) == "01234"
```

```cpp
void builderDemo() {
    string s;                      // mutable: += appends in amortised O(1)
    for (int i = 0; i < 5; i++) {
        s += to_string(i);
    }
    assert(s == "01234");
}
```

```java
class Toolkit {
    static void builderDemo() {
        StringBuilder sb = new StringBuilder();   // mutable buffer; String itself is immutable
        for (int i = 0; i < 5; i++) {
            sb.append(i);
        }
        assert sb.toString().equals("01234");
    }
}
```

```javascript
const parts = [];
for (let i = 0; i < 5; i++) {
  parts.push(String(i));
}
console.assert(parts.join("") === "01234");
```

Handy string calls:

| Job | Python | C++ | Java | JavaScript |
|---|---|---|---|---|
| length | `len(s)` | `s.size()` | `s.length()` | `s.length` |
| char at i | `s[i]` | `s[i]` | `s.charAt(i)` | `s[i]` |
| reverse | `s[::-1]` | `reverse(s.begin(), s.end())` | `new StringBuilder(s).reverse().toString()` | `[...s].reverse().join("")` |
| char code and back | `ord(c)`, `chr(n)` | `c - 'a'`, `char('a' + n)` | `c - 'a'`, `(char) ('a' + n)` | `s.charCodeAt(i)`, `String.fromCharCode(n)` |
| is digit / letter or digit | `c.isdigit()`, `c.isalnum()` | `isdigit(c)`, `isalnum(c)` | `Character.isDigit(c)`, `Character.isLetterOrDigit(c)` | `/[0-9]/.test(c)`, `/[a-z0-9]/i.test(c)` |
| split on spaces | `s.split()` | `istringstream` and `>>` | `s.trim().split("\\s+")` | `s.trim().split(/\s+/)` |
| compare contents | `a == b` | `a == b` | `a.equals(b)` (never `==`) | `a === b` |

## Numbers: the traps that differ

| Topic | Python | C++ | Java | JavaScript |
|---|---|---|---|---|
| integer size | unlimited | `int` 32-bit, `long long` 64-bit | `int` 32-bit, `long` 64-bit | `Number` exact up to 2⁵³ - 1; `BigInt` beyond |
| "infinity" start value | `float("inf")` | `INT_MAX`, `LLONG_MAX` | `Integer.MAX_VALUE`, `Long.MAX_VALUE` | `Infinity` |
| `-7 / 2` | `-7 // 2 == -4` (floors) | `-3` (truncates) | `-3` (truncates) | `Math.trunc(-7 / 2) === -3` |
| `-7 % 3` | `2` (sign of divisor) | `-1` (sign of dividend) | `-1` | `-1` |
| default recursion limit | about 1000 frames | limited by stack size | limited by stack size | limited by stack size |

Some consequences:

- In C++ and Java, `a * b` with two `int`s overflows silently before you store it in a `long`. Cast first: `(long long) a * b` or `(long) a * b`.
- In JavaScript, `/` always gives a fraction. Use `Math.floor` or `Math.trunc` for integer division, and `>> 1` only for non-negative values below 2³¹.
- Problems that say "return the answer modulo 10⁹+7" expect you to apply the modulo after every step in all four languages, even in Python where nothing overflows.
- Python's `sys.setrecursionlimit` raises the depth limit, but deep recursion is still slow and can crash; prefer loops for depths in the hundreds of thousands. The same advice holds in the other three.
- Memoising a recursive function is one line in Python (`functools.cache`); elsewhere you keep a hash map or array yourself. You will see both in the recursion and dynamic programming articles.

## Sorting with a key or comparator

All four languages sort in O(n log n), and all four let you choose the order. Python takes a `key` function, and tuples compare item by item; the other three take a comparator that says which of two items comes first.

```python
people = [("asha", 25), ("ben", 30), ("chen", 25)]
# by age descending, then name ascending
order = sorted(people, key=lambda p: (-p[1], p[0]))
assert order == [("ben", 30), ("asha", 25), ("chen", 25)]
```

```cpp
void sortDemo() {
    vector<pair<string, int>> people = {{"asha", 25}, {"ben", 30}, {"chen", 25}};
    // by age descending, then name ascending
    sort(people.begin(), people.end(), [](const auto& p, const auto& q) {
        if (p.second != q.second) return p.second > q.second;
        return p.first < q.first;
    });
    assert((people == vector<pair<string, int>>{{"ben", 30}, {"asha", 25}, {"chen", 25}}));
}
```

```java
class Toolkit {
    record Person(String name, int age) {}

    static void sortDemo() {
        List<Person> people = new ArrayList<>(List.of(
            new Person("asha", 25), new Person("ben", 30), new Person("chen", 25)));
        // by age descending, then name ascending
        people.sort(Comparator.comparingInt(Person::age).reversed()
                              .thenComparing(Person::name));
        assert people.equals(List.of(
            new Person("ben", 30), new Person("asha", 25), new Person("chen", 25)));
    }
}
```

```javascript
const people = [["asha", 25], ["ben", 30], ["chen", 25]];
// by age descending, then name ascending
const order = [...people].sort((p, q) => q[1] - p[1] || (p[0] < q[0] ? -1 : p[0] > q[0] ? 1 : 0));
console.assert(JSON.stringify(order) === JSON.stringify([["ben", 30], ["asha", 25], ["chen", 25]]));
```

A sort is **stable** if items that compare equal keep their original order. Python's sort, Java's sort of objects and JavaScript's `Array.prototype.sort` are stable. C++ `std::sort` is not; use `std::stable_sort` when you need it. The sorting article goes into more detail, including the JavaScript default-sort trap.

## Keep learning

- [Python collections module](https://docs.python.org/3/library/collections.html): `Counter`, `defaultdict` and `deque`, with every method.
- [C++ containers library on cppreference](https://en.cppreference.com/w/cpp/container): each standard container with the cost of every operation.
- [JavaScript Map on MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map): how `Map` differs from a plain object, and why it is the right hash map.
- [Kth Largest Element in an Array on LeetCode](https://leetcode.com/problems/kth-largest-element-in-an-array/): try the heap idea from this article in your language of choice.
