---
title: Caching - patterns, eviction, invalidation and stampedes
summary: Where to put caches in a system, the four classic caching patterns, how eviction and invalidation work, and how to stop a cache stampede from knocking over your database.
level: intermediate
minutes: 14
---
A cache keeps a copy of data somewhere faster than its real home, so repeated reads are cheap. It is the single most effective tool for making a read-heavy system fast, and the source of some of the nastiest bugs. After this article you will be able to say where a cache belongs, pick a caching pattern, choose an eviction policy, keep cached data acceptably fresh, and protect the database when a hot key expires.

## Why caching works

Most traffic is skewed. On a shopping site, a few hundred products get a large share of all views; on a social network, a small fraction of posts get most of the reads. If you keep that hot slice in memory, most requests never reach the database.

Two numbers describe a cache:

- **Hit ratio**: hits / (hits + misses). A 95 percent hit ratio means only 1 request in 20 reaches the database.
- **Latency**: an in-memory cache such as Redis answers in well under a millisecond inside a data centre, while a database query might take several milliseconds or much more.

If the database can take 2,000 queries per second and you need to serve 40,000 reads per second, a 95 percent hit ratio turns 40,000 into 2,000 database reads. The cache is what makes the design possible.

## Where to cache

Caches exist at every layer between the user and the data:

| Layer | Example | Caches |
|---|---|---|
| Client | Browser cache, mobile app storage | Static files, API responses with Cache-Control |
| Edge | CDN | Images, scripts, some public API responses |
| Reverse proxy | Nginx, Varnish | Whole HTTP responses |
| Application, local | An in-process map or LRU | Config, small hot lookups |
| Application, shared | Redis, Memcached | Query results, objects, sessions |
| Database | Buffer pool, query plans | Data pages in RAM |

The closer to the user, the faster and cheaper the hit, but the harder it is to invalidate. You cannot reach into a user's browser to delete a stale copy. A local in-process cache is fastest of the server-side options but each server has its own copy, so they can disagree. A shared cache like Redis is one copy for all servers, at the cost of a network hop.

In system design rounds, "cache" usually means a shared distributed cache between the app servers and the database. That is the focus here.

## The four caching patterns

### Cache-aside (lazy loading)

The application talks to both the cache and the database and manages the cache itself. This is the most common pattern.

```flow
title: Cache-aside read path
App server -> Cache: GET product:42
Cache -> App server: miss
App server -> Database: SELECT * FROM products WHERE id = 42
Database -> App server: row
App server -> Cache: SET product:42 (TTL 10 min)
note: The next read for product 42 is a hit and never touches the database.
```

On a write, the app updates the database and then **deletes** the cache key, so the next read reloads it.

```python
def get_product(pid):
    key = f"product:{pid}"
    cached = cache.get(key)
    if cached is not None:
        return cached
    row = db.fetch_product(pid)          # miss: go to the source of truth
    cache.set(key, row, ttl_seconds=600)
    return row


def update_product(pid, fields):
    db.update_product(pid, fields)
    cache.delete(f"product:{pid}")       # next read reloads fresh data
```

```cpp
Product getProduct(int pid) {
    std::string key = "product:" + std::to_string(pid);
    if (auto cached = cache.get(key)) return *cached;
    Product row = db.fetchProduct(pid);  // miss: go to the source of truth
    cache.set(key, row, 600);
    return row;
}

void updateProduct(int pid, const Fields& fields) {
    db.updateProduct(pid, fields);
    cache.del("product:" + std::to_string(pid));
}
```

```java
Product getProduct(int pid) {
    String key = "product:" + pid;
    Product cached = cache.get(key);
    if (cached != null) return cached;
    Product row = db.fetchProduct(pid);  // miss: go to the source of truth
    cache.set(key, row, 600);
    return row;
}

void updateProduct(int pid, Map<String, Object> fields) {
    db.updateProduct(pid, fields);
    cache.delete("product:" + pid);
}
```

