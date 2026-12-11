---
title: Sorting algorithms
summary: How the five classic sorts work, what they cost, what stability means, and how to use your language's built-in sort and custom comparators without falling into the usual traps.
level: beginner
minutes: 15
problems: sort-colors, sort-an-array, merge-sorted-array
---
Every language you will interview in already has a fast, well-tested sort. So why learn how sorting works? Three reasons. Interviewers ask you to write one ("sort this array without the library"), the ideas inside them (splitting in half, partitioning around a pivot, merging two sorted lists) come back in many other problems, and knowing what the built-in sort guarantees stops you from writing subtle bugs.

## Three words to know first

- **In place**: the algorithm rearranges the array it was given and needs only O(1) extra memory (or O(log n) for recursion).
- **Stable**: items that compare equal keep the order they had before sorting. If you sort people by age, a stable sort keeps people of the same age in their original order.
- **Comparison sort**: the algorithm learns about the data only by comparing two items. No comparison sort can beat O(n log n) in the worst case, which is why that figure keeps appearing.

## Selection sort: pick the smallest, repeatedly

Find the smallest item and swap it to the front. Then find the smallest of the rest and swap it to position 1, and so on. Simple, but it always does about n²/2 comparisons, even on sorted input.

```python
def selection_sort(a):
    n = len(a)
    for i in range(n - 1):
        smallest = i
        for j in range(i + 1, n):              # find the smallest item in the unsorted part
            if a[j] < a[smallest]:
                smallest = j
        a[i], a[smallest] = a[smallest], a[i]  # move it to the front of the unsorted part
    return a

assert selection_sort([5, 2, 4, 1, 3]) == [1, 2, 3, 4, 5]
assert selection_sort([]) == []
```

```cpp
void selectionSort(vector<int>& a) {
    int n = a.size();
    for (int i = 0; i < n - 1; i++) {
        int smallest = i;
        for (int j = i + 1; j < n; j++) {      // find the smallest item in the unsorted part
            if (a[j] < a[smallest]) {
                smallest = j;
            }
        }
        swap(a[i], a[smallest]);               // move it to the front of the unsorted part
    }
}
```

```java
class Solution {
    public void selectionSort(int[] a) {
        int n = a.length;
        for (int i = 0; i < n - 1; i++) {
            int smallest = i;
            for (int j = i + 1; j < n; j++) {      // find the smallest item in the unsorted part
                if (a[j] < a[smallest]) {
                    smallest = j;
                }
            }
            int tmp = a[i];                        // move it to the front of the unsorted part
            a[i] = a[smallest];
            a[smallest] = tmp;
        }
    }
}
```

```javascript
function selectionSort(a) {
  const n = a.length;
  for (let i = 0; i < n - 1; i++) {
    let smallest = i;
    for (let j = i + 1; j < n; j++) {          // find the smallest item in the unsorted part
      if (a[j] < a[smallest]) {
        smallest = j;
      }
    }
    [a[i], a[smallest]] = [a[smallest], a[i]]; // move it to the front of the unsorted part
  }
  return a;
}

console.assert(JSON.stringify(selectionSort([5, 2, 4, 1, 3])) === "[1,2,3,4,5]");
console.assert(JSON.stringify(selectionSort([])) === "[]");
```

Selection sort is **not stable**: the long-distance swap can jump an item over another item equal to it. Its one virtue is that it makes at most n - 1 swaps.

## Bubble sort: swap neighbours until nothing moves

Walk through the array swapping any neighbouring pair that is out of order. After one pass the largest item has "bubbled" to the end. Repeat on the rest. If a whole pass makes no swaps, the array is sorted and you can stop early, which makes bubble sort O(n) on input that is already sorted.

```python
def bubble_sort(a):
    n = len(a)
    for end in range(n - 1, 0, -1):
        swapped = False
        for j in range(end):                   # the largest unsorted item bubbles up to position end
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
                swapped = True
        if not swapped:                        # a pass with no swaps: already sorted
            break
    return a

assert bubble_sort([5, 2, 4, 1, 3]) == [1, 2, 3, 4, 5]
assert bubble_sort([1, 2, 3]) == [1, 2, 3]
```

