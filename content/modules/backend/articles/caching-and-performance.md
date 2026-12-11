---
title: Caching and performance on the backend
summary: Practical Redis patterns, HTTP caching headers and ETags, how to profile before you optimise, and why p50 and p99 latency tell different stories.
level: intermediate
minutes: 15
---
"Make it faster" is one of the most common backend tasks, and one of the easiest to do badly: engineers guess at the cause, add a cache, and make things more complicated without fixing the real problem. After this article you will be able to measure latency with percentiles, find the actual bottleneck with a profiler, use Redis for the handful of patterns it is great at, and let HTTP caching save requests before they ever reach your code.

## Measure latency with percentiles, not averages

Suppose 100 requests take these times: 95 of them about 40 ms, and 5 of them 2 seconds because they hit a slow query. The **average** is about 138 ms, which describes nobody's experience: most users saw 40 ms, and a few waited 2 seconds.

Percentiles describe the distribution:

- **p50 (median)**: half the requests were faster than this. The typical experience. Here: 40 ms.
- **p95**: 95 percent were faster. Here: about 40 ms, just under the slow group.
- **p99**: 99 percent were faster; the slowest 1 percent are worse. Here: 2 seconds.

Service level objectives are usually written in percentiles: "p99 latency under 300 ms over 30 days". Interviewers ask about p99 because it is where real problems hide: lock waits, garbage-collection pauses, cold caches, a slow dependency, a noisy neighbour.

Computing a percentile from raw samples (the nearest-rank method):

```python
import math


def percentile(samples, p):
    s = sorted(samples)
    k = max(0, math.ceil(p / 100 * len(s)) - 1)
    return s[k]


latencies = [38, 41, 40, 39, 2100, 42, 40, 37, 1950, 43]
print(percentile(latencies, 50), percentile(latencies, 90), percentile(latencies, 99))  # 40 1950 2100
```

```cpp
#include <algorithm>
#include <cmath>
#include <iostream>
#include <vector>

double percentile(std::vector<double> s, double p) {
    std::sort(s.begin(), s.end());
    long k = std::max(0L, (long)std::ceil(p / 100 * s.size()) - 1);
    return s[k];
}

int main() {
    std::vector<double> lat = {38, 41, 40, 39, 2100, 42, 40, 37, 1950, 43};
    std::cout << percentile(lat, 50) << " " << percentile(lat, 90) << " " << percentile(lat, 99) << "\n";
}
```

```java
import java.util.Arrays;

class Latency {
    static double percentile(double[] samples, double p) {
        double[] s = samples.clone();
        Arrays.sort(s);
        int k = Math.max(0, (int) Math.ceil(p / 100 * s.length) - 1);
        return s[k];
    }

    public static void main(String[] args) {
        double[] lat = {38, 41, 40, 39, 2100, 42, 40, 37, 1950, 43};
        System.out.println(percentile(lat, 50) + " " + percentile(lat, 90) + " " + percentile(lat, 99));
    }
}
```

```javascript
function percentile(samples, p) {
  const s = [...samples].sort((a, b) => a - b);
  const k = Math.max(0, Math.ceil((p / 100) * s.length) - 1);
  return s[k];
}

const lat = [38, 41, 40, 39, 2100, 42, 40, 37, 1950, 43];
console.log(percentile(lat, 50), percentile(lat, 90), percentile(lat, 99)); // 40 1950 2100
```

In production you do not keep every sample. Metrics libraries record latencies into **histograms** (counts per latency bucket), and your monitoring system estimates percentiles from them. Two warnings: you cannot average percentiles from different servers to get the overall percentile (merge the histograms instead), and very high percentiles need many samples to be meaningful.

### Why the tail matters more than it seems

If one page load calls 100 backend services in parallel and must wait for all of them, and each service is slow on 1 percent of calls, the chance that at least one is slow is 1 - 0.99^100, about **63 percent**. A "rare" p99 problem in each service becomes the common case for users. This is **tail latency amplification**, and it is why large systems use timeouts, hedged requests (sending a backup request when the first is slow) and work hard on p99 and p99.9.

## Profile before you optimise

Performance work follows a loop: **measure, find the biggest cost, fix it, measure again**. Guessing is usually wrong; engineers are routinely surprised by where time actually goes.

Where to look, roughly in order:

