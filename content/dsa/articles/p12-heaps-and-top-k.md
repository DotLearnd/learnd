---
title: Heaps and "top k" problems
summary: Priority queues in four languages, the size-k heap trick, merging sorted lists, and two heaps for a running median.
level: intermediate
minutes: 16
problems: kth-largest-element-in-an-array, top-k-frequent-elements, k-closest-points-to-origin, merge-k-sorted-lists, task-scheduler, find-median-from-data-stream, kth-largest-element-in-a-stream, last-stone-weight
---
A heap gives you the smallest item at any moment, with O(log n) insert and remove and O(1) to look at the top. Whenever a problem says **"the k largest", "the k closest", "always process the cheapest next"** or "merge sorted streams", think heap.

## Priority queues in one minute

Every language except JavaScript has a heap built in, but they do not all agree on which end is on top:

| Language | Min-heap (smallest on top) | Max-heap (largest on top) |
|---|---|---|
| Python | `heapq` functions on a plain list | push `-x`, negate when you pop |
| C++ | `priority_queue<int, vector<int>, greater<int>>` | `priority_queue<int>` (the default) |
| Java | `PriorityQueue<Integer>` (the default) | `new PriorityQueue<>(Collections.reverseOrder())` |
| JavaScript | none built in: use the small `MinHeap` class below | `new MinHeap((a, b) => a > b)` |

```python
import heapq

h = []
for x in (5, 1, 8, 3):
    heapq.heappush(h, x)
assert h[0] == 1
assert [heapq.heappop(h) for _ in range(4)] == [1, 3, 5, 8]

nums = [5, 1, 8, 3]
heapq.heapify(nums)            # O(n), rearranges in place
assert nums[0] == 1
```

```cpp
void heap_basics() {
    priority_queue<int, vector<int>, greater<int>> h;     // min-heap
    for (int x : {5, 1, 8, 3})
        h.push(x);
    assert(h.top() == 1);
    vector<int> popped;
    while (!h.empty()) {
        popped.push_back(h.top());
        h.pop();
    }
    assert((popped == vector<int>{1, 3, 5, 8}));

    vector<int> nums = {5, 1, 8, 3};
    priority_queue<int, vector<int>, greater<int>> h2(nums.begin(), nums.end());   // O(n) build
    assert(h2.top() == 1);
}
```

```java
class Solution {
    void heapBasics() {
        PriorityQueue<Integer> h = new PriorityQueue<>();     // min-heap
        for (int x : new int[]{5, 1, 8, 3})
            h.add(x);
        assert h.peek() == 1;
        List<Integer> popped = new ArrayList<>();
        while (!h.isEmpty())
            popped.add(h.poll());
        assert popped.equals(List.of(1, 3, 5, 8));

        PriorityQueue<Integer> h2 = new PriorityQueue<>(List.of(5, 1, 8, 3));   // O(n) build
        assert h2.peek() == 1;
    }
}
```

```javascript
// JavaScript has no built-in heap, so here is a small one.
// less(a, b) says whether a should come out before b.
class MinHeap {
    constructor(less = (a, b) => a < b) {
        this.h = [];
        this.less = less;
    }
    size() { return this.h.length; }
    peek() { return this.h[0]; }
    push(x) {
        const h = this.h;
        h.push(x);
        let i = h.length - 1;
        while (i > 0) {                       // sift up
            const p = (i - 1) >> 1;
            if (!this.less(h[i], h[p])) break;
            [h[i], h[p]] = [h[p], h[i]];
            i = p;
        }
    }
    pop() {
        const h = this.h;
        const top = h[0];
        const last = h.pop();
        if (h.length) {
            h[0] = last;
            let i = 0;
            while (true) {                    // sift down
                const l = 2 * i + 1, r = l + 1;
                let m = i;
                if (l < h.length && this.less(h[l], h[m])) m = l;
                if (r < h.length && this.less(h[r], h[m])) m = r;
                if (m === i) break;
                [h[i], h[m]] = [h[m], h[i]];
                i = m;
            }
        }
        return top;
    }
}

const h = new MinHeap();
for (const x of [5, 1, 8, 3])
    h.push(x);
console.assert(h.peek() === 1);
const popped = [];
while (h.size())
    popped.push(h.pop());
console.assert(JSON.stringify(popped) === "[1,3,5,8]");
```

:::viz heap

The heap lives in an array: the children of index `i` are at `2i + 1` and `2i + 2`. A push adds at the end and swaps upward while the new item beats its parent; a pop moves the last item to the root and swaps it downward. Both walk one path of the tree, which is O(log n). Building a heap from n items at once ("heapify") is O(n).

