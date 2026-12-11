---
title: Design an LRU cache and a rate limiter
summary: Two small, code-heavy LLD questions: an O(1) LRU cache built from a hash map and a doubly linked list, and a rate limiter using token bucket and sliding window, both made thread-safe.
level: advanced
minutes: 18
---
These two questions are favourites when the interviewer wants **working code** rather than a big class diagram. Both are small, both have a well-known optimal structure, and both have a concurrency trap. After this article you can write an LRU cache with O(1) `get` and `put`, implement token-bucket and sliding-window rate limiters, and explain how to make each safe under many threads.

## Part 1: LRU cache

### Requirements

- Fixed capacity, set at creation.
- `get(key)`: return the value or "not found"; a successful get makes the key **most recently used**.
- `put(key, value)`: insert or update; the key becomes most recently used; if over capacity, evict the **least recently used** key.
- Both operations in **O(1)** average time.
- Safe to call from multiple threads.

### Choosing the structure

A hash map alone gives O(1) lookup but no order. A list alone keeps order but lookup is O(n). Combine them:

| Need | Structure |
|---|---|
| Find a key's node in O(1) | Hash map: key → node |
| Move a node to the front in O(1) | Doubly linked list (each node knows prev and next) |
| Find the LRU item in O(1) | The list's tail |

Use two **sentinel** nodes (dummy head and tail) so insert and remove never need null checks.

| Entity | Responsibility |
|---|---|
| `Node` | key, value, prev, next |
| `DoublyLinkedList` | `addFront(node)`, `remove(node)`, `removeLast()` |
| `LRUCache` | map + list; `get`, `put`; holds the lock |
| `EvictionPolicy` (extension) | Interface if you want LRU, LFU or FIFO to be swappable |

```seq
title: LRU cache with capacity 2
actors: Client, Map, List
Client -> List: put(A), put(B): list is B, A
Client -> Map: get(A)
Map --> Client: node A
Client -> List: move A to front: list is A, B
Client -> List: put(C): list is C, A, B (over capacity)
List -> Map: evict tail B, delete key B
note: B was least recently used because the get on A refreshed A.
```

### Code

Python, Java and C++ below build the list by hand (or with `std::list::splice`), which is what interviewers usually want. In JavaScript, a `Map` remembers insertion order, so deleting and re-inserting a key moves it to the end; it's a neat trick, but be ready to write the linked list if asked.

```python
import threading

class Node:
    __slots__ = ("key", "val", "prev", "next")
    def __init__(self, key=None, val=None):
        self.key, self.val, self.prev, self.next = key, val, None, None

class LRUCache:
    def __init__(self, capacity):
        self.cap, self.map = capacity, {}
        self.head, self.tail = Node(), Node()         # sentinels
        self.head.next, self.tail.prev = self.tail, self.head
        self.lock = threading.Lock()

    def _remove(self, n):
        n.prev.next, n.next.prev = n.next, n.prev

    def _add_front(self, n):
        n.prev, n.next = self.head, self.head.next
        self.head.next.prev = n
        self.head.next = n

    def get(self, key):
        with self.lock:                     # get changes order, so it needs the lock too
            n = self.map.get(key)
            if n is None:
                return None
            self._remove(n); self._add_front(n)
            return n.val

    def put(self, key, val):
        with self.lock:
            if key in self.map:
                n = self.map[key]; n.val = val
                self._remove(n); self._add_front(n)
                return
            if len(self.map) == self.cap:
                lru = self.tail.prev
                self._remove(lru); del self.map[lru.key]
            n = Node(key, val); self.map[key] = n; self._add_front(n)

c = LRUCache(2)
c.put("A", 1); c.put("B", 2); c.get("A"); c.put("C", 3)
print(c.get("B"), c.get("A"), c.get("C"))   # None 1 3
```

