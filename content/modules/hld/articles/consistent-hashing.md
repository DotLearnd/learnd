---
title: Consistent hashing and partitioning, with a worked example
summary: Why hash-mod-N breaks when servers change, how the consistent hashing ring fixes it, why virtual nodes matter, and how real systems use it for caches and databases.
level: intermediate
minutes: 14
---
When data or cache entries are spread over several servers, every request must work out which server holds a given key. The obvious answer, `hash(key) % N`, works until you add or remove a server; then almost every key moves at once. Consistent hashing is the standard fix and a favourite interview topic. After this article you will be able to show the problem with numbers, walk through the ring step by step, explain virtual nodes and replication on the ring, and write a small ring in code.

## The problem with hash mod N

Say you have 3 cache servers and place each key on server `hash(key) % 3`. Load spreads evenly and lookups are instant. Now traffic grows and you add a fourth server. The formula becomes `hash(key) % 4`.

Take keys whose hashes are 0 to 11:

| hash | % 3 | % 4 | Moves? |
|---|---|---|---|
| 0 | 0 | 0 | no |
| 1 | 1 | 1 | no |
| 2 | 2 | 2 | no |
| 3 | 0 | 3 | yes |
| 4 | 1 | 0 | yes |
| 5 | 2 | 1 | yes |
| 6 | 0 | 2 | yes |
| 7 | 1 | 3 | yes |
| 8 | 2 | 0 | yes |
| 9 | 0 | 1 | yes |
| 10 | 1 | 2 | yes |
| 11 | 2 | 3 | yes |

Nine of twelve keys, **75 percent**, now map to a different server. The pattern repeats every 12 hashes, so it holds for all keys. In general, going from N to N + 1 servers moves about N / (N + 1) of all keys.

For a cache, that means most lookups suddenly miss, and the database behind it gets hammered at the exact moment you were adding capacity because load was high. For a database, it means copying most of your data across the network. Ideally, adding a fourth server should move only about a quarter of the keys, the share the new server should own. That is what consistent hashing achieves.

## The ring

Picture the output range of a hash function bent into a circle. For a 32-bit hash that is 0 to 2^32 - 1; to keep the example readable we will use 0 to 99.

1. Hash each **server** (by its name or IP) to a position on the ring.
2. Hash each **key** to a position on the ring.
3. A key belongs to the **first server clockwise** from its position, that is, the first server at or after it, wrapping past 99 back to 0.

```flow
title: Looking up a key on the ring
Key user 42 -> Hash function: hash = 33
Hash function -> Ring: position 33
Ring -> Clockwise search: next server at or after 33
Clockwise search -> Server B: B sits at 40
note: Lookup is a binary search over the sorted server positions, so it costs O(log S) for S positions.
```

## Worked example

Three servers hash to these positions:

- Server **A** at 10
- Server **B** at 40
- Server **C** at 75

So A owns positions 76 to 10 (wrapping around), B owns 11 to 40, and C owns 41 to 75.

Five keys hash to:

| Key | Position | Owner |
|---|---|---|
| k1 | 5 | A (next server after 5 is A at 10) |
| k2 | 33 | B |
| k3 | 60 | C |
| k4 | 90 | A (nothing after 90, wrap to A at 10) |
| k5 | 50 | C |

### Adding a server

We add server **D**, which hashes to 55. It lands between B (40) and C (75). Now:

- D owns 41 to 55, a slice taken from C.
- C owns 56 to 75.
- A and B are untouched.

Which keys move? Only those in 41 to 55. k5 at 50 moves from C to D. k3 at 60 stays with C. k1, k2 and k4 do not move. **One key out of five moved**, and only from the one neighbour whose range D split.

### Removing a server

Now server B (40) crashes. Its range, 11 to 40, falls to the next server clockwise, D at 55. k2 at 33 moves from B to D. Nothing else moves.

That is the core property: **when a server joins or leaves, only the keys in its own range move, on average K / S of K keys for S servers.**

## The catch: uneven ranges

Look at the example again. A owns 35 positions (76 to 10), B owns 30, C owns 35. That looks balanced, but only by luck. With random positions and few servers, one server can easily own half the ring. And when B crashed, all its load went to one neighbour, D, doubling D's load while A and C carried on as before.