```cpp
void bubbleSort(vector<int>& a) {
    int n = a.size();
    for (int end = n - 1; end > 0; end--) {
        bool swapped = false;
        for (int j = 0; j < end; j++) {        // the largest unsorted item bubbles up to position end
            if (a[j] > a[j + 1]) {
                swap(a[j], a[j + 1]);
                swapped = true;
            }
        }
        if (!swapped) {                        // a pass with no swaps: already sorted
            break;
        }
    }
}
```

```java
class Solution {
    public void bubbleSort(int[] a) {
        int n = a.length;
        for (int end = n - 1; end > 0; end--) {
            boolean swapped = false;
            for (int j = 0; j < end; j++) {        // the largest unsorted item bubbles up to position end
                if (a[j] > a[j + 1]) {
                    int tmp = a[j];
                    a[j] = a[j + 1];
                    a[j + 1] = tmp;
                    swapped = true;
                }
            }
            if (!swapped) {                        // a pass with no swaps: already sorted
                break;
            }
        }
    }
}
```

```javascript
function bubbleSort(a) {
  const n = a.length;
  for (let end = n - 1; end > 0; end--) {
    let swapped = false;
    for (let j = 0; j < end; j++) {            // the largest unsorted item bubbles up to position end
      if (a[j] > a[j + 1]) {
        [a[j], a[j + 1]] = [a[j + 1], a[j]];
        swapped = true;
      }
    }
    if (!swapped) {                            // a pass with no swaps: already sorted
      break;
    }
  }
  return a;
}

console.assert(JSON.stringify(bubbleSort([5, 2, 4, 1, 3])) === "[1,2,3,4,5]");
console.assert(JSON.stringify(bubbleSort([1, 2, 3])) === "[1,2,3]");
```

Bubble sort is stable, because it only swaps neighbours that are strictly out of order. It is mostly a teaching example; insertion sort does the same job better.

## Insertion sort: grow a sorted prefix

This is how most people sort a hand of cards. Keep the left part of the array sorted. Take the next item, shift every bigger item in the sorted part one step right, and drop the item into the gap.

```python
def insertion_sort(a):
    for i in range(1, len(a)):
        key = a[i]
        j = i - 1
        while j >= 0 and a[j] > key:           # shift bigger items one step right
            a[j + 1] = a[j]
            j -= 1
        a[j + 1] = key                         # drop key into the gap
    return a

assert insertion_sort([5, 2, 4, 1, 3]) == [1, 2, 3, 4, 5]
assert insertion_sort([2, 1, 2, 1]) == [1, 1, 2, 2]
```

```cpp
void insertionSort(vector<int>& a) {
    for (int i = 1; i < (int)a.size(); i++) {
        int key = a[i];
        int j = i - 1;
        while (j >= 0 && a[j] > key) {         // shift bigger items one step right
            a[j + 1] = a[j];
            j--;
        }
        a[j + 1] = key;                        // drop key into the gap
    }
}
```

```java
class Solution {
    public void insertionSort(int[] a) {
        for (int i = 1; i < a.length; i++) {
            int key = a[i];
            int j = i - 1;
            while (j >= 0 && a[j] > key) {         // shift bigger items one step right
                a[j + 1] = a[j];
                j--;
            }
            a[j + 1] = key;                        // drop key into the gap
        }
    }
}
```

```javascript
function insertionSort(a) {
  for (let i = 1; i < a.length; i++) {
    const key = a[i];
    let j = i - 1;
    while (j >= 0 && a[j] > key) {             // shift bigger items one step right
      a[j + 1] = a[j];
      j--;
    }
    a[j + 1] = key;                            // drop key into the gap
  }
  return a;
}

console.assert(JSON.stringify(insertionSort([5, 2, 4, 1, 3])) === "[1,2,3,4,5]");
console.assert(JSON.stringify(insertionSort([2, 1, 2, 1])) === "[1,1,2,2]");
```

:::viz insertion-sort

Insertion sort is O(n²) in general, but each item only moves as far as it is out of place. On an array that is already nearly sorted it runs in close to O(n), and on tiny arrays it beats the clever algorithms. That is why real library sorts switch to insertion sort for short runs. It is stable (the `>` rather than `>=` makes sure equal items never jump over each other) and in place.