```javascript
async function getProduct(pid) {
  const key = `product:${pid}`;
  const cached = await cache.get(key);
  if (cached !== null) return cached;
  const row = await db.fetchProduct(pid); // miss: go to the source of truth
  await cache.set(key, row, { ttlSeconds: 600 });
  return row;
}

async function updateProduct(pid, fields) {
  await db.updateProduct(pid, fields);
  await cache.delete(`product:${pid}`);
}
```

Why delete instead of writing the new value into the cache? Two concurrent writers can update the database in one order and the cache in the other, leaving the cache permanently wrong. Deleting means the next reader loads whatever the database now holds. A small race still exists (a slow reader can put an old value back just after the delete), which is one reason every entry should also have a TTL.

**Good:** only data that is actually read gets cached; a cache outage degrades to slower reads, not failure. **Bad:** the first read of each key is slow, and the app code carries the caching logic.

### Read-through

The app only talks to the cache. On a miss, the cache itself loads from the database. The behaviour is like cache-aside, but the loading logic lives in the cache layer or a library, which keeps app code clean. Many in-process caching libraries work this way.

### Write-through

Every write goes to the cache, and the cache synchronously writes to the database before acknowledging. The cache is always up to date for keys it holds. Writes are slower because they touch two systems, and you may cache data nobody reads. Often combined with read-through.

### Write-back (write-behind)

Writes go to the cache only and are acknowledged immediately; the cache flushes them to the database later, often in batches. Writes are very fast and the database sees far fewer of them. The danger is data loss: if the cache node dies before flushing, acknowledged writes are gone. Use it where losing a little data is acceptable (view counters, analytics) or where the cache is itself durable and replicated.

| Pattern | Who loads on a miss | Write goes to | Main risk |
|---|---|---|---|
| Cache-aside | App | Database, then delete cache key | Stale data in race windows |
| Read-through | Cache | (paired with one of the write patterns) | Same as cache-aside |
| Write-through | Cache | Cache and database, synchronously | Slower writes |
| Write-back | Cache | Cache now, database later | Losing unflushed writes |

## Eviction: what to throw out when memory is full

A cache is smaller than the data behind it, so it must decide what to drop.

- **LRU (least recently used)**: drop the item not accessed for the longest time. A great default because recent use predicts future use. Implemented with a hash map plus a doubly linked list for O(1) operations, a favourite LLD and DSA interview question.
- **LFU (least frequently used)**: drop the item with the fewest accesses. Protects long-term favourites from being pushed out by a burst of one-off reads, but adapts slowly when popularity shifts.
- **FIFO**: drop the oldest inserted item. Simple, rarely the best.
- **TTL (time to live)**: every entry expires after a set time, regardless of memory. This is about freshness, and it works alongside one of the policies above.

Redis, for example, lets you choose a `maxmemory-policy` such as `allkeys-lru`, `allkeys-lfu` or `volatile-ttl`, and it uses approximations of LRU and LFU that sample keys rather than tracking exact order.

## Invalidation: keeping the cache honest

There is an old joke that the two hard things in computer science are cache invalidation and naming things. The cache holds a copy; when the original changes, the copy is wrong until something fixes it. Your options:

1. **TTL only.** Accept that data may be up to N minutes stale. Simple and often enough for product pages, profiles and counts.
2. **Delete on write.** The writer deletes the key (cache-aside). Fresh for most reads, with small race windows.
3. **Event-driven invalidation.** The database's change stream (change data capture) or an event on a message queue tells cache maintainers which keys to drop. Useful when many services write the same data.
4. **Versioned keys.** Include a version in the key, `user:42:v7`. Bumping the version makes old entries unreachable; they expire on their own.

Always ask: **how stale is acceptable for this data?** A bank balance shown before a transfer: not at all, so do not cache it, or read it from the database. A follower count: a minute is fine. This one question drives most cache decisions.

## Cache stampede

A very popular key, say the home page's trending list, expires. In the next 100 ms, 5,000 requests miss at the same moment, and all 5,000 run the same expensive query. The database falls over, the cache never gets refilled, and the problem feeds itself. This is a **cache stampede** (also called thundering herd or dog-piling).

