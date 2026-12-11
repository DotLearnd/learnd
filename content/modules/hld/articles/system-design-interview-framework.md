---
title: How to approach a system design interview
summary: A step-by-step framework for the 45-minute design round, from requirements to trade-offs, plus the back-of-the-envelope maths interviewers expect you to do out loud.
level: beginner
minutes: 13
---
A system design round looks open-ended: "Design Instagram", one marker, 45 minutes. Most candidates fail it not because they lack knowledge but because they wander. They jump to Kafka before knowing what the system must do, or spend twenty minutes on one table. After this article you will have a repeatable plan for the round and you will be able to estimate traffic and storage in your head, which is how you justify every choice that follows.

## What the interviewer is actually scoring

The interviewer is not checking whether you can reproduce Instagram's real architecture. Nobody outside Meta can. They are checking four things:

1. **Can you turn a vague problem into clear requirements?** Asking the right questions is half the job of a senior engineer.
2. **Can you produce a design that works end to end?** Every request should have a path from the client to the data and back.
3. **Do you know the building blocks?** Load balancers, caches, queues, replicas, shards, CDNs, and when each one helps.
4. **Can you reason about trade-offs?** There is no perfect design. "I chose X because of Y, and the cost is Z" is the sentence they want to hear many times.

So the round is a conversation, not a presentation. Think out loud, check in with the interviewer, and let them steer you towards the parts they care about.

## The framework

```flow
title: The seven steps of a design round
Requirements -> Estimation -> API -> Data model -> High-level design -> Deep dives -> Trade-offs
note: Spend roughly 5 minutes on requirements and estimation, 10 on API, data and the first diagram, 20 on deep dives and 5 on trade-offs.
```

The time split is a guide, not a rule. If the interviewer wants to dive into one component early, follow them.

### Step 1: Requirements (about 5 minutes)

Split them into two lists.

**Functional requirements** are what the system does. For a URL shortener: "users submit a long URL and get a short one", "visiting the short URL redirects to the long one", "links may expire". Pick the three or four core features and say explicitly what you are leaving out ("I will skip user accounts and custom domains unless you want them").

**Non-functional requirements** are the qualities: scale, latency, availability, consistency, durability. Ask:

- How many users? Daily active users (DAU) is the usual number.
- What is the read-to-write ratio? Most consumer systems read far more than they write.
- How fast must it be? "Redirect in under 100 ms at p99" is a requirement you can design for.
- Is it fine if two users briefly see different data? This decides between strong and eventual consistency.
- Which matters more when things break: staying up, or never showing stale data?

Write both lists on the board. You will point back at them when you justify choices.

> **Tip:** If the interviewer says "you decide", pick sensible numbers and say them out loud. "Let us assume 100 million DAU" is better than waiting.

### Step 2: Back-of-the-envelope estimation (about 5 minutes)

Rough maths tells you whether one machine is enough or you need hundreds. It is covered in detail below.

### Step 3: API (about 3 minutes)

Write the few endpoints that the core features need. Names, inputs, outputs, nothing more:

```http
POST /v1/urls            {"long_url": "https://..."}  -> 201 {"code": "aZ3kP9q"}
GET  /{code}             -> 302 Location: https://...
```

The API forces you to decide what the client sends and what it gets back, which shapes everything else.

### Step 4: Data model (about 3 minutes)

List the main entities, their key fields, and how they are looked up. The access pattern matters more than the column list. "We always fetch a URL by its code" tells you a key-value lookup is enough. "We need all posts by users I follow, newest first" tells you something much harder is coming.

Then choose a storage type and say why: relational for transactions and joins, key-value for simple lookups at huge scale, wide-column for time-ordered data per key, object storage for files.

### Step 5: High-level design (about 5 minutes)

Draw boxes: clients, load balancer, services, databases, caches, queues. Walk one request through it, for example a write, then a read. Keep it simple first. A single service and a single database is a valid starting point; you add pieces when a requirement or a number demands it.

### Step 6: Deep dives (about 15 to 20 minutes)

Now pick the hardest two or three parts and go deep. Usually these are the bottleneck your estimate revealed, or the part the interviewer asks about. Typical dives:

- How do we generate unique IDs without a single point of failure?
- The database cannot take 50,000 writes per second. How do we shard it?
- How do we keep the cache consistent with the database?
- What happens when a server dies mid-request?

### Step 7: Trade-offs and wrap-up (about 5 minutes)

Summarise the design, then name its weak spots and what you would do with more time: monitoring, rate limiting, multi-region, cost. Admitting a weakness you spotted yourself scores better than having the interviewer find it.

## Back-of-the-envelope estimation

Estimation is not about precise answers. It is about getting the right order of magnitude fast. 1,000 requests per second and 100,000 requests per second need very different designs; 1,000 and 1,500 do not.

### Numbers every engineer should know

These are rough latencies for typical hardware. Exact values vary by machine and change over time (these are fine as of 2026); what matters is the gap between rows.

| Operation | Rough time |
|---|---|
| Read from CPU L1 cache | about 1 ns |
| Read from main memory (RAM) | about 100 ns |
| Read 1 MB sequentially from RAM | tens of microseconds |
| Random read from an SSD | about 100 µs |
| Round trip inside one data centre | about 0.5 ms |
| Read 1 MB sequentially from SSD | about 1 ms |
| Disk (spinning HDD) seek | about 10 ms |
| Round trip India to US and back | about 200 ms |

Three lessons fall out of this table:

- Memory is roughly a thousand times faster than an SSD random read. That is why caches exist.
- A network hop inside a data centre costs about half a millisecond. Ten sequential calls to other services cost you 5 ms before any work is done.
- Crossing continents costs hundreds of milliseconds. That is why CDNs and multi-region deployments exist.

### Handy conversions

- One day has 86,400 seconds. Round it to **100,000 (10^5)** for quick maths.
- So **1 million requests per day is about 12 requests per second**. Memorise this one.
- 1 KB = 10^3 bytes, 1 MB = 10^6, 1 GB = 10^9, 1 TB = 10^12, 1 PB = 10^15 (close enough to the powers of two for estimation).
- Peak traffic is usually 2 to 3 times the average. Design for peak.
- A single well-tuned relational database server handles a few thousand to tens of thousands of simple queries per second, depending on hardware and query shape. A single Redis node handles on the order of 100,000 simple operations per second. Treat both as rough starting points, not limits.

### A worked example: a posting service

Say we are designing a service where people post short text updates and read a feed.

Assumptions (state them out loud):

- 100 million DAU.
- Each user writes 1 post a day on average.
- Each user reads their feed 10 times a day, and each feed load shows 20 posts.
- A post is about 300 bytes of text plus IDs, timestamps and metadata. Call it 1 KB to be safe.
- Keep data for 5 years, replicated 3 times.

**Write QPS (queries per second):**

100 million posts per day / 10^5 seconds = **about 1,000 writes per second**, peaking near 3,000.

**Read QPS:**

100 million users x 10 feed loads = 1 billion feed requests a day / 10^5 = **about 10,000 feed requests per second**, peaking near 30,000. Each one returns 20 posts, so the storage layer may serve 200,000 to 600,000 post reads per second unless we cache.

**Storage:**

100 million posts x 1 KB = 100 GB per day.
100 GB x 365 = about 36 TB per year.
36 TB x 5 years = about 180 TB. With 3 replicas, about **550 TB**.

**What the numbers tell us:**

- 1,000 to 3,000 writes per second fits a single strong database, but 550 TB does not fit on one machine. We will need to shard.
- Reads outnumber writes 10 to 1 at the request level and far more at the post level. Caching hot posts and precomputing feeds will matter more than write speed.
- Media (photos, videos) would dwarf the text. If the product has them, they go to object storage behind a CDN, never into the database.

That one minute of maths has already pointed at the deep dives: sharding the post store and building the feed efficiently.

> **Common mistake:** Doing long, exact arithmetic. Round aggressively (86,400 becomes 100,000) and say "about". The interviewer wants the reasoning, not the fourth significant digit.

### Bandwidth

Multiply QPS by payload size. 30,000 peak feed requests x 20 posts x 1 KB = 600 MB per second of outgoing text, about 5 Gbps. That is fine for a fleet of servers but worth saying, because it shows you think about the network too.

## Habits that score well

- **Drive the conversation.** Say what you will do next: "Now that we have the API, let me sketch the data model."
- **Start simple, then scale.** One server and one database first, then add a load balancer, cache, replicas and shards as numbers demand. This shows you add complexity for a reason.
- **Tie every component to a requirement.** "We add a queue here because writes can spike to 3,000 per second and the notification service is slow."
- **Name failure modes.** For each box, ask "what if this dies?" and answer it.
- **Do not name-drop.** "Use Kafka" is weak. "Use a durable, partitioned log so we can replay events and consumers can scale independently; Kafka is one option" is strong.

## Interview questions

**Q:** What would you ask first when told "Design YouTube"?

I would clarify scope: is it upload, watch, search, comments, recommendations, or a subset? Then scale: daily users, uploads per day, average video size, and the read-to-write ratio. Then latency and availability targets, for example how fast playback must start. Finally I would confirm what is out of scope so the 45 minutes go to the core.

**Q:** How many requests per second is 50 million requests a day?

A day has about 86,400 seconds, which I round to 10^5. 50 million / 10^5 = 500 requests per second on average. Peak is typically 2 to 3 times that, so I would design for about 1,000 to 1,500 per second.

**Q:** Why do functional and non-functional requirements both matter?

Functional requirements say what to build; non-functional requirements say how well it must work, and they drive the architecture. Two systems with identical features, one for 1,000 users and one for 100 million, look completely different. Consistency and latency needs decide choices like caching and replication.

**Q:** Why estimate at all if the numbers are guesses?

Because the order of magnitude decides the design. Estimation tells you whether data fits on one machine, whether you need a cache, and whether writes need sharding. Stating assumptions also lets the interviewer correct you early instead of after you have built on a wrong premise.

**Q:** Why is memory access so much faster than disk, and why does it matter in design?

RAM is reached in about 100 nanoseconds, while even an SSD random read takes around 100 microseconds, roughly a thousand times longer. This gap is why we put caches such as Redis in front of databases for hot data. It also explains why sequential disk access (logs) is preferred over random access in write-heavy systems.

**Q:** You have finished the high-level design with ten minutes left. What do you do?

I would deep dive into the riskiest part, usually the bottleneck my estimates found, such as the database write path or the cache. Then I would list failure scenarios and how the design handles them. I would close with trade-offs and what I would improve with more time, such as monitoring or multi-region support.

## Further reading

- [The System Design Primer (GitHub)](https://github.com/donnemartin/system-design-primer)
- [Latency numbers every programmer should know (gist)](https://gist.github.com/jboner/2841832)
- [Google SRE book, free online](https://sre.google/sre-book/table-of-contents/)