## Merge sort: split, sort, merge

Merge sort is divide and conquer. Split the array in half, sort each half (by recursion), then **merge** the two sorted halves by repeatedly taking the smaller front item. There are about log₂ n levels of splitting and each level does O(n) work merging, so the total is O(n log n) in every case.

```python
def merge_sort(a):
    if len(a) <= 1:                            # base case: already sorted
        return a
    mid = len(a) // 2
    left = merge_sort(a[:mid])
    right = merge_sort(a[mid:])
    return merge_halves(left, right)

def merge_halves(left, right):
    out = []
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:                # <= takes the left item on ties: this keeps it stable
            out.append(left[i])
            i += 1
        else:
            out.append(right[j])
            j += 1
    out.extend(left[i:])                       # one side may have items left over
    out.extend(right[j:])
    return out

assert merge_sort([5, 2, 4, 1, 3]) == [1, 2, 3, 4, 5]
assert merge_sort([3, 3, 1]) == [1, 3, 3]
```

```cpp
vector<int> mergeHalves(const vector<int>& left, const vector<int>& right) {
    vector<int> out;
    size_t i = 0, j = 0;
    while (i < left.size() && j < right.size()) {
        if (left[i] <= right[j]) {             // <= takes the left item on ties: this keeps it stable
            out.push_back(left[i++]);
        } else {
            out.push_back(right[j++]);
        }
    }
    out.insert(out.end(), left.begin() + i, left.end());    // one side may have items left over
    out.insert(out.end(), right.begin() + j, right.end());
    return out;
}

vector<int> mergeSort(const vector<int>& a) {
    if (a.size() <= 1) {                       // base case: already sorted
        return a;
    }
    size_t mid = a.size() / 2;
    vector<int> left = mergeSort(vector<int>(a.begin(), a.begin() + mid));
    vector<int> right = mergeSort(vector<int>(a.begin() + mid, a.end()));
    return mergeHalves(left, right);
}
```

```java
class Solution {
    public int[] mergeSort(int[] a) {
        if (a.length <= 1) {                       // base case: already sorted
            return a;
        }
        int mid = a.length / 2;
        int[] left = mergeSort(Arrays.copyOfRange(a, 0, mid));
        int[] right = mergeSort(Arrays.copyOfRange(a, mid, a.length));
        return mergeHalves(left, right);
    }

    private int[] mergeHalves(int[] left, int[] right) {
        int[] out = new int[left.length + right.length];
        int i = 0, j = 0, k = 0;
        while (i < left.length && j < right.length) {
            if (left[i] <= right[j]) {             // <= takes the left item on ties: this keeps it stable
                out[k++] = left[i++];
            } else {
                out[k++] = right[j++];
            }
        }
        while (i < left.length) out[k++] = left[i++];     // one side may have items left over
        while (j < right.length) out[k++] = right[j++];
        return out;
    }
}
```

```javascript
function mergeSort(a) {
  if (a.length <= 1) {                         // base case: already sorted
    return a;
  }
  const mid = Math.floor(a.length / 2);
  const left = mergeSort(a.slice(0, mid));
  const right = mergeSort(a.slice(mid));
  return mergeHalves(left, right);
}

function mergeHalves(left, right) {
  const out = [];
  let i = 0, j = 0;
  while (i < left.length && j < right.length) {
    if (left[i] <= right[j]) {                 // <= takes the left item on ties: this keeps it stable
      out.push(left[i++]);
    } else {
      out.push(right[j++]);
    }
  }
  return out.concat(left.slice(i), right.slice(j));  // one side may have items left over
}

console.assert(JSON.stringify(mergeSort([5, 2, 4, 1, 3])) === "[1,2,3,4,5]");
console.assert(JSON.stringify(mergeSort([3, 3, 1])) === "[1,3,3]");
```

:::viz merge-sort

Merge sort is stable and its O(n log n) never degrades, but it needs O(n) extra memory for the merged output. It is the natural choice for linked lists (where merging needs no extra array) and for data too big to fit in memory.

## Quick sort: partition around a pivot