1. **Request breakdown.** Tracing or APM tools show how a slow request's time splits between your code, database queries and calls to other services. Often 80 percent of the time is in one or two spans.
2. **Database.** Run `EXPLAIN ANALYZE` on slow queries to see sequential scans and bad row estimates; enable slow query logs; check the number of queries per request (N+1).
3. **CPU profiling.** A sampling profiler records which functions are on the stack many times a second; a **flame graph** shows them as stacked bars where width is time. Wide bars are your hot spots. Examples: py-spy for Python, async-profiler or JDK Flight Recorder for Java, `perf` for native code, the built-in `--prof` / `--cpu-prof` flags and Chrome DevTools for Node.js.
4. **Memory and garbage collection.** Allocation-heavy code causes GC pauses that show up as p99 spikes.

```sql
EXPLAIN ANALYZE
SELECT * FROM orders WHERE customer_id = 42 ORDER BY created_at DESC LIMIT 20;
-- Look for "Seq Scan on orders" with a large row count: a missing index on (customer_id, created_at).
```

Common fixes that profiling turns up: a missing index, N+1 queries, serialising huge JSON payloads, chatty calls (100 small requests instead of one batch), no compression on large responses, regexes or logging in hot loops, and synchronous calls that could run concurrently.

> **Tip:** Little's law links the numbers you measure: concurrent requests in the system = arrival rate x average time in the system. At 500 requests per second and 200 ms each, about 100 requests are in flight. Halve the latency and you need half the workers and connections. That is why latency work also saves money.

## Redis patterns

Redis is an in-memory data store with rich data types. It is the default shared cache in most backends, but it does more than caching. Each pattern below is a few commands (shown with `redis-cli`).

### Cache with a TTL (cache-aside)

Store a serialised product for 10 minutes and read it back; on update, delete the key so the next read reloads from the database.

```bash
redis-cli SET product:42 '{"id":42,"name":"Kurta","price":899}' EX 600
redis-cli GET product:42
redis-cli DEL product:42
```

Always set a TTL, so a missed invalidation heals itself. Add a little random jitter to TTLs of keys loaded together so they do not all expire at once.

### Counters and rate limits

A fixed-window rate limit of 100 requests per user per minute needs one counter per user per minute:

```bash
redis-cli INCR rl:user:42:202612111030        # returns the new count; reject if above 100
redis-cli EXPIRE rl:user:42:202612111030 60   # set once, when the count is 1
```

`INCR` is atomic, so concurrent requests on different servers never lose counts. For sliding windows or token buckets, run the logic in a small Lua script so the read and update happen atomically.

### Sessions

```bash
redis-cli SET session:Jq3v9Z0k '{"user_id":42}' EX 1209600   # 14 days
redis-cli EXPIRE session:Jq3v9Z0k 1209600                     # sliding expiry on activity
```

### Leaderboards with sorted sets

```bash
redis-cli ZINCRBY leaderboard:weekly 50 user:42          # add 50 points
redis-cli ZREVRANGE leaderboard:weekly 0 9 WITHSCORES    # top 10
redis-cli ZREVRANK leaderboard:weekly user:42            # my rank (0-based)
```

Sorted sets keep members ordered by score with O(log n) updates, which makes "top N" and "my rank" fast even with millions of players.

### Simple distributed lock

Acquire the lock only if the key does not exist, with an automatic expiry of 30 seconds. The value is a random token that identifies the holder:

```bash
redis-cli SET lock:nightly-report 9f1c2e NX PX 30000   # OK if acquired, (nil) if someone holds it
```

To release, delete the key only if it still holds your token. Do the compare and delete atomically in a short Lua script; a plain `DEL` could remove a lock that expired and was taken by someone else.

Use these locks to avoid duplicate work, not for correctness that money depends on: a process can pause past the expiry and keep working after losing the lock. For correctness, rely on database constraints or fencing tokens.

### Things to watch

- Redis keeps everything in memory. Set `maxmemory` and an eviction policy (`allkeys-lru` is a common cache choice), and never treat a cache as the only copy of important data.
- Avoid huge values and commands that scan everything (`KEYS *`) on a busy server; Redis executes commands on a single main thread, so one slow command delays all others.
- Watch hot keys; one very popular key lands on a single node in a cluster.

## HTTP caching