```cpp
#include <iostream>
#include <list>
#include <mutex>
#include <optional>
#include <string>
#include <unordered_map>
#include <utility>

template <typename K, typename V>
class LRUCache {
    size_t cap;
    std::list<std::pair<K, V>> items;                               // front = most recent
    std::unordered_map<K, typename std::list<std::pair<K, V>>::iterator> index;
    std::mutex m;
public:
    explicit LRUCache(size_t c) : cap(c) {}

    std::optional<V> get(const K& key) {
        std::lock_guard<std::mutex> lock(m);
        auto it = index.find(key);
        if (it == index.end()) return std::nullopt;
        items.splice(items.begin(), items, it->second);             // O(1) move to front
        return it->second->second;
    }

    void put(const K& key, const V& val) {
        std::lock_guard<std::mutex> lock(m);
        auto it = index.find(key);
        if (it != index.end()) {
            it->second->second = val;
            items.splice(items.begin(), items, it->second);
            return;
        }
        if (items.size() == cap) {                                  // evict LRU
            index.erase(items.back().first);
            items.pop_back();
        }
        items.emplace_front(key, val);
        index[key] = items.begin();
    }
};

int main() {
    LRUCache<std::string, int> c(2);
    c.put("A", 1); c.put("B", 2); c.get("A"); c.put("C", 3);
    std::cout << c.get("B").has_value() << " " << *c.get("A") << "\n"; // 0 1
}
```

```java
import java.util.HashMap;
import java.util.Map;

class LRUCache<K, V> {
    private static final class Node<K, V> {
        K key; V val; Node<K, V> prev, next;
        Node(K k, V v) { key = k; val = v; }
    }

    private final int cap;
    private final Map<K, Node<K, V>> map = new HashMap<>();
    private final Node<K, V> head = new Node<>(null, null), tail = new Node<>(null, null);

    LRUCache(int cap) { this.cap = cap; head.next = tail; tail.prev = head; }

    private void remove(Node<K, V> n) { n.prev.next = n.next; n.next.prev = n.prev; }
    private void addFront(Node<K, V> n) { n.prev = head; n.next = head.next; head.next.prev = n; head.next = n; }

    public synchronized V get(K key) {               // synchronized: get reorders the list
        Node<K, V> n = map.get(key);
        if (n == null) return null;
        remove(n); addFront(n);
        return n.val;
    }

    public synchronized void put(K key, V val) {
        Node<K, V> n = map.get(key);
        if (n != null) { n.val = val; remove(n); addFront(n); return; }
        if (map.size() == cap) { Node<K, V> lru = tail.prev; remove(lru); map.remove(lru.key); }
        n = new Node<>(key, val); map.put(key, n); addFront(n);
    }

    public static void main(String[] args) {
        LRUCache<String, Integer> c = new LRUCache<>(2);
        c.put("A", 1); c.put("B", 2); c.get("A"); c.put("C", 3);
        System.out.println(c.get("B") + " " + c.get("A") + " " + c.get("C")); // null 1 3
    }
}
// Built-in shortcut: new LinkedHashMap<>(16, 0.75f, true) with removeEldestEntry overridden.
```

```javascript
class LRUCache {
  constructor(capacity) { this.cap = capacity; this.map = new Map(); } // Map keeps insertion order

  get(key) {
    if (!this.map.has(key)) return undefined;
    const val = this.map.get(key);
    this.map.delete(key);           // re-insert to mark as most recent
    this.map.set(key, val);
    return val;
  }

  put(key, val) {
    if (this.map.has(key)) this.map.delete(key);
    else if (this.map.size === this.cap) this.map.delete(this.map.keys().next().value); // oldest first
    this.map.set(key, val);
  }
}

const c = new LRUCache(2);
c.put("A", 1); c.put("B", 2); c.get("A"); c.put("C", 3);
console.log(c.get("B"), c.get("A"), c.get("C")); // undefined 1 3
```

### Thread-safety notes