Quick sort is also divide and conquer, but the work happens *before* the recursion. Pick a **pivot**, then **partition**: move every item smaller than the pivot to its left and everything else to its right. The pivot is now in its final place, and you sort the two sides independently. No merge step is needed.

```python
import random

def quick_sort(a, lo=0, hi=None):
    if hi is None:
        hi = len(a) - 1
    if lo >= hi:                               # zero or one item: nothing to do
        return a
    p = partition(a, lo, hi)
    quick_sort(a, lo, p - 1)
    quick_sort(a, p + 1, hi)
    return a

def partition(a, lo, hi):
    r = random.randint(lo, hi)                 # a random pivot avoids the sorted-input worst case
    a[r], a[hi] = a[hi], a[r]
    pivot = a[hi]
    store = lo                                 # a[lo:store] holds items smaller than the pivot
    for j in range(lo, hi):
        if a[j] < pivot:
            a[store], a[j] = a[j], a[store]
            store += 1
    a[store], a[hi] = a[hi], a[store]          # the pivot moves to its final place
    return store

assert quick_sort([5, 2, 4, 1, 3]) == [1, 2, 3, 4, 5]
assert quick_sort([3, 1, 3, 1]) == [1, 1, 3, 3]
```

```cpp
int partition(vector<int>& a, int lo, int hi) {
    int r = lo + rand() % (hi - lo + 1);       // a random pivot avoids the sorted-input worst case
    swap(a[r], a[hi]);
    int pivot = a[hi];
    int store = lo;                            // a[lo..store-1] holds items smaller than the pivot
    for (int j = lo; j < hi; j++) {
        if (a[j] < pivot) {
            swap(a[store], a[j]);
            store++;
        }
    }
    swap(a[store], a[hi]);                     // the pivot moves to its final place
    return store;
}

void quickSort(vector<int>& a, int lo, int hi) {
    if (lo >= hi) {                            // zero or one item: nothing to do
        return;
    }
    int p = partition(a, lo, hi);
    quickSort(a, lo, p - 1);
    quickSort(a, p + 1, hi);
}
```

```java
class Solution {
    private final Random rng = new Random();

    public void quickSort(int[] a, int lo, int hi) {
        if (lo >= hi) {                            // zero or one item: nothing to do
            return;
        }
        int p = partition(a, lo, hi);
        quickSort(a, lo, p - 1);
        quickSort(a, p + 1, hi);
    }

    private int partition(int[] a, int lo, int hi) {
        int r = lo + rng.nextInt(hi - lo + 1);     // a random pivot avoids the sorted-input worst case
        swap(a, r, hi);
        int pivot = a[hi];
        int store = lo;                            // a[lo..store-1] holds items smaller than the pivot
        for (int j = lo; j < hi; j++) {
            if (a[j] < pivot) {
                swap(a, store, j);
                store++;
            }
        }
        swap(a, store, hi);                        // the pivot moves to its final place
        return store;
    }

    private void swap(int[] a, int i, int j) {
        int tmp = a[i];
        a[i] = a[j];
        a[j] = tmp;
    }
}
```

```javascript
function quickSort(a, lo = 0, hi = a.length - 1) {
  if (lo >= hi) {                              // zero or one item: nothing to do
    return a;
  }
  const p = partition(a, lo, hi);
  quickSort(a, lo, p - 1);
  quickSort(a, p + 1, hi);
  return a;
}

function partition(a, lo, hi) {
  const r = lo + Math.floor(Math.random() * (hi - lo + 1));  // a random pivot avoids the sorted-input worst case
  [a[r], a[hi]] = [a[hi], a[r]];
  const pivot = a[hi];
  let store = lo;                              // a[lo..store-1] holds items smaller than the pivot
  for (let j = lo; j < hi; j++) {
    if (a[j] < pivot) {
      [a[store], a[j]] = [a[j], a[store]];
      store++;
    }
  }
  [a[store], a[hi]] = [a[hi], a[store]];       // the pivot moves to its final place
  return store;
}

console.assert(JSON.stringify(quickSort([5, 2, 4, 1, 3])) === "[1,2,3,4,5]");
console.assert(JSON.stringify(quickSort([3, 1, 3, 1])) === "[1,1,3,3]");
```