## Virtual nodes

The fix is to put each physical server on the ring many times. Server A becomes `A#0`, `A#1`, ..., `A#199`, each hashed to its own position. These are **virtual nodes** (vnodes).

- With 100 to 200 virtual nodes per server, each server's total share comes out close to equal, because many small random ranges average out.
- When a server leaves, its many small ranges are scattered around the ring, so its load spreads over **all** remaining servers instead of one neighbour.
- A bigger machine can get more virtual nodes, so it takes a proportionally bigger share. This is how you weight servers.

The cost is memory for a bigger sorted list of positions, which is small: 10 servers x 200 vnodes is 2,000 entries.

## A small ring in code

This ring uses the 32-bit FNV-1a hash (simple and the same in every language), a sorted list of virtual node positions, and binary search to find the first position at or after the key's hash.

```python
import bisect


def fnv1a(s: str) -> int:
    h = 2166136261
    for b in s.encode():
        h ^= b
        h = (h * 16777619) & 0xFFFFFFFF
    return h


class HashRing:
    def __init__(self, vnodes=100):
        self.vnodes = vnodes
        self.points = []   # sorted vnode positions
        self.owner = {}    # position -> server

    def add(self, server):
        for i in range(self.vnodes):
            p = fnv1a(f"{server}#{i}")
            bisect.insort(self.points, p)
            self.owner[p] = server

    def remove(self, server):
        for i in range(self.vnodes):
            p = fnv1a(f"{server}#{i}")
            self.points.remove(p)
            del self.owner[p]

    def get(self, key):
        i = bisect.bisect_left(self.points, fnv1a(key))
        if i == len(self.points):
            i = 0          # wrap around the ring
        return self.owner[self.points[i]]
```

```cpp
#include <cstdint>
#include <map>
#include <string>

uint32_t fnv1a(const std::string& s) {
    uint32_t h = 2166136261u;
    for (unsigned char c : s) { h ^= c; h *= 16777619u; }
    return h;
}

class HashRing {
    std::map<uint32_t, std::string> ring;  // sorted: position -> server
    int vnodes;
public:
    explicit HashRing(int v = 100) : vnodes(v) {}
    void add(const std::string& server) {
        for (int i = 0; i < vnodes; i++) ring[fnv1a(server + "#" + std::to_string(i))] = server;
    }
    void remove(const std::string& server) {
        for (int i = 0; i < vnodes; i++) ring.erase(fnv1a(server + "#" + std::to_string(i)));
    }
    std::string get(const std::string& key) const {
        auto it = ring.lower_bound(fnv1a(key));
        if (it == ring.end()) it = ring.begin();  // wrap around the ring
        return it->second;
    }
};
```

```java
import java.nio.charset.StandardCharsets;
import java.util.*;

class HashRing {
    private final TreeMap<Long, String> ring = new TreeMap<>();  // position -> server
    private final int vnodes;

    HashRing(int vnodes) { this.vnodes = vnodes; }

    static long fnv1a(String s) {
        int h = 0x811C9DC5;
        for (byte b : s.getBytes(StandardCharsets.UTF_8)) { h ^= (b & 0xff); h *= 16777619; }
        return Integer.toUnsignedLong(h);
    }

    void add(String server) {
        for (int i = 0; i < vnodes; i++) ring.put(fnv1a(server + "#" + i), server);
    }

    void remove(String server) {
        for (int i = 0; i < vnodes; i++) ring.remove(fnv1a(server + "#" + i));
    }

    String get(String key) {
        Map.Entry<Long, String> e = ring.ceilingEntry(fnv1a(key));
        if (e == null) e = ring.firstEntry();  // wrap around the ring
        return e.getValue();
    }
}
```

