---
title: Design a news feed
summary: A walkthrough of a social media home feed, centred on the key trade-off between fan-out on write and fan-out on read, plus the celebrity problem, feed caches, ranking and pagination.
level: advanced
minutes: 15
---
"Design the Instagram or Twitter home feed" is one of the most asked design questions, because one decision dominates it: do you build each user's feed when a post is written, or when the feed is read? After this article you will be able to explain both approaches with numbers, handle users with millions of followers, design the feed cache, and paginate a feed that changes while the user scrolls.

## Step 1: Requirements

**Functional**

1. Users create posts (text, optionally with images).
2. Users follow other users.
3. The home feed shows recent posts from people the user follows, newest or best first.
4. Infinite scroll: load more as the user scrolls.

**Non-functional**

- Feed loads fast: under about 200 ms at p99 on the server side.
- Read-heavy: feeds are loaded far more often than posts are written.
- A new post may take a few seconds to appear in followers' feeds. Eventual consistency is fine.
- Highly available. An old feed is better than an error page.

Out of scope unless asked: likes and comments details, search, ads.

## Step 2: Estimation

- 300 million DAU.
- Each user posts 0.5 times a day on average: 150 million posts a day, about **1,500 posts per second**, peaks around 5,000.
- Each user opens the feed 10 times a day: 3 billion feed loads a day, about **30,000 feed reads per second**, peaks near 100,000.
- Average user follows 200 accounts and has 200 followers; a few accounts have tens of millions of followers.

Reads outnumber writes by about 20 to 1, and each feed read needs posts from up to 200 accounts. That second number is the problem to solve.

## Step 3: API and data model

```http
POST /v1/posts            {"text": "...", "media_ids": ["m_91"]}  -> 201 {"post_id": "p_7731"}
GET  /v1/feed?limit=20&cursor=eyJ0Ijo...  -> 200 {"posts": [...], "next_cursor": "..."}
POST /v1/users/{id}/follow
```

Core data:

- **Posts**: `post_id, author_id, text, media_refs, created_at`. Stored in a scalable store partitioned by `post_id` or `author_id`. Post IDs are time-sortable (Snowflake-style), which makes "newer than" comparisons cheap.
- **Follows**: `follower_id, followee_id, created_at`. Needs two lookups: "whom does X follow" and "who follows X". Store both directions, each partitioned by its first column.
- **Feed cache**: for each user, a list of the newest few hundred post IDs in their feed. More on this below.
- **Media**: images in object storage behind a CDN; posts hold references only.

## Step 4: The central choice

### Fan-out on read (pull)

Do nothing special on write; just save the post. When a user opens the feed:

1. Look up everyone they follow (200 accounts).
2. Fetch each account's recent posts.
3. Merge them by time (or score), take the top 20.

Writes are cheap and a new post is visible instantly. But every feed read does about 200 lookups and a merge, at 30,000 reads per second. That is millions of lookups per second and slow feeds for users who follow many accounts. Inactive users cost nothing, which is the one big advantage.

### Fan-out on write (push)

When a user posts, look up all their followers and **insert the post ID into each follower's feed list** in the feed cache. Reading a feed is then one lookup: fetch the first 20 IDs from the user's list, then fetch those posts (from a post cache).

Reads are very fast. Writes become expensive: a post by someone with 200 followers costs 200 inserts, so 1,500 posts per second become about 300,000 feed inserts per second, done asynchronously by workers. And we spend effort on feeds of users who may never log in.

```flow
title: Write path with fan-out on write
Author -> Post service: POST /v1/posts
Post service -> Post store: save post
Post service -> Fan-out queue: PostCreated (post_id, author_id)
Fan-out queue -> Fan-out workers: consume
Fan-out workers -> Follow graph: who follows the author?
Fan-out workers -> Feed cache: prepend post_id to each follower's list
note: The author gets a response after the post is saved; fan-out happens in the background within seconds.
```

### The celebrity problem

Now a cricketer with 60 million followers posts. Fan-out on write means 60 million feed inserts for one post. Even at a million inserts a second, followers at the end of the queue see the post a minute late, and the fan-out workers are swamped for everyone else.

### The hybrid

Real systems combine both:

- **Normal accounts** (below some follower threshold, say tens of thousands): fan-out on write.
- **Celebrity accounts**: no fan-out. Their posts are stored once.
- **At read time**: take the user's precomputed feed list, then pull recent posts from the few celebrities they follow, and merge.