In C++ and Java, call it as `quickSort(a, 0, n - 1)`.

When the pivot splits the array roughly in half, quick sort is O(n log n), and in practice it is very fast because it works in place with simple, cache-friendly loops. When the pivot is always the smallest or largest item, each split peels off only one element and the cost becomes O(n²). Always picking the last element as the pivot hits exactly that case on already sorted input, which is why the code above picks a random pivot.

> **Common mistake**: Forgetting about duplicates. With this partition, an array where every value is the same still degrades to O(n²), because nothing is "smaller than the pivot". The fix is a **three-way partition** into smaller, equal and larger parts, which is exactly the trick behind the Sort Colors problem.

Quick sort is not stable, and its recursion uses O(log n) stack space on average.

## The comparison table

| Algorithm | Best | Average | Worst | Extra space | Stable |
|---|---|---|---|---|---|
| Selection sort | O(n²) | O(n²) | O(n²) | O(1) | No |
| Bubble sort (with early exit) | O(n) | O(n²) | O(n²) | O(1) | Yes |
| Insertion sort | O(n) | O(n²) | O(n²) | O(1) | Yes |
| Merge sort | O(n log n) | O(n log n) | O(n log n) | O(n) | Yes |
| Quick sort (random pivot) | O(n log n) | O(n log n) | O(n²), very unlikely | O(log n) average | No |

## Why stability matters

Stability lets you sort by several keys in passes. Suppose you have orders and want them sorted by customer, and within each customer by date. With a stable sort you can sort by date first, then by customer: the second sort keeps the date order among orders of the same customer. With an unstable sort, the first pass could be scrambled.

In everyday code you usually sort once with a combined key or comparator instead (see below), but stability still matters whenever equal items carry other data you care about.

## The built-in sorts

In real code and in most interview problems, use the library sort. It is O(n log n), heavily optimised and well tested. Here is what each language gives you:

| Language | Call | Algorithm | Stable | Notes |
|---|---|---|---|---|
| Python | `list.sort()` in place, `sorted(xs)` new list | Timsort | Yes | `list.sort()` returns `None`; use `key=` and `reverse=True` |
| C++ | `sort(v.begin(), v.end())` | introsort (quick sort that falls back to heap sort) | No | `stable_sort` when you need stability; O(n log n) worst case |
| Java | `Arrays.sort(int[])` | dual-pivot quick sort | No (irrelevant for primitives) | descending order needs `Integer[]` or a reverse afterwards |
| Java | `Arrays.sort(T[])`, `Collections.sort(list)`, `list.sort(cmp)` | Timsort | Yes | takes a `Comparator` |
| JavaScript | `arr.sort(cmp)` in place, `arr.toSorted(cmp)` new array | engine-specific (Timsort in V8) | Yes (required since ES2019) | **without `cmp`, it compares items as strings** |

```python
nums = [10, 9, 1, 100]
assert sorted(nums) == [1, 9, 10, 100]                 # a new list; nums is unchanged
assert sorted(nums, reverse=True) == [100, 10, 9, 1]
nums.sort()                                            # in place; returns None
assert nums == [1, 9, 10, 100]
```

```cpp
void builtinSortDemo() {
    vector<int> nums = {10, 9, 1, 100};
    vector<int> copy = nums;                           // sort works in place, so copy if you need the original
    sort(copy.begin(), copy.end());
    assert((copy == vector<int>{1, 9, 10, 100}));
    sort(copy.begin(), copy.end(), greater<int>());    // descending
    assert((copy == vector<int>{100, 10, 9, 1}));
    sort(nums.begin(), nums.end());                    // in place
    assert((nums == vector<int>{1, 9, 10, 100}));
}
```

```java
class SortDemo {
    static void builtinSortDemo() {
        int[] nums = {10, 9, 1, 100};
        int[] copy = nums.clone();                         // sort works in place, so copy if you need the original
        Arrays.sort(copy);
        assert Arrays.equals(copy, new int[]{1, 9, 10, 100});
        Integer[] boxed = {10, 9, 1, 100};                 // descending needs objects, not int[]
        Arrays.sort(boxed, Collections.reverseOrder());
        assert Arrays.equals(boxed, new Integer[]{100, 10, 9, 1});
        List<Integer> list = new ArrayList<>(List.of(10, 9, 1, 100));
        Collections.sort(list);                            // in place
        assert list.equals(List.of(1, 9, 10, 100));
    }
}
```