- **`get` is a write.** It moves a node, so a read-write lock with `get` under the read lock is wrong. Both operations need the exclusive lock.
- One lock is simple and correct. Under heavy contention, **shard** the cache: N independent LRU caches, each with its own lock, choosing the shard by `hash(key) % N`. Each shard is exactly LRU; globally it is approximately LRU, which is usually acceptable.
- Production caches (Caffeine in Java, for example) avoid a global lock by buffering access events and replaying them in batches. Mentioning this shows depth, but don't try to code it.

## Part 2: Rate limiter

### Requirements

- Limit each client (user ID, API key or IP) to a number of requests per time window, for example 10 requests per second.
- `allow(clientId)` returns true or false quickly; rejected requests get HTTP 429 Too Many Requests.
- The algorithm should be swappable; the limiter must be thread-safe because many request threads call it.
- Single process for now; a distributed version is an extension.

| Entity | Responsibility |
|---|---|
| `RateLimiter` | Interface: `allow(clientId)` |
| `TokenBucketLimiter` | One bucket per client; refills at a steady rate |
| `SlidingWindowLogLimiter` | Keeps recent request timestamps per client |
| `Clock` | Supplies the current time; injectable so tests can control time |
| `RateLimitFilter` | Middleware that calls the limiter and returns 429 |

```flow
title: Where the rate limiter sits
Client -> Rate limit filter: GET /api/orders
Rate limit filter -> RateLimiter: allow(user-42)?
RateLimiter -> Rate limit filter: yes
Rate limit filter -> Order handler: forward request
Rate limit filter -> Client: 429 Too Many Requests (when allow is false)
note: The handler never sees rejected requests. Swapping the algorithm only changes the RateLimiter implementation.
```

### The two algorithms

**Token bucket.** Each client has a bucket holding up to `capacity` tokens, refilled at `rate` tokens per second. A request takes one token; with no token it is rejected. It allows **short bursts** up to the capacity while enforcing the average rate. You don't need a timer: on each call, add `elapsed × rate` tokens (capped at capacity) before checking. Memory is two numbers per client.

**Sliding window log.** Keep a queue of timestamps of accepted requests. On each call, drop timestamps older than `now − window`; if fewer than `limit` remain, accept and record now. It is **exact** (never more than `limit` in any window) but stores up to `limit` timestamps per client.

| Algorithm | Bursts | Accuracy | Memory per client |
|---|---|---|---|
| Fixed window counter | Up to 2× limit at window edges | Approximate | 1 counter |
| Sliding window log | No | Exact | Up to `limit` timestamps |
| Sliding window counter | Small | Close (weighted previous window) | 2 counters |
| Token bucket | Yes, up to capacity | Exact average rate | 2 numbers |

### Code

Both limiters, per client, thread-safe. Time is passed in as `now` (seconds) so behaviour is testable; in production it comes from a monotonic clock.

```python
import threading
from collections import defaultdict, deque

class TokenBucketLimiter:
    def __init__(self, capacity, rate_per_sec):
        self.cap, self.rate = capacity, rate_per_sec
        self.buckets = {}                         # client -> [tokens, last_time]
        self.lock = threading.Lock()

    def allow(self, client, now):
        with self.lock:                           # refill + take must be atomic
            tokens, last = self.buckets.get(client, (self.cap, now))
            tokens = min(self.cap, tokens + (now - last) * self.rate)
            allowed = tokens >= 1
            if allowed:
                tokens -= 1
            self.buckets[client] = (tokens, now)
            return allowed

class SlidingWindowLogLimiter:
    def __init__(self, limit, window_sec):
        self.limit, self.window = limit, window_sec
        self.logs = defaultdict(deque)
        self.lock = threading.Lock()

    def allow(self, client, now):
        with self.lock:
            log = self.logs[client]
            while log and log[0] <= now - self.window:
                log.popleft()                     # forget requests outside the window
            if len(log) < self.limit:
                log.append(now)
                return True
            return False

tb = TokenBucketLimiter(capacity=3, rate_per_sec=1)
print([tb.allow("u1", 0.0) for _ in range(4)], tb.allow("u1", 1.0))   # [True, True, True, False] True
sw = SlidingWindowLogLimiter(limit=2, window_sec=1)
print(sw.allow("u1", 0.0), sw.allow("u1", 0.5), sw.allow("u1", 0.9), sw.allow("u1", 1.01))  # True True False True
```