```javascript
function fnv1a(s) {
  let h = 0x811c9dc5;
  for (const b of new TextEncoder().encode(s)) {
    h ^= b;
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

class HashRing {
  constructor(vnodes = 100) { this.vnodes = vnodes; this.points = []; this.owner = new Map(); }

  add(server) {
    for (let i = 0; i < this.vnodes; i++) {
      const p = fnv1a(`${server}#${i}`);
      this.points.push(p);
      this.owner.set(p, server);
    }
    this.points.sort((a, b) => a - b);
  }

  remove(server) {
    for (let i = 0; i < this.vnodes; i++) this.owner.delete(fnv1a(`${server}#${i}`));
    this.points = this.points.filter(p => this.owner.has(p));
  }

  get(key) {
    const h = fnv1a(key);
    let lo = 0, hi = this.points.length;   // first point >= h
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.points[mid] < h) lo = mid + 1; else hi = mid;
    }
    return this.owner.get(this.points[lo === this.points.length ? 0 : lo]);
  }
}
```

Production rings add hash collision handling and usually a stronger hash such as MurmurHash, but the shape is the same: a sorted structure and a "first position at or after" search.

## Replication on the ring

To keep copies of each key on R servers, walk clockwise from the key's position and take the first R **distinct physical servers** (skip virtual nodes that belong to a server already chosen). Amazon's Dynamo paper calls this the **preference list**. With R = 3, losing any one server leaves two copies, and the next server clockwise naturally becomes a new holder when the ring is rebalanced.

## Where consistent hashing is used

- **Distributed caches.** Memcached client libraries commonly use it so that adding a cache node only invalidates a slice of the cache.
- **Partitioned databases.** Cassandra and Amazon's Dynamo place data on a token ring with virtual nodes.
- **Load balancers and proxies.** Routing requests for the same key (user, session, object) to the same backend keeps local caches warm, and changes in the backend pool disturb few mappings.
- **Sharded services.** Any time you assign work by key to a changing set of workers.

Not every system uses a ring. Some use a fixed number of partitions much larger than the number of servers (say 1,024 partitions over 10 servers) and move whole partitions between servers; Kafka topics and Redis Cluster's 16,384 hash slots work in this spirit. **Rendezvous (highest random weight) hashing** is another alternative: score every server for a key and pick the highest, which also moves only about 1 / S of keys when servers change.

> **Tip:** In an interview, when you say "we shard by user ID", follow it with "using consistent hashing with virtual nodes, so adding a shard moves only about 1/N of the data". That one sentence answers the follow-up before it is asked.

## Interview questions

**Q:** Why does hash mod N cause problems when servers are added?

Because the server for almost every key depends on N. Changing N from 3 to 4 moves about three quarters of all keys, which for a cache means a sudden wave of misses and for a database means moving most of the data. Consistent hashing reduces the movement to about 1/N of the keys.

**Q:** Walk me through a key lookup on a consistent hashing ring.

Hash the key to a position on the ring. Find the first server position at or after it, going clockwise and wrapping around to the start if needed. That server owns the key. With the positions kept in a sorted array or tree, the lookup is a binary search in O(log S).

**Q:** What are virtual nodes and why are they needed?

Each physical server is placed on the ring many times under different names. This evens out the share of the ring each server owns, spreads a failed server's load across all remaining servers instead of one neighbour, and lets you weight bigger machines with more virtual nodes.

**Q:** How does replication work with consistent hashing?

From the key's position, walk clockwise and pick the first R distinct physical servers, skipping extra virtual nodes of servers already chosen. Those R servers hold the copies. If one fails, reads go to the others and the ring rebalances so a new server takes over the missing copy.

**Q:** When a node is removed, which keys move and where?

Only the keys that node owned. Each of its ranges is absorbed by the next server clockwise, so with virtual nodes its keys are spread over many servers. Keys owned by other servers do not move at all.

**Q:** What alternatives to the ring exist?

Rendezvous hashing scores each server for each key and picks the highest, which is simple and balanced but costs O(S) per lookup. Fixed partition schemes create many more partitions than servers and move whole partitions when servers change, as Redis Cluster does with 16,384 slots. Jump consistent hash is a fast, memory-free option when servers are numbered and only added or removed at the end.

## Further reading

- [Consistent hashing (Wikipedia)](https://en.wikipedia.org/wiki/Consistent_hashing)
- [Amazon's Dynamo paper, introduced by Werner Vogels](https://www.allthingsdistributed.com/2007/10/amazons_dynamo.html)
- [Redis Cluster specification (Redis docs)](https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/)