```javascript
const nums = [10, 9, 1, 100];
console.assert(JSON.stringify([...nums].sort()) === "[1,10,100,9]");             // trap: compared as strings
console.assert(JSON.stringify([...nums].sort((a, b) => a - b)) === "[1,9,10,100]");
console.assert(JSON.stringify([...nums].sort((a, b) => b - a)) === "[100,10,9,1]");  // descending
nums.sort((a, b) => a - b);                                                      // in place; returns the same array
console.assert(JSON.stringify(nums) === "[1,9,10,100]");
```

> **Common mistake**: In JavaScript, `[10, 9, 1, 100].sort()` gives `[1, 10, 100, 9]`. With no comparator, every item is converted to a string and compared character by character, so "100" comes before "9". Always pass `(a, b) => a - b` for numbers.

When should you *not* reach for the built-in sort?

- The problem says not to, or asks you to implement one (like Sort an Array).
- You only need the k smallest or largest items: a heap gives O(n log k), and C++ `nth_element` or a quickselect gives O(n) on average.
- The values are small integers in a known range: counting how many of each value and writing them back is O(n + range). Sort Colors, with only the values 0, 1 and 2, is the classic case.
- You are merging data that is already sorted: a single merge pass is O(n), as in Merge Sorted Array.

## Custom comparators

A comparator answers one question: given two items `a` and `b`, which comes first? The conventions differ:

- **Python** prefers a `key` function: compute a value for each item and sort by it. Tuples compare item by item, which handles ties. When the order truly depends on looking at two items together, wrap a two-argument function with `functools.cmp_to_key`.
- **C++** takes a function returning `true` when `a` must come before `b`. It must be a strict ordering: for equal items it must return `false`.
- **Java** takes a `Comparator` returning a negative number, zero or a positive number. `Comparator.comparing...` and `thenComparing` build one without arithmetic.
- **JavaScript** takes a function returning a negative number, zero or a positive number.

Sort words by length, and words of equal length alphabetically:

```python
from functools import cmp_to_key

words = ["pear", "fig", "apple", "kiwi", "date"]
# shorter first; equal lengths in alphabetical order
by_len = sorted(words, key=lambda w: (len(w), w))
assert by_len == ["fig", "date", "kiwi", "pear", "apple"]

def compare(a, b):                             # negative: a first, positive: b first, zero: tie
    if len(a) != len(b):
        return len(a) - len(b)
    return (a > b) - (a < b)

assert sorted(words, key=cmp_to_key(compare)) == by_len
```

```cpp
void comparatorDemo() {
    vector<string> words = {"pear", "fig", "apple", "kiwi", "date"};
    // shorter first; equal lengths in alphabetical order
    sort(words.begin(), words.end(), [](const string& a, const string& b) {
        if (a.size() != b.size()) return a.size() < b.size();  // true means a goes first
        return a < b;                                            // must be false when a equals b
    });
    assert((words == vector<string>{"fig", "date", "kiwi", "pear", "apple"}));
}
```

```java
class SortDemo {
    static void comparatorDemo() {
        List<String> words = new ArrayList<>(List.of("pear", "fig", "apple", "kiwi", "date"));
        // shorter first; equal lengths in alphabetical order
        words.sort(Comparator.comparingInt(String::length).thenComparing(Comparator.naturalOrder()));
        assert words.equals(List.of("fig", "date", "kiwi", "pear", "apple"));

        List<String> again = new ArrayList<>(List.of("pear", "fig", "apple", "kiwi", "date"));
        again.sort((a, b) -> {                         // negative: a first, positive: b first, zero: tie
            if (a.length() != b.length()) return Integer.compare(a.length(), b.length());
            return a.compareTo(b);
        });
        assert again.equals(words);
    }
}
```