```cpp
#include <algorithm>
#include <deque>
#include <iostream>
#include <mutex>
#include <string>
#include <unordered_map>

class TokenBucketLimiter {
    struct Bucket { double tokens; double last; };
    double cap, rate;
    std::unordered_map<std::string, Bucket> buckets;
    std::mutex m;
public:
    TokenBucketLimiter(double capacity, double ratePerSec) : cap(capacity), rate(ratePerSec) {}
    bool allow(const std::string& client, double now) {
        std::lock_guard<std::mutex> lock(m);
        auto [it, inserted] = buckets.try_emplace(client, Bucket{cap, now});
        Bucket& b = it->second;
        b.tokens = std::min(cap, b.tokens + (now - b.last) * rate);
        b.last = now;
        if (b.tokens < 1) return false;
        b.tokens -= 1;
        return true;
    }
};

class SlidingWindowLogLimiter {
    size_t limit; double window;
    std::unordered_map<std::string, std::deque<double>> logs;
    std::mutex m;
public:
    SlidingWindowLogLimiter(size_t l, double w) : limit(l), window(w) {}
    bool allow(const std::string& client, double now) {
        std::lock_guard<std::mutex> lock(m);
        auto& log = logs[client];
        while (!log.empty() && log.front() <= now - window) log.pop_front();
        if (log.size() >= limit) return false;
        log.push_back(now);
        return true;
    }
};

int main() {
    TokenBucketLimiter tb(3, 1);
    for (int i = 0; i < 4; ++i) std::cout << tb.allow("u1", 0.0) << " ";   // 1 1 1 0
    std::cout << tb.allow("u1", 1.0) << "\n";                             // 1
}
```

```java
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;

interface RateLimiter { boolean allow(String client, double now); }

class TokenBucketLimiter implements RateLimiter {
    private static final class Bucket { double tokens, last; Bucket(double t, double l) { tokens = t; last = l; } }
    private final double cap, rate;
    private final ConcurrentHashMap<String, Bucket> buckets = new ConcurrentHashMap<>();

    TokenBucketLimiter(double capacity, double ratePerSec) { cap = capacity; rate = ratePerSec; }

    public boolean allow(String client, double now) {
        Bucket b = buckets.computeIfAbsent(client, k -> new Bucket(cap, now));
        synchronized (b) {                                   // lock per client, not global
            b.tokens = Math.min(cap, b.tokens + (now - b.last) * rate);
            b.last = now;
            if (b.tokens < 1) return false;
            b.tokens -= 1;
            return true;
        }
    }
}

class SlidingWindowLogLimiter implements RateLimiter {
    private final int limit; private final double window;
    private final ConcurrentHashMap<String, Deque<Double>> logs = new ConcurrentHashMap<>();

    SlidingWindowLogLimiter(int limit, double windowSec) { this.limit = limit; this.window = windowSec; }

    public boolean allow(String client, double now) {
        Deque<Double> log = logs.computeIfAbsent(client, k -> new ArrayDeque<>());
        synchronized (log) {
            while (!log.isEmpty() && log.peekFirst() <= now - window) log.pollFirst();
            if (log.size() >= limit) return false;
            log.addLast(now);
            return true;
        }
    }

    public static void main(String[] args) {
        RateLimiter sw = new SlidingWindowLogLimiter(2, 1);
        System.out.println(sw.allow("u1", 0) + " " + sw.allow("u1", 0.5) + " " + sw.allow("u1", 0.9) + " " + sw.allow("u1", 1.01));
        // true true false true
    }
}
```