To keep an item together with its priority, Python pushes tuples `(priority, item)`, which compare by the first element, then the second. C++ does the same with `pair` or `tuple`. Java and the JavaScript class above take a comparison function instead, so you say exactly what to compare.

## The size-k heap trick

**Problem.** Find the kth largest element. Sorting is O(n log n). Better: keep a min-heap of the **k largest elements seen so far**. Its top is the smallest of those, which is exactly the kth largest. Every new element bigger than the top replaces it.

```python
def find_kth_largest(nums, k):
    h = nums[:k]
    heapq.heapify(h)
    for x in nums[k:]:
        if x > h[0]:
            heapq.heapreplace(h, x)     # pop the smallest and push x in one step
    return h[0]

assert find_kth_largest([3, 2, 3, 1, 2, 4, 5, 5, 6], 4) == 4
```

```cpp
int find_kth_largest(const vector<int>& nums, int k) {
    priority_queue<int, vector<int>, greater<int>> h(nums.begin(), nums.begin() + k);
    for (int i = k; i < (int)nums.size(); i++) {
        int x = nums[i];
        if (x > h.top()) {
            h.pop();                    // drop the smallest, then add x
            h.push(x);
        }
    }
    return h.top();
}
```

```java
class Solution {
    int findKthLargest(int[] nums, int k) {
        PriorityQueue<Integer> h = new PriorityQueue<>();
        for (int i = 0; i < k; i++)
            h.add(nums[i]);
        for (int i = k; i < nums.length; i++) {
            int x = nums[i];
            if (x > h.peek()) {
                h.poll();               // drop the smallest, then add x
                h.add(x);
            }
        }
        return h.peek();
    }
}
```

```javascript
function findKthLargest(nums, k) {
    const h = new MinHeap();
    for (let i = 0; i < k; i++)
        h.push(nums[i]);
    for (let i = k; i < nums.length; i++) {
        const x = nums[i];
        if (x > h.peek()) {
            h.pop();                    // drop the smallest, then add x
            h.push(x);
        }
    }
    return h.peek();
}

console.assert(findKthLargest([3, 2, 3, 1, 2, 4, 5, 5, 6], 4) === 4);
```

That is O(n log k) time and O(k) space, which matters when k is small and n is huge or arriving as a stream. **Kth largest in a stream** is this exact idea, with the heap kept alive between calls.

> **Key idea**: For the k **largest**, keep a **min**-heap of size k (so you can throw out the smallest). For the k **smallest**, keep a **max**-heap of size k. It feels backwards the first time.

## Top k frequent elements

