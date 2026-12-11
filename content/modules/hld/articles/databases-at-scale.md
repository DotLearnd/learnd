---
title: Databases at scale - replication, sharding, CAP and consistency
summary: How to choose between SQL and NoSQL, how leader-follower and multi-leader replication work, the main sharding strategies, what CAP and PACELC really say, and the consistency models you will be asked about.
level: intermediate
minutes: 16
---
The app tier scales by adding servers. The database is harder, because it holds state: copying it means keeping copies in agreement, and splitting it means queries may need several machines. This article walks through the tools in the order you would reach for them. Afterwards you will be able to pick a database type, add replicas and explain replication lag, choose a shard key, and use CAP, PACELC and consistency models correctly instead of as buzzwords.

## SQL or NoSQL?

Start with the data and how it is accessed, not with fashion.

**Relational databases** (PostgreSQL, MySQL) store rows in tables with a fixed schema, support joins, and give ACID transactions. They fit data with relationships and rules: orders, payments, inventory, users. They scale up well and scale out with replicas; sharding them is possible but takes effort.

**NoSQL** is a family, not one thing:

| Type | Examples | Good for |
|---|---|---|
| Key-value | Redis, Amazon DynamoDB | Lookups by one key at very high rates: sessions, carts, URL mappings |
| Document | MongoDB | Self-contained records with nested fields, flexible schema |
| Wide-column | Apache Cassandra, HBase | Huge write volume, time-ordered data per key: messages, events, sensor data |
| Graph | Neo4j | Many-hop relationship queries: friends of friends, fraud rings |

Many NoSQL systems were built to scale out from day one: data is partitioned automatically and writes are spread across nodes. The price is usually fewer joins, limited multi-record transactions, and often weaker consistency by default.

A sound interview answer: "Orders and payments need transactions, so they go in PostgreSQL. Chat messages are written at a huge rate and always read by conversation and time, so they go in a wide-column store like Cassandra." Using more than one database for different jobs is normal.

> **Tip:** "SQL does not scale" is a myth worth avoiding in interviews. Large companies run sharded MySQL and PostgreSQL at enormous scale. The real question is how much engineering effort scaling takes for your access pattern.

## Replication

Replication keeps copies of the same data on several machines. It gives you three things: more read capacity, survival when a machine dies, and copies closer to users in other regions.

### Leader-follower (primary-replica)

One node, the **leader**, accepts all writes. It records each change in a log and ships the log to **followers**, which apply the same changes. Reads can go to any node.

```flow
title: Leader-follower replication
App -> Leader: INSERT / UPDATE
Leader -> Follower 1: replication log
Leader -> Follower 2: replication log
App -> Follower 1: SELECT (read)
App -> Follower 2: SELECT (read)
note: Writes have one home, so there are no write conflicts. Reads scale by adding followers.
```

**Synchronous vs asynchronous.** In synchronous replication the leader waits for a follower to confirm before telling the client the write succeeded. No acknowledged write is lost if the leader dies, but every write is slower and a slow follower stalls writes. In asynchronous replication the leader confirms immediately and followers catch up shortly after. It is fast, but the newest writes can be lost if the leader fails before shipping them. A common middle ground is one synchronous follower and the rest asynchronous.

**Replication lag.** With asynchronous followers, a follower may be milliseconds or, under load, seconds behind. That produces visible bugs:

- A user updates their profile, the page reloads from a follower, and the old profile appears. Fix: **read-your-writes**, by reading a user's own recently changed data from the leader, or from a follower known to be caught up past that write.
- A user refreshes twice, hitting two followers with different lag, and sees a comment appear then vanish. Fix: **monotonic reads**, by sending each user's reads to the same follower.

**Failover.** If the leader dies, a follower is promoted. Risks: the promoted follower may be missing the last writes; the old leader may come back still believing it is leader (split brain), so two nodes accept writes. Managed databases and tools use health checks, fencing and consensus to make this safer, but it is never free.