```javascript
const words = ["pear", "fig", "apple", "kiwi", "date"];
// shorter first; equal lengths in alphabetical order
const byLen = [...words].sort((a, b) => {     // negative: a first, positive: b first, zero: tie
  if (a.length !== b.length) return a.length - b.length;
  return a < b ? -1 : a > b ? 1 : 0;
});
console.assert(JSON.stringify(byLen) === JSON.stringify(["fig", "date", "kiwi", "pear", "apple"]));
```

Comparator traps, one per language:

- **C++**: a comparator that returns `true` for equal items, such as `a <= b`, breaks the rules `std::sort` relies on. The result is undefined behaviour, which can mean a wrong order or a crash.
- **Java**: `(a, b) -> a - b` overflows when the values are far apart (for example a large positive minus a large negative) and then sorts wrongly. Use `Integer.compare(a, b)`.
- **JavaScript**: `(a, b) => a > b` returns `true` or `false`, which become 1 and 0 and never a negative number, so the sort can come out wrong. Return a number.
- **Python**: `list.sort()` returns `None`, so `xs = xs.sort()` throws your list away. Use `xs.sort()` on its own line, or `xs = sorted(xs)`.

## The merge step on its own: merge sorted array

The merge from merge sort solves a common problem by itself. You get `nums1` with `m` sorted values followed by `n` empty slots, and a sorted `nums2` of length `n`; merge them into `nums1` in place. Filling from the *back* means you never overwrite a value you still need.

```python
def merge_sorted(nums1, m, nums2, n):
    i, j, k = m - 1, n - 1, m + n - 1
    while j >= 0:                              # once nums2 is used up, the rest of nums1 is already in place
        if i >= 0 and nums1[i] > nums2[j]:
            nums1[k] = nums1[i]
            i -= 1
        else:
            nums1[k] = nums2[j]
            j -= 1
        k -= 1
    return nums1

assert merge_sorted([1, 2, 3, 0, 0, 0], 3, [2, 5, 6], 3) == [1, 2, 2, 3, 5, 6]
assert merge_sorted([0], 0, [1], 1) == [1]
```

```cpp
void mergeSorted(vector<int>& nums1, int m, vector<int>& nums2, int n) {
    int i = m - 1, j = n - 1, k = m + n - 1;
    while (j >= 0) {                           // once nums2 is used up, the rest of nums1 is already in place
        if (i >= 0 && nums1[i] > nums2[j]) {
            nums1[k] = nums1[i];
            i--;
        } else {
            nums1[k] = nums2[j];
            j--;
        }
        k--;
    }
}
```

```java
class Solution {
    public void mergeSorted(int[] nums1, int m, int[] nums2, int n) {
        int i = m - 1, j = n - 1, k = m + n - 1;
        while (j >= 0) {                           // once nums2 is used up, the rest of nums1 is already in place
            if (i >= 0 && nums1[i] > nums2[j]) {
                nums1[k] = nums1[i];
                i--;
            } else {
                nums1[k] = nums2[j];
                j--;
            }
            k--;
        }
    }
}
```

```javascript
function mergeSorted(nums1, m, nums2, n) {
  let i = m - 1, j = n - 1, k = m + n - 1;
  while (j >= 0) {                             // once nums2 is used up, the rest of nums1 is already in place
    if (i >= 0 && nums1[i] > nums2[j]) {
      nums1[k] = nums1[i];
      i--;
    } else {
      nums1[k] = nums2[j];
      j--;
    }
    k--;
  }
  return nums1;
}

console.assert(JSON.stringify(mergeSorted([1, 2, 3, 0, 0, 0], 3, [2, 5, 6], 3)) === "[1,2,2,3,5,6]");
console.assert(JSON.stringify(mergeSorted([0], 0, [1], 1)) === "[1]");
```

O(m + n) time and O(1) extra space, far better than copying everything together and calling a sort.

## Keep learning

- [VisuAlgo sorting](https://visualgo.net/en/sorting): animations of every algorithm in this article on your own input.
- [Sort an Array on LeetCode](https://leetcode.com/problems/sort-an-array/): implement merge sort or quick sort yourself; the library sort is not the point here.
- [JavaScript Array sort on MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort): the full rules for comparators and the default string ordering.
- [Python Sorting Techniques](https://docs.python.org/3/howto/sorting.html): `key` functions, stability and multi-pass sorting explained with short examples.