```seq
title: A stampede on one expired key
actors: Request A, Request B, Cache, Database
Request A -> Cache: GET trending
Cache --> Request A: miss (just expired)
Request B -> Cache: GET trending
Cache --> Request B: miss
Request A -> Database: expensive query
Request B -> Database: same expensive query
note: Multiply by thousands of concurrent requests and the database is overwhelmed by identical work.
```

Defences, often combined:

- **Locking / single flight.** On a miss, one request takes a short lock (for example Redis `SET lock:trending 1 NX PX 5000`) and rebuilds the value; the others wait briefly and retry the cache, or get a slightly stale value. Inside one process, coalesce identical in-flight requests so only one goes to the database.
- **Serve stale while revalidating.** Keep the old value past its soft expiry and refresh it in the background. Users see data a few seconds old rather than errors.
- **Early probabilistic refresh.** Each reader, as expiry approaches, refreshes the value with a small probability that grows as the deadline nears. One reader usually refreshes it before it actually expires.
- **Jitter on TTLs.** If you load 10,000 keys at startup with the same 10-minute TTL, they all expire together. Add a random few seconds or minutes to each TTL.
- **Pre-warming.** Fill the cache for known hot keys before traffic arrives, for example before a sale starts.

## Two related problems

**Cache penetration**: requests for keys that do not exist (a bot asking for random product IDs). Every one misses and hits the database. Fix it by caching "not found" results for a short time, and optionally checking a Bloom filter of valid IDs before querying.

**Hot keys**: one key gets so much traffic that the single cache node holding it is overloaded. Fix it with a small local in-process cache in front of the shared cache for that key, or by replicating the key under several names (`trending#1` to `trending#8`) and reading a random copy.

> **Common mistake:** Treating the cache as the source of truth. A cache can lose data at any moment (eviction, restart). The database must always hold the real state unless you have deliberately chosen write-back and accepted its risk.

## Interview questions

**Q:** Explain cache-aside and why writes usually delete the key instead of updating it.

In cache-aside the app checks the cache, and on a miss reads the database and stores the result. On a write the app updates the database and deletes the cache entry. Deleting avoids a race where two writers update the cache in a different order than the database, leaving a stale value with no expiry in sight. A TTL on every key bounds the remaining race windows.

**Q:** When would you use write-back caching, and what is the risk?

When writes are very frequent and a little loss is tolerable, such as view counts or analytics events. Writes are acknowledged from memory and flushed to the database in batches, which is fast and cuts database load. The risk is losing acknowledged writes if a cache node fails before flushing.

**Q:** What is a cache stampede and how do you prevent it?

It is many requests missing on the same hot key at once and all hitting the database with the same query. Prevent it with a lock or single-flight so only one request rebuilds the value, by serving stale data while refreshing in the background, by refreshing early, and by adding jitter to TTLs so many keys do not expire together.

**Q:** LRU or LFU: which would you pick for a cache of product pages?

LRU is a good default because recently viewed products are likely to be viewed again, and it adapts quickly when a new product becomes popular. LFU would better protect long-term best sellers from being evicted by a burst of one-time views. I would start with LRU and measure the hit ratio before switching.

**Q:** How do you handle requests for keys that do not exist in the database?

Cache the negative result ("not found") with a short TTL so repeated lookups stop reaching the database. For heavy abuse, keep a Bloom filter of existing IDs and reject lookups that are definitely absent. Rate limiting the client also helps.

**Q:** What data should you not cache?

Data that must be exactly current for correctness, such as an account balance during a payment or stock counts at checkout, unless you have a strict invalidation scheme. Highly personalised data with a low hit ratio is also a poor fit. Always decide how much staleness is acceptable before caching anything.

## Further reading

- [Redis documentation](https://redis.io/docs/latest/)
- [HTTP caching (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching)
- [The System Design Primer: cache section (GitHub)](https://github.com/donnemartin/system-design-primer)