The fastest request is the one that never reaches your server. HTTP has a caching system built into browsers, CDNs and proxies, controlled by response headers.

### Cache-Control

```http
Cache-Control: public, max-age=31536000, immutable
```

For versioned static files (`app.3f9a2c.js`): any cache may keep it for a year without asking again.

```http
Cache-Control: private, max-age=60
```

For a user's own data: only the user's browser may cache it, for 60 seconds. Shared caches such as CDNs must not.

```http
Cache-Control: no-cache
```

Despite the name, caches may store it but must **revalidate** with the server before each use.

```http
Cache-Control: no-store
```

Never store it anywhere: for sensitive responses like bank statements.

Other useful directives: `s-maxage` (a separate lifetime for shared caches such as CDNs) and `stale-while-revalidate` (serve a slightly stale copy while fetching a fresh one in the background). If a response varies by a request header, say so with `Vary: Accept-Encoding` or similar so caches keep separate copies.

### Validation with ETags

When a cached copy expires, the client does not need to download it again if it has not changed. The server sends a version tag, the **ETag**, with the response; the client sends it back on the next request.

```seq
title: Revalidating a cached response with an ETag
actors: Browser, API
Browser -> API: GET /v1/catalog
API --> Browser: 200 OK, ETag "v81", body 400 KB
note: The browser stores the body and the ETag.
Browser -> API: GET /v1/catalog, If-None-Match "v81"
API -> API: compute current ETag, still "v81"
API --> Browser: 304 Not Modified (no body)
note: The browser reuses its stored copy. Only headers crossed the network.
```

A 304 saves bandwidth and serialisation, though the server still does the work of computing the ETag, so cheap ETags (a version number or `updated_at` stored with the data) matter. `Last-Modified` with `If-Modified-Since` works the same way using timestamps. ETags also power optimistic concurrency in APIs: a client sends `If-Match: "v81"` on a PUT, and the server rejects it with `412 Precondition Failed` if the resource has changed.

## Interview questions

**Q:** Why report p99 latency instead of the average?

The average mixes fast and slow requests into a number that matches nobody's experience and hides outliers. p99 tells you what the slowest 1 percent of requests see, which is where lock contention, GC pauses and slow dependencies show up. When one user action fans out to many services, those tails become common, so p99 matters even more.

**Q:** A request fans out to 50 services, each slow on 1 percent of calls. How often is the request slow?

The chance that none are slow is 0.99^50, about 0.61, so about 39 percent of requests hit at least one slow call. This tail latency amplification is why fan-out systems use timeouts, hedged requests and strict p99 targets on every dependency.

**Q:** How would you find out why an endpoint got slow?

I would start from traces or APM data to see where the time goes: database, external calls or CPU in our code. For database time, I would check query counts and run EXPLAIN ANALYZE on the slow queries; for CPU, take a sampling profile and read the flame graph. I would fix the biggest cost first and measure again before changing anything else.

**Q:** What is the difference between no-cache and no-store?

no-cache allows caches to store the response but requires them to revalidate with the server before each use, typically with an ETag. no-store forbids storing it at all, which suits sensitive data. Many people assume no-cache means "do not cache", which is exactly what no-store means.

**Q:** How do ETags reduce load?

The server labels each version of a resource with an ETag. A client with a cached copy sends If-None-Match with that tag; if the resource is unchanged, the server returns 304 with no body. This saves bandwidth and serialisation, and with cheap version-based ETags it also saves most of the server's work.

**Q:** Give three non-caching uses of Redis.

Atomic counters for rate limiting with INCR and EXPIRE, leaderboards with sorted sets using ZINCRBY and ZREVRANGE, and session storage with TTLs. It is also used for simple distributed locks with SET NX PX, best for avoiding duplicate work rather than guaranteeing correctness.

**Q:** Your service handles 1,000 requests per second at 50 ms each. How many requests are in flight?

By Little's law, in-flight requests equal the arrival rate times the time each spends in the system: 1,000 x 0.05 = 50. That tells me roughly how many workers and database connections I need, and that cutting latency in half would halve them.

## Further reading

- [HTTP caching (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching)
- [Cache-Control header (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cache-Control)
- [Redis documentation](https://redis.io/docs/latest/)
- [Using EXPLAIN (PostgreSQL docs)](https://www.postgresql.org/docs/current/using-explain.html)