```javascript
// Node handles requests on one thread, so each allow() call runs to completion
// without interleaving. Across several Node processes you need a shared store (Redis).
class TokenBucketLimiter {
  constructor(capacity, ratePerSec) { this.cap = capacity; this.rate = ratePerSec; this.buckets = new Map(); }
  allow(client, now) {
    const b = this.buckets.get(client) ?? { tokens: this.cap, last: now };
    b.tokens = Math.min(this.cap, b.tokens + (now - b.last) * this.rate);
    b.last = now;
    this.buckets.set(client, b);
    if (b.tokens < 1) return false;
    b.tokens -= 1;
    return true;
  }
}

class SlidingWindowLogLimiter {
  constructor(limit, windowSec) { this.limit = limit; this.window = windowSec; this.logs = new Map(); }
  allow(client, now) {
    const log = this.logs.get(client) ?? [];
    while (log.length && log[0] <= now - this.window) log.shift(); // a ring buffer avoids O(n) shift
    this.logs.set(client, log);
    if (log.length >= this.limit) return false;
    log.push(now);
    return true;
  }
}

const tb = new TokenBucketLimiter(3, 1);
console.log([0, 0, 0, 0].map((t) => tb.allow("u1", t)), tb.allow("u1", 1)); // [ true, true, true, false ] true
```

### Thread-safety notes

- The race is **check-then-act**: two threads both read "1 token left" and both proceed. Refill, check and decrement must be one atomic step.
- A **lock per client** (as in the Java version) avoids one global lock becoming a bottleneck; `ConcurrentHashMap.computeIfAbsent` creates each client's bucket exactly once.
- Use a **monotonic clock** (`time.monotonic()`, `System.nanoTime()`, `std::chrono::steady_clock`, `performance.now()`), not wall-clock time, which can jump when the system clock is adjusted.
- **Distributed limits:** with several servers, keep counters in a shared store such as Redis and make each check atomic on the server side (for example a Lua script that refills and decrements in one step).
- **Memory:** evict idle clients' buckets (for example, an LRU cache of buckets, which ties both halves of this article together).

## Interview questions

These are the follow-ups and extensions interviewers usually ask after the core designs.

**Q:** Why does an LRU cache need both a hash map and a doubly linked list?

The map finds a key's node in O(1); the doubly linked list moves that node to the front and removes the tail in O(1), because each node knows its neighbours. Either structure alone makes one operation O(n).

**Q:** Can you protect an LRU cache with a read-write lock, allowing concurrent gets?

Not with gets under the read lock, because every successful get moves a node, which is a write. Options are a single exclusive lock, sharding into several independently locked caches, or recording accesses in a buffer and applying them later, as some high-performance caches do.

**Q:** How would you implement LFU instead of LRU?

Keep a map from key to (value, frequency) and a map from frequency to a linked list of keys, plus the current minimum frequency. Get and put move a key from its frequency list to the next, and eviction removes the least recent key in the minimum-frequency list, all in O(1).

**Q:** Token bucket or sliding window: which would you choose?

Token bucket when short bursts are acceptable and memory must be tiny; it is common for API gateways. Sliding window log when you need an exact limit in every window and per-client limits are small. The sliding window counter is a good middle ground with two counters per client.

**Q:** What is the problem with a fixed window counter?

A client can send the full limit at the end of one window and again at the start of the next, so up to twice the limit passes within a short interval across the boundary. Sliding windows and token buckets avoid that spike.

**Q:** How do you rate-limit across ten application servers?

Keep the state in a shared, fast store such as Redis, keyed by client, and perform the read-update-decide step atomically there with a script or atomic commands. Accept a small amount of inaccuracy, or use local limiters with a share of the global limit if the shared store becomes a bottleneck.

## Further reading

- [LeetCode: LRU Cache problem](https://leetcode.com/problems/lru-cache/)
- [Wikipedia: Cache replacement policies](https://en.wikipedia.org/wiki/Cache_replacement_policies)
- [Wikipedia: Token bucket](https://en.wikipedia.org/wiki/Token_bucket)
- [Java docs: LinkedHashMap](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashMap.html)