### Multi-leader

Several nodes accept writes, typically one leader per region, and they replicate to each other. Users in India write to the Mumbai leader, users in Europe to the Frankfurt one, so writes are fast everywhere and a region can fail independently.

The cost is **write conflicts**: two users edit the same record in two regions at the same moment. Something must decide the outcome:

- Last write wins, using timestamps. Simple, but silently drops one write and depends on clocks.
- Merge the values, for example union two sets of tags. Conflict-free replicated data types (CRDTs) formalise this.
- Keep both versions and let the application or user resolve it.

Use multi-leader only when you truly need writes in several regions or offline clients (a notes app that syncs later is a multi-leader system).

### Leaderless

Systems in the Dynamo family, such as Cassandra, let a client write to several replicas directly. With **N** replicas, a write waits for **W** of them and a read asks **R** of them. If **W + R > N**, every read set overlaps every write set in at least one node, so a read sees the latest acknowledged write (ignoring some edge cases such as concurrent writes and sloppy quorums). With N = 3, W = 2, R = 2 is a typical balanced choice; W = 1, R = 1 is fastest but may read stale data.

## Sharding (partitioning)

Replication copies all the data everywhere. When the data itself is too big for one machine, or writes are too many for one leader, you **shard**: split the rows across several databases, each holding a subset. Each shard is usually replicated too.

The key decision is the **shard key**: the field that decides which shard a row goes to.

### Range sharding

Rows are split by ranges of the key: users A to F on shard 1, G to M on shard 2, and so on; or orders by date. Range queries ("all orders in March") hit one or few shards. The danger is **hotspots**: if the key is a timestamp, all new writes go to the latest shard while the others sit idle.

### Hash sharding

Compute `hash(key)` and use it to pick a shard. Keys spread evenly, so load is balanced. Range queries over the key must ask every shard. With plain `hash(key) % N`, changing N moves most keys; **consistent hashing** fixes that (next article).

### Directory-based sharding

A lookup service maps each key (or group of keys, such as a tenant) to its shard. It is the most flexible: you can move one big customer to its own shard. The directory is extra infrastructure that must be fast and highly available.

### Geographic sharding

Users' data lives in the region nearest them, which cuts latency and can help with data residency laws.

### Choosing a shard key

A good shard key:

- **Spreads load evenly**: high cardinality, no single value gets most traffic.
- **Keeps related data together**: shard a chat store by conversation ID so one conversation's messages are on one shard and a conversation read hits one machine.
- **Matches the main query**: the most common query should include the shard key.

Sharding costs you: joins across shards become application work, transactions across shards need coordination (two-phase commit or sagas), unique constraints across shards need care, and **resharding** when shards fill up is a project of its own. So shard only when replication, caching and a bigger machine are not enough, and plan the key carefully.

## CAP theorem

The CAP theorem considers a system that stores data on several nodes connected by a network. It names three properties:

- **Consistency (C)**: every read sees the most recent write, as if there were one copy. (This is linearizability, a stronger and different meaning from the C in ACID.)
- **Availability (A)**: every request to a non-failed node gets a non-error response.
- **Partition tolerance (P)**: the system keeps working even when the network drops messages between nodes.

The theorem says: **when a network partition happens, you must choose between consistency and availability.** Partitions do happen in real networks, so P is not optional; the real choice is what to do during one.

- A **CP** system refuses some requests during a partition (returns errors or waits) rather than risk returning stale data. Example behaviour: a bank ledger or a coordination service like ZooKeeper or etcd.
- An **AP** system keeps answering on both sides of the partition, accepting that some reads are stale and some writes may conflict, and reconciles afterwards. Example behaviour: a shopping cart or a social feed.

> **Common mistake:** Saying "we choose CA". A distributed system cannot opt out of partitions. A single-node database is "CA" only in the sense that it is not distributed at all.

## PACELC