A user follows maybe a handful of celebrities, so the read-time merge is small. Inactive users can also be skipped during fan-out and have their feed rebuilt on demand (fan-out on read) when they return.

```flow
title: Read path with the hybrid approach
Client -> Load balancer -> Feed service: GET /v1/feed
Feed service -> Feed cache: top post IDs for this user
Feed service -> Follow graph: which celebrities does the user follow?
Feed service -> Post cache: recent posts by those celebrities
Feed service -> Ranking: merge and score candidates
Feed service -> Post cache: hydrate post bodies, author names
Feed service -> Client: 20 posts + next_cursor
note: Most of the feed was precomputed; only the celebrity slice is pulled at read time.
```

The merge step is a classic k-way merge of sorted lists. Each list is a source's posts, newest first; a max-heap keyed by time picks the next newest overall.

```python
import heapq


def merge_feeds(lists, limit):
    """lists: each a list of (timestamp, post_id), newest first."""
    heap = [(-lst[0][0], i, 0) for i, lst in enumerate(lists) if lst]
    heapq.heapify(heap)
    out = []
    while heap and len(out) < limit:
        _, i, j = heapq.heappop(heap)
        out.append(lists[i][j][1])
        if j + 1 < len(lists[i]):
            heapq.heappush(heap, (-lists[i][j + 1][0], i, j + 1))
    return out
```

```cpp
#include <queue>
#include <string>
#include <tuple>
#include <vector>

using Post = std::pair<long long, std::string>;  // (timestamp, post_id), newest first

std::vector<std::string> mergeFeeds(const std::vector<std::vector<Post>>& lists, size_t limit) {
    std::priority_queue<std::tuple<long long, int, int>> heap;  // max-heap by timestamp
    for (int i = 0; i < (int)lists.size(); i++)
        if (!lists[i].empty()) heap.push({lists[i][0].first, i, 0});
    std::vector<std::string> out;
    while (!heap.empty() && out.size() < limit) {
        auto [ts, i, j] = heap.top(); heap.pop();
        out.push_back(lists[i][j].second);
        if (j + 1 < (int)lists[i].size()) heap.push({lists[i][j + 1].first, i, j + 1});
    }
    return out;
}
```

```java
import java.util.*;

class FeedMerge {
    record Post(long ts, String id) {}

    static List<String> mergeFeeds(List<List<Post>> lists, int limit) {
        // entries: {listIndex, position}; ordered by that post's timestamp, newest first
        PriorityQueue<int[]> heap = new PriorityQueue<>(
            (a, b) -> Long.compare(lists.get(b[0]).get(b[1]).ts(), lists.get(a[0]).get(a[1]).ts()));
        for (int i = 0; i < lists.size(); i++) if (!lists.get(i).isEmpty()) heap.add(new int[]{i, 0});
        List<String> out = new ArrayList<>();
        while (!heap.isEmpty() && out.size() < limit) {
            int[] top = heap.poll();
            out.add(lists.get(top[0]).get(top[1]).id());
            if (top[1] + 1 < lists.get(top[0]).size()) heap.add(new int[]{top[0], top[1] + 1});
        }
        return out;
    }
}
```

```javascript
// lists: arrays of {ts, id}, newest first. A sorted array stands in for a heap
// to keep this short; with only a handful of lists that is fast enough.
function mergeFeeds(lists, limit) {
  const heads = lists.map((l, i) => ({ i, j: 0 })).filter(h => lists[h.i].length > 0);
  const out = [];
  while (heads.length && out.length < limit) {
    heads.sort((a, b) => lists[b.i][b.j].ts - lists[a.i][a.j].ts);
    const h = heads[0];
    out.push(lists[h.i][h.j].id);
    h.j += 1;
    if (h.j >= lists[h.i].length) heads.shift();
  }
  return out;
}
```

## Step 5: The feed cache

Each user's feed is a list of post IDs in Redis (a list or a sorted set scored by time), keyed by user ID:

- Store **IDs only**, not full posts. A post shared into a million feeds is stored once; the feed holds 8-byte IDs. Post bodies come from a separate post cache when the feed is displayed (this step is called hydration).
- **Cap each list** at a few hundred to a thousand entries. Few people scroll further; deeper pages can fall back to a pull-based query.
- Memory check: 300 million users x 500 IDs x 8 bytes is about 1.2 TB, plus overhead. Large but manageable across a Redis cluster, especially if inactive users' feeds are not kept.
- When a user unfollows someone or a post is deleted, filter at read time (skip IDs whose post is deleted or whose author is no longer followed) and clean up lazily. Removing an ID from millions of lists immediately is not worth it.