Count with a hash map (Python's `Counter`, C++ `unordered_map`, Java `HashMap`, JavaScript `Map`), then pick the k biggest counts with a size-k min-heap ordered by count. Python's `heapq.nlargest` runs that size-k heap for you; in the other languages you write it out.

```python
from collections import Counter

def top_k_frequent(nums, k):
    counts = Counter(nums)
    return heapq.nlargest(k, counts, key=counts.get)

assert sorted(top_k_frequent([1, 1, 1, 2, 2, 3], 2)) == [1, 2]
```

```cpp
vector<int> top_k_frequent(const vector<int>& nums, int k) {
    unordered_map<int, int> counts;
    for (int x : nums)
        counts[x]++;
    // min-heap of (count, value), never larger than k
    priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> h;
    for (auto& [x, c] : counts) {
        h.push({c, x});
        if ((int)h.size() > k)
            h.pop();                    // drop the least frequent
    }
    vector<int> out;
    while (!h.empty()) {
        out.push_back(h.top().second);
        h.pop();
    }
    return out;
}
```

```java
class Solution {
    int[] topKFrequent(int[] nums, int k) {
        Map<Integer, Integer> counts = new HashMap<>();
        for (int x : nums)
            counts.merge(x, 1, Integer::sum);
        // min-heap of values ordered by count, never larger than k
        PriorityQueue<Integer> h = new PriorityQueue<>((a, b) -> counts.get(a) - counts.get(b));
        for (int x : counts.keySet()) {
            h.add(x);
            if (h.size() > k)
                h.poll();               // drop the least frequent
        }
        int[] out = new int[h.size()];
        for (int i = 0; i < out.length; i++)
            out[i] = h.poll();
        return out;
    }
}
```

```javascript
function topKFrequent(nums, k) {
    const counts = new Map();
    for (const x of nums)
        counts.set(x, (counts.get(x) || 0) + 1);
    // min-heap of values ordered by count, never larger than k
    const h = new MinHeap((a, b) => counts.get(a) < counts.get(b));
    for (const x of counts.keys()) {
        h.push(x);
        if (h.size() > k)
            h.pop();                    // drop the least frequent
    }
    const out = [];
    while (h.size())
        out.push(h.pop());
    return out;
}

console.assert(JSON.stringify(topKFrequent([1, 1, 1, 2, 2, 3], 2).sort((a, b) => a - b)) === "[1,2]");
```

There is also an O(n) method with "bucket sort": make a list of buckets indexed by count, put each number in the bucket for its count, and read the buckets from the highest count down.

## K closest points

The same trick with a different key. For the k closest, keep a **max**-heap of size k on distance, so the farthest of the kept points is the one you throw out. Python, with only a min-heap, pushes negated distances.

```python
def k_closest(points, k):
    h = []
    for x, y in points:
        d = x * x + y * y               # no need for the square root to compare
        heapq.heappush(h, (-d, x, y))
        if len(h) > k:
            heapq.heappop(h)            # drop the farthest
    return [[x, y] for _, x, y in h]

assert sorted(k_closest([[3, 3], [5, -1], [-2, 4]], 2)) == [[-2, 4], [3, 3]]
```

```cpp
vector<vector<int>> k_closest(const vector<vector<int>>& points, int k) {
    priority_queue<tuple<int, int, int>> h;     // max-heap on distance
    for (auto& p : points) {
        int x = p[0], y = p[1];
        int d = x * x + y * y;          // no need for the square root to compare
        h.push({d, x, y});
        if ((int)h.size() > k)
            h.pop();                    // drop the farthest
    }
    vector<vector<int>> out;
    while (!h.empty()) {
        auto [d, x, y] = h.top();
        h.pop();
        out.push_back({x, y});
    }
    return out;
}
```

```java
class Solution {
    int[][] kClosest(int[][] points, int k) {
        // {d, x, y}, max-heap on distance
        PriorityQueue<int[]> h = new PriorityQueue<>((a, b) -> Integer.compare(b[0], a[0]));
        for (int[] p : points) {
            int x = p[0], y = p[1];
            int d = x * x + y * y;      // no need for the square root to compare
            h.add(new int[]{d, x, y});
            if (h.size() > k)
                h.poll();               // drop the farthest
        }
        int[][] out = new int[h.size()][];
        for (int i = 0; i < out.length; i++) {
            int[] e = h.poll();
            out[i] = new int[]{e[1], e[2]};
        }
        return out;
    }
}
```

```javascript
function kClosest(points, k) {
    const h = new MinHeap((a, b) => a[0] > b[0]);   // [d, x, y], max-heap on distance
    for (const [x, y] of points) {
        const d = x * x + y * y;        // no need for the square root to compare
        h.push([d, x, y]);
        if (h.size() > k)
            h.pop();                    // drop the farthest
    }
    const out = [];
    while (h.size()) {
        const [, x, y] = h.pop();
        out.push([x, y]);
    }
    return out;
}

console.assert(JSON.stringify(kClosest([[3, 3], [5, -1], [-2, 4]], 2).sort((a, b) => a[0] - b[0])) ===
    "[[-2,4],[3,3]]");
```

## Merging k sorted lists

Put the first element of every list in a heap. Repeatedly pop the smallest, output it, and push the next element from the same list. The heap never holds more than k items, so the cost is O(N log k) for N elements in total.

```python
def merge_k_sorted(lists):
    h = [(lst[0], i, 0) for i, lst in enumerate(lists) if lst]
    heapq.heapify(h)
    out = []
    while h:
        val, i, j = heapq.heappop(h)
        out.append(val)
        if j + 1 < len(lists[i]):
            heapq.heappush(h, (lists[i][j + 1], i, j + 1))
    return out

assert merge_k_sorted([[1, 4, 5], [1, 3, 4], [2, 6]]) == [1, 1, 2, 3, 4, 4, 5, 6]
```

```cpp
vector<int> merge_k_sorted(const vector<vector<int>>& lists) {
    // (value, which list, index in that list), smallest value on top
    priority_queue<tuple<int, int, int>, vector<tuple<int, int, int>>, greater<>> h;
    for (int i = 0; i < (int)lists.size(); i++)
        if (!lists[i].empty())
            h.push({lists[i][0], i, 0});
    vector<int> out;
    while (!h.empty()) {
        auto [val, i, j] = h.top();
        h.pop();
        out.push_back(val);
        if (j + 1 < (int)lists[i].size())
            h.push({lists[i][j + 1], i, j + 1});
    }
    return out;
}
```

```java
class Solution {
    List<Integer> mergeKSorted(int[][] lists) {
        // {value, which list, index in that list}, smallest value on top
        PriorityQueue<int[]> h = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
        for (int i = 0; i < lists.length; i++)
            if (lists[i].length > 0)
                h.add(new int[]{lists[i][0], i, 0});
        List<Integer> out = new ArrayList<>();
        while (!h.isEmpty()) {
            int[] e = h.poll();
            int val = e[0], i = e[1], j = e[2];
            out.add(val);
            if (j + 1 < lists[i].length)
                h.add(new int[]{lists[i][j + 1], i, j + 1});
        }
        return out;
    }
}
```

```javascript
function mergeKSorted(lists) {
    // [value, which list, index in that list], smallest value on top
    const h = new MinHeap((a, b) => a[0] < b[0]);
    lists.forEach((lst, i) => {
        if (lst.length)
            h.push([lst[0], i, 0]);
    });
    const out = [];
    while (h.size()) {
        const [val, i, j] = h.pop();
        out.push(val);
        if (j + 1 < lists[i].length)
            h.push([lists[i][j + 1], i, j + 1]);
    }
    return out;
}

console.assert(JSON.stringify(mergeKSorted([[1, 4, 5], [1, 3, 4], [2, 6]])) === "[1,1,2,3,4,4,5,6]");
```

With linked lists, store the node itself in the heap entry. In Python push `(node.val, i, node)`: the index `i` sits in the middle as a tiebreaker, so Python never has to compare two nodes (which would raise a TypeError). In C++, Java and JavaScript, give the heap a comparator that looks only at `val`.

## Two heaps: the running median

Keep the smaller half of the numbers in a max-heap and the larger half in a min-heap, with the sizes equal or the small side one bigger. The median is then at the top of one or both heaps.

```python
class MedianFinder:
    def __init__(self):
        self.small = []     # max-heap via negatives
        self.large = []     # min-heap

    def addNum(self, x):
        heapq.heappush(self.small, -x)
        heapq.heappush(self.large, -heapq.heappop(self.small))   # move the biggest small one across
        if len(self.large) > len(self.small):
            heapq.heappush(self.small, -heapq.heappop(self.large))

    def findMedian(self):
        if len(self.small) > len(self.large):
            return float(-self.small[0])
        return (-self.small[0] + self.large[0]) / 2

m = MedianFinder()
m.addNum(1); m.addNum(2)
assert m.findMedian() == 1.5
m.addNum(3)
assert m.findMedian() == 2.0
```

```cpp
class MedianFinder {
    priority_queue<int> small;                               // max-heap
    priority_queue<int, vector<int>, greater<int>> large;    // min-heap
public:
    void addNum(int x) {
        small.push(x);
        large.push(small.top());        // move the biggest small one across
        small.pop();
        if (large.size() > small.size()) {
            small.push(large.top());
            large.pop();
        }
    }
    double findMedian() {
        if (small.size() > large.size())
            return small.top();
        return ((double)small.top() + large.top()) / 2;
    }
};
```

```java
class MedianFinder {
    private final PriorityQueue<Integer> small = new PriorityQueue<>(Collections.reverseOrder());   // max-heap
    private final PriorityQueue<Integer> large = new PriorityQueue<>();                             // min-heap

    public void addNum(int x) {
        small.add(x);
        large.add(small.poll());        // move the biggest small one across
        if (large.size() > small.size())
            small.add(large.poll());
    }
    public double findMedian() {
        if (small.size() > large.size())
            return small.peek();
        return ((double) small.peek() + large.peek()) / 2;
    }
}
```

```javascript
class MedianFinder {
    constructor() {
        this.small = new MinHeap((a, b) => a > b);   // max-heap
        this.large = new MinHeap();                  // min-heap
    }
    addNum(x) {
        this.small.push(x);
        this.large.push(this.small.pop());           // move the biggest small one across
        if (this.large.size() > this.small.size())
            this.small.push(this.large.pop());
    }
    findMedian() {
        if (this.small.size() > this.large.size())
            return this.small.peek();
        return (this.small.peek() + this.large.peek()) / 2;
    }
}

const m = new MedianFinder();
m.addNum(1); m.addNum(2);
console.assert(m.findMedian() === 1.5);
m.addNum(3);
console.assert(m.findMedian() === 2);
```

Each insert is O(log n) and each median O(1). C++ and Java convert to `double` before adding so that two large `int` values cannot overflow.

## Greedy with a heap: task scheduler

When the rule is "always do the most urgent or most frequent thing next", a heap keeps that choice cheap. In task scheduler you run the task with the most remaining copies, and a task that just ran must wait `n` turns before it can run again. A max-heap of counts plus a queue of cooling-down tasks simulates it exactly. (There is also a neat counting formula, but the simulation is easier to explain and to get right in an interview.)

```python
from collections import deque

def least_interval(tasks, n):
    heap = [-c for c in Counter(tasks).values()]
    heapq.heapify(heap)
    cooling = deque()          # (time it can run again, negative count)
    time = 0
    while heap or cooling:
        time += 1
        if heap:
            c = heapq.heappop(heap) + 1        # run one copy
            if c:
                cooling.append((time + n, c))
        if cooling and cooling[0][0] == time:
            heapq.heappush(heap, cooling.popleft()[1])
    return time

assert least_interval(["A", "A", "A", "B", "B", "B"], 2) == 8
assert least_interval(["A", "A", "A", "B", "B", "B"], 0) == 6
```

```cpp
int least_interval(const vector<char>& tasks, int n) {
    unordered_map<char, int> counts;
    for (char t : tasks)
        counts[t]++;
    priority_queue<int> heap;          // max-heap of remaining counts
    for (auto& entry : counts)
        heap.push(entry.second);
    queue<pair<int, int>> cooling;     // (time it can run again, count)
    int time = 0;
    while (!heap.empty() || !cooling.empty()) {
        time++;
        if (!heap.empty()) {
            int c = heap.top() - 1;    // run one copy
            heap.pop();
            if (c)
                cooling.push({time + n, c});
        }
        if (!cooling.empty() && cooling.front().first == time) {
            heap.push(cooling.front().second);
            cooling.pop();
        }
    }
    return time;
}
```

```java
class Solution {
    int leastInterval(char[] tasks, int n) {
        Map<Character, Integer> counts = new HashMap<>();
        for (char t : tasks)
            counts.merge(t, 1, Integer::sum);
        PriorityQueue<Integer> heap = new PriorityQueue<>(Collections.reverseOrder());   // max-heap of remaining counts
        heap.addAll(counts.values());
        Deque<int[]> cooling = new ArrayDeque<>();   // {time it can run again, count}
        int time = 0;
        while (!heap.isEmpty() || !cooling.isEmpty()) {
            time++;
            if (!heap.isEmpty()) {
                int c = heap.poll() - 1;             // run one copy
                if (c > 0)
                    cooling.add(new int[]{time + n, c});
            }
            if (!cooling.isEmpty() && cooling.peek()[0] == time)
                heap.add(cooling.poll()[1]);
        }
        return time;
    }
}
```

```javascript
function leastInterval(tasks, n) {
    const counts = new Map();
    for (const t of tasks)
        counts.set(t, (counts.get(t) || 0) + 1);
    const heap = new MinHeap((a, b) => a > b);       // max-heap of remaining counts
    for (const c of counts.values())
        heap.push(c);
    const cooling = [];        // [time it can run again, count]; at most 26 entries, so shift() is cheap
    let time = 0;
    while (heap.size() || cooling.length) {
        time++;
        if (heap.size()) {
            const c = heap.pop() - 1;                // run one copy
            if (c)
                cooling.push([time + n, c]);
        }
        if (cooling.length && cooling[0][0] === time)
            heap.push(cooling.shift()[1]);
    }
    return time;
}

console.assert(leastInterval(["A", "A", "A", "B", "B", "B"], 2) === 8);
console.assert(leastInterval(["A", "A", "A", "B", "B", "B"], 0) === 6);
```

Python stores negative counts because `heapq` is a min-heap, so "run one copy" is `+ 1` there; the other languages use a real max-heap and subtract 1.

## Keep learning

- [heapq in the Python documentation](https://docs.python.org/3/library/heapq.html): the full module, including `nlargest`, `merge` and notes on priority queues.
- [std::priority_queue on cppreference](https://en.cppreference.com/w/cpp/container/priority_queue): constructors, comparators and complexity for the C++ heap.
- [Find median from data stream on LeetCode](https://leetcode.com/problems/find-median-from-data-stream/): practise the two-heap balance until it feels natural.
- [Video explanations of heaps and top-k problems](https://www.youtube.com/results?search_query=heap+priority+queue+top+k+elements): see sift up and sift down animated.