CAP only talks about the partition case, which is rare. PACELC extends it: **if Partition, choose Availability or Consistency; Else, choose Latency or Consistency.** Even when the network is healthy, staying strongly consistent means waiting for replicas to agree, which costs latency. A system that answers from the nearest replica is fast but may be stale.

So systems are described as, for example, **PA/EL** (Cassandra with low consistency settings and DynamoDB's default eventually consistent reads favour availability and latency) or **PC/EC** (systems built for strong consistency, such as traditional relational setups with synchronous replication or Google Spanner). Many databases let you tune this per query, so treat these labels as defaults rather than fixed facts.

## Consistency models

"Consistency" is a spectrum. From strongest to weakest, the ones worth knowing:

- **Linearizable (strong)**: behaves like a single copy. Once a write completes, every later read anywhere sees it. Needed for locks, leader election, account balances, unique usernames.
- **Sequential**: all nodes see operations in the same order, though not necessarily matching real time.
- **Causal**: if one operation could have influenced another (a reply to a comment), everyone sees them in that order. Unrelated operations may appear in different orders. A good fit for comments and chat.
- **Read-your-writes**: a user always sees their own updates. Others may lag.
- **Monotonic reads**: once you have seen a value, you never see an older one later.
- **Eventual**: if writes stop, all replicas eventually converge. No promise about when, or what you read in the meantime. Fine for like counts, view counts, feeds.

In an interview, match each piece of data to the weakest model that is still correct for it. Weaker models are cheaper and faster.

## Interview questions

**Q:** A user edits their bio and, on refresh, sees the old bio. What is happening and how do you fix it?

The write went to the leader but the refresh read from an asynchronous follower that had not yet applied it, which is replication lag. Fix it with read-your-writes: for a short time after a user writes, read that user's data from the leader, or route them to a replica known to be caught up past their write. Session stickiness to one replica also gives monotonic reads.

**Q:** How would you choose a shard key for an orders table?

I would look at the most common queries. If most are "orders for this customer", shard by customer ID so one customer's orders live together and spread evenly across shards. Sharding by order date would make the newest shard a hotspot. Queries across customers, such as daily sales reports, would go to a separate analytics store rather than across shards.

**Q:** Explain the CAP theorem in one minute.

In a distributed data store, when the network partitions so nodes cannot talk, you must choose between consistency, where every read sees the latest write, and availability, where every node keeps answering. Since partitions cannot be ruled out, the real choice is CP or AP behaviour during one. Without a partition you can have both, though PACELC points out you then trade latency against consistency.

**Q:** When would you use multi-leader replication?

When writes must be accepted in several regions with low latency, or when clients must work offline and sync later. The cost is write conflicts, which need a resolution strategy such as last write wins, merging with CRDTs, or asking the user. If all writes can go to one region, leader-follower is far simpler.

**Q:** With N = 3 replicas, what do W = 2 and R = 2 give you?

Every read quorum of 2 overlaps every write quorum of 2 in at least one node, since 2 + 2 > 3. So a read normally sees the latest acknowledged write, and the system tolerates one replica being down for both reads and writes. Edge cases such as concurrent writes still need conflict handling.

**Q:** SQL or NoSQL for a chat app's messages?

Messages are written at a very high rate, rarely updated, and almost always read as "latest messages in conversation X". A wide-column store like Cassandra partitioned by conversation ID and sorted by message time fits that pattern well and scales out easily. User accounts and billing would still sit in a relational database.

## Further reading

- [High availability, load balancing and replication (PostgreSQL docs)](https://www.postgresql.org/docs/current/high-availability.html)
- [CAP theorem (Wikipedia)](https://en.wikipedia.org/wiki/CAP_theorem)
- [Amazon's Dynamo paper, introduced by Werner Vogels](https://www.allthingsdistributed.com/2007/10/amazons_dynamo.html)
- [The System Design Primer (GitHub)](https://github.com/donnemartin/system-design-primer)