## Step 6: Ranking

Pure reverse-chronological order is simple and what many users ask for. Most large apps rank instead: candidates from the feed list (and celebrity pulls) are scored by a model using signals such as how often the user interacts with the author, post age, engagement so far, and content type. In an interview, keep ranking as a separate service in the read path that takes a few hundred candidates and returns the top results, and say that a precomputed candidate list is what makes ranking affordable within the latency budget.

## Step 7: Pagination

Offset pagination (`?page=3`) breaks on a live feed: new posts arriving at the top shift everything down, so the user sees duplicates or misses posts. Use a **cursor**: the response includes `next_cursor`, an opaque token encoding the last seen position (for example the last post ID or score). The next request asks for items after that cursor, so new posts at the top do not disturb the pages below. New posts are shown with a "new posts" banner that refreshes from the top.

```seq
title: Loading the first two pages of a feed
actors: App, Feed service, Feed cache, Post cache
App -> Feed service: GET /v1/feed?limit=20
Feed service -> Feed cache: IDs 0 to 19 for user 42
Feed cache --> Feed service: post IDs
Feed service -> Post cache: multi-get 20 posts
Post cache --> Feed service: post bodies
Feed service --> App: 20 posts, next_cursor = after p_9120
App -> Feed service: GET /v1/feed?limit=20&cursor=after p_9120
Feed service -> Feed cache: 20 IDs older than p_9120
note: Posts that arrived meanwhile do not shift this page, because the cursor anchors to a post, not a position.
```

## Trade-offs and failure handling

- **Fan-out lag**: during spikes the fan-out queue grows; monitor its lag and add workers. Followers may see posts late, which the requirements allow.
- **Cache loss**: if a feed cache node dies, rebuild affected users' feeds on demand with fan-out on read. The posts and follow graph remain the source of truth.
- **Hot posts**: a viral post is read millions of times; keep it in the post cache with replicas or a local in-process cache.
- **Consistency**: an author should see their own post immediately. Insert it into the author's own feed synchronously, or merge it in on read (read-your-writes).

| Approach | Write cost | Read cost | Best for |
|---|---|---|---|
| Fan-out on write | High (one insert per follower) | Very low (one list read) | Normal users, read-heavy feeds |
| Fan-out on read | Very low | High (merge many sources) | Celebrities, inactive users |
| Hybrid | Bounded | Low | Real large-scale feeds |

## Interview questions

**Q:** Explain fan-out on write versus fan-out on read.

Fan-out on write pushes each new post's ID into every follower's precomputed feed at write time, making reads a single fast lookup but writes expensive. Fan-out on read stores posts once and builds the feed when requested by merging posts from everyone the user follows, making writes cheap but reads slow. Since feeds are read far more than posts are written, push is the default, with pull for special cases.

**Q:** How do you handle a user with 50 million followers?

Skip fan-out for such accounts. Their posts are stored once, and when a follower loads the feed, the service pulls recent posts from the few celebrities that user follows and merges them with the precomputed feed. This hybrid keeps write cost bounded and read cost small.

**Q:** Why store post IDs rather than full posts in each feed?

A post can appear in millions of feeds, so copying its content would multiply storage and make edits and deletions painful. IDs are a few bytes each, and full posts are fetched from a post cache at read time. This also lets the feed cache hold hundreds of entries per user affordably.

**Q:** Why use cursor pagination for a feed?

Feeds change constantly as new posts arrive at the top. With offsets, those arrivals shift items, causing duplicates or skipped posts between pages. A cursor anchors to the last item seen, so the next page continues from exactly there.

**Q:** A user posts and immediately refreshes but does not see their post. How do you fix it?

Fan-out is asynchronous, so the author's own feed may not be updated yet. Insert the post into the author's own feed synchronously, or merge their own recent posts into the feed at read time. This gives read-your-writes for the author while followers still get eventual consistency.

**Q:** What happens if the feed cache cluster loses a node?

The affected users' feeds are rebuilt on demand by pulling from the posts of the accounts they follow, then written back to the cache. Posts and the follow graph are the source of truth, so nothing is lost; those users just see a slower first load.

## Further reading

- [Redis data types: lists and sorted sets (Redis docs)](https://redis.io/docs/latest/develop/data-types/)
- [The System Design Primer (GitHub)](https://github.com/donnemartin/system-design-primer)
- [Apache Kafka documentation](https://kafka.apache.org/documentation/)
